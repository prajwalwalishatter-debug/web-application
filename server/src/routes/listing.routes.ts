import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import multer from 'multer';
import { Role, ListingStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import {
  buildListingWhere,
  buildListingOrderBy,
  calculatePagination,
} from '../features/listings/listing-query-builder';
import {
  listingFilterSchema,
  createListingSchema,
  updateListingSchema,
} from '../validations/listing.validation';
import { requireAuth, requireRole, optionalAuth } from '../middlewares/auth.middleware';
import { imageStorage } from '../services/image-storage.service';
import { calculateRequiredBookingAmount } from './booking.routes';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

/**
 * GET /api/listings
 * Search and browse listings with filters, sorting, pagination, and privacy masking.
 */
router.get('/', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  const parseResult = listingFilterSchema.safeParse(req.query);

  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      error: {
        message: parseResult.error.errors[0]?.message || 'Invalid search filter parameters',
        statusCode: 400,
        details: parseResult.error.flatten().fieldErrors,
      },
    });
    return;
  }

  const filters = parseResult.data;
  const where = buildListingWhere(filters, { status: ListingStatus.APPROVED });
  const orderBy = buildListingOrderBy(filters.sort);
  const { skip, take, page, pageSize } = calculatePagination(filters.page, filters.pageSize);

  const [totalCount, rawListings] = await Promise.all([
    prisma.listing.count({ where }),
    prisma.listing.findMany({
      where,
      orderBy,
      skip,
      take,
      select: {
        id: true,
        propertyCode: true,
        title: true,
        propertyType: true,
        listingType: true,
        price: true,
        bedrooms: true,
        bathrooms: true,
        builtUpAreaSqft: true,
        locality: true,
        city: true,
        state: true,
        pinCode: true,
        latitude: true,
        longitude: true,
        contactName: true,
        contactRole: true,
        contactPhone: true,
        contactEmail: true,
        status: true,
        availabilityStatus: true,
        bookingAmount: true,
        bookedAt: true,
        viewCount: true,
        createdAt: true,
        images: {
          select: {
            id: true,
            imageUrl: true,
            altText: true,
            sortOrder: true,
          },
          orderBy: { sortOrder: 'asc' },
          take: 1, // Primary card thumbnail
        },
        amenities: {
          select: {
            amenity: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    }),
  ]);

  // Contact Privacy: Mask contact phone and email for unauthenticated visitors
  const isAuthenticated = !!req.user;
  const listings = rawListings.map((listing) => ({
    ...listing,
    price: Number(listing.price),
    latitude: Number(listing.latitude),
    longitude: Number(listing.longitude),
    contactPhone: isAuthenticated ? listing.contactPhone : null,
    contactEmail: isAuthenticated ? listing.contactEmail : null,
    amenities: listing.amenities.map((a) => a.amenity),
  }));

  const totalPages = Math.ceil(totalCount / pageSize);

  res.status(200).json({
    success: true,
    data: {
      listings,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages,
      },
    },
  });
});

/**
 * GET /api/listings/map
 * Lightweight map marker endpoint capped at 500 items.
 */
