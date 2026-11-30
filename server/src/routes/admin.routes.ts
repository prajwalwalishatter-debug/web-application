import { Router, Request, Response } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { Role, BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

const router = Router();

/**
 * GET /api/admin/bookings
 * Administrator endpoint to view all property bookings with search, status filter, and pagination.
 */
router.get(
  '/bookings',
  requireAuth,
  requireRole(Role.ADMIN),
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
      console.error('[ADMIN-BOOKINGS] Error:', error);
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
 * GET /api/admin/system
 * Administrator-only system health, database readiness, and operational metrics.
 */
router.get(
  '/system',
  requireAuth,
  requireRole(Role.ADMIN),
  async (_req: Request, res: Response): Promise<void> => {
    let dbStatus = 'connected';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'disconnected';
    }

    res.status(200).json({
      success: true,
      data: {
        status: dbStatus === 'connected' ? 'healthy' : 'degraded',
        database: dbStatus,
        uptimeSeconds: Math.floor(process.uptime()),
        memoryUsage: process.memoryUsage(),
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString(),
      },
    });
  }
);

export default router;
