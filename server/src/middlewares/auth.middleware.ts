import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { verifyAccessToken } from '../utils/token.utils';
import { prisma } from '../lib/prisma';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isBlocked: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Middleware: Enforces that the request contains a valid, unexpired Bearer access token
 * and attaches the active, unblocked user to req.user.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: {
        message: 'Authentication token is missing or malformed',
        statusCode: 401,
      },
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({
      success: false,
      error: {
        message: 'Authentication token is missing or malformed',
        statusCode: 401,
      },
    });
    return;
  }

  try {
    const payload = verifyAccessToken(token);

    // Verify current user status directly from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isBlocked: true,
      },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          message: 'User account no longer exists',
          statusCode: 401,
        },
      });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({
        success: false,
        error: {
          message: 'Your account has been suspended. Please contact support.',
          statusCode: 403,
        },
      });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({
      success: false,
      error: {
        message: 'Invalid or expired authentication token',
        statusCode: 401,
      },
    });
  }
}

/**
 * Middleware: Enforces role-based access control (RBAC).
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: {
          message: 'Access forbidden: Insufficient permissions for this resource',
          statusCode: 403,
        },
      });
      return;
    }

    next();
  };
}

/**
 * Reusable ownership check helper:
 * Verifies that the authenticated user either owns the resource or holds ADMIN privileges.
 */
export function requireOwnership(
  getResourceOwnerId: (req: Request) => Promise<string | null | undefined>
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          message: 'Authentication required',
          statusCode: 401,
        },
      });
      return;
    }

    // Admins bypass resource ownership checks
    if (req.user.role === Role.ADMIN) {
      next();
      return;
    }

    try {
      const ownerId = await getResourceOwnerId(req);

      if (!ownerId || ownerId !== req.user.id) {
        res.status(403).json({
          success: false,
          error: {
            message: 'Access forbidden: You do not have permission to modify this resource',
            statusCode: 403,
          },
        });
        return;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Middleware: Optional authentication.
 * If a valid Bearer token is provided, attaches the user to req.user.
 * If no token is provided, proceeds normally as an anonymous visitor.
 */
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isBlocked: true,
      },
    });

    if (user && !user.isBlocked) {
      req.user = user;
    }
  } catch {
    // Proceed without authenticating if token is invalid
  }

  next();
}

export const authenticateAccessToken = requireAuth;
export const requireRoles = requireRole;