router.get('/map', async (req: Request, res: Response): Promise<void> => {
  const parseResult = listingFilterSchema.safeParse(req.query);

  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      error: {
        message: parseResult.error.errors[0]?.message || 'Invalid map query parameters',
        statusCode: 400,
      },
    });
    return;
  }

  const filters = parseResult.data;
  const where = buildListingWhere(filters, { status: ListingStatus.APPROVED });
  const MAP_MARKER_CAP = 500;

  const totalFound = await prisma.listing.count({ where });

  // When zoomed out at country scale (zoom <= 6 or wide bbox),
  // return server-side grid clusters (count + centroid) so the map renders instantly.
  const isZoomedOut =
    (filters.zoom !== undefined && filters.zoom <= 6) ||
    (filters.bbox && Math.abs(filters.bbox[2] - filters.bbox[0]) > 8);

  if (isZoomedOut && totalFound > 300) {
    const cityClusters = await prisma.listing.groupBy({
      by: ['city', 'state'],
      where,
      _count: { id: true },
      _avg: { latitude: true, longitude: true, price: true },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: MAP_MARKER_CAP,
    });

    const clusterMarkers = cityClusters.map((cluster) => ({
      id: `cluster-${cluster.city}-${cluster.state}`,
      propertyCode: `CLUSTER-${cluster.city}`,
      title: `${cluster.city}, ${cluster.state} (${cluster._count.id} properties)`,
      price: Math.round(Number(cluster._avg.price ?? 0)),
      listingType: filters.listingType || 'SALE',
      propertyType: 'APARTMENT' as const,
      latitude: Number(cluster._avg.latitude),
      longitude: Number(cluster._avg.longitude),
      isCluster: true,
      count: cluster._count.id,
      city: cluster.city,
      state: cluster.state,
    }));

    res.status(200).json({
      success: true,
      data: {
        markers: clusterMarkers,
        totalFound,
        isTruncated: totalFound > MAP_MARKER_CAP,
        cap: MAP_MARKER_CAP,
        isClustered: true,
      },
    });
    return;
  }

  const markers = await prisma.listing.findMany({
    where,
    take: MAP_MARKER_CAP,
    orderBy: [{ id: 'asc' }],
    select: {
      id: true,
      propertyCode: true,
      title: true,
      price: true,
      listingType: true,
      propertyType: true,
      availabilityStatus: true,
      latitude: true,
      longitude: true,
    },
  });

  const sanitizedMarkers = markers.map((m) => ({
    ...m,
    price: Number(m.price),
    latitude: Number(m.latitude),
    longitude: Number(m.longitude),
  }));

  res.status(200).json({
    success: true,
    data: {
      markers: sanitizedMarkers,
      totalFound,
      isTruncated: totalFound > MAP_MARKER_CAP,
      cap: MAP_MARKER_CAP,
    },
  });
});

/**
 * GET /api/listings/my/listings
 * Retrieve all listings created by the authenticated owner.
 */
router.get(
  '/my/listings',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const statusParam = req.query.status as string | undefined;
    const page = parseInt((req.query.page as string) || '1', 10);
    const pageSize = parseInt((req.query.pageSize as string) || '50', 10);

    const where: { ownerId: string; status?: ListingStatus } = {
      ownerId: req.user!.id,
    };

    if (statusParam && Object.values(ListingStatus).includes(statusParam as ListingStatus)) {
      where.status = statusParam as ListingStatus;
    }

    const [totalCount, rawListings] = await Promise.all([
      prisma.listing.count({ where }),
      prisma.listing.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          images: {
            orderBy: { sortOrder: 'asc' },
          },
          amenities: {
            include: { amenity: true },
          },
        },
      }),
    ]);

    const listings = rawListings.map((listing) => ({
      ...listing,
      amenities: listing.amenities.map((a) => a.amenity),
    }));

    res.status(200).json({
      success: true,
      data: {
        listings,
        pagination: {
          page,
          pageSize,
          totalCount,
          totalPages: Math.ceil(totalCount / pageSize),
        },
      },
    });
  }
);

/**
 * GET /api/listings/:id
 * Retrieve detailed property listing.
 */
