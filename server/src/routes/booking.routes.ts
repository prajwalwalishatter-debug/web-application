import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateAccessToken, requireRoles } from '../middlewares/auth.middleware';
import {
  createBookingSchema,
  cancelBookingSchema,
  rejectBookingSchema,
} from '../validations/booking.validation';
import { mailService } from '../services/mail.service';
import { auditService } from '../services/audit.service';
import { BookingStatus, AvailabilityStatus, ListingStatus, Prisma } from '@prisma/client';

const router = Router();

/**
 * Generate a unique, human-readable booking reference code (e.g. BKG-2026-104928)
 */
function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(100000 + Math.random() * 900000);
  return `BKG-${year}-${randomNum}`;
}

/**
 * Helper to calculate required booking token amount for SALE or RENT
 */
export function calculateRequiredBookingAmount(listing: {
  price: Prisma.Decimal | number;
  listingType: string;
  bookingAmount?: Prisma.Decimal | number | null;
}): number {
  const priceNum = Number(listing.price);

  if (listing.listingType === 'SALE') {
    if (listing.bookingAmount != null && Number(listing.bookingAmount) > 0) {
      return Number(listing.bookingAmount);
    }
    // Default 1% of sale price, rounded to whole rupees (min ₹1,000)
    return Math.max(1000, Math.round(priceNum * 0.01));
  }

  // For RENT: 1 month rent amount is required as reservation token / deposit
  return Math.round(priceNum);
}

/**
 * POST /api/bookings
 * Create a new property booking / reservation.
 * Restricted to logged-in SEEKER users.
 */
