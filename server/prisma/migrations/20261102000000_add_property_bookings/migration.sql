-- CreateEnum
CREATE TYPE "AvailabilityStatus" AS ENUM ('AVAILABLE', 'BOOKED', 'SOLD_OR_RENTED');

-- CreateEnum
CREATE TYPE "BookingType" AS ENUM ('SALE_TOKEN', 'RENT_RESERVATION');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING_OWNER', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('MOCK_PAID', 'REFUNDED', 'PENDING');

-- AlterTable
ALTER TABLE "listings" ADD COLUMN "availabilityStatus" "AvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE',
ADD COLUMN "bookedAt" TIMESTAMP(3),
ADD COLUMN "bookingAmount" DECIMAL(14,2);

-- CreateTable
CREATE TABLE "bookings" (
    "id" TEXT NOT NULL,
    "bookingCode" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "seekerId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "bookingType" "BookingType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "moveInDate" TIMESTAMP(3),
    "leaseMonths" INTEGER,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING_OWNER',
    "cancelReason" TEXT,
    "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'MOCK_PAID',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bookings_bookingCode_key" ON "bookings"("bookingCode");

-- CreateIndex
CREATE INDEX "bookings_listingId_idx" ON "bookings"("listingId");

-- CreateIndex
CREATE INDEX "bookings_seekerId_idx" ON "bookings"("seekerId");

-- CreateIndex
CREATE INDEX "bookings_ownerId_idx" ON "bookings"("ownerId");

-- CreateIndex
CREATE INDEX "bookings_status_idx" ON "bookings"("status");

-- CreateIndex
CREATE INDEX "bookings_createdAt_idx" ON "bookings"("createdAt");

-- CreatePartialUniqueIndex for active bookings (Strict Concurrency Protection)
CREATE UNIQUE INDEX "unique_active_listing_booking" ON "bookings"("listingId") WHERE "status" IN ('PENDING_OWNER', 'CONFIRMED');

-- CreateIndex
CREATE INDEX "listings_availabilityStatus_idx" ON "listings"("availabilityStatus");

-- CreateIndex
CREATE INDEX "listings_availabilityStatus_status_idx" ON "listings"("availabilityStatus", "status");

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_seekerId_fkey" FOREIGN KEY ("seekerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