router.get('/:id', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;

  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      images: {
        select: {
          id: true,
          imageUrl: true,
          altText: true,
          sortOrder: true,
        },
        orderBy: { sortOrder: 'asc' },
      },
      amenities: {
        select: {
          amenity: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  if (!listing) {
    res.status(404).json({
      success: false,
      error: {
        message: 'Listing not found',
        statusCode: 404,
      },
    });
    return;
  }

  // Public Visibility Guard:
  // Non-approved listings can only be inspected by their owner or an admin
  const isOwner = req.user && req.user.id === listing.ownerId;
  const isAdmin = req.user && req.user.role === Role.ADMIN;

  if (listing.status !== ListingStatus.APPROVED && !isOwner && !isAdmin) {
    res.status(404).json({
      success: false,
      error: {
        message: 'Listing not found',
        statusCode: 404,
      },
    });
    return;
  }

  // Atomically increment view count on approved detail views
  if (listing.status === ListingStatus.APPROVED) {
    await prisma.listing.update({
      where: { id },
      data: { viewCount: { increment: 1 } },
    });
    listing.viewCount += 1;
  }

  // Contact Privacy: Mask phone and email for unauthenticated visitors
  const isAuthenticated = !!req.user;
  const requiredBookingAmount = calculateRequiredBookingAmount(listing);
  const sanitizedListing = {
    ...listing,
    requiredBookingAmount,
    bookingAmount: listing.bookingAmount ? Number(listing.bookingAmount) : null,
    contactPhone: isAuthenticated ? listing.contactPhone : null,
    contactEmail: isAuthenticated ? listing.contactEmail : null,
    owner: listing.owner
      ? {
          ...listing.owner,
          phone: isAuthenticated ? listing.owner.phone : null,
          email: isAuthenticated ? listing.owner.email : null,
        }
      : null,
    amenities: listing.amenities?.map((a) => a.amenity) || [],
  };

  res.status(200).json({
    success: true,
    data: {
      listing: sanitizedListing,
    },
  });
});

/**
 * GET /api/listings/:id/similar
 * Retrieve similar approved property listings in same locality/city or same type.
 */
router.get('/:id/similar', optionalAuth, async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;

  const target = await prisma.listing.findUnique({
    where: { id },
  });

  if (!target) {
    res.status(404).json({
      success: false,
      error: { message: 'Listing not found', statusCode: 404 },
    });
    return;
  }

  // Find similar approved listings excluding current
  const rawSimilar = await prisma.listing.findMany({
    where: {
      id: { not: id },
      status: ListingStatus.APPROVED,
      OR: [
        { locality: target.locality },
        { city: target.city },
        { propertyType: target.propertyType },
      ],
      listingType: target.listingType,
    },
    orderBy: [{ createdAt: 'desc' }],
    take: 4,
    include: {
      images: {
        orderBy: { sortOrder: 'asc' },
        take: 1,
      },
      amenities: {
        include: { amenity: true },
      },
    },
  });

  const isAuthenticated = !!req.user;
  const listings = rawSimilar.map((listing) => ({
    ...listing,
    contactPhone: isAuthenticated ? listing.contactPhone : null,
    contactEmail: isAuthenticated ? listing.contactEmail : null,
    amenities: listing.amenities.map((a) => a.amenity),
  }));

  res.status(200).json({
    success: true,
    data: { listings },
  });
});

/**
 * POST /api/listings
 * Create new property listing (Requires OWNER or ADMIN role).
 */
router.post(
  '/',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const parseResult = createListingSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          message: parseResult.error.errors[0]?.message || 'Invalid listing input',
          statusCode: 400,
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    const input = parseResult.data;
    const { amenityIds, ...listingData } = input;

    // Generate safe, collision-resistant unique property code
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    const timestampPart = Date.now().toString(36).toUpperCase().slice(-4);
    const propertyCode = `PRP-${timestampPart}${randomHex}`;

    const listing = await prisma.listing.create({
      data: {
        ...listingData,
        propertyCode,
        ownerId: req.user!.id,
        status: ListingStatus.PENDING, // Always enters PENDING for moderation
        rejectionReason: null,
        viewCount: 0,
        amenities:
          amenityIds && amenityIds.length > 0
            ? {
                create: amenityIds.map((amenityId) => ({
                  amenity: { connect: { id: amenityId } },
                })),
              }
            : undefined,
      },
      include: {
        amenities: {
          include: { amenity: true },
        },
      },
    });

    res.status(201).json({
      success: true,
      data: {
        listing,
      },
      message: 'Property listing created successfully and submitted for moderation',
    });
  }
);

/**
 * PUT /api/listings/:id
 * Edit existing property listing (Owner or Admin only).
 * Any update resets status to PENDING for moderation.
 */