router.post(
  '/',
  authenticateAccessToken,
  requireRoles('SEEKER'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const seekerId = req.user!.id;
      const parseResult = createBookingSchema.safeParse(req.body);

      if (!parseResult.success) {
        res.status(400).json({
          success: false,
          error: {
            message: parseResult.error.errors[0]?.message || 'Invalid booking data',
            statusCode: 400,
            details: parseResult.error.format(),
          },
        });
        return;
      }

      const { listingId, bookingType, moveInDate, leaseMonths, amount: userProvidedAmount } = parseResult.data;

      // Execute atomic transaction with PostgreSQL row locking (FOR UPDATE)
      let createdBooking: any = null;
      let listingDetails: any = null;

      try {
        await prisma.$transaction(async (tx) => {
          // 1. Lock the listing row to prevent concurrent booking races
          const lockedListings = await tx.$queryRawUnsafe<any[]>(
            `SELECT id, "propertyCode", title, "ownerId", price, "bookingAmount", "listingType", status, "availabilityStatus" 
             FROM listings 
             WHERE id = $1 
             FOR UPDATE`,
            listingId
          );

          if (!lockedListings || lockedListings.length === 0) {
            const err = new Error('Property listing not found');
            (err as any).statusCode = 404;
            throw err;
          }

          const targetListing = lockedListings[0];
          listingDetails = targetListing;

          // 2. Enforce: Only APPROVED listings can be booked
          if (targetListing.status !== ListingStatus.APPROVED) {
            const err = new Error('Only approved listings can be booked');
            (err as any).statusCode = 400;
            throw err;
          }

          // 3. Enforce: Only AVAILABLE listings can be booked
          if (targetListing.availabilityStatus !== AvailabilityStatus.AVAILABLE) {
            const err = new Error('This property is already booked or sold');
            (err as any).statusCode = 409;
            throw err;
          }

          // 4. Enforce: Owners cannot book their own listings
          if (targetListing.ownerId === seekerId) {
            const err = new Error('Property owners cannot book their own listings');
            (err as any).statusCode = 400;
            throw err;
          }

          // 5. Enforce: Check if active booking already exists (Defense in depth)
          const existingActiveBooking = await tx.booking.findFirst({
            where: {
              listingId,
              status: { in: [BookingStatus.PENDING_OWNER, BookingStatus.CONFIRMED] },
            },
          });

          if (existingActiveBooking) {
            const err = new Error('This property currently has an active booking');
            (err as any).statusCode = 409;
            throw err;
          }

          // 6. Calculate token/reservation amount
          const calculatedAmount = calculateRequiredBookingAmount(targetListing);
          const finalAmount = userProvidedAmount && userProvidedAmount >= calculatedAmount
            ? userProvidedAmount
            : calculatedAmount;

          // 7. Generate unique booking code
          let code = generateBookingCode();
          let codeExists = await tx.booking.findUnique({ where: { bookingCode: code } });
          while (codeExists) {
            code = generateBookingCode();
            codeExists = await tx.booking.findUnique({ where: { bookingCode: code } });
          }

          // 8. Create Booking record
          createdBooking = await tx.booking.create({
            data: {
              bookingCode: code,
              listingId,
              seekerId,
              ownerId: targetListing.ownerId,
              bookingType,
              amount: new Prisma.Decimal(finalAmount),
              moveInDate: moveInDate ? new Date(moveInDate) : null,
              leaseMonths: leaseMonths || null,
              status: BookingStatus.PENDING_OWNER,
              paymentStatus: 'MOCK_PAID',
            },
            include: {
              listing: {
                select: {
                  id: true,
                  propertyCode: true,
                  title: true,
                  city: true,
                  locality: true,
                  price: true,
                  listingType: true,
                },
              },
            },
          });

          // 9. Update Listing availability status to BOOKED
          await tx.listing.update({
            where: { id: listingId },
            data: {
              availabilityStatus: AvailabilityStatus.BOOKED,
              bookedAt: new Date(),
            },
          });

          // 10. Write Audit Log
          await auditService.log(
            {
              actorId: seekerId,
              action: 'BOOKING_CREATED',
              entityType: 'BOOKING',
              entityId: createdBooking.id,
              metadata: {
                bookingCode: code,
                listingId,
                amount: finalAmount,
                bookingType,
                paymentStatus: 'MOCK_PAID',
              },
            },
            tx
          );
        });
      } catch (txError: any) {
        // Handle PostgreSQL partial unique constraint violation
        if (
          txError.code === 'P2002' ||
          txError.message?.includes('unique_active_listing_booking') ||
          txError.message?.includes('duplicate key value')
        ) {
          res.status(409).json({
            success: false,
            error: {
              message: 'This property has already been booked by another user',
              statusCode: 409,
            },
          });
          return;
        }

        if (txError.statusCode) {
          res.status(txError.statusCode).json({
            success: false,
            error: {
              message: txError.message,
              statusCode: txError.statusCode,
            },
          });
          return;
        }

        throw txError;
      }

      // Fetch user emails asynchronously and dispatch notifications
      const [seekerUser, ownerUser] = await Promise.all([
        prisma.user.findUnique({ where: { id: seekerId }, select: { name: true, email: true } }),
        prisma.user.findUnique({ where: { id: listingDetails.ownerId }, select: { name: true, email: true } }),
      ]);

      if (seekerUser && ownerUser) {
        mailService
          .notifyBookingCreated({
            bookingCode: createdBooking.bookingCode,
            listingTitle: listingDetails.title,
            amount: Number(createdBooking.amount),
            bookingType,
            seekerName: seekerUser.name,
            seekerEmail: seekerUser.email,
            ownerName: ownerUser.name,
            ownerEmail: ownerUser.email,
            moveInDate: createdBooking.moveInDate,
            leaseMonths: createdBooking.leaseMonths,
          })
          .catch((err) => console.error('[MAIL-SERVICE] Notification error:', err));
      }

      res.status(201).json({
        success: true,
        message: 'Property booked successfully. Awaiting owner confirmation.',
        data: {
          booking: {
            ...createdBooking,
            amount: Number(createdBooking.amount),
          },
        },
      });
    } catch (error) {
      console.error('[BOOKING-CREATE] Error:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to create property booking',
          statusCode: 500,
          details: error instanceof Error ? error.message : undefined,
        },
      });
    }
  }
);

/**
 * GET /api/bookings/mine
 * Retrieves all bookings placed by the authenticated seeker.
 */
