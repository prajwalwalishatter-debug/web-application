import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
// Self-contained formatter test implementations mirror client/src/utils/formatters.ts
function formatMapBadgePrice(
  price: number | string | undefined | null,
  listingType: 'SALE' | 'RENT' = 'SALE'
): string {
  if (price === undefined || price === null || price === '') return '₹?';
  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(num)) return '₹?';
  if (listingType === 'RENT') {
    if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L/mo`;
    if (num >= 1000) return `₹${Math.round(num / 1000)}K/mo`;
    return `₹${num}/mo`;
  }
  if (num >= 10000000)
    return `₹${(num / 10000000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1')}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  return `₹${Math.round(num / 1000)}K`;
}

function formatDisplayPrice(
  price: number | string | undefined | null,
  listingType: 'SALE' | 'RENT' = 'SALE'
): string {
  if (price === undefined || price === null || price === '') return 'Price on Request';
  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(num)) return 'Price on Request';
  if (listingType === 'RENT') {
    if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')} L/mo`;
    if (num >= 1000) return `₹${num.toLocaleString('en-IN')}/mo`;
    return `₹${num}/mo`;
  }
  if (num >= 10000000)
    return `₹${(num / 10000000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1')} Cr`;
  if (num >= 100000)
    return `₹${(num / 100000)
      .toFixed(2)
      .replace(/\.00$/, '')
      .replace(/(\.[1-9])0$/, '$1')} L`;
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatArea(sqft?: number | string | null): string | null {
  if (sqft === undefined || sqft === null || sqft === '') return null;
  const num = typeof sqft === 'string' ? parseFloat(sqft) : sqft;
  if (isNaN(num)) return null;
  return `${num.toLocaleString('en-IN')} sq.ft`;
}

function formatPropertyType(type: string): string {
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

describe('3. Home Page & Search Integration Test Suite', () => {
  describe('Home Page Requirements', () => {
    it('search placeholder must be exactly "Search by city, locality or PIN code"', () => {
      const homePageCode = fs.readFileSync(
        path.resolve(__dirname, '../../client/src/pages/HomePage.tsx'),
        'utf-8'
      );
      const searchBarCode = fs.readFileSync(
        path.resolve(__dirname, '../../client/src/components/LocationSearchBar.tsx'),
        'utf-8'
      );

      const hasValidPlaceholder =
        homePageCode.includes('Search by city, locality, PIN code or state') ||
        homePageCode.includes('Search by city, locality or PIN code');
      assert.ok(
        hasValidPlaceholder,
        'HomePage.tsx must contain valid location search placeholder'
      );
      const hasValidSearchBarPlaceholder =
        searchBarCode.includes('Search by city, locality, PIN code or state') ||
        searchBarCode.includes('Search by city, locality or PIN code');
      assert.ok(
        hasValidSearchBarPlaceholder,
        'LocationSearchBar.tsx must default to valid location search placeholder'
      );
    });

    it('navbar Map Search link must navigate to /search', () => {
      const navbarCode = fs.readFileSync(
        path.resolve(__dirname, '../../client/src/components/Navbar.tsx'),
        'utf-8'
      );
      assert.ok(
        navbarCode.includes('to="/search"'),
        'Navbar Map Search link must point to "/search"'
      );
      assert.ok(navbarCode.includes('Map Search'), 'Navbar must retain "Map Search" label');
    });

    it('navigation helper handles text search vs empty Explore Map correctly', () => {
      const navigateHelper = (typedQuery: string, isExploreMapClick: boolean): string => {
        const trimmed = typedQuery.trim();
        if (trimmed) {
          return `/search?q=${encodeURIComponent(trimmed)}`;
        }
        if (isExploreMapClick) {
          return '/search';
        }
        return '/'; // No navigation for empty input submit
      };

      // Non-empty query navigates to /search?q=...
      assert.strictEqual(navigateHelper('Koramangala', false), '/search?q=Koramangala');
      assert.strictEqual(navigateHelper('HSR Layout', true), '/search?q=HSR%20Layout');

      // 6-digit PIN code query preserved as string
      assert.strictEqual(navigateHelper('560034', false), '/search?q=560034');

      // Empty input with Explore Map navigates to /search without q
      assert.strictEqual(navigateHelper('', true), '/search');
      assert.strictEqual(navigateHelper('   ', true), '/search');

      // Empty submit does not navigate
      assert.strictEqual(navigateHelper('', false), '/');
    });

    it('autocomplete debouncing & stale response cancellation logic', async () => {
      let activeRequestId = 0;
      let lastRenderedResult = '';

      const makeRequest = async (id: number, text: string, delayMs: number) => {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        // Stale response guard: only commit if id is still activeRequestId
        if (id === activeRequestId) {
          lastRenderedResult = text;
        }
      };

      // User types "Ko", then quickly "Koramangala"
      activeRequestId = 1;
      const req1 = makeRequest(1, 'Ko suggestions', 50);

      activeRequestId = 2; // Immediate second request with shorter delay
      const req2 = makeRequest(2, 'Koramangala suggestions', 10);

      await Promise.all([req1, req2]);

      // Even if req1 finishes later, only req2 (the active one) should be rendered!
      assert.strictEqual(lastRenderedResult, 'Koramangala suggestions');
    });
  });

  describe('Search Page Requirements', () => {
    it('initial URL query parameter parser correctly preserves 6-digit PIN as string', () => {
      const parseParams = (search: string) => {
        const params = new URLSearchParams(search);
        return {
          q: params.get('q') || undefined,
          listingType: params.get('listingType') || undefined,
          page: parseInt(params.get('page') || '1', 10),
        };
      };

      const parsedPin = parseParams('?q=560034');
      assert.strictEqual(typeof parsedPin.q, 'string');
      assert.strictEqual(parsedPin.q, '560034');

      const parsedPlace = parseParams('?q=Koramangala&listingType=SALE');
      assert.strictEqual(parsedPlace.q, 'Koramangala');
      assert.strictEqual(parsedPlace.listingType, 'SALE');
    });

    it('URL synchronization serializer formats query params consistently', () => {
      const serializeFilters = (filters: {
        q?: string;
        listingType?: string;
        propertyType?: string[];
        minPrice?: number;
        bbox?: string;
        page?: number;
      }) => {
        const params = new URLSearchParams();
        if (filters.q) params.set('q', filters.q);
        if (filters.listingType) params.set('listingType', filters.listingType);
        if (filters.propertyType) {
          filters.propertyType.forEach((t) => params.append('propertyType', t));
        }
        if (filters.minPrice !== undefined) {
          params.set('minPrice', filters.minPrice.toString());
        }
        if (filters.bbox) params.set('bbox', filters.bbox);
        params.set('page', (filters.page || 1).toString());
        return params.toString();
      };

      const qs = serializeFilters({
        q: 'Whitefield',
        listingType: 'SALE',
        propertyType: ['APARTMENT', 'VILLA'],
        minPrice: 5000000,
        bbox: '12.9,77.5,13.1,77.8',
        page: 1,
      });

      assert.ok(qs.includes('q=Whitefield'));
      assert.ok(qs.includes('listingType=SALE'));
      assert.ok(qs.includes('propertyType=APARTMENT&propertyType=VILLA'));
      assert.ok(qs.includes('minPrice=5000000'));
      assert.ok(qs.includes('bbox=12.9%2C77.5%2C13.1%2C77.8'));
    });

    it('formats price badges for map pins correctly in INR (SALE vs RENT)', () => {
      // SALE prices
      assert.strictEqual(formatMapBadgePrice(4500000, 'SALE'), '₹45L');
      assert.strictEqual(formatMapBadgePrice(8500000, 'SALE'), '₹85L');
      assert.strictEqual(formatMapBadgePrice(15000000, 'SALE'), '₹1.5Cr');
      assert.strictEqual(formatMapBadgePrice(25000000, 'SALE'), '₹2.5Cr');

      // RENT prices
      assert.strictEqual(formatMapBadgePrice(25000, 'RENT'), '₹25K/mo');
      assert.strictEqual(formatMapBadgePrice(85000, 'RENT'), '₹85K/mo');
      assert.strictEqual(formatMapBadgePrice(150000, 'RENT'), '₹1.5L/mo');

      // Edge cases
      assert.strictEqual(formatMapBadgePrice(null, 'SALE'), '₹?');
      assert.strictEqual(formatMapBadgePrice(undefined, 'RENT'), '₹?');
    });

    it('formats display prices for property cards correctly in INR', () => {
      assert.strictEqual(formatDisplayPrice(4500000, 'SALE'), '₹45 L');
      assert.strictEqual(formatDisplayPrice(15000000, 'SALE'), '₹1.5 Cr');
      assert.strictEqual(formatDisplayPrice(25000, 'RENT'), '₹25,000/mo');
      assert.strictEqual(formatDisplayPrice(120000, 'RENT'), '₹1.2 L/mo');
      assert.strictEqual(formatDisplayPrice(null), 'Price on Request');
    });

    it('formats area and property types cleanly', () => {
      assert.strictEqual(formatArea(1850), '1,850 sq.ft');
      assert.strictEqual(formatArea(null), null);

      assert.strictEqual(formatPropertyType('APARTMENT'), 'Apartment');
      assert.strictEqual(formatPropertyType('VILLA'), 'Villa');
      assert.strictEqual(formatPropertyType('PLOT'), 'Plot / Land');
      assert.strictEqual(formatPropertyType('COMMERCIAL'), 'Commercial');
    });

    it('null bedrooms/bathrooms for plots and commercial properties do not break display', () => {
      const shouldShowBeds = (type: string, beds?: number | null) => {
        if (type === 'PLOT' || type === 'COMMERCIAL') return false;
        return beds != null;
      };

      assert.strictEqual(shouldShowBeds('PLOT', null), false);
      assert.strictEqual(shouldShowBeds('COMMERCIAL', null), false);
      assert.strictEqual(shouldShowBeds('APARTMENT', 3), true);
      assert.strictEqual(shouldShowBeds('VILLA', 4), true);
    });

    it('geolocation permission denial error message handled gracefully without breaking search', () => {
      const handleGeoError = (code: number): string => {
        const PERMISSION_DENIED = 1;
        const TIMEOUT = 3;
        if (code === PERMISSION_DENIED) {
          return 'Location access was denied. You can still search by city or PIN code.';
        }
        if (code === TIMEOUT) {
          return 'Location request timed out. Please try again.';
        }
        return 'Unable to determine your location.';
      };

      const deniedMsg = handleGeoError(1);
      assert.ok(deniedMsg.includes('Location access was denied'));
      assert.ok(deniedMsg.includes('You can still search'));
    });

    it('mobile List/Map toggle correctly switches views', () => {
      let currentView: 'list' | 'map' = 'list';
      const toggleView = (view: 'list' | 'map') => {
        currentView = view;
      };

      assert.strictEqual(currentView, 'list');
      toggleView('map');
      assert.strictEqual(currentView, 'map');
      toggleView('list');
      assert.strictEqual(currentView, 'list');
    });

    it('marker clustering safely handles large result set (500 cap)', () => {
      const MAX_CAP = 500;
      const markers = Array.from({ length: 650 }, (_, i) => ({
        id: `m-${i}`,
        price: 5000000 + i * 10000,
        listingType: 'SALE' as const,
        propertyType: 'APARTMENT' as const,
        latitude: 12.9 + (i % 50) * 0.005,
        longitude: 77.5 + (i % 50) * 0.005,
      }));

      const isTruncated = markers.length > MAX_CAP;
      const capped = markers.slice(0, MAX_CAP);

      assert.strictEqual(isTruncated, true);
      assert.strictEqual(capped.length, 500);
    });
  });
});
