import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

// Standard API health endpoint (preserved for client compatibility)
router.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'API is healthy',
    timestamp: new Date().toISOString(),
  });
});

// Dedicated Database readiness check endpoint
router.get('/health/db', async (_req: Request, res: Response) => {
  try {
    // Perform a lightweight query to verify active PostgreSQL connectivity
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({
      success: true,
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Database connection error',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