router.get(
  '/mine',
  authenticateAccessToken,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const seekerId = req.user!.id;

      const bookings = await prisma.booking.findMany({
        where: { seekerId },
        orderBy: { createdAt: 'desc' },
        include: {
          listing: {
            include: {
              images: {
                orderBy: { sortOrder: 'asc' },
                take: 1,
              },
              owner: {
                select: {
                  name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },
      });

      const formatted = bookings.map((b) => ({
        ...b,
        amount: Number(b.amount),
        listing: {
          ...b.listing,
          price: Number(b.listing.price),
          builtUpAreaSqft: Number(b.listing.builtUpAreaSqft),
          latitude: Number(b.listing.latitude),
          longitude: Number(b.listing.longitude),
        },
      }));

      res.status(200).json({
        success: true,
        data: {
          bookings: formatted,
          total: formatted.length,
        },
      });
    } catch (error) {
      console.error('[BOOKING-MINE] Error:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to retrieve your bookings',
          statusCode: 500,
        },
      });
    }
  }
);

/**
 * GET /api/bookings/received
 * Retrieves all bookings received for listings owned by the authenticated owner.
 */
router.get(
  '/received',
  authenticateAccessToken,
  requireRoles('OWNER', 'ADMIN'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const ownerId = req.user!.id;

      const bookings = await prisma.booking.findMany({
        where: { ownerId },
        orderBy: { createdAt: 'desc' },
        include: {
          seeker: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          listing: {
            select: {
              id: true,
              propertyCode: true,
              title: true,
              price: true,
              listingType: true,
              propertyType: true,
              locality: true,
              city: true,
              availabilityStatus: true,
              images: {
                orderBy: { sortOrder: 'asc' },
                take: 1,
              },
            },
          },
        },
      });

      const formatted = bookings.map((b) => ({
        ...b,
        amount: Number(b.amount),
        listing: {
          ...b.listing,
          price: Number(b.listing.price),
        },
      }));

      res.status(200).json({
        success: true,
        data: {
          bookings: formatted,
          total: formatted.length,
        },
      });
    } catch (error) {
      console.error('[BOOKING-RECEIVED] Error:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to retrieve received bookings',
          statusCode: 500,
        },
      });
    }
  }
);

/**
 * GET /api/admin/bookings or GET /api/bookings/admin
 * Admin portal to oversee all bookings across the platform.
 */
router.get(
  '/admin',
  authenticateAccessToken,
  requireRoles('ADMIN'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const statusQuery = req.query.status as string | undefined;
      const searchQuery = (req.query.q as string | undefined)?.trim();
      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize as string) || 20));
      const skip = (page - 1) * pageSize;

      const where: Prisma.BookingWhereInput = {};

      if (statusQuery && Object.values(BookingStatus).includes(statusQuery as BookingStatus)) {
        where.status = statusQuery as BookingStatus;
      }

      if (searchQuery) {
        where.OR = [
          { bookingCode: { contains: searchQuery, mode: 'insensitive' } },
          { listing: { title: { contains: searchQuery, mode: 'insensitive' } } },
          { seeker: { name: { contains: searchQuery, mode: 'insensitive' } } },
          { seeker: { email: { contains: searchQuery, mode: 'insensitive' } } },
        ];
      }

      const [bookings, total] = await Promise.all([
        prisma.booking.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
          include: {
            seeker: {
              select: { id: true, name: true, email: true, phone: true },
            },
            owner: {
              select: { id: true, name: true, email: true, phone: true },
            },
            listing: {
              select: {
                id: true,
                propertyCode: true,
                title: true,
                price: true,
                listingType: true,
                city: true,
                locality: true,
                availabilityStatus: true,
              },
            },
          },
        }),
        prisma.booking.count({ where }),
      ]);

      const formatted = bookings.map((b) => ({
        ...b,
        amount: Number(b.amount),
        listing: {
          ...b.listing,
          price: Number(b.listing.price),
        },
      }));

      res.status(200).json({
        success: true,
        data: {
          bookings: formatted,
          pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.ceil(total / pageSize),
          },
        },
      });
    } catch (error) {
      console.error('[BOOKING-ADMIN] Error:', error);
      res.status(500).json({
        success: false,
        error: {
          message: 'Failed to retrieve administrative bookings',
          statusCode: 500,
        },
      });
    }
  }
);

