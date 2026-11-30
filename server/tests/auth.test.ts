import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../src/app';
import { prisma } from '../src/lib/prisma';
import {
  generateAccessToken,
  generateOpaqueRefreshToken,
  hashRefreshToken,
} from '../src/utils/token.utils';
import { Role } from '@prisma/client';

describe('EstatePulse Authentication & Authorization Test Suite', () => {
  describe('1. Registration (/api/auth/register)', () => {
    it('should reject registration with ADMIN role (400/403)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Fake Admin',
        email: 'admin_attempt@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
    });

    it('should reject invalid password formats (missing number or too short)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Seeker One',
        email: 'seeker_bad_pw@example.com',
        password: 'short',
        role: 'SEEKER',
      });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
    });

    it('should reject duplicate email addresses', async () => {
      // Mock findUnique to simulate existing email
      const originalFindUnique = prisma.user.findUnique;
      // @ts-expect-error Mocking for test
      prisma.user.findUnique = async () => ({
        id: 'existing-id',
        email: 'duplicate@example.com',
      });

      try {
        const res = await request(app).post('/api/auth/register').send({
          name: 'Duplicate User',
          email: 'duplicate@example.com',
          password: 'StrongPassword123!',
          role: 'SEEKER',
        });

        assert.strictEqual(res.status, 409);
        assert.strictEqual(res.body.success, false);
        assert.match(res.body.error.message, /already exists/i);
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });

    it('should never expose passwordHash in successful registration response', async () => {
      const originalFindUnique = prisma.user.findUnique;
      const originalCreateUser = prisma.user.create;
      const originalCreateSession = prisma.refreshSession.create;

      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => null;
      // @ts-expect-error Mocking
      prisma.user.create = async () => ({
        id: 'new-user-123',
        name: 'New Seeker',
        email: 'newseeker@example.com',
        role: Role.SEEKER,
        isBlocked: false,
        phone: null,
        createdAt: new Date(),
      });
      // @ts-expect-error Mocking
      prisma.refreshSession.create = async () => ({
        id: 'session-123',
      });

      try {
        const res = await request(app).post('/api/auth/register').send({
          name: 'New Seeker',
          email: 'newseeker@example.com',
          password: 'StrongPassword123!',
          role: 'SEEKER',
        });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.user.passwordHash, undefined);
        assert.ok(res.body.data.accessToken);
      } finally {
        prisma.user.findUnique = originalFindUnique;
        prisma.user.create = originalCreateUser;
        prisma.refreshSession.create = originalCreateSession;
      }
    });
  });

  describe('2. Login (/api/auth/login)', () => {
    it('should reject empty or malformed login requests (400)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'notanemail', password: '' });

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
    });

    it('should reject invalid passwords with 401', async () => {
      const originalFindUnique = prisma.user.findUnique;
      const hashed = await bcrypt.hash('CorrectPassword123!', 10);

      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'user-1',
        email: 'user1@example.com',
        passwordHash: hashed,
        isBlocked: false,
      });

      try {
        const res = await request(app)
          .post('/api/auth/login')
          .send({ email: 'user1@example.com', password: 'WrongPassword!' });

        assert.strictEqual(res.status, 401);
        assert.strictEqual(res.body.success, false);
        assert.match(res.body.error.message, /invalid email or password/i);
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });

    it('should reject blocked users (403)', async () => {
      const originalFindUnique = prisma.user.findUnique;
      const hashed = await bcrypt.hash('CorrectPassword123!', 10);

      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'user-blocked',
        email: 'blocked@example.com',
        passwordHash: hashed,
        isBlocked: true,
      });

      try {
        const res = await request(app)
          .post('/api/auth/login')
          .send({ email: 'blocked@example.com', password: 'CorrectPassword123!' });

        assert.strictEqual(res.status, 403);
        assert.strictEqual(res.body.success, false);
        assert.match(res.body.error.message, /suspended/i);
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });

    it('should succeed on valid login and return HttpOnly refresh cookie and accessToken', async () => {
      const originalFindUnique = prisma.user.findUnique;
      const originalCreateSession = prisma.refreshSession.create;
      const hashed = await bcrypt.hash('CorrectPassword123!', 10);

      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'user-valid',
        name: 'Valid User',
        email: 'valid@example.com',
        role: Role.SEEKER,
        passwordHash: hashed,
        isBlocked: false,
        createdAt: new Date(),
      });
      // @ts-expect-error Mocking
      prisma.refreshSession.create = async () => ({ id: 'sess-1' });

      try {
        const res = await request(app)
          .post('/api/auth/login')
          .send({ email: 'valid@example.com', password: 'CorrectPassword123!' });

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.accessToken);
        assert.strictEqual(res.body.data.user.passwordHash, undefined);

        const rawCookies = res.headers['set-cookie'];
        const cookies = Array.isArray(rawCookies) ? rawCookies : [rawCookies].filter(Boolean);
        assert.ok(cookies.some((c: string) => c.includes('estatepulse_refresh_token')));
      } finally {
        prisma.user.findUnique = originalFindUnique;
        prisma.refreshSession.create = originalCreateSession;
      }
    });
  });

  describe('3. Token Generation & Verification Utilities', () => {
    it('should correctly generate and verify valid JWT access tokens', () => {
      const token = generateAccessToken({
        userId: 'test-user-id',
        role: Role.SEEKER,
        email: 'test@example.com',
      });

      assert.ok(token);
      assert.strictEqual(typeof token, 'string');
    });

    it('should generate cryptographically random opaque refresh tokens and valid SHA-256 hashes', () => {
      const token = generateOpaqueRefreshToken();
      const hash = hashRefreshToken(token);

      assert.strictEqual(token.length, 80); // 40 bytes = 80 hex characters
      assert.strictEqual(hash.length, 64); // SHA-256 = 64 hex characters
      assert.strictEqual(hash, hashRefreshToken(token)); // Deterministic hashing
    });
  });

  describe('4. Protected Endpoint Authentication (/api/auth/me)', () => {
    it('should return 401 when no Authorization header is provided', async () => {
      const res = await request(app).get('/api/auth/me');

      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.success, false);
      assert.match(res.body.error.message, /missing or malformed/i);
    });

    it('should return 401 when an invalid token is provided', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.payload');

      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.success, false);
      assert.match(res.body.error.message, /invalid or expired/i);
    });

    it('should succeed with valid Bearer access token', async () => {
      const originalFindUnique = prisma.user.findUnique;
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'user-profile-id',
        name: 'Profile Seeker',
        email: 'profile@example.com',
        role: Role.SEEKER,
        isBlocked: false,
      });

      const token = generateAccessToken({
        userId: 'user-profile-id',
        role: Role.SEEKER,
        email: 'profile@example.com',
      });

      try {
        const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.user.email, 'profile@example.com');
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });
  });

  describe('5. RBAC Middleware Tests (/api/test/*)', () => {
    it('should deny unauthenticated requests to owner endpoints (401)', async () => {
      const res = await request(app).get('/api/test/owner-only');
      assert.strictEqual(res.status, 401);
    });

    it('should deny unauthenticated requests to admin endpoints (401)', async () => {
      const res = await request(app).get('/api/test/admin-only');
      assert.strictEqual(res.status, 401);
    });

    it('should return 403 when a SEEKER accesses an OWNER-only endpoint', async () => {
      const originalFindUnique = prisma.user.findUnique;
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'seeker-1',
        name: 'Seeker One',
        email: 'seeker@example.com',
        role: Role.SEEKER,
        isBlocked: false,
      });

      const seekerToken = generateAccessToken({
        userId: 'seeker-1',
        role: Role.SEEKER,
        email: 'seeker@example.com',
      });

      try {
        const res = await request(app)
          .get('/api/test/owner-only')
          .set('Authorization', `Bearer ${seekerToken}`);

        assert.strictEqual(res.status, 403);
        assert.strictEqual(res.body.success, false);
        assert.match(res.body.error.message, /insufficient permissions/i);
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });

    it('should return 403 when a SEEKER accesses an ADMIN-only endpoint', async () => {
      const originalFindUnique = prisma.user.findUnique;
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'seeker-1',
        name: 'Seeker One',
        email: 'seeker@example.com',
        role: Role.SEEKER,
        isBlocked: false,
      });

      const seekerToken = generateAccessToken({
        userId: 'seeker-1',
        role: Role.SEEKER,
        email: 'seeker@example.com',
      });

      try {
        const res = await request(app)
          .get('/api/test/admin-only')
          .set('Authorization', `Bearer ${seekerToken}`);

        assert.strictEqual(res.status, 403);
        assert.strictEqual(res.body.success, false);
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });

    it('should return 403 when an OWNER accesses an ADMIN-only endpoint', async () => {
      const originalFindUnique = prisma.user.findUnique;
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'owner-1',
        name: 'Owner One',
        email: 'owner@example.com',
        role: Role.OWNER,
        isBlocked: false,
      });

      const ownerToken = generateAccessToken({
        userId: 'owner-1',
        role: Role.OWNER,
        email: 'owner@example.com',
      });

      try {
        const res = await request(app)
          .get('/api/test/admin-only')
          .set('Authorization', `Bearer ${ownerToken}`);

        assert.strictEqual(res.status, 403);
        assert.strictEqual(res.body.success, false);
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });

    it('should enforce resource ownership on mutation endpoints (403 when not owner)', async () => {
      const originalFindUnique = prisma.user.findUnique;
      // User is 'user-owner-2', but listing is owned by 'user-owner-1'
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'user-owner-2',
        name: 'Other Owner',
        email: 'otherowner@example.com',
        role: Role.OWNER,
        isBlocked: false,
      });

      const otherOwnerToken = generateAccessToken({
        userId: 'user-owner-2',
        role: Role.OWNER,
        email: 'otherowner@example.com',
      });

      try {
        const res = await request(app)
          .put('/api/test/listings/listing-owner-1')
          .set('Authorization', `Bearer ${otherOwnerToken}`);

        assert.strictEqual(res.status, 403);
        assert.strictEqual(res.body.success, false);
        assert.match(res.body.error.message, /do not have permission/i);
      } finally {
        prisma.user.findUnique = originalFindUnique;
      }
    });
  });

  describe('6. Logout (/api/auth/logout)', () => {
    it('should clear the refresh cookie on logout even if no session was active', async () => {
      const res = await request(app).post('/api/auth/logout');

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.match(res.body.message, /logged out successfully/i);

      const rawCookies = res.headers['set-cookie'];
      const cookies = Array.isArray(rawCookies) ? rawCookies : [rawCookies].filter(Boolean);
      assert.ok(cookies.length > 0);
      assert.ok(cookies.some((c: string) => c.includes('estatepulse_refresh_token')));
    });
  });
});
