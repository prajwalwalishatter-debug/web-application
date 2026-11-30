import { Router, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole, requireOwnership } from '../middlewares/auth.middleware';

const router = Router();

/**
 * Test endpoint for OWNER or ADMIN authorization
 */
router.get(
  '/owner-only',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  (_req: Request, res: Response) => {
    res.status(200).json({ success: true, message: 'Owner action permitted' });
  }
);

/**
 * Test endpoint for strictly ADMIN authorization
 */
router.get('/admin-only', requireAuth, requireRole(Role.ADMIN), (_req: Request, res: Response) => {
  res.status(200).json({ success: true, message: 'Admin action permitted' });
});

/**
 * Test endpoint for listing resource ownership
 * Simulates listing 'listing-owner-1' owned by 'user-owner-1'
 */
router.put(
  '/listings/:id',
  requireAuth,
  requireRole(Role.OWNER, Role.ADMIN),
  requireOwnership(async (req: Request) => {
    if (req.params.id === 'listing-owner-1') {
      return 'user-owner-1';
    }
    return null;
  }),
  (_req: Request, res: Response) => {
    res.status(200).json({ success: true, message: 'Listing updated successfully' });
  }
);

export default router;
