import { ListingType, PropertyType } from '../types/listing.types';

/**
 * Format INR prices for property cards and detail views.
 * Examples:
 *   RENT: ₹25,000 / month, ₹1.2 Lakh / month
 *   SALE: ₹45 Lakh, ₹2.5 Crore, ₹85,000
 */
export function formatDisplayPrice(
  price: number | string | undefined | null,
  listingType: ListingType = 'SALE'
): string {
  if (price === undefined || price === null || price === '') {
    return 'Price on Request';
  }

  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(num)) return 'Price on Request';

  if (listingType === 'RENT') {
    if (num >= 100000) {
      const lakhs = (num / 100000).toFixed(1).replace(/\.0$/, '');
      return `₹${lakhs} L/mo`;
    }
    if (num >= 1000) {
      return `₹${num.toLocaleString('en-IN')}/mo`;
    }
    return `₹${num}/mo`;
  }

  // SALE formatting
  if (num >= 10000000) {
    const cr = (num / 10000000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1');
    return `₹${cr} Cr`;
  }
  if (num >= 100000) {
    const lakhs = (num / 100000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1');
    return `₹${lakhs} L`;
  }

  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Ultra-compact price formatting for map pin badges (e.g. ₹45L, ₹1.2Cr, ₹25K/mo).
 */
export function formatMapBadgePrice(
  price: number | string | undefined | null,
  listingType: ListingType = 'SALE'
): string {
  if (price === undefined || price === null || price === '') {
    return '₹?';
  }

  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(num)) return '₹?';

  if (listingType === 'RENT') {
    if (num >= 100000) {
      const lakhs = (num / 100000).toFixed(1).replace(/\.0$/, '');
      return `₹${lakhs}L/mo`;
    }
    if (num >= 1000) {
      const k = Math.round(num / 1000);
      return `₹${k}K/mo`;
    }
    return `₹${num}/mo`;
  }

  // SALE badge
  if (num >= 10000000) {
    const cr = (num / 10000000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1');
    return `₹${cr}Cr`;
  }
  if (num >= 100000) {
    const lakhs = (num / 100000).toFixed(1).replace(/\.0$/, '');
    return `₹${lakhs}L`;
  }

  return `₹${Math.round(num / 1000)}K`;
}

/**
 * Format built-up area in square feet.
 */
export function formatArea(sqft?: number | string | null): string | null {
  if (sqft === undefined || sqft === null || sqft === '') return null;
  const num = typeof sqft === 'string' ? parseFloat(sqft) : sqft;
  if (isNaN(num)) return null;
  return `${num.toLocaleString('en-IN')} sq.ft`;
}

/**
 * Human-readable property type label.
 */
export function formatPropertyType(type: PropertyType): string {
  switch (type) {
    case 'APARTMENT':
      return 'Apartment';
    case 'HOUSE':
      return 'Independent House';
    case 'VILLA':
      return 'Villa';
    case 'PLOT':
      return 'Plot / Land';
    case 'COMMERCIAL':
      return 'Commercial';
    default:
      return type;
  }
}
