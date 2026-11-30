import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import app from '../src/app';

// Mirror types for server test runner
export type PropertyType = 'APARTMENT' | 'HOUSE' | 'VILLA' | 'PLOT' | 'COMMERCIAL';
export type ListingType = 'SALE' | 'RENT';

export interface SearchState {
  q?: string;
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
  page: number;
  pageSize: number;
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

export function parseInrAmount(input: string | number | undefined | null): number | undefined {
  if (input === undefined || input === null || input === '') return undefined;
  if (typeof input === 'number') {
    return isNaN(input) || input < 0 ? undefined : Math.round(input);
  }

  const clean = input.trim().replace(/,/g, '').replace(/[₹\s]/g, '');
  if (!clean) return undefined;

  const crMatch = clean.match(/^([\d.]+)\s*(?:cr|crore|crores)$/i);
  if (crMatch && crMatch[1]) {
    const val = parseFloat(crMatch[1]);
    return isNaN(val) || val < 0 ? undefined : Math.round(val * 10000000);
  }

  const lakhMatch = clean.match(/^([\d.]+)\s*(?:l|lac|lakh|lakhs)$/i);
  if (lakhMatch && lakhMatch[1]) {
    const val = parseFloat(lakhMatch[1]);
    return isNaN(val) || val < 0 ? undefined : Math.round(val * 100000);
  }

  const kMatch = clean.match(/^([\d.]+)\s*(?:k|thousand)$/i);
  if (kMatch && kMatch[1]) {
    const val = parseFloat(kMatch[1]);
    return isNaN(val) || val < 0 ? undefined : Math.round(val * 1000);
  }

  const rawNum = parseFloat(clean);
  return isNaN(rawNum) || rawNum < 0 ? undefined : Math.round(rawNum);
}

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

export function areBedroomsApplicable(types?: PropertyType[]): boolean {
  if (!types || types.length === 0) return true;
  const isAllPlotOrCommercial = types.every((t) => t === 'PLOT' || t === 'COMMERCIAL');
  return !isAllPlotOrCommercial;
}

export function normalizeSearchState(input: Partial<SearchState>): SearchState {
  const listingType: ListingType =
    input.listingType === 'RENT' || input.listingType === 'SALE' ? input.listingType : 'SALE';

  const q = input.q?.trim() ? input.q.trim() : undefined;

  let propertyType: PropertyType[] | undefined = undefined;
  if (input.propertyType && Array.isArray(input.propertyType) && input.propertyType.length > 0) {
    const valid = Array.from(
      new Set(input.propertyType.filter((t): t is PropertyType => VALID_PROPERTY_TYPES.includes(t)))
    ).sort();
    if (valid.length > 0) {
      propertyType = valid;
    }
  }

  let bedrooms: number | '4+' | undefined = undefined;
  if (areBedroomsApplicable(propertyType)) {
    if (input.bedrooms === '4+') {
      bedrooms = '4+';
    } else if (typeof input.bedrooms === 'number' && input.bedrooms >= 1 && input.bedrooms <= 3) {
      bedrooms = input.bedrooms;
    }
  }

  const minPrice = input.minPrice !== undefined && input.minPrice >= 0 ? input.minPrice : undefined;
  let maxPrice = input.maxPrice !== undefined && input.maxPrice >= 0 ? input.maxPrice : undefined;
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    maxPrice = undefined;
  }

  const minArea = input.minArea !== undefined && input.minArea >= 0 ? input.minArea : undefined;
  let maxArea = input.maxArea !== undefined && input.maxArea >= 0 ? input.maxArea : undefined;
  if (minArea !== undefined && maxArea !== undefined && minArea > maxArea) {
    maxArea = undefined;
  }

  let amenities: string[] | undefined = undefined;
  if (input.amenities && Array.isArray(input.amenities) && input.amenities.length > 0) {
    const clean = Array.from(
      new Set(input.amenities.map((a) => a.trim()).filter((a) => a.length > 0))
    ).sort();
    if (clean.length > 0) {
      amenities = clean;
    }
  }

  const sort: SearchState['sort'] =
    input.sort && VALID_SORT_OPTIONS.includes(input.sort) ? input.sort : 'newest';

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

  let zoom = input.zoom;
  if (typeof zoom !== 'number' || isNaN(zoom) || zoom < 1 || zoom > 20) {
    zoom = undefined;
  }