router.put(
  '/:id',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;

    const existingListing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!existingListing) {
      res.status(404).json({
        success: false,
        error: {
          message: 'Listing not found',
          statusCode: 404,
        },
      });
      return;
    }

    // Ownership check: must be the creator or an admin
    if (existingListing.ownerId !== req.user!.id && req.user!.role !== Role.ADMIN) {
      res.status(403).json({
        success: false,
        error: {
          message: 'Access forbidden: You do not have permission to modify this listing',
          statusCode: 403,
        },
      });
      return;
    }

    const parseResult = updateListingSchema.safeParse(req.body);

    if (!parseResult.success) {
      res.status(400).json({
        success: false,
        error: {
          message: parseResult.error.errors[0]?.message || 'Invalid update input',
          statusCode: 400,
          details: parseResult.error.flatten().fieldErrors,
        },
      });
      return;
    }

    const { amenityIds, ...updateData } = parseResult.data;

    // Execute update inside transaction to handle amenities
    const updatedListing = await prisma.$transaction(async (tx) => {
      if (amenityIds !== undefined) {
        // Clear existing amenities and attach new ones
        await tx.listingAmenity.deleteMany({
          where: { listingId: id },
        });

        if (amenityIds.length > 0) {
          await tx.listingAmenity.createMany({
            data: amenityIds.map((amenityId) => ({
              listingId: id,
              amenityId,
            })),
          });
        }
      }

      return tx.listing.update({
        where: { id },
        data: {
          ...updateData,
          status: ListingStatus.PENDING, // Resets to PENDING on every edit
          rejectionReason: null,
        },
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          amenities: { include: { amenity: true } },
        },
      });
    });

    res.status(200).json({
      success: true,
      data: {
        listing: updatedListing,
      },
      message: 'Listing updated successfully and resubmitted for moderation',
    });
  }
);

/**
 * DELETE /api/listings/:id
 * Delete property listing (Owner or Admin only).
 */
router.delete(
  '/:id',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;

    const existingListing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!existingListing) {
      res.status(404).json({
        success: false,
        error: {
          message: 'Listing not found',
          statusCode: 404,
        },
      });
      return;
    }

    // Ownership check
    if (existingListing.ownerId !== req.user!.id && req.user!.role !== Role.ADMIN) {
      res.status(403).json({
        success: false,
        error: {
          message: 'Access forbidden: You do not have permission to delete this listing',
          statusCode: 403,
        },
      });
      return;
    }

    await prisma.listing.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: 'Listing deleted successfully',
    });
  }
);

/**
 * POST /api/listings/:id/images
 * Upload image for a listing (Owner or Admin only).
 */
router.post(
  '/:id/images',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  upload.single('image'),
  async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;

    if (!req.file) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Image file is required',
          statusCode: 400,
        },
      });
      return;
    }

    const existingListing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!existingListing) {
      res.status(404).json({
        success: false,
        error: {
          message: 'Listing not found',
          statusCode: 404,
        },
      });
      return;
    }

    // Ownership check
    if (existingListing.ownerId !== req.user!.id && req.user!.role !== Role.ADMIN) {
      res.status(403).json({
        success: false,
        error: {
          message: 'Access forbidden: You do not have permission to upload images for this listing',
          statusCode: 403,
        },
      });
      return;
    }

    try {
      const imageUrl = await imageStorage.saveImage(req.file, id);

      const existingCount = await prisma.listingImage.count({
        where: { listingId: id },
      });

      const listingImage = await prisma.listingImage.create({
        data: {
          listingId: id,
          imageUrl,
          altText: req.body.altText || `${existingListing.title} Image ${existingCount + 1}`,
          sortOrder: existingCount,
        },
      });

      res.status(201).json({
        success: true,
        data: {
          image: listingImage,
        },
        message: 'Image uploaded successfully',
      });
    } catch (err: unknown) {
      res.status(400).json({
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Image upload failed',
          statusCode: 400,
        },
      });
    }
  }
);

/**
 * DELETE /api/listings/:id/images/:imageId
 * Delete an image from a listing (Owner or Admin only).
 */
