import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { locationSuggestSchema } from '../validations/listing.validation';
import { ListingStatus, Prisma } from '@prisma/client';
import {
  getAllStates,
  getStateByNameOrAlias,
  findStateFuzzy,
  CITY_ALIASES,
} from '../utils/india-states';

const router = Router();

export interface CitySummary {
  city: string;
  state: string;
  count: number;
  latitude: number;
  longitude: number;
}

export interface StateSummary {
  name: string;
  slug: string;
  code: string;
  type: 'STATE' | 'UNION_TERRITORY';
  count: number;
  center: { lat: number; lng: number };
  bbox: [minLat: number, minLng: number, maxLat: number, maxLng: number];
  aliases: string[];
}

export interface LocationSuggestion {
  type: 'STATE' | 'CITY' | 'LOCALITY' | 'PIN_CODE';
  label: string;
  value: string;
  count?: number;
  state?: string;
  bbox?: [number, number, number, number];
  center?: { lat: number; lng: number };
}

/**
 * GET /api/locations/states or GET /locations/states
 * Returns all 36 Indian states and union territories with their approved listing counts,
 * center coordinates, and bounding boxes.
 * States with 0 listings are preserved with count 0.
 */
router.get('/states', async (_req: Request, res: Response): Promise<void> => {
  try {
    const counts = await prisma.listing.groupBy({
      by: ['state'],
      where: {
        status: ListingStatus.APPROVED,
      },
      _count: {
        id: true,
      },
    });

    const countMap = new Map<string, number>();
    counts.forEach((item) => {
      countMap.set(item.state.toLowerCase().trim(), item._count.id);
    });

    const allStates = getAllStates();
    const states: StateSummary[] = allStates.map((s) => ({
      name: s.name,
      slug: s.slug,
      code: s.code,
      type: s.type,
      count: countMap.get(s.name.toLowerCase().trim()) ?? 0,
      center: s.center,
      bbox: s.bbox,
      aliases: s.aliases,
    }));

    res.status(200).json({
      success: true,
      data: {
        states,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: 'Failed to retrieve states summary data',
        statusCode: 500,
        details: error instanceof Error ? error.message : undefined,
      },
    });
  }
});

/**
 * GET /api/locations/cities or GET /locations/cities?state=...
 * Returns cities in a state with counts and coordinates.
 * If no state specified, returns all cities with approved listings.
 */
