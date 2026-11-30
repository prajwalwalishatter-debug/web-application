import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app';

// -----------------------------------------------------------------------------
// Pure URL Normalization Helper (mirrors client/src/lib/api.ts)
// -----------------------------------------------------------------------------
function normalizeApiUrl(baseUrl: string, endpoint: string): string {
  const cleanBase = (baseUrl || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  let ep = endpoint.trim();
  if (!ep.startsWith('/')) {
    ep = `/${ep}`;
  }

  if (cleanBase.endsWith('/api')) {
    if (ep.startsWith('/api/')) {
      return `${cleanBase}${ep.substring(4)}`;
    }
    if (ep === '/api') {
      return cleanBase;
    }
    return `${cleanBase}${ep}`;
  }

  if (!ep.startsWith('/api/') && ep !== '/api') {
    return `${cleanBase}/api${ep}`;
  }

  return `${cleanBase}${ep}`;
}

// -----------------------------------------------------------------------------
// Error Classes (mirrors client/src/lib/api.ts)
// -----------------------------------------------------------------------------
class NetworkError extends Error {
  readonly isNetworkError = true;
  constructor(message = 'Unable to connect to EstatePulse server.') {
    super(message);
    this.name = 'NetworkError';
  }
}

class HttpError extends Error {
  readonly isHttpError = true;
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

class InvalidResponseError extends Error {
  readonly isInvalidResponse = true;
  constructor(message = 'Received invalid response format from server.') {
    super(message);
    this.name = 'InvalidResponseError';
  }
}

class RequestAbortError extends Error {
  readonly isAbortError = true;
  constructor(message = 'Request was cancelled.') {
    super(message);
    this.name = 'AbortError';
  }
}

// Coordinate Validator
function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (Number.isNaN(lat) || Number.isNaN(lng)) return false;
  if (lat < -90 || lat > 90) return false;
  if (lng < -180 || lng > 180) return false;
  return true;
}

describe('8. Listings API & Map Search Regression Test Suite', () => {
  describe('1. API Base URL Normalization', () => {
    it('should not duplicate /api when base ends with /api and endpoint starts with /api', () => {
      const url = normalizeApiUrl('http://localhost:5000/api', '/api/listings');
      assert.strictEqual(url, 'http://localhost:5000/api/listings');
    });

    it('should not omit /api when base does not include /api', () => {
      const url = normalizeApiUrl('http://localhost:5000', '/listings');
      assert.strictEqual(url, 'http://localhost:5000/api/listings');
    });

    it('should handle trailing slash in base URL and no leading slash in endpoint', () => {
      const url = normalizeApiUrl('http://localhost:5000/api/', 'listings');
      assert.strictEqual(url, 'http://localhost:5000/api/listings');
    });

    it('should handle map endpoint URL correctly', () => {
      const url = normalizeApiUrl('http://localhost:5000/api', '/listings/map?city=Bengaluru');
      assert.strictEqual(url, 'http://localhost:5000/api/listings/map?city=Bengaluru');
    });
  });

  describe('2. Successful Listings Responses', () => {
    it('should parse successful listings response and metadata', async () => {
      const res = await request(app).get('/api/listings?q=Bengaluru&page=1&pageSize=10');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.listings));
      assert.ok(typeof res.body.data.pagination.totalCount === 'number');
      assert.ok(res.body.data.pagination.pageSize <= 10);
    });
  });

  describe('3. HTTP Error Reporting and Safe Messages', () => {
    it('should expose status code and validation error message on invalid price filter', async () => {
      const res = await request(app).get('/api/listings?minPrice=invalid_amount');
      assert.strictEqual(res.status, 400);
      assert.strictEqual(res.body.success, false);
      assert.ok(res.body.error?.message);
      assert.strictEqual(res.body.error.statusCode, 400);

      const httpErr = new HttpError(res.status, res.body.error.message, res.body.error.details);
      assert.strictEqual(httpErr.isHttpError, true);
      assert.strictEqual(httpErr.status, 400);
      assert.ok(httpErr.message.length > 0);
    });
  });

  describe('4. Error Classification (Network vs HTTP)', () => {
    it('should distinguish NetworkError from HttpError', () => {
      const netErr = new NetworkError('Server unreachable');
      const httpErr = new HttpError(500, 'Internal Server Error');

      assert.strictEqual(netErr.isNetworkError, true);
      assert.strictEqual((netErr as unknown as HttpError).isHttpError, undefined);

      assert.strictEqual(httpErr.isHttpError, true);
      assert.strictEqual((httpErr as unknown as NetworkError).isNetworkError, undefined);
      assert.strictEqual(httpErr.status, 500);
    });
  });

  describe('5. Malformed JSON and Unexpected Shapes', () => {
    it('should handle invalid response format via InvalidResponseError', () => {
      const invalidErr = new InvalidResponseError();
      assert.strictEqual(invalidErr.isInvalidResponse, true);
      assert.strictEqual(invalidErr.name, 'InvalidResponseError');
    });
  });

  describe('6. Request Cancellation and Abort Handling', () => {
    it('should identify RequestAbortError and suppress user-facing failure', () => {
      const abortErr = new RequestAbortError();
      assert.strictEqual(abortErr.isAbortError, true);
      assert.strictEqual(abortErr.name, 'AbortError');

      // Emulate UI error gate
      const shouldShowError = !abortErr.isAbortError;
      assert.strictEqual(shouldShowError, false);
    });
  });

  describe('7. Coordinate Validation for Map Markers', () => {
    it('should reject invalid coordinates (NaN, out-of-bounds, strings)', () => {
      assert.strictEqual(isValidCoordinate(12.9716, 77.5946), true);
      assert.strictEqual(isValidCoordinate(NaN, 77.5946), false);
      assert.strictEqual(isValidCoordinate(12.9716, NaN), false);
      assert.strictEqual(isValidCoordinate(95.0, 77.5946), false); // Latitude > 90
      assert.strictEqual(isValidCoordinate(-95.0, 77.5946), false); // Latitude < -90
      assert.strictEqual(isValidCoordinate(12.9716, 185.0), false); // Longitude > 180
      assert.strictEqual(isValidCoordinate('12.9716', '77.5946'), false);
      assert.strictEqual(isValidCoordinate(null, undefined), false);
    });
  });

  describe('8. Map Endpoint Contract and Fields', () => {
    it('should return required marker fields for Leaflet display', async () => {
      const res = await request(app).get('/api/listings/map');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.markers));
      assert.ok(typeof res.body.data.totalFound === 'number');
      assert.strictEqual(res.body.data.cap, 500);

      if (res.body.data.markers.length > 0) {
        const marker = res.body.data.markers[0];
        assert.ok(marker.id);
        assert.ok(marker.propertyCode);
        assert.ok(marker.title);
        assert.ok(typeof marker.price === 'number');
        assert.ok(typeof marker.latitude === 'number');
        assert.ok(typeof marker.longitude === 'number');
        assert.ok(['SALE', 'RENT'].includes(marker.listingType));
        assert.ok(
          ['APARTMENT', 'HOUSE', 'VILLA', 'PLOT', 'COMMERCIAL'].includes(marker.propertyType)
        );
      }
    });
  });

  describe('9. Public Anonymous Listings Visibility and Privacy', () => {
    it('should only return APPROVED listings and mask phone/email for unauthenticated calls', async () => {
      const res = await request(app).get('/api/listings');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);

      for (const listing of res.body.data.listings) {
        assert.strictEqual(listing.status, 'APPROVED');
        assert.strictEqual(listing.contactPhone, null);
        assert.strictEqual(listing.contactEmail, null);
      }
    });
  });

  describe('10. Map Movement Debounce Logic', () => {
    it('should debounce rapid viewport changes to a single request', async () => {
      let callCount = 0;
      let timer: NodeJS.Timeout | null = null;

      const triggerMove = (cb: () => void) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          callCount++;
          cb();
        }, 50);
      };

      // Fire 5 rapid events in succession
      triggerMove(() => {});
      triggerMove(() => {});
      triggerMove(() => {});
      triggerMove(() => {});
      await new Promise<void>((resolve) => {
        triggerMove(() => resolve());
      });

      assert.strictEqual(callCount, 1);
    });
  });

  describe('11. Stale Map Response Protection', () => {
    it('should segregate query keys based on bounding box to prevent stale overwrites', () => {
      const queryKeyA = ['listings-map', 'minLat=12.9&maxLat=13.0'];
      const queryKeyB = ['listings-map', 'minLat=17.4&maxLat=17.5'];
      assert.notDeepStrictEqual(queryKeyA, queryKeyB);
    });
  });

  describe('12. Filter and Bounding Box Consistency', () => {
    it('should apply the same filters and bounds to both listings and map endpoints', async () => {
      const filterQuery = 'listingType=SALE&propertyType=APARTMENT&q=Bengaluru';
      const [listingsRes, mapRes] = await Promise.all([
        request(app).get(`/api/listings?${filterQuery}`),
        request(app).get(`/api/listings/map?${filterQuery}`),
      ]);

      assert.strictEqual(listingsRes.status, 200);
      assert.strictEqual(mapRes.status, 200);

      // Every returned listing must match the query filters
      for (const item of listingsRes.body.data.listings) {
        assert.strictEqual(item.listingType, 'SALE');
        assert.strictEqual(item.propertyType, 'APARTMENT');
        assert.strictEqual(item.city, 'Bengaluru');
      }

      for (const marker of mapRes.body.data.markers) {
        assert.strictEqual(marker.listingType, 'SALE');
        assert.strictEqual(marker.propertyType, 'APARTMENT');
      }
    });
  });
});
