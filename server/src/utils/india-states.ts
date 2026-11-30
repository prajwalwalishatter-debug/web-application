import statesData from '../data/india-states.json';

export interface IndiaState {
  name: string;
  slug: string;
  code: string;
  type: 'STATE' | 'UNION_TERRITORY';
  center: { lat: number; lng: number };
  bbox: [minLat: number, minLng: number, maxLat: number, maxLng: number];
  aliases: string[];
  majorCities: string[];
}

const states: IndiaState[] = statesData as IndiaState[];

// Precomputed lookup map for fast normalized matching
const stateNameLookup = new Map<string, IndiaState>();
const aliasLookup = new Map<string, IndiaState>();

// City aliases dictionary: e.g. Bangalore -> Bengaluru
export const CITY_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  bombay: 'Mumbai',
  calcutta: 'Kolkata',
  madras: 'Chennai',
  gurgaon: 'Gurugram',
  baroda: 'Vadodara',
  cochin: 'Kochi',
  trivandrum: 'Thiruvananthapuram',
  calicut: 'Kozhikode',
  banaras: 'Varanasi',
  benares: 'Varanasi',
  kashi: 'Varanasi',
  allahabad: 'Prayagraj',
  prayagraj: 'Prayagraj',
  pondicherry: 'Puducherry',
  pondy: 'Puducherry',
  mysore: 'Mysuru',
  mangalore: 'Mangaluru',
  hubli: 'Hubballi',
  belgaum: 'Belagavi',
  waltair: 'Visakhapatnam',
  vizag: 'Visakhapatnam',
  gauhati: 'Guwahati',
  simla: 'Shimla',
  poona: 'Pune',
  orissa: 'Odisha',
};

for (const state of states) {
  stateNameLookup.set(state.name.toLowerCase().trim(), state);
  stateNameLookup.set(state.slug.toLowerCase().trim(), state);
  stateNameLookup.set(state.code.toLowerCase().trim(), state);

  for (const alias of state.aliases) {
    aliasLookup.set(alias.toLowerCase().trim(), state);
  }
}

const allKnownCities = new Set<string>();
for (const state of states) {
  for (const c of state.majorCities) {
    allKnownCities.add(c.toLowerCase().trim());
  }
}
for (const [alias, city] of Object.entries(CITY_ALIASES)) {
  allKnownCities.add(alias.toLowerCase().trim());
  allKnownCities.add(city.toLowerCase().trim());
}

export function isKnownCity(name: string): boolean {
  if (!name || typeof name !== 'string') return false;
  return allKnownCities.has(name.toLowerCase().trim());
}

/**
 * Returns all 36 Indian states and union territories.
 */
export function getAllStates(): IndiaState[] {
  return states;
}

/**
 * Resolves a state by exact name, slug, code, or alias (case-insensitive).
 */
export function getStateByNameOrAlias(query: string): IndiaState | undefined {
  if (!query || typeof query !== 'string') return undefined;
  const clean = query.trim().toLowerCase();
  if (!clean) return undefined;

  return stateNameLookup.get(clean) || aliasLookup.get(clean);
}

/**
 * Checks whether the given string matches a state name or alias.
 */
export function isStateNameOrAlias(query: string): boolean {
  return getStateByNameOrAlias(query) !== undefined;
}

/**
 * Calculates Levenshtein distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  const s1 = a.toLowerCase().trim();
  const s2 = b.toLowerCase().trim();

  if (s1 === s2) return 0;
  if (s1.length === 0) return s2.length;
  if (s2.length === 0) return s1.length;

  const row = Array.from({ length: s2.length + 1 }, (_, i) => i);

  for (let i = 1; i <= s1.length; i++) {
    let prev = i;
    for (let j = 1; j <= s2.length; j++) {
      let cost = prev - 1;
      if (s1[i - 1] === s2[j - 1]) {
        cost = row[j - 1]!;
      } else {
        cost = Math.min(row[j - 1]! + 1, prev + 1, row[j]! + 1);
      }
      row[j - 1] = prev;
      prev = cost;
    }
    row[s2.length] = prev;
  }

  return row[s2.length]!;
}

/**
 * Calculates Trigram similarity between two strings (0.0 to 1.0).
 */
export function trigramSimilarity(str1: string, str2: string): number {
  const s1 = `  ${str1.toLowerCase().trim()} `;
  const s2 = `  ${str2.toLowerCase().trim()} `;

  if (s1 === s2) return 1.0;

  const trigrams1 = new Set<string>();
  for (let i = 0; i <= s1.length - 3; i++) {
    trigrams1.add(s1.substring(i, i + 3));
  }

  const trigrams2 = new Set<string>();
  for (let i = 0; i <= s2.length - 3; i++) {
    trigrams2.add(s2.substring(i, i + 3));
  }

  let intersection = 0;
  for (const tri of trigrams1) {
    if (trigrams2.has(tri)) {
      intersection++;
    }
  }

  const total = trigrams1.size + trigrams2.size;
  if (total === 0) return 0.0;
  return (2.0 * intersection) / total;
}

/**
 * Fuzzy matches a state name or alias, tolerating typos like "Maharashtr" -> "Maharashtra".
 */
export function findStateFuzzy(query: string): { state: IndiaState; score: number } | undefined {
  if (!query || query.trim().length < 4) return undefined;
  const clean = query.trim().toLowerCase();

  // If query is an exact known city or city alias, do not fuzzy-match to a state
  if (allKnownCities.has(clean)) return undefined;

  // First check exact / alias match
  const exact = getStateByNameOrAlias(clean);
  if (exact) {
    return { state: exact, score: 1.0 };
  }

  let bestState: IndiaState | undefined = undefined;
  let bestScore = 0;

  for (const state of states) {
    // Check against state name
    const stateNameSim = trigramSimilarity(clean, state.name);
    const stateDist = levenshteinDistance(clean, state.name);
    // Allow up to 2-3 edits for longer names
    const maxAllowedDist = Math.max(1, Math.floor(state.name.length * 0.25));

    let score = stateNameSim;
    if (stateDist <= maxAllowedDist) {
      score = Math.max(score, 1 - stateDist / state.name.length);
    }

    // Check against aliases (only long aliases >= 4 chars)
    for (const alias of state.aliases) {
      if (alias.length < 4) continue;
      const aliasSim = trigramSimilarity(clean, alias);
      const aliasDist = levenshteinDistance(clean, alias);
      const maxAliasDist = Math.max(1, Math.floor(alias.length * 0.25));
      if (aliasDist <= maxAliasDist) {
        score = Math.max(score, 1 - aliasDist / alias.length);
      }
      score = Math.max(score, aliasSim);
    }

    if (score > bestScore && score >= 0.70) {
      bestScore = score;
      bestState = state;
    }
  }

  return bestState ? { state: bestState, score: bestScore } : undefined;
}

/**
 * Resolves any known historical city or state alias to its canonical modern name.
 */
export function resolveLocationAlias(name: string): string {
  const clean = name.trim().toLowerCase();
  const cityResolved = CITY_ALIASES[clean];
  if (cityResolved) return cityResolved;

  const stateObj = getStateByNameOrAlias(name);
  if (stateObj) return stateObj.name;

  return name.trim();
}