/**
 * PATCH /api/bookings/:id/confirm
 * Owner confirms a pending booking.
 */
router.patch(
  '/:id/confirm',
  authenticateAccessToken,
  requireRoles('OWNER', 'ADMIN'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const isAdmin = req.user!.role === 'ADMIN';

      const booking = await prisma.booking.findUnique({
        where: { id },
        include: {
          listing: { select: { title: true } },
          seeker: { select: { name: true, email: true } },
          owner: { select: { name: true, email: true } },
        },
      });

      if (!booking) {
        res.status(404).json({
          success: false,
          error: { message: 'Booking not found', statusCode: 404 },
        });
        return;
      }

      if (!isAdmin && booking.ownerId !== userId) {
        res.status(403).json({
          success: false,
          error: { message: 'You are not authorized to confirm this booking', statusCode: 403 },
        });
        return;
      }

      if (booking.status !== BookingStatus.PENDING_OWNER) {
        res.status(400).json({
          success: false,
          error: { message: `Cannot confirm booking in status ${booking.status}`, statusCode: 400 },
        });
        return;
      }

      const updated = await prisma.$transaction(async (tx) => {
        const b = await tx.booking.update({
          where: { id },
          data: { status: BookingStatus.CONFIRMED },
        });

        await auditService.log(
          {
            actorId: userId,
            action: 'BOOKING_CONFIRMED',
            entityType: 'BOOKING',
            entityId: id,
            metadata: { bookingCode: booking.bookingCode, previousStatus: booking.status },
          },
          tx
        );

        return b;
      });

      // Send confirmation notification
      mailService
        .notifyBookingConfirmed({
          bookingCode: booking.bookingCode,
          listingTitle: booking.listing.title,
          seekerName: booking.seeker.name,
          seekerEmail: booking.seeker.email,
          ownerName: booking.owner.name,
          ownerEmail: booking.owner.email,
        })
        .catch((err) => console.error('[MAIL-SERVICE] Confirmation email error:', err));

      res.status(200).json({
        success: true,
        message: 'Booking confirmed successfully',
        data: {
          booking: {
            ...updated,
            amount: Number(updated.amount),
          },
        },
      });
    } catch (error) {
      console.error('[BOOKING-CONFIRM] Error:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to confirm booking', statusCode: 500 },
      });
    }
  }
);

/**
 * PATCH /api/bookings/:id/reject
 * Owner rejects a pending booking, releasing property back to AVAILABLE.
 */
