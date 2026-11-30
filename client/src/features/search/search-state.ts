import { PropertyType, ListingType } from '../../types/listing.types';
import { getStateByNameOrAlias } from '../../utils/india-states';

export interface SearchState {
  q?: string;
  city?: string;
  state?: string;
  listingType: ListingType;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: PropertyType[];
  bedrooms?: number | '4+';
  minArea?: number;
  maxArea?: number;
  amenities?: string[];
  sort: 'newest' | 'price_asc' | 'price_desc' | 'area';
  minLat?: number;
  minLng?: number;
  maxLat?: number;
  maxLng?: number;
  zoom?: number;
  showBooked?: boolean;
  page: number;
  pageSize: number;
}

export interface BudgetPreset {
  id: string;
  label: string;
  minPrice?: number;
  maxPrice?: number;
}

export const VALID_PROPERTY_TYPES: PropertyType[] = [
  'APARTMENT',
  'HOUSE',
  'VILLA',
  'PLOT',
  'COMMERCIAL',
];

export const VALID_SORT_OPTIONS: SearchState['sort'][] = [
  'newest',
  'price_asc',
  'price_desc',
  'area',
];

export const DEFAULT_SEARCH_STATE: SearchState = {
  listingType: 'SALE',
  sort: 'newest',
  page: 1,
  pageSize: 20,
};

export const CITY_COORDINATES: Record<string, { lat: number; lng: number; zoom: number }> = {
  bengaluru: { lat: 12.9716, lng: 77.5946, zoom: 12 },
  bangalore: { lat: 12.9716, lng: 77.5946, zoom: 12 },
  hyderabad: { lat: 17.385, lng: 78.4867, zoom: 12 },
  pune: { lat: 18.5204, lng: 73.8567, zoom: 12 },
  mumbai: { lat: 19.076, lng: 72.8777, zoom: 12 },
  bombay: { lat: 19.076, lng: 72.8777, zoom: 12 },
  delhi: { lat: 28.7041, lng: 77.1025, zoom: 11 },
  'new delhi': { lat: 28.6139, lng: 77.209, zoom: 12 },
  chennai: { lat: 13.0827, lng: 80.2707, zoom: 12 },
  madras: { lat: 13.0827, lng: 80.2707, zoom: 12 },
  kolkata: { lat: 22.5726, lng: 88.3639, zoom: 12 },
  calcutta: { lat: 22.5726, lng: 88.3639, zoom: 12 },
  ahmedabad: { lat: 23.0225, lng: 72.5714, zoom: 12 },
  jaipur: { lat: 26.9124, lng: 75.7873, zoom: 12 },
  kochi: { lat: 9.9312, lng: 76.2673, zoom: 12 },
  cochin: { lat: 9.9312, lng: 76.2673, zoom: 12 },
  lucknow: { lat: 26.8467, lng: 80.9462, zoom: 12 },
  chandigarh: { lat: 30.7333, lng: 76.7794, zoom: 12 },
  noida: { lat: 28.5355, lng: 77.391, zoom: 12 },
  gurugram: { lat: 28.4595, lng: 77.0266, zoom: 12 },
  gurgaon: { lat: 28.4595, lng: 77.0266, zoom: 12 },
  surat: { lat: 21.1702, lng: 72.8311, zoom: 12 },
  indore: { lat: 22.7196, lng: 75.8577, zoom: 12 },
  nagpur: { lat: 21.1458, lng: 79.0882, zoom: 12 },
  bhopal: { lat: 23.2599, lng: 77.4126, zoom: 12 },
  patna: { lat: 25.5941, lng: 85.1376, zoom: 12 },
  vadodara: { lat: 22.3072, lng: 73.1812, zoom: 12 },
  visakhapatnam: { lat: 17.6868, lng: 83.2185, zoom: 12 },
  bhubaneswar: { lat: 20.2961, lng: 85.8245, zoom: 12 },
  coimbatore: { lat: 11.0168, lng: 76.9558, zoom: 12 },
  thiruvananthapuram: { lat: 8.5241, lng: 76.9366, zoom: 12 },
  panaji: { lat: 15.4909, lng: 73.8278, zoom: 13 },
  margao: { lat: 15.2832, lng: 73.9862, zoom: 13 },
  mysuru: { lat: 12.2958, lng: 76.6394, zoom: 12 },
  mangaluru: { lat: 12.9141, lng: 74.856, zoom: 12 },
  guwahati: { lat: 26.1445, lng: 91.7362, zoom: 12 },
  dehradun: { lat: 30.3165, lng: 78.0322, zoom: 12 },
  shimla: { lat: 31.1048, lng: 77.1734, zoom: 13 },
  srinagar: { lat: 34.0837, lng: 74.7973, zoom: 12 },
  leh: { lat: 34.1526, lng: 77.5771, zoom: 13 },
  amritsar: { lat: 31.634, lng: 74.8723, zoom: 12 },
  ranchi: { lat: 23.3441, lng: 85.3096, zoom: 12 },
  raipur: { lat: 21.2514, lng: 81.6296, zoom: 12 },
  puducherry: { lat: 11.9416, lng: 79.8083, zoom: 13 },
  pondicherry: { lat: 11.9416, lng: 79.8083, zoom: 13 },
};

