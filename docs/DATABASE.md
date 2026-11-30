# PlotPin — Database Architecture & Schema Reference

PostgreSQL 16 relational database schema managed via Prisma ORM (`server/prisma/schema.prisma`).

## Models & Entities

### 1. User (`users`)
- `id` (String / CUID, Primary Key)
- `email` (String, Unique)
- `passwordHash` (String)
- `name` (String)
- `phone` (String, Optional)
- `role` (Enum `Role`: `SEEKER`, `OWNER`, `ADMIN`)
- `createdAt`, `updatedAt` (DateTime)
- Relations: `listings`, `favorites`, `enquiries`, `bookingsAsSeeker`, `bookingsAsOwner`, `auditLogs`

### 2. Listing (`listings`)
- `id` (String / CUID, Primary Key)
- `propertyCode` (String, Unique, format `PRP-XXXXXX`)
- `ownerId` (String, FK -> User)
- `title` (String), `description` (String, Optional)
- `price` (Decimal 12, 2)
- `listingType` (Enum `ListingType`: `SALE`, `RENT`)
- `propertyType` (Enum `PropertyType`: `APARTMENT`, `HOUSE`, `VILLA`, `PLOT`, `COMMERCIAL`)
- `status` (Enum `ListingStatus`: `PENDING`, `APPROVED`, `REJECTED`, `SOLD_OR_RENTED`)
- `availabilityStatus` (Enum `AvailabilityStatus`: `AVAILABLE`, `BOOKED`, `SOLD_OR_RENTED` - Default `AVAILABLE`)
- `bookedAt` (DateTime, Optional)
- `bookingAmount` (Decimal 12, 2, Optional)
- `locality` (String), `city` (String), `state` (String), `pinCode` (String)
- `latitude` (Decimal 9, 6), `longitude` (Decimal 9, 6)
- `bedrooms`, `bathrooms`, `areaSqFt`
- Indexes: `[city]`, `[locality]`, `[state]`, `[state, city]`, `[status]`, `[availabilityStatus]`, `[availabilityStatus, status]`

### 3. Booking (`bookings`)
- `id` (String / CUID, Primary Key)
- `bookingCode` (String, Unique, format `BKG-YYYY-XXXXXX`)
- `listingId` (String, FK -> Listing)
- `seekerId` (String, FK -> User)
- `ownerId` (String, FK -> User)
- `bookingType` (Enum `BookingType`: `SALE_TOKEN`, `RENT_RESERVATION`)
- `amount` (Decimal 12, 2)
- `moveInDate` (DateTime, Optional)
- `leaseMonths` (Int, Optional)
- `status` (Enum `BookingStatus`: `PENDING_OWNER`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `COMPLETED` - Default `PENDING_OWNER`)
- `cancelReason` (String, Optional)
- `paymentStatus` (Enum `PaymentStatus`: `PENDING`, `MOCK_PAID`, `REFUNDED` - Default `PENDING`)
- `createdAt`, `updatedAt` (DateTime)
- Indexes: `[listingId]`, `[seekerId]`, `[ownerId]`, `[status]`, `[createdAt]`

## Partial Unique Index (PostgreSQL Concurrency Constraint)

To guarantee that at most **one active reservation** (`PENDING_OWNER` or `CONFIRMED`) can exist per property at any time:

```sql
CREATE UNIQUE INDEX "unique_active_listing_booking"
ON "bookings" ("listingId")
WHERE "status" IN ('PENDING_OWNER', 'CONFIRMED');
```

## Row-Level Concurrency Protection

During reservation creation (`POST /api/bookings`):
```sql
SELECT "id", "availabilityStatus", "status", "ownerId", "price"
FROM "listings"
WHERE "id" = $1
FOR UPDATE;
```
This row-level lock combined with the partial unique index provides **100% thread safety** against simultaneous race conditions under high concurrent booking traffic.
