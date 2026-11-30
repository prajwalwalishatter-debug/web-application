import { Prisma, PropertyType, ListingType, ListingStatus } from '@prisma/client';
import { getStateByNameOrAlias, findStateFuzzy, CITY_ALIASES } from '../../utils/india-states';

export interface ListingFilterParams {
  q?: string;
  city?: string;
  state?: string;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: PropertyType | PropertyType[];
  listingType?: ListingType;
  bedrooms?: number | '4+';
  minArea?: number;
  maxArea?: number;
  amenities?: string[];
  bbox?: [minLat: number, minLng: number, maxLat: number, maxLng: number];
}

export interface ListingQueryOptions {
  status?: ListingStatus;
  ownerId?: string;
}

export type ListingSortOption = 'newest' | 'price_asc' | 'price_desc' | 'area';

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

/**
 * Pure, deterministic query builder for Prisma Listing queries.
 * Contains NO database calls, network access, or side effects.
 * Produces an exact Prisma.ListingWhereInput filter condition.
 */
export function buildListingWhere(
  filters: ListingFilterParams = {},
  options: ListingQueryOptions = { status: ListingStatus.APPROVED }
): Prisma.ListingWhereInput {
  const andConditions: Prisma.ListingWhereInput[] = [];

  // 1. Mandatory Public Visibility / Status Filter
  if (options.status) {
    andConditions.push({ status: options.status });
  }

  // 2. Owner restriction (if querying owner-specific listings)
  if (options.ownerId) {
    andConditions.push({ ownerId: options.ownerId });
  }

  // 3. Keyword search (q): PIN code, State name/alias, or City/locality
  if (filters.q && filters.q.trim().length > 0) {
    const rawQ = filters.q.trim();
    // Rule A: Exactly 6 digits is treated strictly as a PIN-code search
    if (/^\d{6}$/.test(rawQ)) {
      andConditions.push({
        pinCode: rawQ,
      });
    } else {
      // Rule B: Check if keyword matches a State name or alias (e.g. "Kerala", "Orissa", "Maharashtr")
      const stateMatch =
        getStateByNameOrAlias(rawQ) || findStateFuzzy(rawQ)?.state;

      if (stateMatch) {
        andConditions.push({
          state: { equals: stateMatch.name, mode: 'insensitive' },
        });
      } else {
        // Rule C: Otherwise, match city or locality case-insensitively (supporting city aliases like "Bangalore")
        const resolvedCity = CITY_ALIASES[rawQ.toLowerCase()];
        if (resolvedCity) {
          andConditions.push({
            OR: [
              { city: { equals: resolvedCity, mode: 'insensitive' } },
              { city: { contains: rawQ, mode: 'insensitive' } },
              { locality: { contains: rawQ, mode: 'insensitive' } },
            ],
          });
        } else {
          andConditions.push({
            OR: [
              { city: { contains: rawQ, mode: 'insensitive' } },
              { locality: { contains: rawQ, mode: 'insensitive' } },
            ],
          });
        }
      }
    }
  }

  // 3b. Explicit State Filter
  if (filters.state && filters.state.trim().length > 0) {
    const resolvedState =
      getStateByNameOrAlias(filters.state) || findStateFuzzy(filters.state)?.state;
    const stateName = resolvedState ? resolvedState.name : filters.state.trim();
    andConditions.push({
      state: { equals: stateName, mode: 'insensitive' },
    });
  }

  // 3c. Explicit City Filter
  if (filters.city && filters.city.trim().length > 0) {
    const rawCity = filters.city.trim();
    const resolvedCity = CITY_ALIASES[rawCity.toLowerCase()] || rawCity;
    andConditions.push({
      city: { equals: resolvedCity, mode: 'insensitive' },
    });
  }

  // 4. Price range (minPrice, maxPrice) - Inclusive bounds
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const priceCondition: Prisma.DecimalFilter = {};
    if (filters.minPrice !== undefined) {
      priceCondition.gte = new Prisma.Decimal(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      priceCondition.lte = new Prisma.Decimal(filters.maxPrice);
    }
    andConditions.push({ price: priceCondition });
  }

  // 5. Property Type filter (Supports single or multiple enum values)
  if (filters.propertyType) {
    if (Array.isArray(filters.propertyType) && filters.propertyType.length > 0) {
      andConditions.push({
        propertyType: { in: filters.propertyType },
      });
    } else if (!Array.isArray(filters.propertyType)) {
      andConditions.push({
        propertyType: filters.propertyType,
      });
    }
  }

  // 6. Listing Type filter (SALE or RENT)
  if (filters.listingType) {
    andConditions.push({
      listingType: filters.listingType,
    });
  }

  // 7. Bedrooms filter (Exact integer or '4+' for 4 or more bedrooms)
  // Null bedroom values (e.g. PLOT or COMMERCIAL) are preserved and never coerced to zero
  if (filters.bedrooms !== undefined) {
    if (filters.bedrooms === '4+') {
      andConditions.push({
        bedrooms: { gte: 4 },
      });
    } else {
      andConditions.push({
        bedrooms: filters.bedrooms,
      });
    }
  }

  // 8. Area range in square feet (builtUpAreaSqft) - Inclusive bounds
  if (filters.minArea !== undefined || filters.maxArea !== undefined) {
    const areaCondition: Prisma.DecimalFilter = {};
    if (filters.minArea !== undefined) {
      areaCondition.gte = new Prisma.Decimal(filters.minArea);
    }
    if (filters.maxArea !== undefined) {
      areaCondition.lte = new Prisma.Decimal(filters.maxArea);
    }
    andConditions.push({ builtUpAreaSqft: areaCondition });
  }

  // 9. Amenities: Must have ALL selected amenities (AND semantics across join table)
  if (filters.amenities && filters.amenities.length > 0) {
    const uniqueAmenities = Array.from(new Set(filters.amenities.filter(Boolean)));
    for (const amenity of uniqueAmenities) {
      andConditions.push({
        amenities: {
          some: {
            OR: [
              { amenityId: amenity },
              { amenity: { name: { equals: amenity, mode: 'insensitive' } } },
            ],
          },
        },
      });
    }
  }

  // 10. Bounding box spatial search: bbox = [minLat, minLng, maxLat, maxLng]
  if (filters.bbox && filters.bbox.length === 4) {
    const [minLat, minLng, maxLat, maxLng] = filters.bbox;
    andConditions.push({
      latitude: {
        gte: new Prisma.Decimal(minLat),
        lte: new Prisma.Decimal(maxLat),
      },
      longitude: {
        gte: new Prisma.Decimal(minLng),
        lte: new Prisma.Decimal(maxLng),
      },
    });
  }

  return andConditions.length > 0 ? { AND: andConditions } : {};
}

/**
 * Pure builder for order-by sorting criteria.
 * Applies an explicit allowlist and includes a stable secondary sort key (`id: 'asc'`).
 */
export function buildListingOrderBy(
  sort: ListingSortOption = 'newest'
): Prisma.ListingOrderByWithRelationInput[] {
  switch (sort) {
    case 'price_asc':
      return [{ price: 'asc' }, { id: 'asc' }];
    case 'price_desc':
      return [{ price: 'desc' }, { id: 'asc' }];
    case 'area':
      return [{ builtUpAreaSqft: 'desc' }, { id: 'asc' }];
    case 'newest':
    default:
      return [{ createdAt: 'desc' }, { id: 'asc' }];
  }
}

/**
 * Pure helper to calculate safe, bounded skip and take values for pagination.
 */
export function calculatePagination(
  page = 1,
  pageSize = 20
): { skip: number; take: number; page: number; pageSize: number } {
  const safePage = Math.max(1, Math.floor(page || 1));
  const safePageSize = Math.min(50, Math.max(1, Math.floor(pageSize || 20)));
  const skip = (safePage - 1) * safePageSize;

  return {
    skip,
    take: safePageSize,
    page: safePage,
    pageSize: safePageSize,
  };
}
