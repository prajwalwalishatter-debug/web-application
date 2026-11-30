import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import supertest from 'supertest';
import app from '../src/app';
import {
  getAllStates,
  getStateByNameOrAlias,
  findStateFuzzy,
  resolveLocationAlias,
} from '../src/utils/india-states';
import { buildListingWhere } from '../src/features/listings/listing-query-builder';
import { ListingStatus } from '@prisma/client';

const request = supertest(app);

describe('EstatePulse All-India Search & States Test Suite', () => {
  describe('1. Reference Data & Alias Resolution', () => {
    it('should have all 36 states and union territories (28 states + 8 UTs)', () => {
      const states = getAllStates();
      assert.strictEqual(states.length, 36);

      const stateTypes = states.filter((s) => s.type === 'STATE');
      const utTypes = states.filter((s) => s.type === 'UNION_TERRITORY');
      assert.strictEqual(stateTypes.length, 28);
      assert.strictEqual(utTypes.length, 8);
    });

    it('should resolve historical state and city aliases', () => {
      assert.strictEqual(resolveLocationAlias('Orissa'), 'Odisha');
      assert.strictEqual(resolveLocationAlias('Bangalore'), 'Bengaluru');
      assert.strictEqual(resolveLocationAlias('Bombay'), 'Mumbai');
      assert.strictEqual(resolveLocationAlias('Pondicherry'), 'Puducherry');
      assert.strictEqual(resolveLocationAlias('Uttaranchal'), 'Uttarakhand');
      assert.strictEqual(resolveLocationAlias('Calcutta'), 'Kolkata');
      assert.strictEqual(resolveLocationAlias('Madras'), 'Chennai');
    });

    it('should find states with small typos using fuzzy similarity', () => {
      const fuzzyMaharashtr = findStateFuzzy('Maharashtr');
      assert.ok(fuzzyMaharashtr);
      assert.strictEqual(fuzzyMaharashtr?.state.name, 'Maharashtra');

      const fuzzyKarnatak = findStateFuzzy('Karnatak');
      assert.ok(fuzzyKarnatak);
      assert.strictEqual(fuzzyKarnatak?.state.name, 'Karnataka');

      const fuzzyRajsthan = findStateFuzzy('Rajsthan');
      assert.ok(fuzzyRajsthan);
      assert.strictEqual(fuzzyRajsthan?.state.name, 'Rajasthan');
    });

    it('should query state by code or slug', () => {
      assert.strictEqual(getStateByNameOrAlias('KA')?.name, 'Karnataka');
      assert.strictEqual(getStateByNameOrAlias('DL')?.name, 'Delhi');
      assert.strictEqual(getStateByNameOrAlias('tamil-nadu')?.name, 'Tamil Nadu');
    });
  });

  describe('2. Query Builder State & Location Routing Rules', () => {
    it('should filter by explicit state parameter', () => {
      const where = buildListingWhere({ state: 'Kerala' });
      assert.deepStrictEqual(where, {
        AND: [
          { status: ListingStatus.APPROVED },
          { state: { equals: 'Kerala', mode: 'insensitive' } },
        ],
      });
    });

    it('should route state name in "q" parameter to state filter', () => {
      const where = buildListingWhere({ q: 'Rajasthan' });
      assert.deepStrictEqual(where, {
        AND: [
          { status: ListingStatus.APPROVED },
          { state: { equals: 'Rajasthan', mode: 'insensitive' } },
        ],
      });
    });

    it('should resolve state alias in "q" parameter (e.g. Orissa -> Odisha)', () => {
      const where = buildListingWhere({ q: 'Orissa' });
      assert.deepStrictEqual(where, {
        AND: [
          { status: ListingStatus.APPROVED },
          { state: { equals: 'Odisha', mode: 'insensitive' } },
        ],
      });
    });

    it('should route 6-digit number to exact PIN code search', () => {
      const where = buildListingWhere({ q: '695001' });
      assert.deepStrictEqual(where, {
        AND: [
          { status: ListingStatus.APPROVED },
          { pinCode: '695001' },
        ],
      });
    });

    it('should resolve city alias in "q" parameter (e.g. Bangalore -> Bengaluru)', () => {
      const where = buildListingWhere({ q: 'Bangalore' });
      const conditions = Array.isArray(where.AND) ? where.AND : [where.AND];
      const orCondition = conditions.find((c: any) => 'OR' in c);
      assert.ok(orCondition);
      assert.deepStrictEqual(orCondition, {
        OR: [
          { city: { equals: 'Bengaluru', mode: 'insensitive' } },
          { city: { contains: 'Bangalore', mode: 'insensitive' } },
          { locality: { contains: 'Bangalore', mode: 'insensitive' } },
        ],
      });
    });
  });

  describe('3. API Integration: All 36 States & UTs Listings', () => {
    it('GET /locations/states should return all 36 states and UTs with coordinates and counts', async () => {
      const res = await request.get('/locations/states');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(Array.isArray(res.body.data.states));
      assert.strictEqual(res.body.data.states.length, 36);

      for (const st of res.body.data.states) {
        assert.ok(st.name, 'State must have name');
        assert.ok(st.center?.lat && st.center?.lng, 'State must have center coordinates');
        assert.ok(Array.isArray(st.bbox) && st.bbox.length === 4, 'State must have bbox');
        assert.strictEqual(typeof st.count, 'number', 'State must have count');
        assert.ok(st.count > 0, `State ${st.name} should have approved seed listings`);
      }
    });

    it('GET /locations/cities?state=Kerala should return cities within Kerala', async () => {
      const res = await request.get('/locations/cities?state=Kerala');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.ok(res.body.data.cities.length >= 2);
      for (const city of res.body.data.cities) {
        assert.strictEqual(city.state, 'Kerala');
        assert.ok(city.count > 0);
      }
    });

    it('GET /locations/suggest should group suggestions by type with typo tolerance', async () => {
      // Typo tolerance
      const typoRes = await request.get('/locations/suggest?q=Maharashtr');
      assert.strictEqual(typoRes.status, 200);
      assert.ok(typoRes.body.data.grouped.states.some((s: any) => s.value === 'Maharashtra'));

      // Alias
      const aliasRes = await request.get('/locations/suggest?q=Orissa');
      assert.strictEqual(aliasRes.status, 200);
      assert.ok(aliasRes.body.data.grouped.states.some((s: any) => s.value === 'Odisha'));

      // PIN code
      const pinRes = await request.get('/locations/suggest?q=695001');
      assert.strictEqual(pinRes.status, 200);
      assert.ok(pinRes.body.data.grouped.pinCodes.length >= 1);
    });

    it('GET /api/listings?state=<name> should return matching listings for all 36 states and UTs', async () => {
      const allStates = getAllStates();
      for (const st of allStates) {
        const res = await request.get(`/api/listings?state=${encodeURIComponent(st.name)}&pageSize=5`);
        assert.strictEqual(res.status, 200, `Expected 200 for state ${st.name}`);
        assert.strictEqual(res.body.success, true);
        assert.ok(res.body.data.listings.length > 0, `Expected listings for state ${st.name}`);
        for (const listing of res.body.data.listings) {
          assert.strictEqual(
            listing.state.toLowerCase(),
            st.name.toLowerCase(),
            `Listing ${listing.id} state (${listing.state}) does not match filter (${st.name})`
          );
        }
      }
    });

    it('GET /api/listings/map should return 90 city clusters when zoomed out', async () => {
      const res = await request.get('/api/listings/map?zoom=5');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.data.markers.length, 90);
      assert.ok(res.body.data.markers[0].isCluster);
      assert.ok(res.body.data.markers[0].count > 0);
    });
  });
});
