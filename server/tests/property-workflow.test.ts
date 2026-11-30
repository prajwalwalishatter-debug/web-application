import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import app from '../src/app';
import { prisma } from '../src/lib/prisma';
import { imageStorage } from '../src/services/image-storage.service';
import { generateAccessToken } from '../src/utils/token.utils';
import { Role, ListingStatus, PropertyType, ListingType } from '@prisma/client';

describe('6. EstatePulse Property Details, Submission Wizard & My Listings Workflow', () => {
  // Test users
  const ownerUser1 = {
    id: 'owner-user-1',
    name: 'Rajesh Sharma',
    email: 'rajesh@example.com',
    role: Role.OWNER,
    isBlocked: false,
    phone: '+91 98765 11111',
  };

  const ownerUser2 = {
    id: 'owner-user-2',
    name: 'Priya Patel',
    email: 'priya@example.com',
    role: Role.OWNER,
    isBlocked: false,
    phone: '+91 98765 22222',
  };

  const seekerUser = {
    id: 'seeker-user-1',
    name: 'Amit Kumar',
    email: 'amit@example.com',
    role: Role.SEEKER,
    isBlocked: false,
    phone: '+91 98765 33333',
  };

  const adminUser = {
    id: 'admin-user-1',
    name: 'Platform Admin',
    email: 'admin@estatepulse.com',
    role: Role.ADMIN,
    isBlocked: false,
    phone: '+91 98765 99999',
  };

  const owner1Token = generateAccessToken({
    userId: ownerUser1.id,
    role: ownerUser1.role,
    email: ownerUser1.email,
  });

  const owner2Token = generateAccessToken({
    userId: ownerUser2.id,
    role: ownerUser2.role,
    email: ownerUser2.email,
  });

  const seekerToken = generateAccessToken({
    userId: seekerUser.id,
    role: seekerUser.role,
    email: seekerUser.email,
  });

  const adminToken = generateAccessToken({
    userId: adminUser.id,
    role: adminUser.role,
    email: adminUser.email,
  });

  // Base listing fixture
  const sampleListing = {
    id: 'listing-owner1-1',
    propertyCode: 'PRP-001001',
    title: 'Modern 3 BHK Luxury Apartment in Koramangala',
    propertyType: PropertyType.APARTMENT,
    listingType: ListingType.SALE,
    price: 18500000,
    bedrooms: 3,
    bathrooms: 3,
    builtUpAreaSqft: 2100,
    description: 'Stunning luxury home with spacious balcony and premium fittings.',
    address: '45, 80 Feet Road, 4th Block',
    locality: 'Koramangala',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560034',
    latitude: 12.9352,
    longitude: 77.6245,
    contactName: 'Rajesh Sharma',
    contactPhone: '+91 98765 11111',
    contactEmail: 'rajesh@example.com',
    contactRole: 'OWNER',
    status: ListingStatus.APPROVED,
    viewCount: 150,
    rejectionReason: null,
    ownerId: 'owner-user-1',
    createdAt: new Date('2026-01-15T10:00:00Z'),
    updatedAt: new Date('2026-01-15T10:00:00Z'),
    images: [
      {
        id: 'img-1',
        imageUrl: '/uploads/listings/listing-owner1-1/living.jpg',
        altText: 'Spacious living room',
        sortOrder: 0,
      },
      {
        id: 'img-2',
        imageUrl: '/uploads/listings/listing-owner1-1/master.jpg',
        altText: 'Master bedroom suite',
        sortOrder: 1,
      },
    ],
    amenities: [
      { amenity: { id: 'amenity-pool', name: 'Swimming Pool' } },
      { amenity: { id: 'amenity-gym', name: 'Gym / Fitness Center' } },
    ],
    owner: {
      id: 'owner-user-1',
      name: 'Rajesh Sharma',
      email: 'rajesh@example.com',
      phone: '+91 98765 11111',
    },
  };

  // Original Prisma function handles for cleanup
  let origFindUniqueUser: typeof prisma.user.findUnique;
  let origFindUniqueListing: typeof prisma.listing.findUnique;
  let origFindManyListing: typeof prisma.listing.findMany;
  let origCountListing: typeof prisma.listing.count;
  let origCreateListing: typeof prisma.listing.create;
  let origUpdateListing: typeof prisma.listing.update;
  let origDeleteListing: typeof prisma.listing.delete;
  let origFindUniqueFavorite: typeof prisma.favorite.findUnique;
  let origUpsertFavorite: typeof prisma.favorite.upsert;
  let origDeleteFavorite: typeof prisma.favorite.delete;
  let origFindManyImage: typeof prisma.listingImage.findMany;
  let origFindFirstImage: typeof prisma.listingImage.findFirst;
  let origDeleteImage: typeof prisma.listingImage.delete;
  let origUpdateManyImage: typeof prisma.listingImage.updateMany;
  let origTransaction: typeof prisma.$transaction;
  let origDeleteStorageImage: typeof imageStorage.deleteImage;

  beforeEach(() => {
    origFindUniqueUser = prisma.user.findUnique;
    origFindUniqueListing = prisma.listing.findUnique;
    origFindManyListing = prisma.listing.findMany;
    origCountListing = prisma.listing.count;
    origCreateListing = prisma.listing.create;
    origUpdateListing = prisma.listing.update;
    origDeleteListing = prisma.listing.delete;
    origFindUniqueFavorite = prisma.favorite.findUnique;
    origUpsertFavorite = prisma.favorite.upsert;
    origDeleteFavorite = prisma.favorite.delete;
    origFindManyImage = prisma.listingImage.findMany;
    origFindFirstImage = prisma.listingImage.findFirst;
    origDeleteImage = prisma.listingImage.delete;
    origUpdateManyImage = prisma.listingImage.updateMany;
    origTransaction = prisma.$transaction;
    origDeleteStorageImage = imageStorage.deleteImage;

    // Standard user resolver
    // @ts-expect-error Mocking prisma.user.findUnique
    prisma.user.findUnique = async ({ where }: { where: { id?: string; email?: string } }) => {
      if (where.id === ownerUser1.id || where.email === ownerUser1.email) return ownerUser1;
      if (where.id === ownerUser2.id || where.email === ownerUser2.email) return ownerUser2;
      if (where.id === seekerUser.id || where.email === seekerUser.email) return seekerUser;
      if (where.id === adminUser.id || where.email === adminUser.email) return adminUser;
      return null;
    };
  });

  afterEach(() => {
    prisma.user.findUnique = origFindUniqueUser;
    prisma.listing.findUnique = origFindUniqueListing;
    prisma.listing.findMany = origFindManyListing;
    prisma.listing.count = origCountListing;
    prisma.listing.create = origCreateListing;
    prisma.listing.update = origUpdateListing;
    prisma.listing.delete = origDeleteListing;
    prisma.favorite.findUnique = origFindUniqueFavorite;
    prisma.favorite.upsert = origUpsertFavorite;
    prisma.favorite.delete = origDeleteFavorite;
    prisma.listingImage.findMany = origFindManyImage;
    prisma.listingImage.findFirst = origFindFirstImage;
    prisma.listingImage.delete = origDeleteImage;
    prisma.listingImage.updateMany = origUpdateManyImage;
    prisma.$transaction = origTransaction;
    imageStorage.deleteImage = origDeleteStorageImage;
  });

  // =========================================================================
  // 1. Property Details Page & Endpoints (Phase 2 & 7)
  // =========================================================================
  describe('1. Property Details Endpoints (GET /api/listings/:id)', () => {
    it('returns full property details and increments atomic viewCount for approved listings', async () => {
      let updatedViewCount = false;

      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async ({ where }: { where: { id: string } }) => {
        if (where.id === sampleListing.id) {
          return { ...sampleListing };
        }
        return null;
      };

      // @ts-expect-error Mocking prisma
      prisma.listing.update = async (args: {
        where: { id: string };
        data: { viewCount: { increment: number } };
      }) => {
        if (args.data?.viewCount?.increment === 1) {
          updatedViewCount = true;
        }
        return { ...sampleListing, viewCount: sampleListing.viewCount + 1 };
      };

      const res = await request(app).get(`/api/listings/${sampleListing.id}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      const l = res.body.data.listing;
      assert.strictEqual(l.id, sampleListing.id);
      assert.strictEqual(l.propertyCode, 'PRP-001001');
      assert.strictEqual(l.title, sampleListing.title);
      assert.strictEqual(l.latitude, 12.9352);
      assert.strictEqual(l.longitude, 77.6245);
      assert.strictEqual(l.images.length, 2);
      assert.strictEqual(l.amenities.length, 2);
      assert.strictEqual(
        updatedViewCount,
        true,
        'Must atomically increment viewCount on approved view'
      );
    });

    it('enforces strict privacy: masks contact phone & email for unauthenticated visitors', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({ ...sampleListing });
      // @ts-expect-error Mocking prisma
      prisma.listing.update = async () => ({ ...sampleListing });

      const res = await request(app).get(`/api/listings/${sampleListing.id}`);

      assert.strictEqual(res.status, 200);
      const l = res.body.data.listing;
      assert.strictEqual(
        l.contactPhone,
        null,
        'contactPhone must be null for unauthenticated visitors'
      );
      assert.strictEqual(
        l.contactEmail,
        null,
        'contactEmail must be null for unauthenticated visitors'
      );
      assert.strictEqual(
        l.owner.phone,
        null,
        'owner.phone must be null for unauthenticated visitors'
      );
      assert.strictEqual(
        l.owner.email,
        null,
        'owner.email must be null for unauthenticated visitors'
      );
    });

    it('reveals contact phone & email for authenticated users', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({ ...sampleListing });
      // @ts-expect-error Mocking prisma
      prisma.listing.update = async () => ({ ...sampleListing });

      const res = await request(app)
        .get(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 200);
      const l = res.body.data.listing;
      assert.strictEqual(l.contactPhone, '+91 98765 11111');
      assert.strictEqual(l.contactEmail, 'rajesh@example.com');
      assert.strictEqual(l.owner.phone, '+91 98765 11111');
      assert.strictEqual(l.owner.email, 'rajesh@example.com');
    });

    it('returns 404 for nonexistent listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => null;

      const res = await request(app).get('/api/listings/nonexistent-id');
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.success, false);
      assert.strictEqual(res.body.error.message, 'Listing not found');
    });

    it('hides pending or draft listings from public visitors with 404', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        status: ListingStatus.PENDING,
      });

      const res = await request(app).get(`/api/listings/${sampleListing.id}`);
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.error.message, 'Listing not found');
    });

    it('allows listing owner to view their own non-approved listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        status: ListingStatus.PENDING,
      });

      const res = await request(app)
        .get(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${owner1Token}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.listing.status, ListingStatus.PENDING);
    });

    it('allows admin to view any non-approved listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        status: ListingStatus.REJECTED,
        rejectionReason: 'Poor photos',
      });

      const res = await request(app)
        .get(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.listing.status, ListingStatus.REJECTED);
    });

    it('handles nullable fields safely (Plot/Commercial with null beds/baths/images)', async () => {
      const plotListing = {
        ...sampleListing,
        id: 'plot-1',
        propertyType: PropertyType.PLOT,
        bedrooms: null,
        bathrooms: null,
        builtUpAreaSqft: null,
        images: [],
        amenities: [],
      };

      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => plotListing;
      // @ts-expect-error Mocking prisma
      prisma.listing.update = async () => plotListing;

      const res = await request(app).get(`/api/listings/${plotListing.id}`);
      assert.strictEqual(res.status, 200);
      const l = res.body.data.listing;
      assert.strictEqual(l.bedrooms, null);
      assert.strictEqual(l.bathrooms, null);
      assert.strictEqual(l.builtUpAreaSqft, null);
      assert.deepStrictEqual(l.images, []);
      assert.deepStrictEqual(l.amenities, []);
    });
  });

  // =========================================================================
  // 2. Similar Listings Endpoint (GET /api/listings/:id/similar)
  // =========================================================================
  describe('2. Similar Listings Endpoint (GET /api/listings/:id/similar)', () => {
    it('returns 404 if target listing does not exist', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => null;

      const res = await request(app).get('/api/listings/missing-id/similar');
      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.error.message, 'Listing not found');
    });

    it('returns similar approved listings excluding current listing and masks contact for visitors', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => sampleListing;

      const similarListing = {
        id: 'listing-similar-1',
        propertyCode: 'PRP-001002',
        title: 'Another 3 BHK in Koramangala',
        propertyType: PropertyType.APARTMENT,
        listingType: ListingType.SALE,
        price: 17500000,
        locality: 'Koramangala',
        city: 'Bengaluru',
        contactPhone: '+91 99999 88888',
        contactEmail: 'agent@example.com',
        status: ListingStatus.APPROVED,
        images: [{ imageUrl: '/uploads/img1.jpg', sortOrder: 0 }],
        amenities: [{ amenity: { id: 'a1', name: 'Gym' } }],
      };

      // @ts-expect-error Mocking prisma
      prisma.listing.findMany = async (args: {
        where: { id: { not: string }; status: string };
      }) => {
        assert.strictEqual(args.where.id.not, sampleListing.id, 'Must exclude current listing');
        assert.strictEqual(
          args.where.status,
          ListingStatus.APPROVED,
          'Must only include APPROVED listings'
        );
        return [similarListing];
      };

      const res = await request(app).get(`/api/listings/${sampleListing.id}/similar`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.listings.length, 1);
      const item = res.body.data.listings[0];
      assert.strictEqual(item.id, 'listing-similar-1');
      assert.strictEqual(item.contactPhone, null, 'Must mask phone for unauthenticated visitor');
      assert.strictEqual(item.contactEmail, null, 'Must mask email for unauthenticated visitor');
      assert.strictEqual(item.amenities[0].id, 'a1');
    });

    it('unmasks contact details on similar listings for authenticated users', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => sampleListing;
      // @ts-expect-error Mocking prisma
      prisma.listing.findMany = async () => [
        {
          id: 'listing-similar-1',
          contactPhone: '+91 99999 88888',
          contactEmail: 'agent@example.com',
          status: ListingStatus.APPROVED,
          images: [],
          amenities: [],
        },
      ];

      const res = await request(app)
        .get(`/api/listings/${sampleListing.id}/similar`)
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 200);
      const item = res.body.data.listings[0];
      assert.strictEqual(item.contactPhone, '+91 99999 88888');
      assert.strictEqual(item.contactEmail, 'agent@example.com');
    });
  });

  // =========================================================================
  // 3. Favorites Endpoints (/api/favorites/*)
  // =========================================================================
  describe('3. Favorites Endpoints', () => {
    it('GET /api/favorites/:id/status returns false for unauthenticated visitors', async () => {
      const res = await request(app).get(`/api/favorites/${sampleListing.id}/status`);
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.isFavorited, false);
    });

    it('GET /api/favorites/:id/status returns true if user favorited listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.favorite.findUnique = async () => ({
        id: 'fav-1',
        userId: seekerUser.id,
        listingId: sampleListing.id,
      });

      const res = await request(app)
        .get(`/api/favorites/${sampleListing.id}/status`)
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.isFavorited, true);
    });

    it('POST /api/favorites/:id requires authentication (401)', async () => {
      const res = await request(app).post(`/api/favorites/${sampleListing.id}`);
      assert.strictEqual(res.status, 401);
    });

    it('POST /api/favorites/:id returns 404 if listing does not exist', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => null;

      const res = await request(app)
        .post('/api/favorites/unknown-listing')
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 404);
    });

    it('POST /api/favorites/:id idempotently adds favorite for authenticated user', async () => {
      let upserted = false;
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        id: sampleListing.id,
        status: ListingStatus.APPROVED,
      });
      // @ts-expect-error Mocking prisma
      prisma.favorite.upsert = async (args: {
        where: { userId_listingId: { userId: string; listingId: string } };
      }) => {
        assert.strictEqual(args.where.userId_listingId.userId, seekerUser.id);
        assert.strictEqual(args.where.userId_listingId.listingId, sampleListing.id);
        upserted = true;
        return { id: 'fav-1', userId: seekerUser.id, listingId: sampleListing.id };
      };

      const res = await request(app)
        .post(`/api/favorites/${sampleListing.id}`)
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.isFavorited, true);
      assert.strictEqual(upserted, true);
    });

    it('DELETE /api/favorites/:id removes favorite for authenticated user', async () => {
      let deleted = false;
      // @ts-expect-error Mocking prisma
      prisma.favorite.delete = async (args: {
        where: { userId_listingId: { userId: string; listingId: string } };
      }) => {
        assert.strictEqual(args.where.userId_listingId.userId, seekerUser.id);
        deleted = true;
        return {};
      };

      const res = await request(app)
        .delete(`/api/favorites/${sampleListing.id}`)
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.isFavorited, false);
      assert.strictEqual(deleted, true);
    });
  });

  // =========================================================================
  // 4. Property Submission Wizard & Creation (Phase 3 & 4)
  // =========================================================================
  describe('4. Property Submission Wizard (POST /api/listings)', () => {
    const validCreationPayload = {
      title: 'Serene 2 BHK Villa in Indiranagar',
      propertyType: PropertyType.VILLA,
      listingType: ListingType.RENT,
      price: 65000,
      bedrooms: 2,
      bathrooms: 2,
      builtUpAreaSqft: 1400,
      description: 'Fully furnished independent villa in prime quiet lane.',
      address: '77, 12th Main Road, HAL 2nd Stage',
      locality: 'Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560038',
      latitude: 12.9716,
      longitude: 77.6412,
      contactName: 'Rajesh Sharma',
      contactPhone: '+91 98765 11111',
      contactEmail: 'rajesh@example.com',
      contactRole: 'OWNER',
      amenityIds: ['amenity-pool', 'amenity-gym'],
    };

    interface CapturedCreationData {
      ownerId: string;
      status: ListingStatus;
      propertyCode: string;
      viewCount: number;
      rejectionReason: string | null;
    }

    it('blocks unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/listings').send(validCreationPayload);

      assert.strictEqual(res.status, 401);
    });

    it('blocks SEEKER users with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${seekerToken}`)
        .send(validCreationPayload);

      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.body.success, false);
      assert.ok(
        res.body.error.message.includes('Forbidden') ||
          res.body.error.message.includes('permission')
      );
    });

    it('allows OWNER to create listing and enters PENDING moderation status', async () => {
      let createdData: {
        ownerId: string;
        status: ListingStatus;
        propertyCode: string;
        viewCount: number;
        rejectionReason: string | null;
      } | null = null;

      // @ts-expect-error Mocking prisma
      prisma.listing.create = async (args: {
        data: {
          ownerId: string;
          status: ListingStatus;
          propertyCode: string;
          viewCount: number;
          rejectionReason: string | null;
        };
      }) => {
        createdData = args.data;
        return {
          id: 'new-listing-1',
          ...args.data,
          amenities: [{ amenity: { id: 'amenity-pool', name: 'Pool' } }],
        };
      };

      const res = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send(validCreationPayload);

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      const data = createdData as unknown as CapturedCreationData;
      assert.ok(data, 'prisma.listing.create must be called');

      // Crucial Security & Business Invariants:
      assert.strictEqual(data.ownerId, ownerUser1.id, 'Must bind to authenticated owner');
      assert.strictEqual(
        data.status,
        ListingStatus.PENDING,
        'New listings must enter PENDING status'
      );
      assert.ok(data.propertyCode.startsWith('PRP-'), 'Must auto-generate PRP- propertyCode');
      assert.strictEqual(data.viewCount, 0, 'viewCount must initialize to 0');
      assert.strictEqual(data.rejectionReason, null, 'rejectionReason must be null');
    });

    it('ignores client-supplied ownerId and privileged status: APPROVED (Mass Assignment Protection)', async () => {
      let createdData: {
        ownerId: string;
        status: ListingStatus;
        propertyCode: string;
        viewCount: number;
        rejectionReason: string | null;
      } | null = null;

      // @ts-expect-error Mocking prisma
      prisma.listing.create = async (args: {
        data: {
          ownerId: string;
          status: ListingStatus;
          propertyCode: string;
          viewCount: number;
          rejectionReason: string | null;
        };
      }) => {
        createdData = args.data;
        return { id: 'spoofed-listing-1', ...args.data, amenities: [] };
      };

      // Attacker attempts to forge ownerId and bypass moderation with status=APPROVED
      const maliciousPayload = {
        ...validCreationPayload,
        ownerId: 'victim-owner-id',
        status: 'APPROVED',
        viewCount: 99999,
        rejectionReason: 'Hacked',
      };

      const res = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send(maliciousPayload);

      assert.strictEqual(res.status, 201);
      const spoofData = createdData as unknown as CapturedCreationData;
      assert.ok(spoofData);
      assert.strictEqual(spoofData.ownerId, ownerUser1.id, 'Must ignore spoofed ownerId');
      assert.strictEqual(
        spoofData.status,
        ListingStatus.PENDING,
        'Must ignore spoofed status APPROVED'
      );
      assert.strictEqual(spoofData.viewCount, 0, 'Must ignore spoofed viewCount');
      assert.strictEqual(spoofData.rejectionReason, null, 'Must ignore spoofed rejectionReason');
    });

    it('rejects coordinates outside India geographic boundary (400 validation error)', async () => {
      // Test NYC coordinates (lat: 40.7128, lng: -74.006)
      const outOfBoundsPayload = {
        ...validCreationPayload,
        latitude: 40.7128,
        longitude: -74.006,
      };

      const res = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send(outOfBoundsPayload);

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
      assert.ok(
        res.body.error.message.includes('India') ||
          (res.body.error.details &&
            (res.body.error.details.latitude || res.body.error.details.longitude)),
        'Must reject coordinates outside India'
      );
    });

    it('rejects missing required fields (e.g. title, price) with 400', async () => {
      const invalidPayload = {
        ...validCreationPayload,
        title: '', // empty title
        price: -500, // negative price
      };

      const res = await request(app)
        .post('/api/listings')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send(invalidPayload);

      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
    });
  });

  // =========================================================================
  // 5. Edit Listing Workflow (PUT /api/listings/:id) (Phase 5)
  // =========================================================================
  describe('5. Edit Listing Workflow (PUT /api/listings/:id)', () => {
    it('returns 404 when attempting to edit nonexistent listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => null;

      const res = await request(app)
        .put('/api/listings/unknown-id')
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({ title: 'Updated Title' });

      assert.strictEqual(res.status, 404);
    });

    it('returns 403 Forbidden when Owner B attempts to edit Owner A listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id, // Owned by Owner 1
      });

      const res = await request(app)
        .put(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${owner2Token}`) // Authenticated as Owner 2
        .send({ title: 'Hacked Title' });

      assert.strictEqual(res.status, 403);
      assert.strictEqual(res.body.success, false);
      assert.ok(
        res.body.error.message.includes('forbidden') ||
          res.body.error.message.includes('permission')
      );
    });

    it('allows owner to update own listing and resets status to PENDING for re-moderation', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
        status: ListingStatus.APPROVED, // was approved
      });

      let updatedData: {
        title?: string;
        price?: number;
        status?: ListingStatus;
        rejectionReason?: string | null;
      } | null = null;

      // @ts-expect-error Mocking prisma transaction overload
      prisma.$transaction = async (callback: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          listingAmenity: {
            deleteMany: async () => {},
            createMany: async () => {},
          },
          listing: {
            update: async (args: {
              data: {
                title?: string;
                price?: number;
                status?: ListingStatus;
                rejectionReason?: string | null;
              };
            }) => {
              updatedData = args.data;
              return {
                ...sampleListing,
                ...args.data,
              };
            },
          },
        };
        return callback(tx);
      };

      const res = await request(app)
        .put(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          title: 'Updated Luxury Apartment Koramangala',
          price: 19500000,
        });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      const uData = updatedData as unknown as {
        title?: string;
        price?: number;
        status?: ListingStatus;
        rejectionReason?: string | null;
      };
      assert.ok(uData);
      assert.strictEqual(uData.title, 'Updated Luxury Apartment Koramangala');
      assert.strictEqual(uData.price, 19500000);
      assert.strictEqual(
        uData.status,
        ListingStatus.PENDING,
        'Editing MUST reset status to PENDING'
      );
      assert.strictEqual(uData.rejectionReason, null, 'Editing MUST clear rejectionReason');
    });

    it('allows ADMIN to edit any listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
      });

      // @ts-expect-error Mocking prisma transaction overload
      prisma.$transaction = async (callback: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          listingAmenity: { deleteMany: async () => {}, createMany: async () => {} },
          listing: {
            update: async (args: { data: Record<string, unknown> }) => ({
              ...sampleListing,
              ...args.data,
            }),
          },
        };
        return callback(tx);
      };

      const res = await request(app)
        .put(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ title: 'Admin Revised Title' });

      assert.strictEqual(res.status, 200);
    });
  });

  // =========================================================================
  // 6. My Listings Dashboard (GET /api/listings/my/listings) (Phase 6)
  // =========================================================================
  describe('6. My Listings Dashboard (GET /api/listings/my/listings)', () => {
    it('blocks unauthenticated visitors with 401', async () => {
      const res = await request(app).get('/api/listings/my/listings');
      assert.strictEqual(res.status, 401);
    });

    it('blocks SEEKER users with 403', async () => {
      const res = await request(app)
        .get('/api/listings/my/listings')
        .set('Authorization', `Bearer ${seekerToken}`);

      assert.strictEqual(res.status, 403);
    });

    it('returns only listings belonging to authenticated owner', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.count = async (args: { where: { ownerId: string } }) => {
        assert.strictEqual(args.where.ownerId, ownerUser1.id, 'Query must scope by ownerId');
        return 1;
      };

      // @ts-expect-error Mocking prisma
      prisma.listing.findMany = async (args: { where: { ownerId: string } }) => {
        assert.strictEqual(args.where.ownerId, ownerUser1.id, 'Query must scope by ownerId');
        return [sampleListing];
      };

      const res = await request(app)
        .get('/api/listings/my/listings')
        .set('Authorization', `Bearer ${owner1Token}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.listings.length, 1);
      assert.strictEqual(res.body.data.listings[0].ownerId, ownerUser1.id);
      assert.strictEqual(res.body.data.pagination.totalCount, 1);
      assert.strictEqual(res.body.data.pagination.page, 1);
    });

    it('supports status query parameter (e.g. status=PENDING)', async () => {
      let filteredStatus: string | undefined;

      // @ts-expect-error Mocking prisma
      prisma.listing.count = async (args: {
        where: { ownerId: string; status?: ListingStatus };
      }) => {
        filteredStatus = args.where.status;
        return 1;
      };
      // @ts-expect-error Mocking prisma
      prisma.listing.findMany = async () => [{ ...sampleListing, status: ListingStatus.PENDING }];

      const res = await request(app)
        .get('/api/listings/my/listings?status=PENDING')
        .set('Authorization', `Bearer ${owner1Token}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(filteredStatus, ListingStatus.PENDING);
    });
  });

  // =========================================================================
  // 7. Status Updates & Moderation (PATCH /api/listings/:id/status)
  // =========================================================================
  describe('7. Status Updates & Moderation (PATCH /api/listings/:id/status)', () => {
    it('returns 403 when Owner A attempts to modify status of Owner B listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser2.id, // Owned by Owner 2
      });

      const res = await request(app)
        .patch(`/api/listings/${sampleListing.id}/status`)
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({ status: 'SOLD_OR_RENTED' });

      assert.strictEqual(res.status, 403);
      assert.ok(res.body.error.message.includes('Forbidden'));
    });

    it('allows owner to mark their own listing as SOLD_OR_RENTED', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
      });

      let updatedStatus: string | null = null;
      // @ts-expect-error Mocking prisma
      prisma.listing.update = async (args: { data: { status: ListingStatus } }) => {
        updatedStatus = args.data.status;
        return { ...sampleListing, status: args.data.status };
      };

      const res = await request(app)
        .patch(`/api/listings/${sampleListing.id}/status`)
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({ status: 'SOLD_OR_RENTED' });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(updatedStatus, ListingStatus.SOLD_OR_RENTED);
    });

    it('FORBIDS owner from self-approving listing to APPROVED (403 Forbidden)', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
        status: ListingStatus.PENDING,
      });

      const res = await request(app)
        .patch(`/api/listings/${sampleListing.id}/status`)
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({ status: 'APPROVED' });

      assert.strictEqual(res.status, 403);
      assert.ok(
        res.body.error.message.includes('self-approve') ||
          res.body.error.message.includes('moderation'),
        'Owners cannot self-approve their own listings'
      );
    });

    it('allows ADMIN to approve listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
        status: ListingStatus.PENDING,
      });

      // @ts-expect-error Mocking prisma
      prisma.listing.update = async (args: { data: { status: ListingStatus } }) => ({
        ...sampleListing,
        status: args.data.status,
      });

      const res = await request(app)
        .patch(`/api/listings/${sampleListing.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'APPROVED' });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.data.listing.status, ListingStatus.APPROVED);
    });

    it('allows ADMIN to reject listing with rejectionReason', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
        status: ListingStatus.PENDING,
      });

      let savedRejectionReason: string | null = null;
      // @ts-expect-error Mocking prisma
      prisma.listing.update = async (args: {
        data: { status: ListingStatus; rejectionReason: string };
      }) => {
        savedRejectionReason = args.data.rejectionReason;
        return { ...sampleListing, ...args.data };
      };

      const res = await request(app)
        .patch(`/api/listings/${sampleListing.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'REJECTED',
          rejectionReason:
            'The uploaded photos are blurry and property coordinates mismatch address.',
        });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(
        savedRejectionReason,
        'The uploaded photos are blurry and property coordinates mismatch address.'
      );
    });
  });

  // =========================================================================
  // 8. Delete Listing & Images Security (Phase 5 & 7)
  // =========================================================================
  describe('8. Delete Listing & Images Security', () => {
    it('returns 403 when Owner A attempts to delete Owner B listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser2.id, // Owned by Owner 2
      });

      const res = await request(app)
        .delete(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${owner1Token}`);

      assert.strictEqual(res.status, 403);
    });

    it('allows owner to delete own listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
      });

      let deletedId: string | null = null;
      // @ts-expect-error Mocking prisma
      prisma.listing.delete = async (args: { where: { id: string } }) => {
        deletedId = args.where.id;
        return sampleListing;
      };

      const res = await request(app)
        .delete(`/api/listings/${sampleListing.id}`)
        .set('Authorization', `Bearer ${owner1Token}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(deletedId, sampleListing.id);
    });

    it('returns 403 when Owner A attempts to delete image on Owner B listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser2.id,
      });

      const res = await request(app)
        .delete(`/api/listings/${sampleListing.id}/images/img-1`)
        .set('Authorization', `Bearer ${owner1Token}`);

      assert.strictEqual(res.status, 403);
    });

    it('allows owner to delete image on own listing and triggers file cleanup', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
      });

      // @ts-expect-error Mocking prisma
      prisma.listingImage.findFirst = async () => ({
        id: 'img-1',
        imageUrl: '/uploads/listings/listing-owner1-1/living.jpg',
      });

      let deletedDbImageId: string | null = null;
      // @ts-expect-error Mocking prisma
      prisma.listingImage.delete = async (args: { where: { id: string } }) => {
        deletedDbImageId = args.where.id;
        return {};
      };

      let deletedPhysicalFileUrl: string | null = null;
      imageStorage.deleteImage = async (url: string) => {
        deletedPhysicalFileUrl = url;
      };

      const res = await request(app)
        .delete(`/api/listings/${sampleListing.id}/images/img-1`)
        .set('Authorization', `Bearer ${owner1Token}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(deletedDbImageId, 'img-1');
      assert.strictEqual(deletedPhysicalFileUrl, '/uploads/listings/listing-owner1-1/living.jpg');
    });

    it('returns 403 when Owner A attempts to reorder images on Owner B listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser2.id,
      });

      const res = await request(app)
        .put(`/api/listings/${sampleListing.id}/images/reorder`)
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({ imageOrders: [{ id: 'img-1', sortOrder: 1 }] });

      assert.strictEqual(res.status, 403);
    });

    it('allows owner to reorder images on own listing', async () => {
      // @ts-expect-error Mocking prisma
      prisma.listing.findUnique = async () => ({
        ...sampleListing,
        ownerId: ownerUser1.id,
      });

      prisma.$transaction = async () => [];
      // @ts-expect-error Mocking prisma
      prisma.listingImage.findMany = async () => [
        { id: 'img-2', sortOrder: 0 },
        { id: 'img-1', sortOrder: 1 },
      ];

      const res = await request(app)
        .put(`/api/listings/${sampleListing.id}/images/reorder`)
        .set('Authorization', `Bearer ${owner1Token}`)
        .send({
          imageOrders: [
            { id: 'img-2', sortOrder: 0 },
            { id: 'img-1', sortOrder: 1 },
          ],
        });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
    });
  });

  // =========================================================================
  // 9. Location Reverse Geocoding (GET /api/locations/reverse-geocode)
  // =========================================================================
  describe('9. Location Reverse Geocoding API', () => {
    it('returns 400 when missing lat/lng query parameters', async () => {
      const res = await request(app).get('/api/locations/reverse-geocode');
      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
    });

    it('returns 400 when coordinates are outside India bounds', async () => {
      // London coordinates (lat: 51.5074, lng: -0.1278)
      const res = await request(app).get('/api/locations/reverse-geocode?lat=51.5074&lng=-0.1278');
      assert.strictEqual(res.status, 400);
      assert.ok(res.body.error.message.includes('India'));
    });

    it('accepts valid India coordinates and responds gracefully', async () => {
      // Bengaluru coordinates (lat: 12.9716, lng: 77.5946)
      const res = await request(app).get('/api/locations/reverse-geocode?lat=12.9716&lng=77.5946');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      // Data may be null if nominatim times out in test sandbox or object with parsed address
      assert.ok('data' in res.body);
    });
  });

  // =========================================================================
  // 10. Frontend Architecture & Contract Validation
  // =========================================================================
  describe('10. Frontend Contracts & Component Architecture', () => {
    it('PropertyDetailPage.tsx has lightbox gallery, mini map, favorite, share, and privacy notice', () => {
      const filePath = path.resolve(__dirname, '../../client/src/pages/PropertyDetailPage.tsx');
      assert.ok(fs.existsSync(filePath), 'PropertyDetailPage.tsx must exist');
      const code = fs.readFileSync(filePath, 'utf-8');

      // Gallery & Lightbox
      assert.ok(code.includes('lightboxIndex'), 'Must implement lightbox modal state');
      assert.ok(code.includes('handleLightboxKeyDown'), 'Must support keyboard navigation');

      // Mini map
      assert.ok(code.includes('miniMapContainerRef'), 'Must mount Leaflet mini map container');
      assert.ok(code.includes('openstreetmap.org'), 'Must provide OSM attribution & link');
      assert.ok(code.includes('google.com/maps'), 'Must provide Google Maps external link');

      // Privacy card & contact guard
      assert.ok(code.includes('Log in to view contact'), 'Must guard unauthenticated contact');
      assert.ok(code.includes('mailto:'), 'Must provide email link for authenticated users');
      assert.ok(code.includes('tel:'), 'Must provide tel link for authenticated users');

      // Similar listings & Favorite
      assert.ok(code.includes('/similar'), 'Must query similar listings');
      assert.ok(code.includes('/favorites'), 'Must query favorites');
      assert.ok(code.includes('navigator.share'), 'Must support share action');
    });

    it('ListPropertyPage.tsx implements 7-step wizard with draggable pin and reverse geocoding', () => {
      const filePath = path.resolve(__dirname, '../../client/src/pages/ListPropertyPage.tsx');
      assert.ok(fs.existsSync(filePath), 'ListPropertyPage.tsx must exist');
      const code = fs.readFileSync(filePath, 'utf-8');

      // 7 Steps
      assert.ok(code.includes('currentStep'), 'Must track wizard steps');
      assert.ok(code.includes('STEP_TITLES'), 'Must define step titles');
      assert.ok(code.includes('Review & Submit'), 'Must include Review & Submit step');

      // Draggable Leaflet pin & reverse geocode
      assert.ok(code.includes('draggable: true'), 'Must enable draggable marker pin');
      assert.ok(code.includes('/locations/reverse-geocode'), 'Must call reverse geocoding API');
      assert.ok(code.includes('INDIA_BOUNDS'), 'Must enforce India bounds constant');

      // Amenities catalog & Image dropzone
      assert.ok(code.includes('/amenities'), 'Must fetch live amenities catalog');
      assert.ok(code.includes('handleSetCoverImage'), 'Must support cover image selection');
      assert.ok(code.includes('handleRemoveImage'), 'Must support removing images');

      // Edit mode prefilling
      assert.ok(code.includes('isEditMode'), 'Must support edit listing mode');
    });

    it('MyListingsPage.tsx implements status tabs, badges, mark sold/rented, and delete modals', () => {
      const filePath = path.resolve(__dirname, '../../client/src/pages/MyListingsPage.tsx');
      assert.ok(fs.existsSync(filePath), 'MyListingsPage.tsx must exist');
      const code = fs.readFileSync(filePath, 'utf-8');

      // Tabs & Badges
      assert.ok(code.includes('statusFilter'), 'Must implement tab filtering');
      assert.ok(code.includes('SOLD_OR_RENTED'), 'Must handle SOLD_OR_RENTED status');
      assert.ok(
        code.includes('rejectionReason'),
        'Must display rejection reason for rejected listings'
      );

      // Actions & Modals
      assert.ok(code.includes('listingToComplete'), 'Must provide status change modal');
      assert.ok(code.includes('listingToDelete'), 'Must provide delete confirmation modal');
      assert.ok(code.includes('/listings/my/listings'), 'Must fetch owner listings');
    });

    it('Navbar.tsx routes List Property button based on user auth & role', () => {
      const filePath = path.resolve(__dirname, '../../client/src/components/Navbar.tsx');
      const code = fs.readFileSync(filePath, 'utf-8');

      assert.ok(code.includes('handleListPropertyClick'), 'Must have handler for List Property');
      assert.ok(code.includes('/list-property'), 'Must route owners to /list-property');
      assert.ok(code.includes('/unauthorized'), 'Must redirect seekers to /unauthorized');
      assert.ok(code.includes('/list-property'), 'Must redirect visitors with return path');
      assert.ok(code.includes('/my-listings'), 'Must provide My Listings link for owners');
    });

    it('App.tsx registers all property details, wizard, and dashboard routes', () => {
      const filePath = path.resolve(__dirname, '../../client/src/App.tsx');
      const code = fs.readFileSync(filePath, 'utf-8');

      assert.ok(code.includes('/property/:id'), 'Must register /property/:id route');
      assert.ok(code.includes('/list-property'), 'Must register /list-property route');
      assert.ok(
        code.includes('/owner/listings/create'),
        'Must register /owner/listings/create route'
      );
      assert.ok(
        code.includes('/owner/listings/:id/edit'),
        'Must register /owner/listings/:id/edit route'
      );
      assert.ok(code.includes('/my-listings'), 'Must register /my-listings route');
    });
  });
});
