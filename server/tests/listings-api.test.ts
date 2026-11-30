import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/lib/prisma';
import { generateAccessToken } from '../src/utils/token.utils';
import { Role, ListingStatus, PropertyType, ListingType, Prisma } from '@prisma/client';

describe('2. Listings API Integration Tests', () => {
  const dummyListing = {
    id: 'listing-test-1',
    propertyCode: 'PRP-000001',
    title: 'Luxury 3 BHK Apartment in Whitefield',
    propertyType: PropertyType.APARTMENT,
    listingType: ListingType.SALE,
    price: 9500000,
    bedrooms: 3,
    bathrooms: 3,
    builtUpAreaSqft: 1850,
    description: 'Beautiful apartment with modern amenities.',
    address: '123 Palm Avenue',
    locality: 'Whitefield',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '560066',
    latitude: 12.9698,
    longitude: 77.7499,
    contactName: 'Rajesh Sharma',
    contactPhone: '+91 98765 11111',
    contactEmail: 'rajesh@example.com',
    contactRole: 'OWNER',
    status: ListingStatus.APPROVED,
    viewCount: 42,
    ownerId: 'owner-user-1',
    createdAt: new Date(),
    images: [
      {
        id: 'img-1',
        imageUrl: '/uploads/listings/listing-test-1/photo1.jpg',
        altText: 'Living Room',
        sortOrder: 0,
      },
    ],
    amenities: [
      {
        amenity: {
          id: 'amenity-pool',
          name: 'Swimming Pool',
        },
      },
    ],
    owner: {
      id: 'owner-user-1',
      name: 'Rajesh Sharma',
      email: 'rajesh@example.com',
      phone: '+91 98765 11111',
    },
  };

  describe('GET /api/listings (Public search and contact privacy)', () => {
    it('should mask contactPhone and contactEmail for unauthenticated visitors', async () => {
      const origCount = prisma.listing.count;
      const origFindMany = prisma.listing.findMany;

      // @ts-expect-error Mocking
      prisma.listing.count = async () => 1;
      // @ts-expect-error Mocking
      prisma.listing.findMany = async () => [dummyListing];

      try {
        const res = await request(app).get('/api/listings?city=Bengaluru');

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.listings.length, 1);
        const item = res.body.data.listings[0];

        // Privacy check: Contact details must be masked (null) for visitors!
        assert.strictEqual(item.contactPhone, null);
        assert.strictEqual(item.contactEmail, null);
        assert.strictEqual(item.title, 'Luxury 3 BHK Apartment in Whitefield');
        assert.strictEqual(res.body.data.pagination.totalCount, 1);
      } finally {
        prisma.listing.count = origCount;
        prisma.listing.findMany = origFindMany;
      }
    });

    it('should reveal contactPhone and contactEmail for authenticated users', async () => {
      const origCount = prisma.listing.count;
      const origFindMany = prisma.listing.findMany;
      const origFindUser = prisma.user.findUnique;

      // @ts-expect-error Mocking
      prisma.listing.count = async () => 1;
      // @ts-expect-error Mocking
      prisma.listing.findMany = async () => [dummyListing];
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'seeker-user-1',
        name: 'Seeker User',
        email: 'seeker@example.com',
        role: Role.SEEKER,
        isBlocked: false,
      });

      const token = generateAccessToken({
        userId: 'seeker-user-1',
        role: Role.SEEKER,
        email: 'seeker@example.com',
      });

      try {
        const res = await request(app).get('/api/listings').set('Authorization', `Bearer ${token}`);

        assert.strictEqual(res.status, 200);
        const item = res.body.data.listings[0];

        // Contact details revealed for authenticated user
        assert.strictEqual(item.contactPhone, '+91 98765 11111');
        assert.strictEqual(item.contactEmail, 'rajesh@example.com');
      } finally {
        prisma.listing.count = origCount;
        prisma.listing.findMany = origFindMany;
        prisma.user.findUnique = origFindUser;
      }
    });
  });

  describe('GET /api/listings/map (Lightweight markers & 500 cap)', () => {
    it('should return lightweight map markers and enforce 500 marker cap', async () => {
      const origCount = prisma.listing.count;
      const origFindMany = prisma.listing.findMany;

      // @ts-expect-error Mocking
      prisma.listing.count = async () => 750;
      // @ts-expect-error Mocking
      prisma.listing.findMany = async (args: { take?: number }) => {
        assert.strictEqual(args.take, 500); // Verify take is bounded to 500
        return [
          {
            id: 'm-1',
            propertyCode: 'PRP-000001',
            title: 'Test Marker',
            price: 5000000,
            listingType: ListingType.SALE,
            propertyType: PropertyType.APARTMENT,
            latitude: 12.9698,
            longitude: 77.7499,
          },
        ];
      };

      try {
        const res = await request(app).get('/api/listings/map');

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.totalFound, 750);
        assert.strictEqual(res.body.data.cap, 500);
        assert.strictEqual(res.body.data.isTruncated, true);
        assert.strictEqual(res.body.data.markers.length, 1);
        // Excluded fields should not be returned in marker payloads
        assert.strictEqual(res.body.data.markers[0].description, undefined);
        assert.strictEqual(res.body.data.markers[0].contactPhone, undefined);
      } finally {
        prisma.listing.count = origCount;
        prisma.listing.findMany = origFindMany;
      }
    });
  });

  describe('GET /api/listings/:id (Detail view, atomic viewCount, draft privacy)', () => {
    it('should return 404 for unapproved draft listings when requested by visitors', async () => {
      const origFindUnique = prisma.listing.findUnique;

      // @ts-expect-error Mocking
      prisma.listing.findUnique = async () => ({
        ...dummyListing,
        status: ListingStatus.DRAFT,
      });

      try {
        const res = await request(app).get('/api/listings/listing-draft-1');

        assert.strictEqual(res.status, 404);
        assert.strictEqual(res.body.success, false);
      } finally {
        prisma.listing.findUnique = origFindUnique;
      }
    });

    it('should allow the owner to view their own draft listing', async () => {
      const origFindListing = prisma.listing.findUnique;
      const origFindUser = prisma.user.findUnique;

      // @ts-expect-error Mocking
      prisma.listing.findUnique = async () => ({
        ...dummyListing,
        ownerId: 'owner-user-1',
        status: ListingStatus.DRAFT,
      });
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'owner-user-1',
        role: Role.OWNER,
        isBlocked: false,
      });

      const token = generateAccessToken({
        userId: 'owner-user-1',
        role: Role.OWNER,
        email: 'owner@example.com',
      });

      try {
        const res = await request(app)
          .get('/api/listings/listing-draft-1')
          .set('Authorization', `Bearer ${token}`);

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.data.listing.status, ListingStatus.DRAFT);
      } finally {
        prisma.listing.findUnique = origFindListing;
        prisma.user.findUnique = origFindUser;
      }
    });
  });

  describe('GET /api/locations/suggest (Autocomplete)', () => {
    it('should return location suggestions based on query', async () => {
      const origFindMany = prisma.listing.findMany;

      // @ts-expect-error Mocking
      prisma.listing.findMany = async (args: { where?: { locality?: unknown } }) => {
        if (args.where?.locality) {
          return [{ locality: 'Whitefield', city: 'Bengaluru' }];
        }
        return [{ city: 'Bengaluru', state: 'Karnataka' }];
      };

      try {
        const res = await request(app).get('/api/locations/suggest?q=White');

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.success, true);
        assert.ok(Array.isArray(res.body.data.suggestions));
      } finally {
        prisma.listing.findMany = origFindMany;
      }
    });

    it('should reject queries shorter than 2 characters (400)', async () => {
      const res = await request(app).get('/api/locations/suggest?q=a');
      assert.strictEqual(res.status, 400);
    });
  });

  describe('Listing Mutations & Moderation Workflow', () => {
    it('POST /api/listings should require OWNER role and set status to PENDING', async () => {
      const origFindUser = prisma.user.findUnique;
      const origCreate = prisma.listing.create;

      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'owner-user-1',
        role: Role.OWNER,
        isBlocked: false,
      });

      // @ts-expect-error Mocking
      prisma.listing.create = async (args: {
        data: { status: ListingStatus; ownerId: string };
      }) => {
        assert.strictEqual(args.data.status, ListingStatus.PENDING);
        assert.strictEqual(args.data.ownerId, 'owner-user-1');
        return {
          id: 'new-listing-id',
          ...args.data,
        };
      };

      const token = generateAccessToken({
        userId: 'owner-user-1',
        role: Role.OWNER,
        email: 'owner@example.com',
      });

      try {
        const res = await request(app)
          .post('/api/listings')
          .set('Authorization', `Bearer ${token}`)
          .send({
            title: 'Spacious 2 BHK in Electronic City',
            propertyType: 'APARTMENT',
            listingType: 'RENT',
            price: 25000,
            bedrooms: 2,
            bathrooms: 2,
            builtUpAreaSqft: 1100,
            description: 'Well-maintained apartment close to Wipro gate.',
            address: '45 IT Road, Phase 1',
            locality: 'Electronic City',
            city: 'Bengaluru',
            state: 'Karnataka',
            pinCode: '560100',
            latitude: 12.8452,
            longitude: 77.6602,
            contactName: 'Sunil Kulkarni',
            contactPhone: '+91 98765 22222',
            contactEmail: 'sunil@example.com',
            contactRole: 'OWNER',
          });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.success, true);
        assert.strictEqual(res.body.data.listing.status, ListingStatus.PENDING);
      } finally {
        prisma.user.findUnique = origFindUser;
        prisma.listing.create = origCreate;
      }
    });

    it('PUT /api/listings/:id should reject modifications by non-owners (403)', async () => {
      const origFindUser = prisma.user.findUnique;
      const origFindListing = prisma.listing.findUnique;

      // User is 'other-owner', listing is owned by 'owner-user-1'
      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'other-owner',
        role: Role.OWNER,
        isBlocked: false,
      });
      // @ts-expect-error Mocking
      prisma.listing.findUnique = async () => ({
        id: 'listing-1',
        ownerId: 'owner-user-1',
      });

      const token = generateAccessToken({
        userId: 'other-owner',
        role: Role.OWNER,
        email: 'other@example.com',
      });

      try {
        const res = await request(app)
          .put('/api/listings/listing-1')
          .set('Authorization', `Bearer ${token}`)
          .send({ title: 'Unauthorized Modification' });

        assert.strictEqual(res.status, 403);
        assert.match(res.body.error.message, /permission/i);
      } finally {
        prisma.user.findUnique = origFindUser;
        prisma.listing.findUnique = origFindListing;
      }
    });
  });

  describe('POST /api/listings/:id/images (Image Upload & Magic Bytes Validation)', () => {
    it('should reject executable or non-image files (.sh disguised as image)', async () => {
      const origFindUser = prisma.user.findUnique;
      const origFindListing = prisma.listing.findUnique;

      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'owner-user-1',
        role: Role.OWNER,
        isBlocked: false,
      });
      // @ts-expect-error Mocking
      prisma.listing.findUnique = async () => ({
        id: 'listing-1',
        ownerId: 'owner-user-1',
      });

      const token = generateAccessToken({
        userId: 'owner-user-1',
        role: Role.OWNER,
        email: 'owner@example.com',
      });

      try {
        // Upload text buffer instead of valid image binary
        const fakeBuffer = Buffer.from('#!/bin/bash\necho "Malicious script"');

        const res = await request(app)
          .post('/api/listings/listing-1/images')
          .set('Authorization', `Bearer ${token}`)
          .attach('image', fakeBuffer, 'script.png');

        assert.strictEqual(res.status, 400);
        assert.match(res.body.error.message, /invalid image file format/i);
      } finally {
        prisma.user.findUnique = origFindUser;
        prisma.listing.findUnique = origFindListing;
      }
    });

    it('should accept a genuine JPEG file with valid magic bytes (FF D8 FF)', async () => {
      const origFindUser = prisma.user.findUnique;
      const origFindListing = prisma.listing.findUnique;
      const origCountImages = prisma.listingImage.count;
      const origCreateImage = prisma.listingImage.create;

      // @ts-expect-error Mocking
      prisma.user.findUnique = async () => ({
        id: 'owner-user-1',
        role: Role.OWNER,
        isBlocked: false,
      });
      // @ts-expect-error Mocking
      prisma.listing.findUnique = async () => ({
        id: 'listing-1',
        title: 'Listing 1',
        ownerId: 'owner-user-1',
      });
      // @ts-expect-error Mocking
      prisma.listingImage.count = async () => 0;
      // @ts-expect-error Mocking
      prisma.listingImage.create = async (args: {
        data: Prisma.ListingImageUncheckedCreateInput;
      }) => ({
        id: 'img-new-1',
        ...args.data,
      });

      const token = generateAccessToken({
        userId: 'owner-user-1',
        role: Role.OWNER,
        email: 'owner@example.com',
      });

      try {
        // Real minimal JPEG binary starting with FF D8 FF
        const validJpeg = Buffer.from([
          0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00,
          0x48, 0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0xff, 0xd9,
        ]);

        const res = await request(app)
          .post('/api/listings/listing-1/images')
          .set('Authorization', `Bearer ${token}`)
          .attach('image', validJpeg, 'photo.jpg');

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.image.imageUrl.startsWith('/uploads/listings/listing-1/'));
      } finally {
        prisma.user.findUnique = origFindUser;
        prisma.listing.findUnique = origFindListing;
        prisma.listingImage.count = origCountImages;
        prisma.listingImage.create = origCreateImage;
      }
    });
  });
});