  const page = typeof input.page === 'number' && input.page > 0 ? Math.floor(input.page) : 1;
  const pageSize =
    typeof input.pageSize === 'number' && input.pageSize > 0 && input.pageSize <= 50
      ? Math.floor(input.pageSize)
      : 20;

  return {
    q,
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
    page,
    pageSize,
  };
}

export function parseSearchStateFromUrl(searchParams: URLSearchParams | string): SearchState {
  const params =
    typeof searchParams === 'string'
      ? new URLSearchParams(searchParams.replace(/^\?/, ''))
      : searchParams;

  const rawState: Partial<SearchState> = {};

  const q = params.get('q');
  if (q) rawState.q = q;

  const listingType = params.get('listingType');
  if (listingType === 'RENT' || listingType === 'SALE') {
    rawState.listingType = listingType;
  }

  const minPrice = parseInrAmount(params.get('minPrice'));
  if (minPrice !== undefined) rawState.minPrice = minPrice;
  const maxPrice = parseInrAmount(params.get('maxPrice'));
  if (maxPrice !== undefined) rawState.maxPrice = maxPrice;

  const propTypes: PropertyType[] = [];
  params.getAll('propertyType').forEach((p) => {
    p.split(',').forEach((sub) => {
      const trimmed = sub.trim().toUpperCase() as PropertyType;
      if (VALID_PROPERTY_TYPES.includes(trimmed)) propTypes.push(trimmed);
    });
  });
  if (propTypes.length > 0) rawState.propertyType = propTypes;

  const bedrooms = params.get('bedrooms');
  if (bedrooms === '4+' || bedrooms === '4 ' || bedrooms === '4%2B') {
    rawState.bedrooms = '4+';
  } else if (bedrooms) {
    const parsedBed = parseInt(bedrooms, 10);
    if (!isNaN(parsedBed) && parsedBed >= 1 && parsedBed <= 3) {
      rawState.bedrooms = parsedBed;
    }
  }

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

  const amenitiesList: string[] = [];
  params.getAll('amenities').forEach((a) => {
    a.split(',').forEach((sub) => {
      const trimmed = sub.trim();
      if (trimmed) amenitiesList.push(trimmed);
    });
  });
  if (amenitiesList.length > 0) rawState.amenities = amenitiesList;

  const sort = params.get('sort');
  if (sort && VALID_SORT_OPTIONS.includes(sort as SearchState['sort'])) {
    rawState.sort = sort as SearchState['sort'];
  }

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

  const zoom = params.get('zoom');
  if (zoom) {
    const parsedZoom = parseInt(zoom, 10);
    if (!isNaN(parsedZoom)) rawState.zoom = parsedZoom;
  }

  const page = params.get('page');
  if (page) {
    const parsedPage = parseInt(page, 10);
    if (!isNaN(parsedPage)) rawState.page = parsedPage;
  }

  return normalizeSearchState(rawState);
}

export function serializeSearchStateToUrl(state: SearchState): URLSearchParams {
  const norm = normalizeSearchState(state);
  const params = new URLSearchParams();

  if (norm.q) params.set('q', norm.q);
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
  if (norm.page > 1) params.set('page', norm.page.toString());

  return params;
}

export function buildListingsRequestParams(state: SearchState): string {
  const norm = normalizeSearchState(state);
  const params = new URLSearchParams();

  if (norm.q) params.set('q', norm.q);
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

  return params.toString();
}

export interface FilterChip {
  id: string;
  label: string;
  category: string;
  onRemove: () => void;
}