export function getStateBoundingBox(stateName?: string): [number, number, number, number] | undefined {
  if (!stateName) return undefined;
  const match = getStateByNameOrAlias(stateName);
  return match?.bbox;
}

export function getStateCenter(stateName?: string): { lat: number; lng: number } | undefined {
  if (!stateName) return undefined;
  const match = getStateByNameOrAlias(stateName);
  return match?.center;
}

// Buy (SALE) Budget Presets
export const BUY_BUDGET_PRESETS: BudgetPreset[] = [
  { id: 'buy-under-25l', label: 'Under ₹25 L', maxPrice: 2500000 },
  { id: 'buy-25l-50l', label: '₹25 L – ₹50 L', minPrice: 2500000, maxPrice: 5000000 },
  { id: 'buy-50l-75l', label: '₹50 L – ₹75 L', minPrice: 5000000, maxPrice: 7500000 },
  { id: 'buy-75l-1cr', label: '₹75 L – ₹1 Cr', minPrice: 7500000, maxPrice: 10000000 },
  { id: 'buy-1cr-2cr', label: '₹1 Cr – ₹2 Cr', minPrice: 10000000, maxPrice: 20000000 },
  { id: 'buy-2cr-above', label: '₹2 Cr and above', minPrice: 20000000 },
];

// Rent (RENT) Budget Presets
export const RENT_BUDGET_PRESETS: BudgetPreset[] = [
  { id: 'rent-under-10k', label: 'Under ₹10 K', maxPrice: 10000 },
  { id: 'rent-10k-20k', label: '₹10 K – ₹20 K', minPrice: 10000, maxPrice: 20000 },
  { id: 'rent-20k-30k', label: '₹20 K – ₹30 K', minPrice: 20000, maxPrice: 30000 },
  { id: 'rent-30k-50k', label: '₹30 K – ₹50 K', minPrice: 30000, maxPrice: 50000 },
  { id: 'rent-50k-1l', label: '₹50 K – ₹1 L', minPrice: 50000, maxPrice: 100000 },
  { id: 'rent-1l-above', label: '₹1 L and above', minPrice: 100000 },
];

/**
 * Parses user input strings into exact numeric INR values.
 * Supports numbers, thousands (K), lakhs (L), and crores (Cr).
 * e.g. "45L" -> 4500000, "1.5Cr" -> 15000000, "25k" -> 25000.
 */
export function parseInrAmount(input: string | number | undefined | null): number | undefined {
  if (input === undefined || input === null || input === '') return undefined;
  if (typeof input === 'number') {
    return isNaN(input) || input < 0 ? undefined : Math.round(input);
  }

  const clean = input.trim().replace(/,/g, '').replace(/[₹\s]/g, '');
  if (!clean) return undefined;

  // Crore pattern: 1.5Cr, 2cr
  const crMatch = clean.match(/^([\d.]+)\s*(?:cr|crore|crores)$/i);
  if (crMatch && crMatch[1]) {
    const val = parseFloat(crMatch[1]);
    return isNaN(val) || val < 0 ? undefined : Math.round(val * 10000000);
  }

  // Lakh pattern: 45L, 75.5 lakh
  const lakhMatch = clean.match(/^([\d.]+)\s*(?:l|lac|lakh|lakhs)$/i);
  if (lakhMatch && lakhMatch[1]) {
    const val = parseFloat(lakhMatch[1]);
    return isNaN(val) || val < 0 ? undefined : Math.round(val * 100000);
  }

  // Thousand pattern: 25k, 50 thousand
  const kMatch = clean.match(/^([\d.]+)\s*(?:k|thousand)$/i);
  if (kMatch && kMatch[1]) {
    const val = parseFloat(kMatch[1]);
    return isNaN(val) || val < 0 ? undefined : Math.round(val * 1000);
  }

  const rawNum = parseFloat(clean);
  return isNaN(rawNum) || rawNum < 0 ? undefined : Math.round(rawNum);
}