router.get('/cities', async (req: Request, res: Response): Promise<void> => {
  try {
    const stateQuery = req.query.state as string | undefined;
    let stateFilter: string | undefined = undefined;

    if (stateQuery && stateQuery.trim().length > 0) {
      const resolved =
        getStateByNameOrAlias(stateQuery) || findStateFuzzy(stateQuery)?.state;
      stateFilter = resolved ? resolved.name : stateQuery.trim();
    }

    const where = {
      status: ListingStatus.APPROVED,
      ...(stateFilter ? { state: { equals: stateFilter, mode: 'insensitive' as const } } : {}),
    };

    const [cityCounts, cityAverages] = await Promise.all([
      prisma.listing.groupBy({
        by: ['city', 'state'],
        where,
        _count: {
          id: true,
        },
      }),
      prisma.listing.groupBy({
        by: ['city', 'state'],
        where,
        _avg: {
          latitude: true,
          longitude: true,
        },
      }),
    ]);

    const coordMap = new Map<string, { lat: number; lng: number }>();
    cityAverages.forEach((item) => {
      coordMap.set(`${item.city.toLowerCase()}_${item.state.toLowerCase()}`, {
        lat: Number(item._avg.latitude ?? 0),
        lng: Number(item._avg.longitude ?? 0),
      });
    });

    const cities: CitySummary[] = cityCounts
      .map((item) => {
        const coords = coordMap.get(
          `${item.city.toLowerCase()}_${item.state.toLowerCase()}`
        ) || { lat: 0, lng: 0 };

        return {
          city: item.city,
          state: item.state,
          count: item._count.id,
          latitude: coords.lat,
          longitude: coords.lng,
        };
      })
      .sort((a, b) => b.count - a.count);

    res.status(200).json({
      success: true,
      data: {
        cities,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: {
        message: 'Failed to retrieve city summary data',
        statusCode: 500,
        details: error instanceof Error ? error.message : undefined,
      },
    });
  }
});

/**
 * GET /api/locations/suggest?q=...
 * Autocomplete location suggestions for states, cities, localities, and PIN codes.
 * Grouped by type, alias-aware, and tolerant of typos.
 */
router.get('/suggest', async (req: Request, res: Response): Promise<void> => {
  const parseResult = locationSuggestSchema.safeParse(req.query);

  if (!parseResult.success) {
    res.status(400).json({
      success: false,
      error: {
        message:
          parseResult.error.errors[0]?.message ||
          'Query parameter q must be between 2 and 50 characters',
        statusCode: 400,
      },
    });
    return;
  }

  const query = parseResult.data.q.trim();
  const lowerQuery = query.toLowerCase();

  const stateSuggestions: LocationSuggestion[] = [];
  const citySuggestions: LocationSuggestion[] = [];
  const localitySuggestions: LocationSuggestion[] = [];
  const pinCodeSuggestions: LocationSuggestion[] = [];

  const seenValues = new Set<string>();

  // 1. PIN Code Search (if query consists of digits)
  if (/^\d+$/.test(query)) {
    const pinMatches = await prisma.listing.groupBy({
      by: ['pinCode', 'locality', 'city', 'state'],
      where: {
        status: ListingStatus.APPROVED,
        pinCode: { startsWith: query },
      },
      _count: { id: true },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: 8,
    });

    for (const match of pinMatches) {
      if (!seenValues.has(`pin_${match.pinCode}`)) {
        seenValues.add(`pin_${match.pinCode}`);
        pinCodeSuggestions.push({
          type: 'PIN_CODE',
          label: `${match.pinCode} (${match.locality}, ${match.city})`,
          value: match.pinCode,
          count: match._count.id,
          state: match.state,
        });
      }
    }
  }

  // 2. State & Union Territory Matches (Exact, Alias & Typo-Tolerant)
  const allStates = getAllStates();
  const matchedStates: Array<{ state: (typeof allStates)[0]; score: number }> = [];

  for (const st of allStates) {
    const nameLower = st.name.toLowerCase();
    // Direct or alias match
    if (
      nameLower.includes(lowerQuery) ||
      st.slug.includes(lowerQuery) ||
      st.code.toLowerCase() === lowerQuery
    ) {
      matchedStates.push({ state: st, score: 1.0 });
      continue;
    }

    // Alias match
    let hasAliasMatch = false;
    for (const al of st.aliases) {
      if (al.toLowerCase().includes(lowerQuery) || lowerQuery.includes(al.toLowerCase())) {
        matchedStates.push({ state: st, score: 0.9 });
        hasAliasMatch = true;
        break;
      }
    }

    if (hasAliasMatch) continue;

    // Typo tolerance for queries >= 4 chars
    if (query.length >= 4) {
      const fuzzy = findStateFuzzy(query);
      if (fuzzy && fuzzy.state.slug === st.slug && fuzzy.score >= 0.5) {
        matchedStates.push({ state: st, score: fuzzy.score });
      }
    }
  }

  // Fetch listing counts for matched states
  if (matchedStates.length > 0) {
    const stateNames = matchedStates.map((m) => m.state.name);
    const stateCounts = await prisma.listing.groupBy({
      by: ['state'],
      where: {
        status: ListingStatus.APPROVED,
        state: { in: stateNames },
      },
      _count: { id: true },
    });

    const countByState = new Map<string, number>();
    stateCounts.forEach((c) => countByState.set(c.state.toLowerCase(), c._count.id));

    matchedStates.sort((a, b) => b.score - a.score);

    for (const item of matchedStates) {
      const key = `state_${item.state.name.toLowerCase()}`;
      if (!seenValues.has(key)) {
        seenValues.add(key);
        stateSuggestions.push({
          type: 'STATE',
          label: `${item.state.name} (${item.state.type === 'UNION_TERRITORY' ? 'UT' : 'State'})`,
          value: item.state.name,
          count: countByState.get(item.state.name.toLowerCase()) ?? 0,
          state: item.state.name,
          bbox: item.state.bbox,
          center: item.state.center,
        });
      }
    }
  }

  // 3. City Matches (Alias-Aware & Trigram-Tolerant)
  const resolvedCityAlias = CITY_ALIASES[lowerQuery];
  const cityOrTerms: Prisma.ListingWhereInput[] = [
    { city: { contains: query, mode: 'insensitive' } },
  ];
  if (resolvedCityAlias) {
    cityOrTerms.push({ city: { equals: resolvedCityAlias, mode: 'insensitive' } });
  }

  const cityMatches = await prisma.listing.groupBy({
    by: ['city', 'state'],
    where: {
      status: ListingStatus.APPROVED,
      OR: cityOrTerms,
    },
    _count: { id: true },
    orderBy: {
      _count: {
        id: 'desc',
      },
    },
    take: 8,
  });

  for (const match of cityMatches) {
    const key = `city_${match.city.toLowerCase()}`;
    if (!seenValues.has(key)) {
      seenValues.add(key);
      citySuggestions.push({
        type: 'CITY',
        label: `${match.city}, ${match.state}`,
        value: match.city,
        count: match._count.id,
        state: match.state,
      });
    }
  }

  // 4. Locality Matches
  const localityMatches = await prisma.listing.groupBy({
    by: ['locality', 'city', 'state'],
    where: {
      status: ListingStatus.APPROVED,
      locality: { contains: query, mode: 'insensitive' },
    },
    _count: { id: true },
    orderBy: {
      _count: {
        id: 'desc',
      },
    },
    take: 8,
  });

  for (const match of localityMatches) {
    const key = `locality_${match.locality.toLowerCase()}_${match.city.toLowerCase()}`;
    if (!seenValues.has(key)) {
      seenValues.add(key);
      localitySuggestions.push({
        type: 'LOCALITY',
        label: `${match.locality}, ${match.city}`,
        value: match.locality,
        count: match._count.id,
        state: match.state,
      });
    }
  }

  // Combine suggestions in prioritized order: States -> Cities -> Localities -> PIN codes
  const combinedSuggestions: LocationSuggestion[] = [
    ...stateSuggestions.slice(0, 3),
    ...citySuggestions.slice(0, 5),
    ...localitySuggestions.slice(0, 5),
    ...pinCodeSuggestions.slice(0, 4),
  ];

  res.status(200).json({
    success: true,
    data: {
      suggestions: combinedSuggestions,
      grouped: {
        states: stateSuggestions,
        cities: citySuggestions,
        localities: localitySuggestions,
        pinCodes: pinCodeSuggestions,
      },
    },
  });
});

// Cache for reverse geocoding to respect OSM Nominatim usage policy (1-hour TTL)
const reverseGeocodeCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * GET /api/locations/reverse-geocode?lat=...&lng=...
 * Reverse geocodes coordinates within India using OpenStreetMap Nominatim restricted to India (countrycodes=in).
 */
router.get('/reverse-geocode', async (req: Request, res: Response): Promise<void> => {
  const latStr = req.query.lat as string;
  const lngStr = req.query.lng as string;

  const lat = parseFloat(latStr);
  const lng = parseFloat(lngStr);

  if (isNaN(lat) || isNaN(lng)) {
    res.status(400).json({
      success: false,
      error: {
        message: 'Valid numeric lat and lng query parameters are required',
        statusCode: 400,
      },
    });
    return;
  }

  // Check India geographic bounds (lat: 6.0 - 38.0, lng: 68.0 - 98.0)
  if (lat < 6.0 || lat > 38.0 || lng < 68.0 || lng > 98.0) {
    res.status(400).json({
      success: false,
      error: {
        message:
          'Selected coordinates must be within India (6.0° N to 38.0° N, 68.0° E to 98.0° E)',
        statusCode: 400,
      },
    });
    return;
  }

  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = reverseGeocodeCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    res.status(200).json({
      success: true,
      data: cached.data,
    });
    return;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    // Restrict Nominatim geocoding to countrycodes=in
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&countrycodes=in`;
    const response = await fetch(nominatimUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'PlotPin-MCA-Platform/1.0 (academic-project; https://github.com/plotpin)',
        Accept: 'application/json',
      },
    });

    clearTimeout(timeout);

    if (!response.ok) {
      res.status(200).json({
        success: true,
        data: null,
      });
      return;
    }

    const json = (await response.json()) as {
      display_name?: string;
      address?: {
        road?: string;
        suburb?: string;
        neighbourhood?: string;
        residential?: string;
        city?: string;
        town?: string;
        village?: string;
        county?: string;
        state_district?: string;
        state?: string;
        postcode?: string;
        country?: string;
      };
    };

    const addr = json.address || {};
    const locality = addr.suburb || addr.neighbourhood || addr.residential || addr.road || '';
    const city = addr.city || addr.town || addr.village || addr.county || '';
    const state = addr.state || '';
    const pinCode = addr.postcode ? addr.postcode.replace(/\s/g, '').slice(0, 6) : '';
    const road = addr.road || '';

    const formattedData = {
      displayName: json.display_name || '',
      road,
      locality,
      city,
      state,
      pinCode,
      country: addr.country || 'India',
    };

    reverseGeocodeCache.set(cacheKey, { data: formattedData, timestamp: Date.now() });

    res.status(200).json({
      success: true,
      data: formattedData,
    });
  } catch {
    res.status(200).json({
      success: true,
      data: null,
    });
  }
});

export default router;