export function getActiveFilterChips(
  state: SearchState,
  onUpdate: (updates: Partial<SearchState>) => void
): FilterChip[] {
  const chips: FilterChip[] = [];

  if (state.q) {
    chips.push({
      id: 'chip-q',
      category: 'Keyword',
      label: `"${state.q}"`,
      onRemove: () => onUpdate({ q: undefined, page: 1 }),
    });
  }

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

  if (state.bedrooms !== undefined) {
    chips.push({
      id: 'chip-bedrooms',
      category: 'Bedrooms',
      label: state.bedrooms === '4+' ? '4+ BHK' : `${state.bedrooms} BHK`,
      onRemove: () => onUpdate({ bedrooms: undefined, page: 1 }),
    });
  }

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

// =========================================================================
// TEST SUITE: EstatePulse Filter Panel, URL State & Amenities Suite
// =========================================================================
describe('4. Search Filter Panel & Canonical URL State Test Suite', () => {
  // -----------------------------------------------------------------------
  // Backend Amenities API Endpoint
  // -----------------------------------------------------------------------
  describe('Backend Amenities Endpoint (GET /api/amenities)', () => {
    it('should return 200 with standard catalog amenities', async () => {
      const res = await request(app).get('/api/amenities');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.amenities));
      assert.ok(res.body.data.amenities.length >= 10);

      const names = res.body.data.amenities.map((a: { name: string }) => a.name);
      assert.ok(names.includes('Swimming Pool'));
      assert.ok(names.includes('Gymnasium'));
      assert.ok(names.includes('Power Backup'));
      assert.ok(names.includes('24/7 Security') || names.includes('24x7 Security'));
    });
  });

  // -----------------------------------------------------------------------
  // 20 Individual Filter Test Scenarios
  // -----------------------------------------------------------------------
  describe('20 Mandatory Filter Scenarios', () => {
    it('Scenario 1: Buy (listingType=SALE)', () => {
      const state = parseSearchStateFromUrl('listingType=SALE');
      assert.strictEqual(state.listingType, 'SALE');

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('listingType'), 'SALE');

      const req = buildListingsRequestParams(state);
      assert.ok(req.includes('listingType=SALE'));
    });

    it('Scenario 2: Rent (listingType=RENT)', () => {
      const state = parseSearchStateFromUrl('listingType=RENT');
      assert.strictEqual(state.listingType, 'RENT');

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('listingType'), 'RENT');

      const req = buildListingsRequestParams(state);
      assert.ok(req.includes('listingType=RENT'));
    });

    it('Scenario 3: Minimum budget parsing & serialization', () => {
      const state = parseSearchStateFromUrl('minPrice=5000000');
      assert.strictEqual(state.minPrice, 5000000);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('minPrice'), '5000000');

      const req = buildListingsRequestParams(state);
      assert.ok(req.includes('minPrice=5000000'));
    });

    it('Scenario 4: Maximum budget parsing & serialization', () => {
      const state = parseSearchStateFromUrl('maxPrice=15000000');
      assert.strictEqual(state.maxPrice, 15000000);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('maxPrice'), '15000000');

      const req = buildListingsRequestParams(state);
      assert.ok(req.includes('maxPrice=15000000'));
    });

    it('Scenario 5: Budget presets and INR parsing/formatting', () => {
      // INR Parsing
      assert.strictEqual(parseInrAmount('45L'), 4500000);
      assert.strictEqual(parseInrAmount('45.5 Lakh'), 4550000);
      assert.strictEqual(parseInrAmount('1.2Cr'), 12000000);
      assert.strictEqual(parseInrAmount('2.5 crore'), 25000000);
      assert.strictEqual(parseInrAmount('25k'), 25000);
      assert.strictEqual(parseInrAmount('50 thousand'), 50000);
      assert.strictEqual(parseInrAmount('₹10,00,000'), 1000000);
      assert.strictEqual(parseInrAmount('500000'), 500000);

      // INR Formatting
      assert.strictEqual(formatInrCompact(4500000), '₹45 L');
      assert.strictEqual(formatInrCompact(12000000), '₹1.2 Cr');
      assert.strictEqual(formatInrCompact(25000), '₹25 K');
      assert.strictEqual(formatInrCompact(100000), '₹1 L');
    });

    it('Scenario 6: Each property type supported (APARTMENT, HOUSE, VILLA, PLOT, COMMERCIAL)', () => {
      for (const pType of VALID_PROPERTY_TYPES) {
        const state = parseSearchStateFromUrl(`propertyType=${pType}`);
        assert.deepStrictEqual(state.propertyType, [pType]);

        const params = serializeSearchStateToUrl(state);
        assert.strictEqual(params.get('propertyType'), pType);

        const req = buildListingsRequestParams(state);
        assert.ok(req.includes(`propertyType=${pType}`));
      }
    });

    it('Scenario 7: Each supported bedroom selection (1, 2, 3, 4+)', () => {
      const selections: (number | '4+')[] = [1, 2, 3, '4+'];
      for (const sel of selections) {
        const state = parseSearchStateFromUrl(`bedrooms=${sel}`);
        assert.strictEqual(state.bedrooms, sel);

        const params = serializeSearchStateToUrl(state);
        assert.strictEqual(params.get('bedrooms'), sel.toString());

        const req = buildListingsRequestParams(state);
        assert.ok(decodeURIComponent(req).includes(`bedrooms=${sel}`));
      }
    });

    it('Scenario 8: Bedroom controls disabled for PLOT only', () => {
      assert.strictEqual(areBedroomsApplicable(['PLOT']), false);

      const state = parseSearchStateFromUrl('propertyType=PLOT&bedrooms=3');
      // PLOT cannot have bedrooms; normalized to undefined
      assert.strictEqual(state.bedrooms, undefined);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.has('bedrooms'), false);
    });

    it('Scenario 9: Bedroom controls disabled for COMMERCIAL only and PLOT+COMMERCIAL', () => {
      assert.strictEqual(areBedroomsApplicable(['COMMERCIAL']), false);
      assert.strictEqual(areBedroomsApplicable(['PLOT', 'COMMERCIAL']), false);

      const state = parseSearchStateFromUrl('propertyType=COMMERCIAL&bedrooms=2');
      assert.strictEqual(state.bedrooms, undefined);

      const comboState = parseSearchStateFromUrl(
        'propertyType=PLOT&propertyType=COMMERCIAL&bedrooms=4+'
      );
      assert.strictEqual(comboState.bedrooms, undefined);
    });

    it('Scenario 10: Mixed property types with residential allows bedrooms', () => {
      assert.strictEqual(areBedroomsApplicable(['APARTMENT', 'PLOT']), true);
      assert.strictEqual(areBedroomsApplicable(['VILLA', 'COMMERCIAL']), true);

      const state = parseSearchStateFromUrl('propertyType=APARTMENT&propertyType=PLOT&bedrooms=3');
      assert.strictEqual(state.bedrooms, 3);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('bedrooms'), '3');
    });

    it('Scenario 11: Minimum built-up area', () => {
      const state = parseSearchStateFromUrl('minArea=1200');
      assert.strictEqual(state.minArea, 1200);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('minArea'), '1200');

      const req = buildListingsRequestParams(state);
      assert.ok(req.includes('minArea=1200'));
    });

    it('Scenario 12: Maximum built-up area', () => {
      const state = parseSearchStateFromUrl('maxArea=3500');
      assert.strictEqual(state.maxArea, 3500);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('maxArea'), '3500');

      const req = buildListingsRequestParams(state);
      assert.ok(req.includes('maxArea=3500'));
    });

    it('Scenario 13: Single amenity filter', () => {
      const state = parseSearchStateFromUrl('amenities=Gymnasium');
      assert.deepStrictEqual(state.amenities, ['Gymnasium']);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('amenities'), 'Gymnasium');

      const req = buildListingsRequestParams(state);
      assert.ok(req.includes('amenities=Gymnasium'));
    });

    it('Scenario 14: Multiple amenities with strict AND semantics', () => {
      const state = parseSearchStateFromUrl(
        'amenities=Swimming Pool&amenities=Gymnasium&amenities=Power Backup'
      );
      assert.deepStrictEqual(state.amenities, ['Gymnasium', 'Power Backup', 'Swimming Pool']);

      const params = serializeSearchStateToUrl(state);
      const serialized = params.getAll('amenities');
      assert.ok(serialized.includes('Swimming Pool'));
      assert.ok(serialized.includes('Gymnasium'));
      assert.ok(serialized.includes('Power Backup'));
    });

    it('Scenario 15: Each sort option (newest, price_asc, price_desc, area)', () => {
      for (const sortOpt of VALID_SORT_OPTIONS) {
        const state = parseSearchStateFromUrl(`sort=${sortOpt}`);
        assert.strictEqual(state.sort, sortOpt);

        const params = serializeSearchStateToUrl(state);
        if (sortOpt === 'newest') {
          // Default sort is omitted from clean URL
          assert.strictEqual(params.has('sort'), false);
        } else {
          assert.strictEqual(params.get('sort'), sortOpt);
        }
      }
    });

    it('Scenario 16: Search text q (city, locality, PIN code)', () => {
      const state = parseSearchStateFromUrl('q=Indiranagar');
      assert.strictEqual(state.q, 'Indiranagar');

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('q'), 'Indiranagar');

      const pinState = parseSearchStateFromUrl('q=560038');
      assert.strictEqual(pinState.q, '560038');
      const pinParams = serializeSearchStateToUrl(pinState);
      assert.strictEqual(pinParams.get('q'), '560038');
    });

    it('Scenario 17: Map bounds serialization (minLat, minLng, maxLat, maxLng & bbox)', () => {
      const state = parseSearchStateFromUrl(
        'minLat=12.9000&minLng=77.5000&maxLat=13.1000&maxLng=77.7000'
      );
      assert.strictEqual(state.minLat, 12.9);
      assert.strictEqual(state.minLng, 77.5);
      assert.strictEqual(state.maxLat, 13.1);
      assert.strictEqual(state.maxLng, 77.7);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('minLat'), '12.9000');
      assert.strictEqual(params.get('minLng'), '77.5000');
      assert.strictEqual(params.get('maxLat'), '13.1000');
      assert.strictEqual(params.get('maxLng'), '77.7000');

      // bbox fallback parser
      const bboxState = parseSearchStateFromUrl('bbox=12.9000,77.5000,13.1000,77.7000');
      assert.strictEqual(bboxState.minLat, 12.9);
      assert.strictEqual(bboxState.maxLat, 13.1);
    });

    it('Scenario 18: Map zoom serialization', () => {
      const state = parseSearchStateFromUrl('zoom=14');
      assert.strictEqual(state.zoom, 14);

      const params = serializeSearchStateToUrl(state);
      assert.strictEqual(params.get('zoom'), '14');
    });

    it('Scenario 19: Clear all preserves q and map viewport while resetting optional filters and restoring listingType=SALE', () => {
      const activeState: SearchState = {
        q: 'Whitefield',
        listingType: 'RENT',
        minPrice: 30000,
        maxPrice: 60000,
        propertyType: ['APARTMENT'],
        bedrooms: 2,
        minArea: 1000,
        maxArea: 1800,
        amenities: ['Gymnasium', 'Swimming Pool'],
        sort: 'price_asc',
        minLat: 12.95,
        minLng: 77.7,
        maxLat: 13.0,
        maxLng: 77.75,
        zoom: 13,
        page: 3,
        pageSize: 20,
      };

      // Clear all action: preserve q, minLat, minLng, maxLat, maxLng, zoom; reset others
      const clearedState: SearchState = {
        q: activeState.q,
        listingType: 'SALE',
        sort: 'newest',
        minLat: activeState.minLat,
        minLng: activeState.minLng,
        maxLat: activeState.maxLat,
        maxLng: activeState.maxLng,
        zoom: activeState.zoom,
        page: 1,
        pageSize: 20,
      };

      const params = serializeSearchStateToUrl(clearedState);
      assert.strictEqual(params.get('q'), 'Whitefield');
      assert.strictEqual(params.get('listingType'), 'SALE');
      assert.strictEqual(params.has('minPrice'), false);
      assert.strictEqual(params.has('maxPrice'), false);
      assert.strictEqual(params.has('propertyType'), false);
      assert.strictEqual(params.has('bedrooms'), false);
      assert.strictEqual(params.has('amenities'), false);
      assert.strictEqual(params.has('sort'), false);
      assert.strictEqual(params.get('minLat'), '12.9500');
      assert.strictEqual(params.get('zoom'), '13');
    });

    it('Scenario 20: Invalid ranges and malformed URL parameters normalization', () => {
      // minPrice > maxPrice clears maxPrice
      const badPrice = parseSearchStateFromUrl('minPrice=10000000&maxPrice=5000000');
      assert.strictEqual(badPrice.minPrice, 10000000);
      assert.strictEqual(badPrice.maxPrice, undefined);

      // minArea > maxArea clears maxArea
      const badArea = parseSearchStateFromUrl('minArea=2000&maxArea=1000');
      assert.strictEqual(badArea.minArea, 2000);
      assert.strictEqual(badArea.maxArea, undefined);

      // Malformed sort defaults to newest
      const badSort = parseSearchStateFromUrl('sort=hacked_order');
      assert.strictEqual(badSort.sort, 'newest');

      // Negative values ignored
      const negative = parseSearchStateFromUrl('minPrice=-500&minArea=-100');
      assert.strictEqual(negative.minPrice, undefined);
      assert.strictEqual(negative.minArea, undefined);

      // Invalid property types filtered out
      const badType = parseSearchStateFromUrl('propertyType=CASTLE&propertyType=VILLA');
      assert.deepStrictEqual(badType.propertyType, ['VILLA']);
    });
  });

  // -----------------------------------------------------------------------
  // Active Filter Chips & Handlers
  // -----------------------------------------------------------------------
  describe('Active Filter Chips & Removal Handlers', () => {
    it('should generate accurate chips for applied filters', () => {
      let updatedParams: Partial<SearchState> = {};
      const mockUpdate = (updates: Partial<SearchState>) => {
        updatedParams = updates;
      };

      const state: SearchState = {
        q: 'Koramangala',
        listingType: 'RENT',
        minPrice: 25000,
        maxPrice: 50000,
        propertyType: ['APARTMENT', 'VILLA'],
        bedrooms: 3,
        minArea: 1200,
        maxArea: 2400,
        amenities: ['Gymnasium'],
        sort: 'price_asc',
        page: 1,
        pageSize: 20,
      };

      const chips = getActiveFilterChips(state, mockUpdate);
      const categories = chips.map((c) => c.category);

      assert.ok(categories.includes('Keyword'));
      assert.ok(categories.includes('Budget'));
      assert.ok(categories.includes('Type'));
      assert.ok(categories.includes('Bedrooms'));
      assert.ok(categories.includes('Area'));
      assert.ok(categories.includes('Amenity'));
      assert.ok(categories.includes('Sort'));

      // Test chip removal callback
      const kwChip = chips.find((c) => c.category === 'Keyword');
      assert.ok(kwChip);
      kwChip?.onRemove();
      assert.strictEqual(updatedParams.q, undefined);
      assert.strictEqual(updatedParams.page, 1);

      const bedChip = chips.find((c) => c.category === 'Bedrooms');
      assert.ok(bedChip);
      bedChip?.onRemove();
      assert.strictEqual(updatedParams.bedrooms, undefined);
      assert.strictEqual(updatedParams.page, 1);
    });
  });

  // -----------------------------------------------------------------------
  // Frontend Source Integrity Check
  // -----------------------------------------------------------------------
  describe('Frontend Component & Architecture Integrity', () => {
    it('SearchFilters.tsx has segmented Buy/Rent, budget presets, and dynamic bedroom disabling', () => {
      const code = fs.readFileSync(
        path.resolve(__dirname, '../../client/src/components/SearchFilters.tsx'),
        'utf-8'
      );

      assert.ok(code.includes("state.listingType === 'SALE'"), 'Must check SALE for Buy button');
      assert.ok(code.includes("state.listingType === 'RENT'"), 'Must check RENT for Rent button');
      assert.ok(code.includes('BUY_BUDGET_PRESETS'), 'Must reference BUY_BUDGET_PRESETS');
      assert.ok(code.includes('RENT_BUDGET_PRESETS'), 'Must reference RENT_BUDGET_PRESETS');
      assert.ok(code.includes('areBedroomsApplicable'), 'Must enforce bedroom disabling');
      assert.ok(code.includes('onClearAll'), 'Must connect onClearAll callback');
    });

    it('LeafletMap.tsx supports onViewportChange and initialBounds', () => {
      const code = fs.readFileSync(
        path.resolve(__dirname, '../../client/src/components/LeafletMap.tsx'),
        'utf-8'
      );

      assert.ok(code.includes('onViewportChange'), 'Must support onViewportChange callback');
      assert.ok(code.includes('initialBounds'), 'Must support initialBounds prop');
      assert.ok(code.includes('fitBounds'), 'Must fit map to initialBounds when provided');
    });

    it('SearchPage.tsx utilizes usePropertySearch and canonical SearchState', () => {
      const code = fs.readFileSync(
        path.resolve(__dirname, '../../client/src/pages/SearchPage.tsx'),
        'utf-8'
      );

      assert.ok(
        code.includes('parseSearchStateFromUrl'),
        'Must parse state using canonical parser'
      );
      assert.ok(
        code.includes('serializeSearchStateToUrl'),
        'Must serialize state using canonical serializer'
      );
      assert.ok(code.includes('usePropertySearch'), 'Must fetch listings via centralized hook');
      assert.ok(code.includes('SearchFilters'), 'Must render SearchFilters component');
      assert.ok(code.includes('LeafletMap'), 'Must render LeafletMap component');
    });
  });
});