router.patch(
  '/:id/reject',
  authenticateAccessToken,
  requireRoles('OWNER', 'ADMIN'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const isAdmin = req.user!.role === 'ADMIN';

      const parseResult = rejectBookingSchema.safeParse(req.body);
      if (!parseResult.success) {
        res.status(400).json({
          success: false,
          error: {
            message: parseResult.error.errors[0]?.message || 'Invalid reject payload',
            statusCode: 400,
          },
        });
        return;
      }

      const { reason } = parseResult.data;

      const booking = await prisma.booking.findUnique({
        where: { id },
        include: {
          listing: { select: { title: true } },
          seeker: { select: { name: true, email: true } },
          owner: { select: { name: true } },
        },
      });

      if (!booking) {
        res.status(404).json({
          success: false,
          error: { message: 'Booking not found', statusCode: 404 },
        });
        return;
      }

      if (!isAdmin && booking.ownerId !== userId) {
        res.status(403).json({
          success: false,
          error: { message: 'You are not authorized to reject this booking', statusCode: 403 },
        });
        return;
      }

      if (booking.status !== BookingStatus.PENDING_OWNER) {
        res.status(400).json({
          success: false,
          error: { message: `Cannot reject booking in status ${booking.status}`, statusCode: 400 },
        });
        return;
      }

      const updated = await prisma.$transaction(async (tx) => {
        // 1. Update Booking status to REJECTED and refund token
        const b = await tx.booking.update({
          where: { id },
          data: {
            status: BookingStatus.REJECTED,
            cancelReason: reason || 'Rejected by owner',
            paymentStatus: 'REFUNDED',
          },
        });

        // 2. Release Listing back to AVAILABLE
        await tx.listing.update({
          where: { id: booking.listingId },
          data: {
            availabilityStatus: AvailabilityStatus.AVAILABLE,
            bookedAt: null,
          },
        });

        // 3. Write Audit Log
        await auditService.log(
          {
            actorId: userId,
            action: 'BOOKING_REJECTED',
            entityType: 'BOOKING',
            entityId: id,
            metadata: { bookingCode: booking.bookingCode, reason },
          },
          tx
        );

        return b;
      });

      mailService
        .notifyBookingRejected({
          bookingCode: booking.bookingCode,
          listingTitle: booking.listing.title,
          seekerName: booking.seeker.name,
          seekerEmail: booking.seeker.email,
          ownerName: booking.owner.name,
          reason,
        })
        .catch((err) => console.error('[MAIL-SERVICE] Rejection email error:', err));

      res.status(200).json({
        success: true,
        message: 'Booking rejected and property released back to AVAILABLE',
        data: {
          booking: {
            ...updated,
            amount: Number(updated.amount),
          },
        },
      });
    } catch (error) {
      console.error('[BOOKING-REJECT] Error:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to reject booking', statusCode: 500 },
      });
    }
  }
);

/**
 * PATCH /api/bookings/:id/cancel
 * Seeker or Admin cancels an active booking (PENDING_OWNER or CONFIRMED).
 * Releases property back to AVAILABLE.
 */
router.patch(
  '/:id/cancel',
  authenticateAccessToken,
  async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const userRole = req.user!.role;

      const parseResult = cancelBookingSchema.safeParse(req.body);
      if (!parseResult.success) {
        res.status(400).json({
          success: false,
          error: {
            message: parseResult.error.errors[0]?.message || 'Cancellation reason is required',
            statusCode: 400,
          },
        });
        return;
      }

      const { reason } = parseResult.data;

      const booking = await prisma.booking.findUnique({
        where: { id },
        include: {
          listing: { select: { title: true } },
          seeker: { select: { name: true, email: true } },
          owner: { select: { name: true, email: true } },
        },
      });

      if (!booking) {
        res.status(404).json({
          success: false,
          error: { message: 'Booking not found', statusCode: 404 },
        });
        return;
      }

      // Authorization: only the seeker who created it or an ADMIN can cancel
      if (booking.seekerId !== userId && userRole !== 'ADMIN') {
        res.status(403).json({
          success: false,
          error: { message: 'You are not authorized to cancel this booking', statusCode: 403 },
        });
        return;
      }

      // Can only cancel active bookings
      if (
        booking.status !== BookingStatus.PENDING_OWNER &&
        booking.status !== BookingStatus.CONFIRMED
      ) {
        res.status(400).json({
          success: false,
          error: {
            message: `Cannot cancel booking with current status "${booking.status}"`,
            statusCode: 400,
          },
        });
        return;
      }

      const updated = await prisma.$transaction(async (tx) => {
        // 1. Mark booking CANCELLED and refund mock payment
        const b = await tx.booking.update({
          where: { id },
          data: {
            status: BookingStatus.CANCELLED,
            cancelReason: reason,
            paymentStatus: 'REFUNDED',
          },
        });

        // 2. Release property back to AVAILABLE
        await tx.listing.update({
          where: { id: booking.listingId },
          data: {
            availabilityStatus: AvailabilityStatus.AVAILABLE,
            bookedAt: null,
          },
        });

        // 3. Write Audit Log
        await auditService.log(
          {
            actorId: userId,
            action: 'BOOKING_CANCELLED',
            entityType: 'BOOKING',
            entityId: id,
            metadata: {
              bookingCode: booking.bookingCode,
              cancelledByRole: userRole,
              reason,
            },
          },
          tx
        );

        return b;
      });

      mailService
        .notifyBookingCancelled({
          bookingCode: booking.bookingCode,
          listingTitle: booking.listing.title,
          seekerName: booking.seeker.name,
          seekerEmail: booking.seeker.email,
          ownerName: booking.owner.name,
          ownerEmail: booking.owner.email,
          cancelledBy: userRole === 'ADMIN' ? 'Platform Administrator' : booking.seeker.name,
          reason,
        })
        .catch((err) => console.error('[MAIL-SERVICE] Cancellation email error:', err));

      res.status(200).json({
        success: true,
        message: 'Booking cancelled successfully and property is now AVAILABLE',
        data: {
          booking: {
            ...updated,
            amount: Number(updated.amount),
          },
        },
      });
    } catch (error) {
      console.error('[BOOKING-CANCEL] Error:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to cancel booking', statusCode: 500 },
      });
    }
  }
);

