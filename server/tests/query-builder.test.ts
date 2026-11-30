import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildListingWhere,
  buildListingOrderBy,
  calculatePagination,
} from '../src/features/listings/listing-query-builder';
import { listingFilterSchema } from '../src/validations/listing.validation';
import { PropertyType, ListingType, ListingStatus, Prisma } from '@prisma/client';

type WhereItem = Record<string, unknown>;

function getConditions(where: Prisma.ListingWhereInput): WhereItem[] {
  if (Array.isArray(where.AND)) {
    return where.AND as unknown as WhereItem[];
  }
  if (where.AND) {
    return [where.AND as unknown as WhereItem];
  }
  return [];
}

describe('1. Pure Query-Builder Unit Tests', () => {
  describe('Individual Filters', () => {
    it('should generate default public approved status condition for empty filters', () => {
      const where = buildListingWhere({});
      assert.deepStrictEqual(where, {
        AND: [{ status: ListingStatus.APPROVED }],
      });
    });

    it('should search city and locality for general keyword queries', () => {
      const where = buildListingWhere({ q: 'Koramangala' });
      const conditions = getConditions(where);
      const qCondition = conditions.find((c: WhereItem) => 'OR' in c);
      assert.ok(qCondition);
      assert.deepStrictEqual(qCondition, {
        OR: [
          { city: { contains: 'Koramangala', mode: 'insensitive' } },
          { locality: { contains: 'Koramangala', mode: 'insensitive' } },
        ],
      });
    });

    it('should trigger exact PIN code search when q is exactly 6 digits', () => {
      const where = buildListingWhere({ q: '560034' });
      const conditions = getConditions(where);
      const pinCondition = conditions.find((c: WhereItem) => 'pinCode' in c);
      assert.deepStrictEqual(pinCondition, { pinCode: '560034' });
    });

    it('should not treat non-6-digit numeric strings as PIN codes', () => {
      const where3 = buildListingWhere({ q: '123' });
      const where7 = buildListingWhere({ q: '1234567' });

      assert.ok(getConditions(where3).some((c: WhereItem) => 'OR' in c));
      assert.ok(getConditions(where7).some((c: WhereItem) => 'OR' in c));
      assert.ok(!getConditions(where3).some((c: WhereItem) => 'pinCode' in c));
      assert.ok(!getConditions(where7).some((c: WhereItem) => 'pinCode' in c));
    });

    it('should handle minimum price filter with Prisma.Decimal', () => {
      const where = buildListingWhere({ minPrice: 5000000 });
      const priceCondition = getConditions(where).find((c: WhereItem) => 'price' in c);
      assert.ok(priceCondition && 'price' in priceCondition);
      assert.deepStrictEqual(priceCondition.price, {
        gte: new Prisma.Decimal(5000000),
      });
    });

    it('should handle maximum price filter with Prisma.Decimal', () => {
      const where = buildListingWhere({ maxPrice: 15000000 });
      const priceCondition = getConditions(where).find((c: WhereItem) => 'price' in c);
      assert.ok(priceCondition && 'price' in priceCondition);
      assert.deepStrictEqual(priceCondition.price, {
        lte: new Prisma.Decimal(15000000),
      });
    });

    it('should handle combined price range filter', () => {
      const where = buildListingWhere({ minPrice: 3000000, maxPrice: 8000000 });
      const priceCondition = getConditions(where).find((c: WhereItem) => 'price' in c);
      assert.ok(priceCondition && 'price' in priceCondition);
      assert.deepStrictEqual(priceCondition.price, {
        gte: new Prisma.Decimal(3000000),
        lte: new Prisma.Decimal(8000000),
      });
    });

    it('should handle single property type filter', () => {
      const where = buildListingWhere({ propertyType: PropertyType.APARTMENT });
      assert.ok(
        getConditions(where).some(
          (c: WhereItem) => 'propertyType' in c && c.propertyType === PropertyType.APARTMENT
        )
      );
    });

    it('should handle multiple property types with IN clause', () => {
      const where = buildListingWhere({
        propertyType: [PropertyType.APARTMENT, PropertyType.VILLA],
      });
      const propCondition = getConditions(where).find((c: WhereItem) => 'propertyType' in c);
      assert.deepStrictEqual(propCondition, {
        propertyType: { in: [PropertyType.APARTMENT, PropertyType.VILLA] },
      });
    });

    it('should handle listing type filter (SALE and RENT)', () => {
      const whereSale = buildListingWhere({ listingType: ListingType.SALE });
      const whereRent = buildListingWhere({ listingType: ListingType.RENT });

      assert.ok(
        getConditions(whereSale).some(
          (c: WhereItem) => 'listingType' in c && c.listingType === ListingType.SALE
        )
      );
      assert.ok(
        getConditions(whereRent).some(
          (c: WhereItem) => 'listingType' in c && c.listingType === ListingType.RENT
        )
      );
    });

    it('should handle exact bedroom count and 4+ bedrooms filter', () => {
      const where2Bhk = buildListingWhere({ bedrooms: 2 });
      const where4Plus = buildListingWhere({ bedrooms: '4+' });

      assert.ok(
        getConditions(where2Bhk).some((c: WhereItem) => 'bedrooms' in c && c.bedrooms === 2)
      );
      assert.ok(
        getConditions(where4Plus).some(
          (c: WhereItem) =>
            'bedrooms' in c &&
            c.bedrooms !== null &&
            typeof c.bedrooms === 'object' &&
            'gte' in c.bedrooms &&
            (c.bedrooms as { gte?: number }).gte === 4
        )
      );
    });

    it('should handle area range filters', () => {
      const where = buildListingWhere({ minArea: 1000, maxArea: 2500 });
      const areaCondition = getConditions(where).find((c: WhereItem) => 'builtUpAreaSqft' in c);
      assert.ok(areaCondition && 'builtUpAreaSqft' in areaCondition);
      assert.deepStrictEqual(areaCondition.builtUpAreaSqft, {
        gte: new Prisma.Decimal(1000),
        lte: new Prisma.Decimal(2500),
      });
    });

    it('should enforce strict AND semantics across multiple selected amenities', () => {
      const where = buildListingWhere({
        amenities: ['Swimming Pool', 'Gymnasium'],
      });
      const amenityConditions = getConditions(where).filter((c: WhereItem) => 'amenities' in c);
      // Both amenities must be individually required as separate AND conditions
      assert.strictEqual(amenityConditions.length, 2);
    });

    it('should handle bounding-box spatial filter', () => {
      const bbox: [number, number, number, number] = [12.8, 77.5, 13.1, 77.8];
      const where = buildListingWhere({ bbox });

      const latCondition = getConditions(where).find((c: WhereItem) => 'latitude' in c);
      const lngCondition = getConditions(where).find((c: WhereItem) => 'longitude' in c);

      assert.ok(latCondition && 'latitude' in latCondition);
      assert.ok(lngCondition && 'longitude' in lngCondition);
      assert.deepStrictEqual(latCondition.latitude, {
        gte: new Prisma.Decimal(12.8),
        lte: new Prisma.Decimal(13.1),
      });
      assert.deepStrictEqual(lngCondition.longitude, {
        gte: new Prisma.Decimal(77.5),
        lte: new Prisma.Decimal(77.8),
      });
    });

    it('should generate order by sorting with stable secondary sort key id', () => {
      assert.deepStrictEqual(buildListingOrderBy('newest'), [{ createdAt: 'desc' }, { id: 'asc' }]);
      assert.deepStrictEqual(buildListingOrderBy('price_asc'), [{ price: 'asc' }, { id: 'asc' }]);
      assert.deepStrictEqual(buildListingOrderBy('price_desc'), [{ price: 'desc' }, { id: 'asc' }]);
      assert.deepStrictEqual(buildListingOrderBy('area'), [
        { builtUpAreaSqft: 'desc' },
        { id: 'asc' },
      ]);
    });

    it('should calculate safe bounded pagination', () => {
      assert.deepStrictEqual(calculatePagination(1, 20), {
        skip: 0,
        take: 20,
        page: 1,
        pageSize: 20,
      });
      assert.deepStrictEqual(calculatePagination(3, 10), {
        skip: 20,
        take: 10,
        page: 3,
        pageSize: 10,
      });
      // Cap at max 50
      assert.deepStrictEqual(calculatePagination(1, 100), {
        skip: 0,
        take: 50,
        page: 1,
        pageSize: 50,
      });
    });
  });

  describe('Combination Tests (10 Mandatory Suites)', () => {
    it('Combo 1: City + SALE + Price range', () => {
      const where = buildListingWhere({
        q: 'Bengaluru',
        listingType: ListingType.SALE,
        minPrice: 5000000,
        maxPrice: 20000000,
      });
      const conditions = getConditions(where);
      assert.ok(conditions.some((c: WhereItem) => 'OR' in c));
      assert.ok(
        conditions.some((c: WhereItem) => 'listingType' in c && c.listingType === ListingType.SALE)
      );
      assert.ok(conditions.some((c: WhereItem) => 'price' in c));
    });

    it('Combo 2: PIN code + Property type + Bedroom filter', () => {
      const where = buildListingWhere({
        q: '560066',
        propertyType: PropertyType.APARTMENT,
        bedrooms: 3,
      });
      const conditions = getConditions(where);
      assert.ok(conditions.some((c: WhereItem) => 'pinCode' in c && c.pinCode === '560066'));
      assert.ok(conditions.some((c: WhereItem) => 'propertyType' in c));
      assert.ok(conditions.some((c: WhereItem) => 'bedrooms' in c && c.bedrooms === 3));
    });

    it('Combo 3: Multiple property types + Listing type + Area range', () => {
      const where = buildListingWhere({
        propertyType: [PropertyType.VILLA, PropertyType.HOUSE],
        listingType: ListingType.RENT,
        minArea: 2000,
        maxArea: 4500,
      });
      const conditions = getConditions(where);
      assert.ok(conditions.some((c: WhereItem) => 'propertyType' in c));
      assert.ok(
        conditions.some((c: WhereItem) => 'listingType' in c && c.listingType === ListingType.RENT)
      );
      assert.ok(conditions.some((c: WhereItem) => 'builtUpAreaSqft' in c));
    });

    it('Combo 4: Multiple amenities + Minimum price', () => {
      const where = buildListingWhere({
        amenities: ['Power Backup', 'Lift'],
        minPrice: 3500000,
      });
      assert.strictEqual(getConditions(where).filter((c: WhereItem) => 'amenities' in c).length, 2);
      assert.ok(getConditions(where).some((c: WhereItem) => 'price' in c));
    });

    it('Combo 5: Bounding box + SALE + Price range', () => {
      const where = buildListingWhere({
        bbox: [12.9, 77.5, 13.0, 77.7],
        listingType: ListingType.SALE,
        minPrice: 6000000,
        maxPrice: 12000000,
      });
      const conditions = getConditions(where);
      assert.ok(conditions.some((c: WhereItem) => 'latitude' in c));
      assert.ok(
        conditions.some((c: WhereItem) => 'listingType' in c && c.listingType === ListingType.SALE)
      );
      assert.ok(conditions.some((c: WhereItem) => 'price' in c));
    });

    it('Combo 6: Bounding box + Property type + Multiple amenities', () => {
      const where = buildListingWhere({
        bbox: [17.4, 78.3, 17.5, 78.5],
        propertyType: PropertyType.COMMERCIAL,
        amenities: ['24/7 Security', 'Visitor Parking'],
      });
      const conditions = getConditions(where);
      assert.ok(conditions.some((c: WhereItem) => 'latitude' in c));
      assert.ok(conditions.some((c: WhereItem) => 'propertyType' in c));
      assert.strictEqual(conditions.filter((c: WhereItem) => 'amenities' in c).length, 2);
    });

    it('Combo 7: Keyword + Price + Bedrooms + Sorting + Pagination', () => {
      const where = buildListingWhere({
        q: 'Indiranagar',
        minPrice: 80000,
        maxPrice: 150000,
        bedrooms: '4+',
      });
      const orderBy = buildListingOrderBy('price_asc');
      const pagination = calculatePagination(2, 15);
      const conditions = getConditions(where);

      assert.ok(conditions.some((c: WhereItem) => 'OR' in c));
      assert.ok(conditions.some((c: WhereItem) => 'price' in c));
      assert.ok(conditions.some((c: WhereItem) => 'bedrooms' in c));
      assert.deepStrictEqual(orderBy[0], { price: 'asc' });
      assert.strictEqual(pagination.skip, 15);
      assert.strictEqual(pagination.take, 15);
    });

    it('Combo 8: Empty or absent optional filters preserves default where', () => {
      const where = buildListingWhere(undefined, { status: ListingStatus.APPROVED });
      assert.deepStrictEqual(where, {
        AND: [{ status: ListingStatus.APPROVED }],
      });
    });

    it('Combo 9: All supported filters combined', () => {
      const where = buildListingWhere({
        q: 'Whitefield',
        minPrice: 5000000,
        maxPrice: 15000000,
        propertyType: [PropertyType.APARTMENT, PropertyType.VILLA],
        listingType: ListingType.SALE,
        bedrooms: 3,
        minArea: 1200,
        maxArea: 2400,
        amenities: ['Lift', 'Security'],
        bbox: [12.9, 77.7, 13.0, 77.8],
      });
      assert.ok(getConditions(where).length >= 8);
    });

    it('Combo 10: Public visibility condition remains mandatory regardless of user input', () => {
      const where = buildListingWhere({ q: 'HSR Layout' }, { status: ListingStatus.APPROVED });
      assert.ok(
        getConditions(where).some(
          (c: WhereItem) => 'status' in c && c.status === ListingStatus.APPROVED
        )
      );
    });
  });

  describe('Invalid Input Validation Tests', () => {
    it('should reject negative price in Zod validation', () => {
      const result = listingFilterSchema.safeParse({ minPrice: -500 });
      assert.strictEqual(result.success, false);
    });

    it('should reject minPrice greater than maxPrice', () => {
      const result = listingFilterSchema.safeParse({
        minPrice: 10000,
        maxPrice: 5000,
      });
      assert.strictEqual(result.success, false);
    });

    it('should reject negative area in Zod validation', () => {
      const result = listingFilterSchema.safeParse({ minArea: -200 });
      assert.strictEqual(result.success, false);
    });

    it('should reject minArea greater than maxArea', () => {
      const result = listingFilterSchema.safeParse({
        minArea: 3000,
        maxArea: 1500,
      });
      assert.strictEqual(result.success, false);
    });

    it('should reject malformed or inverted bounding box', () => {
      const invertedLat = listingFilterSchema.safeParse({ bbox: '15,70,10,75' });
      const invertedLng = listingFilterSchema.safeParse({ bbox: '10,80,15,70' });
      const malformed = listingFilterSchema.safeParse({ bbox: 'abc,def,ghi,jkl' });
      const outOfRange = listingFilterSchema.safeParse({ bbox: '-95,50,95,60' });

      assert.strictEqual(invertedLat.success, false);
      assert.strictEqual(invertedLng.success, false);
      assert.strictEqual(malformed.success, false);
      assert.strictEqual(outOfRange.success, false);
    });

    it('should reject page size over 50', () => {
      const result = listingFilterSchema.safeParse({ pageSize: 100 });
      assert.strictEqual(result.success, false);
    });

    it('should reject oversized keyword', () => {
      const result = listingFilterSchema.safeParse({
        q: 'a'.repeat(150),
      });
      assert.strictEqual(result.success, false);
    });
  });
});
