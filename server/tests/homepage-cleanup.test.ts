import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import app from '../src/app';
import { prisma } from '../src/lib/prisma';
import { generateAccessToken } from '../src/utils/token.utils';
import { Role } from '@prisma/client';

describe('7. EstatePulse Home Page Cleanup & Admin System Diagnostics', () => {
  const adminUser = {
    id: 'admin-user-1',
    name: 'Platform Admin',
    email: 'admin@estatepulse.com',
    role: Role.ADMIN,
    isBlocked: false,
    phone: '+91 98765 99999',
  };

  const ownerUser = {
    id: 'owner-user-1',
    name: 'Rajesh Sharma',
    email: 'rajesh@example.com',
    role: Role.OWNER,
    isBlocked: false,
    phone: '+91 98765 11111',
  };

  const seekerUser = {
    id: 'seeker-user-1',
    name: 'Amit Kumar',
    email: 'amit@example.com',
    role: Role.SEEKER,
    isBlocked: false,
    phone: '+91 98765 22222',
  };

  const adminToken = generateAccessToken({
    userId: adminUser.id,
    role: adminUser.role,
    email: adminUser.email,
  });

  const ownerToken = generateAccessToken({
    userId: ownerUser.id,
    role: ownerUser.role,
    email: ownerUser.email,
  });

  const seekerToken = generateAccessToken({
    userId: seekerUser.id,
    role: seekerUser.role,
    email: seekerUser.email,
  });

  let origFindUniqueUser: typeof prisma.user.findUnique;
  let origQueryRaw: typeof prisma.$queryRaw;

  beforeEach(() => {
    origFindUniqueUser = prisma.user.findUnique;
    origQueryRaw = prisma.$queryRaw;

    // @ts-expect-error Mocking prisma.user.findUnique
    prisma.user.findUnique = async ({ where }: { where: { id?: string; email?: string } }) => {
      if (where.id === adminUser.id || where.email === adminUser.email) return adminUser;
      if (where.id === ownerUser.id || where.email === ownerUser.email) return ownerUser;
      if (where.id === seekerUser.id || where.email === seekerUser.email) return seekerUser;
      return null;
    };
  });

  afterEach(() => {
    prisma.user.findUnique = origFindUniqueUser;
    prisma.$queryRaw = origQueryRaw;
  });

  // =========================================================================
  // 1. Backend Health Probes Regression Checks
  // =========================================================================
  describe('1. Health Check Endpoint Regression', () => {
    it('GET /api/health continues to return HTTP 200 with ISO-8601 timestamp', async () => {
      const res = await request(app).get('/api/health');

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.message, 'API is healthy');
      assert.ok(res.body.timestamp, 'Must include timestamp');
      assert.ok(!isNaN(Date.parse(res.body.timestamp)), 'Timestamp must be valid ISO-8601');
    });

    it('GET /api/health/db returns HTTP 200 when database responds', async () => {
      // @ts-expect-error Mocking prisma.$queryRaw
      prisma.$queryRaw = async () => [{ '?column?': 1 }];

      const res = await request(app).get('/api/health/db');

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.database, 'connected');
    });
  });

  // =========================================================================
  // 2. Admin System Diagnostics Endpoint Authorization
  // =========================================================================
  describe('2. Admin System Endpoint Authorization (GET /api/admin/system)', () => {
    it('blocks unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/admin/system');
      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.success, false);
    });

    it('blocks SEEKER users with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/admin/system')
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.body.success, false);
      assert.ok(
        res.body.error.message.includes('Forbidden') ||
          res.body.error.message.includes('permission')
      );
    });

    it('blocks OWNER users with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/admin/system')
        .set('Authorization', `Bearer ${ownerToken}`);

      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.body.success, false);
      assert.ok(
        res.body.error.message.includes('Forbidden') ||
          res.body.error.message.includes('permission')
      );
    });

    it('allows authenticated ADMIN to retrieve system diagnostics', async () => {
      // @ts-expect-error Mocking prisma.$queryRaw
      prisma.$queryRaw = async () => [{ '?column?': 1 }];

      const res = await request(app)
        .get('/api/admin/system')
        .set('Authorization', `Bearer ${adminToken}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.status, 'healthy');
      assert.strictEqual(res.body.data.database, 'connected');
      assert.ok(typeof res.body.data.uptimeSeconds === 'number');
      assert.ok(res.body.data.memoryUsage);
      assert.ok(res.body.data.nodeVersion);
    });
  });

  // =========================================================================
  // 3. Home Page Code & Copy Integrity
  // =========================================================================
  describe('3. Public Home Page Cleanup & Architecture', () => {
    const homePagePath = path.resolve(__dirname, '../../client/src/pages/HomePage.tsx');
    const homePageCode = fs.readFileSync(homePagePath, 'utf-8');

    it('no longer renders ApiHealthStatus component on the public home page', () => {
      assert.ok(
        !homePageCode.includes('<ApiHealthStatus'),
        'Public home page MUST NOT render <ApiHealthStatus />'
      );
      assert.ok(
        !homePageCode.includes("from '../components/ApiHealthStatus'"),
        'Public home page MUST NOT import ApiHealthStatus'
      );
    });

    it('removes unsupported "view neighborhood boundaries" claim and incorporates accurate map search wording', () => {
      assert.ok(
        !homePageCode.includes('view neighborhood boundaries'),
        'Public home page MUST NOT claim neighborhood boundaries'
      );
      assert.ok(
        homePageCode.includes('Explore properties by location with interactive map search.'),
        'Public home page MUST contain accurate wording: "Explore properties by location with interactive map search."'
      );
    });

    it('includes Featured Properties section querying real listings API', () => {
      assert.ok(
        homePageCode.includes('Featured Properties'),
        'Must display Featured Properties heading'
      );
      assert.ok(
        homePageCode.includes('/listings?pageSize=6&sort=newest') ||
          homePageCode.includes('/listings?'),
        'Must query real listings API'
      );
      assert.ok(homePageCode.includes('<PropertyCard'), 'Must render real PropertyCard component');
      assert.ok(homePageCode.includes('<PropertyCardSkeleton'), 'Must render loading skeletons');
      assert.ok(
        homePageCode.includes('/search'),
        'Must include View all properties link navigating to /search'
      );
    });

    it('includes Browse by City section with correct URL encoding for Bengaluru, Hyderabad, and Pune', () => {
      assert.ok(homePageCode.includes('Browse by City'), 'Must display Browse by City heading');
      assert.ok(homePageCode.includes('Bengaluru'), 'Must include Bengaluru');
      assert.ok(homePageCode.includes('Hyderabad'), 'Must include Hyderabad');
      assert.ok(homePageCode.includes('Pune'), 'Must include Pune');
      assert.ok(
        homePageCode.includes('encodeURIComponent(city.name)'),
        'Must correctly URL encode city names'
      );
      assert.ok(
        homePageCode.includes('/search?q='),
        'Must link to /search?q= for city exploration'
      );
    });
  });

  // =========================================================================
  // 4. Admin Routing & Dashboard Integration
  // =========================================================================
  describe('4. Admin System Page & Route Protection', () => {
    it('App.tsx protects /admin/system strictly for ADMIN role', () => {
      const appPath = path.resolve(__dirname, '../../client/src/App.tsx');
      const appCode = fs.readFileSync(appPath, 'utf-8');

      assert.ok(appCode.includes('/admin/system'), 'Must register /admin/system route');
      assert.ok(appCode.includes("roles={['ADMIN']}"), 'Must restrict /admin/system to ADMIN role');
      assert.ok(appCode.includes('AdminSystemPage'), 'Must mount AdminSystemPage component');
    });

    it('AdminDashboardPage.tsx provides a System Health navigation card to /admin/system', () => {
      const adminDashPath = path.resolve(
        __dirname,
        '../../client/src/pages/AdminDashboardPage.tsx'
      );
      const adminDashCode = fs.readFileSync(adminDashPath, 'utf-8');

      assert.ok(
        adminDashCode.includes('/admin/system'),
        'Admin dashboard MUST link to /admin/system'
      );
      assert.ok(
        adminDashCode.includes('System Health'),
        'Admin dashboard MUST display System Health card'
      );
    });

    it('AdminSystemPage.tsx renders ApiHealthStatus and administrative diagnostics', () => {
      const adminSystemPath = path.resolve(__dirname, '../../client/src/pages/AdminSystemPage.tsx');
      assert.ok(fs.existsSync(adminSystemPath), 'AdminSystemPage.tsx must exist');
      const adminSystemCode = fs.readFileSync(adminSystemPath, 'utf-8');

      assert.ok(
        adminSystemCode.includes('<ApiHealthStatus />') ||
          adminSystemCode.includes('<ApiHealthStatus'),
        'AdminSystemPage MUST render ApiHealthStatus'
      );
      assert.ok(
        adminSystemCode.includes('/admin/system'),
        'AdminSystemPage MUST fetch from /admin/system'
      );
      assert.ok(
        adminSystemCode.includes('/admin/dashboard'),
        'AdminSystemPage MUST link back to admin dashboard'
      );
    });
  });
});