/**
 * PATCH /api/bookings/:id/complete
 * Owner marks confirmed booking as COMPLETED after deal closure / lease signing.
 * Sets property availability to SOLD_OR_RENTED.
 */
router.patch(
  '/:id/complete',
  authenticateAccessToken,
  requireRoles('OWNER', 'ADMIN'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params.id as string;
      const userId = req.user!.id;
      const isAdmin = req.user!.role === 'ADMIN';

      const booking = await prisma.booking.findUnique({
        where: { id },
        include: {
          listing: { select: { title: true } },
          seeker: { select: { name: true, email: true } },
          owner: { select: { name: true, email: true } },
        },
      });

      if (!booking) {
        res.status(404).json({
          success: false,
          error: { message: 'Booking not found', statusCode: 404 },
        });
        return;
      }

      if (!isAdmin && booking.ownerId !== userId) {
        res.status(403).json({
          success: false,
          error: { message: 'You are not authorized to complete this booking', statusCode: 403 },
        });
        return;
      }

      if (booking.status !== BookingStatus.CONFIRMED) {
        res.status(400).json({
          success: false,
          error: {
            message: 'Only confirmed bookings can be marked as completed',
            statusCode: 400,
          },
        });
        return;
      }

      const updated = await prisma.$transaction(async (tx) => {
        // 1. Mark booking COMPLETED
        const b = await tx.booking.update({
          where: { id },
          data: { status: BookingStatus.COMPLETED },
        });

        // 2. Mark listing as SOLD_OR_RENTED
        await tx.listing.update({
          where: { id: booking.listingId },
          data: {
            availabilityStatus: AvailabilityStatus.SOLD_OR_RENTED,
            status: ListingStatus.SOLD_OR_RENTED,
          },
        });

        // 3. Write Audit Log
        await auditService.log(
          {
            actorId: userId,
            action: 'BOOKING_COMPLETED',
            entityType: 'BOOKING',
            entityId: id,
            metadata: { bookingCode: booking.bookingCode },
          },
          tx
        );

        return b;
      });

      mailService
        .notifyBookingCompleted({
          bookingCode: booking.bookingCode,
          listingTitle: booking.listing.title,
          seekerName: booking.seeker.name,
          seekerEmail: booking.seeker.email,
          ownerName: booking.owner.name,
          ownerEmail: booking.owner.email,
        })
        .catch((err) => console.error('[MAIL-SERVICE] Completion email error:', err));

      res.status(200).json({
        success: true,
        message: 'Booking marked as COMPLETED and property recorded as SOLD_OR_RENTED',
        data: {
          booking: {
            ...updated,
            amount: Number(updated.amount),
          },
        },
      });
    } catch (error) {
      console.error('[BOOKING-COMPLETE] Error:', error);
      res.status(500).json({
        success: false,
        error: { message: 'Failed to complete booking', statusCode: 500 },
      });
    }
  }
);

export default router;
