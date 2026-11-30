import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env.config';

export interface AccessTokenPayload {
  userId: string;
  role: Role;
  email: string;
}

/**
 * Generate a short-lived signed JWT access token (15 minutes).
 */
export function generateAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

/**
 * Verify a JWT access token and extract the payload.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ['HS256'],
  }) as AccessTokenPayload;
}

/**
 * Generate a cryptographically random, opaque refresh token (40 bytes hex string).
 */
export function generateOpaqueRefreshToken(): string {
  return crypto.randomBytes(40).toString('hex');
}

/**
 * Compute SHA-256 hash of a refresh token to safely store in the database.
 */
export function hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