/**
 * Format numeric INR value for human-readable labels and chips.
 * e.g. 4500000 -> "₹45 L", 12000000 -> "₹1.2 Cr", 25000 -> "₹25 K".
 */
export function formatInrCompact(num: number | undefined | null): string {
  if (num === undefined || num === null || isNaN(num)) return '';

  if (num >= 10000000) {
    const cr = (num / 10000000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1');
    return `₹${cr} Cr`;
  }
  if (num >= 100000) {
    const l = (num / 100000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1');
    return `₹${l} L`;
  }
  if (num >= 1000) {
    const k = Math.round(num / 1000);
    return `₹${k} K`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
}

/**
 * Check whether bedroom selection is valid for the current property types.
 * Bedroom controls are disabled when selected property types are strictly PLOT and/or COMMERCIAL.
 */
export function areBedroomsApplicable(types?: PropertyType[]): boolean {
  if (!types || types.length === 0) return true;
  const isAllPlotOrCommercial = types.every((t) => t === 'PLOT' || t === 'COMMERCIAL');
  return !isAllPlotOrCommercial;
}

/**
 * Pure normalization of search state ensuring valid bounds, enums, and dependencies.
 */
export function normalizeSearchState(input: Partial<SearchState>): SearchState {
  // 1. Listing Type (default: SALE)
  const listingType: ListingType =
    input.listingType === 'RENT' || input.listingType === 'SALE' ? input.listingType : 'SALE';

  // 2. Keyword
  const q = input.q?.trim() ? input.q.trim() : undefined;

  // 2b. Explicit City
  const city = input.city?.trim() ? input.city.trim() : undefined;

  // 2c. Explicit State
  const state = input.state?.trim() ? input.state.trim() : undefined;

  // 3. Property Types (distinct, validated, sorted for deterministic serialization)
  let propertyType: PropertyType[] | undefined = undefined;
  if (input.propertyType && Array.isArray(input.propertyType) && input.propertyType.length > 0) {
    const valid = Array.from(
      new Set(input.propertyType.filter((t): t is PropertyType => VALID_PROPERTY_TYPES.includes(t)))
    ).sort();
    if (valid.length > 0) {
      propertyType = valid;
    }
  }

  // 4. Bedrooms
  let bedrooms: number | '4+' | undefined = undefined;
  if (areBedroomsApplicable(propertyType)) {
    if (input.bedrooms === '4+') {
      bedrooms = '4+';
    } else if (typeof input.bedrooms === 'number' && input.bedrooms >= 1 && input.bedrooms <= 3) {
      bedrooms = input.bedrooms;
    }
  }

  // 5. Price bounds validation (min <= max, non-negative)
  const minPrice = input.minPrice !== undefined && input.minPrice >= 0 ? input.minPrice : undefined;
  let maxPrice = input.maxPrice !== undefined && input.maxPrice >= 0 ? input.maxPrice : undefined;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    // Invalidate invalid range by clearing max
    maxPrice = undefined;
  }

  // 6. Built-up Area bounds (minArea <= maxArea, non-negative)
  const minArea = input.minArea !== undefined && input.minArea >= 0 ? input.minArea : undefined;
  let maxArea = input.maxArea !== undefined && input.maxArea >= 0 ? input.maxArea : undefined;
  if (minArea !== undefined && maxArea !== undefined && minArea > maxArea) {
    maxArea = undefined;
  }

  // 7. Amenities (distinct, sorted, non-empty)
  let amenities: string[] | undefined = undefined;
  if (input.amenities && Array.isArray(input.amenities) && input.amenities.length > 0) {
    const cleanAmenities = Array.from(
      new Set(input.amenities.map((a) => a.trim()).filter((a) => a.length > 0))
    ).sort();
    if (cleanAmenities.length > 0) {
      amenities = cleanAmenities;
    }
  }

  // 8. Sort (default: newest)
  const sort: SearchState['sort'] =
    input.sort && VALID_SORT_OPTIONS.includes(input.sort) ? input.sort : 'newest';

  // 9. Coordinate Bounds
  let minLat = input.minLat;
  let minLng = input.minLng;
  let maxLat = input.maxLat;
  let maxLng = input.maxLng;

  if (
    typeof minLat === 'number' &&
    typeof minLng === 'number' &&
    typeof maxLat === 'number' &&
    typeof maxLng === 'number' &&
    !isNaN(minLat) &&
    !isNaN(minLng) &&
    !isNaN(maxLat) &&
    !isNaN(maxLng) &&
    minLat >= -90 &&
    maxLat <= 90 &&
    minLng >= -180 &&
    maxLng <= 180 &&
    minLat <= maxLat &&
    minLng <= maxLng
  ) {
    // Valid bbox
  } else {
    minLat = undefined;
    minLng = undefined;
    maxLat = undefined;
    maxLng = undefined;
  }

  // 10. Zoom
  let zoom = input.zoom;
  if (typeof zoom !== 'number' || isNaN(zoom) || zoom < 1 || zoom > 20) {
    zoom = undefined;
  }

  // 11. Pagination
  const page = typeof input.page === 'number' && input.page > 0 ? Math.floor(input.page) : 1;
  const pageSize =
    typeof input.pageSize === 'number' && input.pageSize > 0 && input.pageSize <= 50
      ? Math.floor(input.pageSize)
      : 20;

  return {
    q,
    city,
    state,
    listingType,
    minPrice,
    maxPrice,
    propertyType,
    bedrooms,
    minArea,
    maxArea,
    amenities,
    sort,
    minLat,
    minLng,
    maxLat,
    maxLng,
    zoom,
    showBooked: input.showBooked === true,
    page,
    pageSize,
  };
}

/**
 * Pure parser converting URLSearchParams or query string into canonical SearchState.
 */
export function parseSearchStateFromUrl(searchParams: URLSearchParams | string): SearchState {
  const params =
    typeof searchParams === 'string'
      ? new URLSearchParams(searchParams.replace(/^\?/, ''))
      : searchParams;

  const rawState: Partial<SearchState> = {};

  // Query text
  const q = params.get('q');
  if (q) rawState.q = q;

  // City text
  const city = params.get('city');
  if (city) rawState.city = city.trim();

  // State text
  const state = params.get('state');
  if (state) rawState.state = state.trim();

  // Listing Type
  const listingType = params.get('listingType');
  if (listingType === 'RENT' || listingType === 'SALE') {
    rawState.listingType = listingType;
  } else if (rawState.city && rawState.city.toLowerCase() === 'bengaluru') {
    rawState.listingType = 'RENT';
  }

  // Prices
  const minPrice = parseInrAmount(params.get('minPrice'));
  if (minPrice !== undefined) rawState.minPrice = minPrice;
  const maxPrice = parseInrAmount(params.get('maxPrice'));
  if (maxPrice !== undefined) rawState.maxPrice = maxPrice;

  // Property Types (support repeated params or comma-separated)
  const propTypes: PropertyType[] = [];
  params.getAll('propertyType').forEach((p) => {
    p.split(',').forEach((sub) => {
      const trimmed = sub.trim().toUpperCase() as PropertyType;
      if (VALID_PROPERTY_TYPES.includes(trimmed)) propTypes.push(trimmed);
    });
  });
  if (propTypes.length > 0) rawState.propertyType = propTypes;

  // Bedrooms
  const bedrooms = params.get('bedrooms');
  if (bedrooms === '4+' || bedrooms === '4 ' || bedrooms === '4%2B') {
    rawState.bedrooms = '4+';
  } else if (bedrooms) {
    const parsedBed = parseInt(bedrooms, 10);
    if (!isNaN(parsedBed) && parsedBed >= 1 && parsedBed <= 3) {
      rawState.bedrooms = parsedBed;
    }
  }

  // Built-up Area
  const minArea = params.get('minArea');
  if (minArea) {
    const parsedMinArea = parseFloat(minArea);
    if (!isNaN(parsedMinArea)) rawState.minArea = parsedMinArea;
  }
  const maxArea = params.get('maxArea');
  if (maxArea) {
    const parsedMaxArea = parseFloat(maxArea);
    if (!isNaN(parsedMaxArea)) rawState.maxArea = parsedMaxArea;
  }

  // Amenities (support repeated params or comma-separated)
  const amenitiesList: string[] = [];
  params.getAll('amenities').forEach((a) => {
    a.split(',').forEach((sub) => {
      const trimmed = sub.trim();
      if (trimmed) amenitiesList.push(trimmed);
    });
  });
  if (amenitiesList.length > 0) rawState.amenities = amenitiesList;

  // Sort
  const sort = params.get('sort');
  if (sort && VALID_SORT_OPTIONS.includes(sort as SearchState['sort'])) {
    rawState.sort = sort as SearchState['sort'];
  }

  // Coordinates (support individual minLat/minLng/maxLat/maxLng or bbox)
  const minLat = params.get('minLat');
  const minLng = params.get('minLng');
  const maxLat = params.get('maxLat');
  const maxLng = params.get('maxLng');
  if (minLat && minLng && maxLat && maxLng) {
    rawState.minLat = parseFloat(minLat);
    rawState.minLng = parseFloat(minLng);
    rawState.maxLat = parseFloat(maxLat);
    rawState.maxLng = parseFloat(maxLng);
  } else {
    const bbox = params.get('bbox');
    if (bbox) {
      const parts = bbox.split(',').map((p) => parseFloat(p.trim()));
      if (parts.length === 4 && parts.every((p) => !isNaN(p))) {
        rawState.minLat = parts[0];
        rawState.minLng = parts[1];
        rawState.maxLat = parts[2];
        rawState.maxLng = parts[3];
      }
    }
  }

  // Zoom
  const zoom = params.get('zoom');
  if (zoom) {
    const parsedZoom = parseInt(zoom, 10);
    if (!isNaN(parsedZoom)) rawState.zoom = parsedZoom;
  }

  // Show Booked
  const showBooked = params.get('showBooked');
  if (showBooked === 'true' || showBooked === '1') {
    rawState.showBooked = true;
  }

  // Page
  const page = params.get('page');
  if (page) {
    const parsedPage = parseInt(page, 10);
    if (!isNaN(parsedPage)) rawState.page = parsedPage;
  }

  return normalizeSearchState(rawState);
}

/**
 * Pure serializer converting SearchState into standard URLSearchParams.
 * Omits empty, default, or invalid values for clean, deterministic URLs.
 */
export function serializeSearchStateToUrl(state: SearchState): URLSearchParams {
  const norm = normalizeSearchState(state);
  const params = new URLSearchParams();

  if (norm.q) params.set('q', norm.q);
  if (norm.city) params.set('city', norm.city);
  if (norm.state) params.set('state', norm.state);
  params.set('listingType', norm.listingType);

  if (norm.minPrice !== undefined) params.set('minPrice', norm.minPrice.toString());
  if (norm.maxPrice !== undefined) params.set('maxPrice', norm.maxPrice.toString());

  if (norm.propertyType && norm.propertyType.length > 0) {
    norm.propertyType.forEach((t) => params.append('propertyType', t));
  }

  if (norm.bedrooms !== undefined) params.set('bedrooms', norm.bedrooms.toString());

  if (norm.minArea !== undefined) params.set('minArea', norm.minArea.toString());
  if (norm.maxArea !== undefined) params.set('maxArea', norm.maxArea.toString());

  if (norm.amenities && norm.amenities.length > 0) {
    norm.amenities.forEach((a) => params.append('amenities', a));
  }

  if (norm.sort !== 'newest') params.set('sort', norm.sort);

  if (
    norm.minLat !== undefined &&
    norm.minLng !== undefined &&
    norm.maxLat !== undefined &&
    norm.maxLng !== undefined
  ) {
    params.set('minLat', norm.minLat.toFixed(4));
    params.set('minLng', norm.minLng.toFixed(4));
    params.set('maxLat', norm.maxLat.toFixed(4));
    params.set('maxLng', norm.maxLng.toFixed(4));
  }

  if (norm.zoom !== undefined) params.set('zoom', norm.zoom.toString());
  if (norm.showBooked) params.set('showBooked', 'true');
  if (norm.page > 1) params.set('page', norm.page.toString());

  return params;
}

/**
 * Build URL query string for `/api/listings` endpoint.
 */
export function buildListingsRequestParams(state: SearchState): string {
  const norm = normalizeSearchState(state);
  const params = new URLSearchParams();

  if (norm.q) params.set('q', norm.q);
  if (norm.city) params.set('city', norm.city);
  if (norm.state) params.set('state', norm.state);
  params.set('listingType', norm.listingType);

  if (norm.minPrice !== undefined) params.set('minPrice', norm.minPrice.toString());
  if (norm.maxPrice !== undefined) params.set('maxPrice', norm.maxPrice.toString());

  if (norm.propertyType && norm.propertyType.length > 0) {
    norm.propertyType.forEach((t) => params.append('propertyType', t));
  }

  if (norm.bedrooms !== undefined) params.set('bedrooms', norm.bedrooms.toString());
  if (norm.minArea !== undefined) params.set('minArea', norm.minArea.toString());
  if (norm.maxArea !== undefined) params.set('maxArea', norm.maxArea.toString());

  if (norm.amenities && norm.amenities.length > 0) {
    norm.amenities.forEach((a) => params.append('amenities', a));
  }

  params.set('sort', norm.sort);
  params.set('page', norm.page.toString());
  params.set('pageSize', norm.pageSize.toString());

  if (
    norm.minLat !== undefined &&
    norm.minLng !== undefined &&
    norm.maxLat !== undefined &&
    norm.maxLng !== undefined
  ) {
    params.set(
      'bbox',
      `${norm.minLat.toFixed(6)},${norm.minLng.toFixed(6)},${norm.maxLat.toFixed(6)},${norm.maxLng.toFixed(6)}`
    );
  }

  if (norm.zoom !== undefined) params.set('zoom', norm.zoom.toString());
  if (norm.showBooked) params.set('showBooked', 'true');

  return params.toString();
}

/**
 * Build URL query string for `/api/listings/map` endpoint.
 * Note: uses same filters and spatial scope as listings, but omits page/pageSize to return all markers up to 500 cap.
 */
export function buildMapRequestParams(state: SearchState): string {
  const norm = normalizeSearchState(state);
  const params = new URLSearchParams();

  if (norm.q) params.set('q', norm.q);
  if (norm.city) params.set('city', norm.city);
  if (norm.state) params.set('state', norm.state);
  params.set('listingType', norm.listingType);

  if (norm.minPrice !== undefined) params.set('minPrice', norm.minPrice.toString());
  if (norm.maxPrice !== undefined) params.set('maxPrice', norm.maxPrice.toString());

  if (norm.propertyType && norm.propertyType.length > 0) {
    norm.propertyType.forEach((t) => params.append('propertyType', t));
  }

  if (norm.bedrooms !== undefined) params.set('bedrooms', norm.bedrooms.toString());
  if (norm.minArea !== undefined) params.set('minArea', norm.minArea.toString());
  if (norm.maxArea !== undefined) params.set('maxArea', norm.maxArea.toString());

  if (norm.amenities && norm.amenities.length > 0) {
    norm.amenities.forEach((a) => params.append('amenities', a));
  }

  if (
    norm.minLat !== undefined &&
    norm.minLng !== undefined &&
    norm.maxLat !== undefined &&
    norm.maxLng !== undefined
  ) {
    params.set(
      'bbox',
      `${norm.minLat.toFixed(6)},${norm.minLng.toFixed(6)},${norm.maxLat.toFixed(6)},${norm.maxLng.toFixed(6)}`
    );
  }

  if (norm.zoom !== undefined) params.set('zoom', norm.zoom.toString());
  if (norm.showBooked) params.set('showBooked', 'true');

  return params.toString();
}

export interface FilterChip {
  id: string;
  label: string;
  category: string;
  onRemove: () => void;
}

/**
 * Generate active filter chips metadata for the UI.
 */
export function getActiveFilterChips(
  state: SearchState,
  onUpdate: (updates: Partial<SearchState>) => void
): FilterChip[] {
  const chips: FilterChip[] = [];

  // Search keyword chip
  if (state.q) {
    chips.push({
      id: 'chip-q',
      category: 'Keyword',
      label: `"${state.q}"`,
      onRemove: () => onUpdate({ q: undefined, page: 1 }),
    });
  }

  // State Filter Chip
  if (state.state) {
    chips.push({
      id: 'chip-state',
      category: 'State',
      label: `State: ${state.state}`,
      onRemove: () => onUpdate({ state: undefined, page: 1 }),
    });
  }

  // City Filter Chip
  if (state.city) {
    chips.push({
      id: 'chip-city',
      category: 'City',
      label: `City: ${state.city}`,
      onRemove: () => onUpdate({ city: undefined, page: 1 }),
    });
  }

  // Budget Range Chip
  if (state.minPrice !== undefined || state.maxPrice !== undefined) {
    let budgetLabel = '';
    if (state.minPrice !== undefined && state.maxPrice !== undefined) {
      budgetLabel = `${formatInrCompact(state.minPrice)} – ${formatInrCompact(state.maxPrice)}`;
    } else if (state.minPrice !== undefined) {
      budgetLabel = `${formatInrCompact(state.minPrice)}+`;
    } else if (state.maxPrice !== undefined) {
      budgetLabel = `Up to ${formatInrCompact(state.maxPrice)}`;
    }

    chips.push({
      id: 'chip-budget',
      category: 'Budget',
      label: budgetLabel,
      onRemove: () => onUpdate({ minPrice: undefined, maxPrice: undefined, page: 1 }),
    });
  }

  // Property Types (Individual chip per selected type)
  if (state.propertyType && state.propertyType.length > 0) {
    state.propertyType.forEach((type) => {
      const typeLabels: Record<PropertyType, string> = {
        APARTMENT: 'Apartment',
        HOUSE: 'House',
        VILLA: 'Villa',
        PLOT: 'Plot',
        COMMERCIAL: 'Commercial',
      };
      chips.push({
        id: `chip-type-${type}`,
        category: 'Type',
        label: typeLabels[type] || type,
        onRemove: () => {
          const next = state.propertyType?.filter((t) => t !== type) || [];
          onUpdate({
            propertyType: next.length > 0 ? next : undefined,
            page: 1,
          });
        },
      });
    });
  }

  // Bedrooms Chip
  if (state.bedrooms !== undefined) {
    chips.push({
      id: 'chip-bedrooms',
      category: 'Bedrooms',
      label: state.bedrooms === '4+' ? '4+ BHK' : `${state.bedrooms} BHK`,
      onRemove: () => onUpdate({ bedrooms: undefined, page: 1 }),
    });
  }

  // Built-up Area Chip
  if (state.minArea !== undefined || state.maxArea !== undefined) {
    let areaLabel = '';
    if (state.minArea !== undefined && state.maxArea !== undefined) {
      areaLabel = `${state.minArea} – ${state.maxArea} sq ft`;
    } else if (state.minArea !== undefined) {
      areaLabel = `${state.minArea}+ sq ft`;
    } else if (state.maxArea !== undefined) {
      areaLabel = `Up to ${state.maxArea} sq ft`;
    }

    chips.push({
      id: 'chip-area',
      category: 'Area',
      label: areaLabel,
      onRemove: () => onUpdate({ minArea: undefined, maxArea: undefined, page: 1 }),
    });
  }

  // Selected Amenities (Individual chip per amenity)
  if (state.amenities && state.amenities.length > 0) {
    state.amenities.forEach((amenity) => {
      chips.push({
        id: `chip-amenity-${amenity}`,
        category: 'Amenity',
        label: amenity,
        onRemove: () => {
          const next = state.amenities?.filter((a) => a !== amenity) || [];
          onUpdate({
            amenities: next.length > 0 ? next : undefined,
            page: 1,
          });
        },
      });
    });
  }

  // Non-default Sort Chip
  if (state.sort && state.sort !== 'newest') {
    const sortLabels: Record<SearchState['sort'], string> = {
      newest: 'Newest',
      price_asc: 'Price: Low to High',
      price_desc: 'Price: High to Low',
      area: 'Area: Largest',
    };
    chips.push({
      id: 'chip-sort',
      category: 'Sort',
      label: sortLabels[state.sort] || state.sort,
      onRemove: () => onUpdate({ sort: 'newest', page: 1 }),
    });
  }

  return chips;
}