router.delete(
  '/:id/images/:imageId',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const imageId = req.params.imageId as string;

    const existingListing = await prisma.listing.findUnique({ where: { id } });
    if (!existingListing) {
      res.status(404).json({
        success: false,
        error: { message: 'Listing not found', statusCode: 404 },
      });
      return;
    }

    if (existingListing.ownerId !== req.user!.id && req.user!.role !== Role.ADMIN) {
      res.status(403).json({
        success: false,
        error: { message: 'Forbidden: You do not own this listing', statusCode: 403 },
      });
      return;
    }

    const image = await prisma.listingImage.findFirst({
      where: { id: imageId, listingId: id },
    });

    if (!image) {
      res.status(404).json({
        success: false,
        error: { message: 'Image not found on this listing', statusCode: 404 },
      });
      return;
    }

    await prisma.listingImage.delete({ where: { id: imageId } });
    await imageStorage.deleteImage(image.imageUrl);

    res.status(200).json({
      success: true,
      message: 'Image deleted successfully',
    });
  }
);

/**
 * PUT /api/listings/:id/images/reorder
 * Reorder images for a listing (Owner or Admin only).
 */
router.put(
  '/:id/images/reorder',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const { imageOrders } = req.body as {
      imageOrders?: Array<{ id: string; sortOrder: number }>;
    };

    if (!Array.isArray(imageOrders)) {
      res.status(400).json({
        success: false,
        error: {
          message: 'imageOrders must be an array of { id, sortOrder }',
          statusCode: 400,
        },
      });
      return;
    }

    const existingListing = await prisma.listing.findUnique({ where: { id } });
    if (!existingListing) {
      res.status(404).json({
        success: false,
        error: { message: 'Listing not found', statusCode: 404 },
      });
      return;
    }

    if (existingListing.ownerId !== req.user!.id && req.user!.role !== Role.ADMIN) {
      res.status(403).json({
        success: false,
        error: { message: 'Forbidden: You do not own this listing', statusCode: 403 },
      });
      return;
    }

    await prisma.$transaction(
      imageOrders.map((item) =>
        prisma.listingImage.updateMany({
          where: { id: item.id, listingId: id },
          data: { sortOrder: item.sortOrder },
        })
      )
    );

    const updatedImages = await prisma.listingImage.findMany({
      where: { listingId: id },
      orderBy: { sortOrder: 'asc' },
    });

    res.status(200).json({
      success: true,
      data: { images: updatedImages },
      message: 'Images reordered successfully',
    });
  }
);

/**
 * PATCH /api/listings/:id/status
 * Update status of a listing (e.g. mark SOLD_OR_RENTED by owner, or moderation by admin).
 */
router.patch(
  '/:id/status',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const { status, rejectionReason } = req.body;

    if (!status || !Object.values(ListingStatus).includes(status)) {
      res.status(400).json({
        success: false,
        error: { message: 'Invalid or missing status value', statusCode: 400 },
      });
      return;
    }

    const existingListing = await prisma.listing.findUnique({ where: { id } });
    if (!existingListing) {
      res.status(404).json({
        success: false,
        error: { message: 'Listing not found', statusCode: 404 },
      });
      return;
    }

    const isOwner = existingListing.ownerId === req.user!.id;
    const isAdmin = req.user!.role === Role.ADMIN;

    if (!isOwner && !isAdmin) {
      res.status(403).json({
        success: false,
        error: { message: 'Forbidden: You do not own this listing', statusCode: 403 },
      });
      return;
    }

    // Owner permissions: can only mark SOLD_OR_RENTED, DRAFT, or re-submit to PENDING
    // Cannot self-approve to APPROVED!
    if (isOwner && !isAdmin) {
      if (status === ListingStatus.APPROVED) {
        res.status(403).json({
          success: false,
          error: {
            message:
              'Forbidden: Owners cannot self-approve listings. Listings require administrator moderation.',
            statusCode: 403,
          },
        });
        return;
      }
      if (
        status !== ListingStatus.SOLD_OR_RENTED &&
        status !== ListingStatus.DRAFT &&
        status !== ListingStatus.PENDING
      ) {
        res.status(403).json({
          success: false,
          error: {
            message: `Forbidden: Owners cannot set status to ${status}`,
            statusCode: 403,
          },
        });
        return;
      }
    }

    const updated = await prisma.listing.update({
      where: { id },
      data: {
        status: status as ListingStatus,
        rejectionReason: status === ListingStatus.REJECTED ? rejectionReason || null : null,
      },
    });

    res.status(200).json({
      success: true,
      data: { listing: updated },
      message: `Listing status updated to ${status}`,
    });
  }
);

export default router;
