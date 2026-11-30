import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { env } from '../config/env.config';
import { registerSchema, loginSchema } from '../validations/auth.validation';
import {
  generateAccessToken,
  generateOpaqueRefreshToken,
  hashRefreshToken,
} from '../utils/token.utils';
import { REFRESH_COOKIE_NAME, setRefreshCookie, clearRefreshCookie } from '../utils/cookie.utils';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// Strict rate limiter for authentication attempts (registration & login)
const authLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many authentication attempts. Please try again after 15 minutes.',
      statusCode: 429,
    },
  },
});

/**
 * POST /api/auth/register
 * Public registration for SEEKER or OWNER accounts.
 */
router.post('/register', authLimiter, async (req: Request, res: Response): Promise<void> => {
  const parseResult = registerSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      error: {
        message: parseResult.error.errors[0]?.message || 'Invalid registration data',
        statusCode: 400,
        details: parseResult.error.flatten().fieldErrors,
      },
    });
    return;
  }

  const { name, email, password, role, phone } = parseResult.data;

  // Prevent registration of privileged ADMIN role
  if ((role as string) === 'ADMIN') {
    res.status(403).json({
      success: false,
      error: {
        message: 'Public registration for Administrator accounts is not permitted',
        statusCode: 403,
      },
    });
    return;
  }

  // Check for duplicate email
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    res.status(409).json({
      success: false,
      error: {
        message: 'An account with this email address already exists',
        statusCode: 409,
      },
    });
    return;
  }

  // Hash password with bcrypt
  const passwordHash = await bcrypt.hash(password, 10);

  // Create user record
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: role as Role,
      phone: phone || null,
      isBlocked: false,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isBlocked: true,
      phone: true,
      createdAt: true,
    },
  });

  // Issue refresh session with cryptographically random opaque token
  const refreshToken = generateOpaqueRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await prisma.refreshSession.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
    },
  });

  // Set HttpOnly refresh cookie
  setRefreshCookie(res, refreshToken);

  // Issue short-lived access token
  const accessToken = generateAccessToken({
    userId: user.id,
    role: user.role,
    email: user.email,
  });

  res.status(201).json({
    success: true,
    data: {
      user,
      accessToken,
    },
    message: 'Registration successful',
  });
});

/**
 * POST /api/auth/login
 * Authenticate existing user with email and password.
 */
router.post('/login', authLimiter, async (req: Request, res: Response): Promise<void> => {
  const parseResult = loginSchema.safeParse(req.body);

  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      error: {
        message: parseResult.error.errors[0]?.message || 'Invalid credentials',
        statusCode: 400,
      },
    });
    return;
  }

  const { email, password } = parseResult.data;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    res.status(401).json({
      success: false,
      error: {
        message: 'Invalid email or password',
        statusCode: 401,
      },
    });
    return;
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    res.status(401).json({
      success: false,
      error: {
        message: 'Invalid email or password',
        statusCode: 401,
      },
    });
    return;
  }

  if (user.isBlocked) {
    res.status(403).json({
      success: false,
      error: {
        message: 'Your account has been suspended. Please contact administration.',
        statusCode: 403,
      },
    });
    return;
  }

  // Create new refresh session
  const refreshToken = generateOpaqueRefreshToken();
  const tokenHash = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await prisma.refreshSession.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
    },
  });

  // Set HttpOnly refresh cookie
  setRefreshCookie(res, refreshToken);

  // Issue access token
  const accessToken = generateAccessToken({
    userId: user.id,
    role: user.role,
    email: user.email,
  });

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isBlocked: user.isBlocked,
        phone: user.phone,
        createdAt: user.createdAt,
      },
      accessToken,
    },
    message: 'Login successful',
  });
});

/**
 * POST /api/auth/refresh
 * Refresh access token using secure refresh-token rotation and reuse detection.
 */
router.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (!refreshToken) {
    res.status(401).json({
      success: false,
      error: {
        message: 'Refresh token cookie is missing',
        statusCode: 401,
      },
    });
    return;
  }

  const tokenHash = hashRefreshToken(refreshToken);

  const session = await prisma.refreshSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) {
    clearRefreshCookie(res);
    res.status(401).json({
      success: false,
      error: {
        message: 'Invalid refresh token session',
        statusCode: 401,
      },
    });
    return;
  }

  // Reuse Detection: If token is already revoked, an adversary may have intercepted it!
  // Safely revoke all active sessions for this user family.
  if (session.isRevoked) {
    await prisma.refreshSession.updateMany({
      where: { userId: session.userId },
      data: { isRevoked: true },
    });
    clearRefreshCookie(res);
    res.status(401).json({
      success: false,
      error: {
        message:
          'Security warning: Attempted reuse of an already rotated refresh token. All active sessions have been invalidated.',
        statusCode: 401,
      },
    });
    return;
  }

  // Check expiry
  if (session.expiresAt < new Date()) {
    clearRefreshCookie(res);
    res.status(401).json({
      success: false,
      error: {
        message: 'Refresh token has expired. Please log in again.',
        statusCode: 401,
      },
    });
    return;
  }

  // Check if user is blocked
  if (session.user.isBlocked) {
    clearRefreshCookie(res);
    res.status(403).json({
      success: false,
      error: {
        message: 'Your account has been suspended. Please contact administration.',
        statusCode: 403,
      },
    });
    return;
  }

  // Rotate Refresh Token
  const newRefreshToken = generateOpaqueRefreshToken();
  const newTokenHash = hashRefreshToken(newRefreshToken);
  const newExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  // In an atomic transaction, invalidate old token and create new rotated token
  await prisma.$transaction([
    prisma.refreshSession.update({
      where: { id: session.id },
      data: {
        isRevoked: true,
        replacedByTokenHash: newTokenHash,
      },
    }),
    prisma.refreshSession.create({
      data: {
        tokenHash: newTokenHash,
        userId: session.user.id,
        expiresAt: newExpiresAt,
      },
    }),
  ]);

  // Set new rotated refresh cookie
  setRefreshCookie(res, newRefreshToken);

  // Issue new access token
  const newAccessToken = generateAccessToken({
    userId: session.user.id,
    role: session.user.role,
    email: session.user.email,
  });

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
        isBlocked: session.user.isBlocked,
        phone: session.user.phone,
        createdAt: session.user.createdAt,
      },
      accessToken: newAccessToken,
    },
  });
});

/**
 * POST /api/auth/logout
 * Revoke the current refresh session and clear cookie.
 */
router.post('/logout', async (req: Request, res: Response): Promise<void> => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (refreshToken) {
    const tokenHash = hashRefreshToken(refreshToken);
    await prisma.refreshSession.updateMany({
      where: { tokenHash },
      data: { isRevoked: true },
    });
  }

  clearRefreshCookie(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * GET /api/auth/me
 * Retrieve the current authenticated user's safe profile.
 */
router.get('/me', requireAuth, (req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

export default router;
