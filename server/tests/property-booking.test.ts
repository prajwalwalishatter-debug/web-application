import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/lib/prisma';
import { generateAccessToken } from '../src/utils/token.utils';
import { Role, ListingStatus, PropertyType, ListingType, AvailabilityStatus, BookingStatus, Prisma } from '@prisma/client';

describe('Property Booking and Reservation Module Test Suite', () => {
  let seekerUser1: any;
  let seekerUser2: any;
  let ownerUser: any;
  let adminUser: any;
  let testListingSale: any;
  let testListingRent: any;

  let seeker1Token: string;
  let seeker2Token: string;
  let ownerToken: string;
  let adminToken: string;

  before(async () => {
    // 1. Setup distinct test users for seeker, owner, and admin
    seekerUser1 = await prisma.user.upsert({
      where: { email: 'test_seeker1_booking@example.com' },
      update: {},
      create: {
        email: 'test_seeker1_booking@example.com',
        name: 'Arjun Seeker',
        passwordHash: 'dummy_hash_for_test',
        role: Role.SEEKER,
      },
    });

    seekerUser2 = await prisma.user.upsert({
      where: { email: 'test_seeker2_booking@example.com' },
      update: {},
      create: {
        email: 'test_seeker2_booking@example.com',
        name: 'Neha Seeker',
        passwordHash: 'dummy_hash_for_test',
        role: Role.SEEKER,
      },
    });

    ownerUser = await prisma.user.upsert({
      where: { email: 'test_owner_booking@example.com' },
      update: {},
      create: {
        email: 'test_owner_booking@example.com',
        name: 'Ramesh Owner',
        passwordHash: 'dummy_hash_for_test',
        role: Role.OWNER,
      },
    });

    adminUser = await prisma.user.upsert({
      where: { email: 'test_admin_booking@example.com' },
      update: {},
      create: {
        email: 'test_admin_booking@example.com',
        name: 'Vikram Admin',
        passwordHash: 'dummy_hash_for_test',
        role: Role.ADMIN,
      },
    });

    seeker1Token = generateAccessToken({
      userId: seekerUser1.id,
      email: seekerUser1.email,
      role: Role.SEEKER,
    });

    seeker2Token = generateAccessToken({
      userId: seekerUser2.id,
      email: seekerUser2.email,
      role: Role.SEEKER,
    });

    ownerToken = generateAccessToken({
      userId: ownerUser.id,
      email: ownerUser.email,
      role: Role.OWNER,
    });

    adminToken = generateAccessToken({
      userId: adminUser.id,
      email: adminUser.email,
      role: Role.ADMIN,
    });

    // 2. Create test properties
    testListingSale = await prisma.listing.create({
      data: {
        propertyCode: `BKG-TEST-SALE-${Date.now()}`,
        title: 'Booking Test Villa in Whitefield',
        propertyType: PropertyType.VILLA,
        listingType: ListingType.SALE,
        price: new Prisma.Decimal(12500000), // 1.25 Cr
        bookingAmount: new Prisma.Decimal(100000), // 1 Lakh token
        builtUpAreaSqft: new Prisma.Decimal(3200),
        description: 'Spacious 4 BHK luxury villa for sale with private lawn.',
        address: 'Villa 14, Prestige Silver Oak',
        locality: 'Whitefield',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560066',
        latitude: new Prisma.Decimal(12.9698),
        longitude: new Prisma.Decimal(77.7499),
        contactName: 'Ramesh Owner',
        contactPhone: '+91 98765 43210',
        contactEmail: ownerUser.email,
        status: ListingStatus.APPROVED,
        availabilityStatus: AvailabilityStatus.AVAILABLE,
        ownerId: ownerUser.id,
      },
    });

    testListingRent = await prisma.listing.create({
      data: {
        propertyCode: `BKG-TEST-RENT-${Date.now()}`,
        title: 'Booking Test 2BHK Apartment in Indiranagar',
        propertyType: PropertyType.APARTMENT,
        listingType: ListingType.RENT,
        price: new Prisma.Decimal(45000), // 45,000 / month
        builtUpAreaSqft: new Prisma.Decimal(1200),
        description: 'Furnished apartment near 100ft road Indiranagar.',
        address: 'Flat 302, Green Glen',
        locality: 'Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560038',
        latitude: new Prisma.Decimal(12.9784),
        longitude: new Prisma.Decimal(77.6408),
        contactName: 'Ramesh Owner',
        contactPhone: '+91 98765 43210',
        contactEmail: ownerUser.email,
        status: ListingStatus.APPROVED,
        availabilityStatus: AvailabilityStatus.AVAILABLE,
        ownerId: ownerUser.id,
      },
    });
  });

  after(async () => {
    // Clean up created test data
    if (testListingSale) {
      await prisma.booking.deleteMany({ where: { listingId: testListingSale.id } });
      await prisma.listing.delete({ where: { id: testListingSale.id } }).catch(() => {});
    }
    if (testListingRent) {
      await prisma.booking.deleteMany({ where: { listingId: testListingRent.id } });
      await prisma.listing.delete({ where: { id: testListingRent.id } }).catch(() => {});
    }
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            'test_seeker1_booking@example.com',
            'test_seeker2_booking@example.com',
            'test_owner_booking@example.com',
            'test_admin_booking@example.com',
          ],
        },
      },
    });
  });

  describe('1. Authentication & Role Authorization Rules', () => {
    it('Visitor cannot book: returns HTTP 401 Unauthorized when unauthenticated', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .send({
          listingId: testListingSale.id,
          bookingType: 'SALE_TOKEN',
        });

      assert.strictEqual(res.status, 401);
      assert.strictEqual(res.body.success, false);
      assert.ok(res.body.error?.message);
    });

    it('Owner cannot book own listing: returns HTTP 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          listingId: testListingSale.id,
          bookingType: 'SALE_TOKEN',
        });

      // Role check or self-booking check rejects
      assert.ok([400, 403].includes(res.status));
      assert.strictEqual(res.body.success, false);
    });
  });

  describe('2. Booking Creation & Property Reservation', () => {
    let createdBookingSaleId: string;

    it('Seeker can book an available property: returns HTTP 201 and updates availabilityStatus to BOOKED', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${seeker1Token}`)
        .send({
          listingId: testListingSale.id,
          bookingType: 'SALE_TOKEN',
          amount: 100000,
        });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.success, true);
      assert.ok(res.body.data.booking);
      assert.ok(res.body.data.booking.bookingCode.startsWith('BKG-'));
      assert.strictEqual(res.body.data.booking.status, BookingStatus.PENDING_OWNER);
      assert.strictEqual(res.body.data.booking.paymentStatus, 'MOCK_PAID');
      assert.strictEqual(res.body.data.booking.amount, 100000);

      createdBookingSaleId = res.body.data.booking.id;

      // Verify listing state in DB
      const updatedListing = await prisma.listing.findUnique({
        where: { id: testListingSale.id },
      });
      assert.strictEqual(updatedListing?.availabilityStatus, AvailabilityStatus.BOOKED);
      assert.ok(updatedListing?.bookedAt);

      // Verify AuditLog entry was recorded
      const auditEntry = await prisma.auditLog.findFirst({
        where: {
          entityType: 'BOOKING',
          entityId: createdBookingSaleId,
          action: 'BOOKING_CREATED',
        },
      });
      assert.ok(auditEntry, 'Audit log entry must be created on booking creation');
    });

    it('Second seeker receives HTTP 409 Conflict when attempting to book the already-booked property', async () => {
      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${seeker2Token}`)
        .send({
          listingId: testListingSale.id,
          bookingType: 'SALE_TOKEN',
          amount: 100000,
        });

      assert.strictEqual(res.status, 409);
      assert.strictEqual(res.body.success, false);
      assert.ok(
        res.body.error.message.includes('already booked') ||
        res.body.error.message.includes('active booking')
      );
    });

    it('Seeker can view their booking via GET /api/bookings/mine', async () => {
      const res = await request(app)
        .get('/api/bookings/mine')
        .set('Authorization', `Bearer ${seeker1Token}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.bookings));
      assert.ok(res.body.data.bookings.some((b: any) => b.id === createdBookingSaleId));
    });

    it('Owner can view received bookings via GET /api/bookings/received', async () => {
      const res = await request(app)
        .get('/api/bookings/received')
        .set('Authorization', `Bearer ${ownerToken}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.bookings));
      assert.ok(res.body.data.bookings.some((b: any) => b.id === createdBookingSaleId));
    });

    it('Admin can view all bookings via GET /api/admin/bookings', async () => {
      const res = await request(app)
        .get('/api/admin/bookings')
        .set('Authorization', `Bearer ${adminToken}`);

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.bookings));
      assert.ok(res.body.data.bookings.some((b: any) => b.id === createdBookingSaleId));
    });
  });

  describe('3. Booking Lifecycle: Reject, Cancel & Complete State Transitions', () => {
    it('Reject frees the property: Owner rejecting pending booking resets availabilityStatus to AVAILABLE', async () => {
      // Find the pending booking on testListingSale
      const activeBooking = await prisma.booking.findFirst({
        where: { listingId: testListingSale.id, status: BookingStatus.PENDING_OWNER },
      });
      assert.ok(activeBooking);

      const res = await request(app)
        .patch(`/api/bookings/${activeBooking.id}/reject`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ reason: 'Price renegotiation in progress' });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.booking.status, BookingStatus.REJECTED);
      assert.strictEqual(res.body.data.booking.paymentStatus, 'REFUNDED');

      // Verify listing is released back to AVAILABLE in DB
      const listing = await prisma.listing.findUnique({ where: { id: testListingSale.id } });
      assert.strictEqual(listing?.availabilityStatus, AvailabilityStatus.AVAILABLE);
      assert.strictEqual(listing?.bookedAt, null);
    });

    it('Cancel frees the property: Seeker cancelling reservation resets availabilityStatus to AVAILABLE', async () => {
      // Book the property again
      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${seeker2Token}`)
        .send({
          listingId: testListingSale.id,
          bookingType: 'SALE_TOKEN',
          amount: 100000,
        });

      assert.strictEqual(bookRes.status, 201);
      const bookingId = bookRes.body.data.booking.id;

      // Seeker cancels
      const cancelRes = await request(app)
        .patch(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${seeker2Token}`)
        .send({ reason: 'Personal relocation delayed' });

      assert.strictEqual(cancelRes.status, 200);
      assert.strictEqual(cancelRes.body.success, true);
      assert.strictEqual(cancelRes.body.data.booking.status, BookingStatus.CANCELLED);

      // Verify listing is back to AVAILABLE
      const listing = await prisma.listing.findUnique({ where: { id: testListingSale.id } });
      assert.strictEqual(listing?.availabilityStatus, AvailabilityStatus.AVAILABLE);
      assert.strictEqual(listing?.bookedAt, null);
    });

    it('Complete changes availability to SOLD_OR_RENTED: Confirmed booking marked as COMPLETED updates property', async () => {
      // 1. Book the rental property
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 15);

      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${seeker1Token}`)
        .send({
          listingId: testListingRent.id,
          bookingType: 'RENT_RESERVATION',
          moveInDate: futureDate.toISOString(),
          leaseMonths: 11,
          amount: 45000,
        });

      assert.strictEqual(bookRes.status, 201);
      const bookingId = bookRes.body.data.booking.id;

      // 2. Owner confirms
      const confirmRes = await request(app)
        .patch(`/api/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${ownerToken}`);

      assert.strictEqual(confirmRes.status, 200);
      assert.strictEqual(confirmRes.body.data.booking.status, BookingStatus.CONFIRMED);

      // 3. Owner completes after lease signing
      const completeRes = await request(app)
        .patch(`/api/bookings/${bookingId}/complete`)
        .set('Authorization', `Bearer ${ownerToken}`);

      assert.strictEqual(completeRes.status, 200);
      assert.strictEqual(completeRes.body.data.booking.status, BookingStatus.COMPLETED);

      // 4. Verify property status is now SOLD_OR_RENTED
      const listing = await prisma.listing.findUnique({ where: { id: testListingRent.id } });
      assert.strictEqual(listing?.availabilityStatus, AvailabilityStatus.SOLD_OR_RENTED);
      assert.strictEqual(listing?.status, ListingStatus.SOLD_OR_RENTED);
    });
  });

  describe('4. High-Concurrency Stress Test (10 Simultaneous Requests)', () => {
    it('Ten simultaneous requests result in exactly ONE successful booking (and 9 receive HTTP 409)', async () => {
      // Create a fresh available property for concurrency testing
      const freshListing = await prisma.listing.create({
        data: {
          propertyCode: `BKG-CONCURRENCY-${Date.now()}`,
          title: 'Concurrency Benchmark Apartment',
          propertyType: PropertyType.APARTMENT,
          listingType: ListingType.SALE,
          price: new Prisma.Decimal(8000000),
          builtUpAreaSqft: new Prisma.Decimal(1400),
          description: 'Apartment dedicated for concurrency test.',
          address: 'Concurrency Lane',
          locality: 'Koramangala',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560034',
          latitude: new Prisma.Decimal(12.9352),
          longitude: new Prisma.Decimal(77.6245),
          contactName: 'Ramesh Owner',
          contactPhone: '+91 98765 43210',
          contactEmail: ownerUser.email,
          status: ListingStatus.APPROVED,
          availabilityStatus: AvailabilityStatus.AVAILABLE,
          ownerId: ownerUser.id,
        },
      });

      // Launch 10 simultaneous booking requests from seeker1 and seeker2
      const tokens = [
        seeker1Token, seeker2Token, seeker1Token, seeker2Token, seeker1Token,
        seeker2Token, seeker1Token, seeker2Token, seeker1Token, seeker2Token,
      ];

      const responses = await Promise.all(
        tokens.map((tok) =>
          request(app)
            .post('/api/bookings')
            .set('Authorization', `Bearer ${tok}`)
            .send({
              listingId: freshListing.id,
              bookingType: 'SALE_TOKEN',
              amount: 80000,
            })
        )
      );

      const successResponses = responses.filter((r) => r.status === 201);
      const conflictResponses = responses.filter((r) => r.status === 409);

      assert.strictEqual(
        successResponses.length,
        1,
        `Expected exactly 1 success out of 10 concurrent requests, but got ${successResponses.length}`
      );
      assert.strictEqual(
        conflictResponses.length,
        9,
        `Expected exactly 9 conflicts (409) out of 10 concurrent requests, but got ${conflictResponses.length}`
      );

      // Verify database state: exactly 1 active booking exists
      const activeBookings = await prisma.booking.findMany({
        where: {
          listingId: freshListing.id,
          status: { in: [BookingStatus.PENDING_OWNER, BookingStatus.CONFIRMED] },
        },
      });
      assert.strictEqual(activeBookings.length, 1);

      // Clean up freshListing
      await prisma.booking.deleteMany({ where: { listingId: freshListing.id } });
      await prisma.listing.delete({ where: { id: freshListing.id } });
    });
  });
});
