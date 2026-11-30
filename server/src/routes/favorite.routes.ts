import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, optionalAuth } from '../middlewares/auth.middleware';

const router = Router();

/**
 * GET /api/favorites/:listingId/status
 * Check if the currently authenticated user has favorited this listing.
 */
router.get(
  '/:listingId/status',
  optionalAuth,
  async (req: Request, res: Response): Promise<void> => {
    const listingId = req.params.listingId as string;

    if (!req.user) {
      res.status(200).json({
        success: true,
        data: { isFavorited: false },
      });
      return;
    }

    const favorite = await prisma.favorite.findUnique({
      where: {
        userId_listingId: {
          userId: req.user.id,
          listingId,
        },
      },
    });

    res.status(200).json({
      success: true,
      data: { isFavorited: !!favorite },
    });
  }
);

/**
 * POST /api/favorites/:listingId
 * Add listing to authenticated user's favorites.
 */
router.post('/:listingId', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const listingId = req.params.listingId as string;

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true, status: true },
  });

  if (!listing) {
    res.status(404).json({
      success: false,
      error: { message: 'Listing not found', statusCode: 404 },
    });
    return;
  }

  // Idempotent upsert
  await prisma.favorite.upsert({
    where: {
      userId_listingId: {
        userId: req.user!.id,
        listingId,
      },
    },
    create: {
      userId: req.user!.id,
      listingId,
    },
    update: {},
  });

  res.status(200).json({
    success: true,
    data: { isFavorited: true },
    message: 'Listing added to favorites',
  });
});

/**
 * DELETE /api/favorites/:listingId
 * Remove listing from authenticated user's favorites.
 */
router.delete('/:listingId', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const listingId = req.params.listingId as string;

  try {
    await prisma.favorite.delete({
      where: {
        userId_listingId: {
          userId: req.user!.id,
          listingId,
        },
      },
    });
  } catch {
    // Silently succeed if already deleted
  }

  res.status(200).json({
    success: true,
    data: { isFavorited: false },
    message: 'Listing removed from favorites',
  });
});

/**
 * GET /api/favorites
 * Retrieve all properties favorited by the authenticated user.
 */
router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const favorites = await prisma.favorite.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    include: {
      listing: {
        include: {
          images: {
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
          amenities: {
            include: { amenity: true },
          },
        },
      },
    },
  });

  const listings = favorites.map((fav) => ({
    ...fav.listing,
    favoritedAt: fav.createdAt,
    contactPhone: null, // Always protect contact on summary cards
    contactEmail: null,
    amenities: fav.listing.amenities.map((a) => a.amenity),
  }));

  res.status(200).json({
    success: true,
    data: { favorites: listings },
  });
});

export default router;
