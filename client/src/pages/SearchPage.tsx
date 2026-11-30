import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { siteName } from '../config/brand';
import {
  parseSearchStateFromUrl,
  serializeSearchStateToUrl,
  SearchState,
  CITY_COORDINATES,
} from '../features/search/search-state';
import { getStateByNameOrAlias, findStateFuzzy, CITY_ALIASES } from '../utils/india-states';
import { LocationSuggestion } from '../types/listing.types';
import { usePropertySearch } from '../features/search/usePropertySearch';
import { LocationSearchBar } from '../components/LocationSearchBar';
import { SearchFilters } from '../components/SearchFilters';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyCardSkeleton } from '../components/PropertyCardSkeleton';
import { LeafletMap } from '../components/LeafletMap';
import { NetworkError, RequestAbortError } from '../lib/api';
import {
  List,
  Map as MapIcon,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RotateCcw,
  MapPin,
} from 'lucide-react';

export const SearchPage: React.FC = () => {
  useEffect(() => {
    document.title = `Map Search | ${siteName}`;
  }, []);

  const [searchParams, setSearchParams] = useSearchParams();

  // Mobile View Toggle: 'list' or 'map'
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');

  // Active highlighted card from map marker clicks or card hover
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Search as map moves toggle
  const [searchAsMapMoves, setSearchAsMapMoves] = useState<boolean>(true);

  // Parse single canonical SearchState from current URL query parameters
  const searchState = useMemo(() => parseSearchStateFromUrl(searchParams), [searchParams]);

  // Centralized search hook with caching and placeholderData
  const {
    listings,
    pagination,
    isListingsLoading,
    isListingsFetching,
    isListingsError,
    listingsError,
    refetchListings,
    markers,
    totalFound,
    isTruncated,
    isMapFetching,
    refetchMap,
    amenitiesCatalog,
    isAmenitiesLoading,
  } = usePropertySearch(searchState);

  // Synchronize search state updates back to URL
  const updateState = useCallback(
    (updates: Partial<SearchState>, replace = false) => {
      const nextState: SearchState = {
        ...searchState,
        ...updates,
      };

      // Reset to page 1 unless page is explicitly included in updates
      if (!('page' in updates)) {
        nextState.page = 1;
      }

      const nextParams = serializeSearchStateToUrl(nextState);
      setSearchParams(nextParams, { replace });
    },
    [searchState, setSearchParams]
  );

  // Clear All: Resets optional filters, amenities, bedrooms, budgets, area, non-default sort,
  // resets listingType to SALE, but preserves search text `q`, state, and map viewport
  const handleClearAll = useCallback(() => {
    const resetState: SearchState = {
      q: searchState.q,
      state: searchState.state,
      city: searchState.city,
      listingType: 'SALE',
      sort: 'newest',
      minLat: searchState.minLat,
      minLng: searchState.minLng,
      maxLat: searchState.maxLat,
      maxLng: searchState.maxLng,
      zoom: searchState.zoom,
      page: 1,
      pageSize: 20,
    };
    const nextParams = serializeSearchStateToUrl(resetState);
    setSearchParams(nextParams);
  }, [searchState, setSearchParams]);

  // Handle keyword search submission
  const handleSearchSubmit = useCallback(
    (newQuery: string, suggestion?: LocationSuggestion) => {
      const trimmed = newQuery.trim();
      if (!trimmed) {
        updateState({
          q: undefined,
          city: undefined,
          state: undefined,
          minLat: undefined,
          minLng: undefined,
          maxLat: undefined,
          maxLng: undefined,
          page: 1,
        });
        return;
      }

      if (suggestion) {
        if (suggestion.type === 'STATE') {
          const stateMeta = getStateByNameOrAlias(suggestion.value);
          updateState({
            state: suggestion.value,
            city: undefined,
            q: undefined,
            minLat: stateMeta?.bbox[0],
            minLng: stateMeta?.bbox[1],
            maxLat: stateMeta?.bbox[2],
            maxLng: stateMeta?.bbox[3],
            page: 1,
          });
          return;
        } else if (suggestion.type === 'CITY') {
          updateState({
            city: suggestion.value,
            state: suggestion.state,
            q: undefined,
            minLat: undefined,
            minLng: undefined,
            maxLat: undefined,
            maxLng: undefined,
            page: 1,
          });
          return;
        } else if (suggestion.type === 'PIN_CODE') {
          updateState({
            q: suggestion.value,
            city: undefined,
            state: undefined,
            minLat: undefined,
            minLng: undefined,
            maxLat: undefined,
            maxLng: undefined,
            page: 1,
          });
          return;
        }
      }

      // Check if text input matches a State name or alias (e.g. "Kerala", "Rajasthan", "Goa", "Orissa", "Maharashtr")
      const matchedState = getStateByNameOrAlias(trimmed) || findStateFuzzy(trimmed)?.state;
      if (matchedState) {
        updateState({
          state: matchedState.name,
          city: undefined,
          q: undefined,
          minLat: matchedState.bbox[0],
          minLng: matchedState.bbox[1],
          maxLat: matchedState.bbox[2],
          maxLng: matchedState.bbox[3],
          page: 1,
        });
        return;
      }

      // Check if text input matches a known city name or alias (e.g. "Bangalore" -> "Bengaluru")
      const resolvedCity =
        CITY_ALIASES[trimmed.toLowerCase()] ||
        (CITY_COORDINATES[trimmed.toLowerCase()] ? trimmed : undefined);
      if (resolvedCity) {
        updateState({
          city: resolvedCity,
          state: undefined,
          q: undefined,
          minLat: undefined,
          minLng: undefined,
          maxLat: undefined,
          maxLng: undefined,
          page: 1,
        });
        return;
      }

      // Otherwise standard keyword search
      updateState({
        q: trimmed,
        city: undefined,
        state: undefined,
        minLat: undefined,
        minLng: undefined,
        maxLat: undefined,
        maxLng: undefined,
        page: 1,
      });
    },
    [updateState]
  );

  // Handle map viewport change (bounds + zoom)
  const handleViewportChange = useCallback(
    (viewport: {
      minLat: number;
      minLng: number;
      maxLat: number;
      maxLng: number;
      zoom: number;
    }) => {
      if (!searchAsMapMoves) return;
      updateState(
        {
          minLat: viewport.minLat,
          minLng: viewport.minLng,
          maxLat: viewport.maxLat,
          maxLng: viewport.maxLng,
          zoom: viewport.zoom,
        },
        true // replace: true prevents history clutter during panning
      );
    },
    [searchAsMapMoves, updateState]
  );

  // Handle Marker selection: scroll corresponding property card into view
  const handleMarkerSelect = useCallback((id: string) => {
    setSelectedCardId(id);
    setActiveCardId(id);

    // Switch to list view on mobile
    setMobileView('list');

    setTimeout(() => {
      const cardElement = document.getElementById(`property-card-${id}`);
      if (cardElement) {
        cardElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);

    setTimeout(() => {
      setSelectedCardId(null);
    }, 3000);
  }, []);

  const stateMeta = useMemo(() => {
    if (searchState.state) {
      return getStateByNameOrAlias(searchState.state);
    }
    return undefined;
  }, [searchState.state]);

  const initialBounds = useMemo(() => {
    if (
      searchState.minLat !== undefined &&
      searchState.minLng !== undefined &&
      searchState.maxLat !== undefined &&
      searchState.maxLng !== undefined
    ) {
      return {
        minLat: searchState.minLat,
        minLng: searchState.minLng,
        maxLat: searchState.maxLat,
        maxLng: searchState.maxLng,
      };
    }
    if (stateMeta) {
      return {
        minLat: stateMeta.bbox[0],
        minLng: stateMeta.bbox[1],
        maxLat: stateMeta.bbox[2],
        maxLng: stateMeta.bbox[3],
      };
    }
    return undefined;
  }, [
    searchState.minLat,
    searchState.minLng,
    searchState.maxLat,
    searchState.maxLng,
    stateMeta,
  ]);

  const cityMeta = useMemo(() => {
    if (searchState.city) {
      return CITY_COORDINATES[searchState.city.toLowerCase()];
    }
    return undefined;
  }, [searchState.city]);

  const initialCenter: [number, number] = useMemo(() => {
    if (cityMeta) {
      return [cityMeta.lat, cityMeta.lng];
    }
    if (stateMeta) {
      return [stateMeta.center.lat, stateMeta.center.lng];
    }
    // Default country view for all India
    return [22.5, 79.0];
  }, [cityMeta, stateMeta]);

  const initialZoom: number =
    searchState.zoom ?? (cityMeta ? cityMeta.zoom : stateMeta ? 7 : 5);

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] overflow-hidden bg-slate-50">
      {/* Top Search Controls Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 shrink-0 z-30">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center gap-3">
          <LocationSearchBar
            initialValue={searchState.q || searchState.city || searchState.state || ''}
            placeholder="Search by city, locality, PIN code or state"
            onSearch={handleSearchSubmit}
            className="flex-1"
            showSubmitButton
            submitButtonText="Search"
          />

          {/* Search as I Move Map Toggle */}
          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-600 shrink-0">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={searchAsMapMoves}
                onChange={(e) => {
                  setSearchAsMapMoves(e.target.checked);
                  if (!e.target.checked) {
                    updateState(
                      {
                        minLat: undefined,
                        minLng: undefined,
                        maxLat: undefined,
                        maxLng: undefined,
                      },
                      true
                    );
                  }
                }}
                className="h-3.5 w-3.5 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
              />
              <span>Search as map moves</span>
            </label>
          </div>
        </div>
      </div>

      {/* Responsive Filter Panel with Segmented Buy/Rent, BHK, Presets, Amenities, Chips, Clear All */}
      <SearchFilters
        state={searchState}
        amenitiesCatalog={amenitiesCatalog}
        isAmenitiesLoading={isAmenitiesLoading}
        onUpdate={updateState}
        onClearAll={handleClearAll}
      />

      {/* Mobile Toggle: List vs Map */}
      <div className="sm:hidden flex items-center justify-center p-2 bg-white border-b border-slate-200 shrink-0">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 w-full max-w-xs border border-slate-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMobileView('list')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              mobileView === 'list'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="h-4 w-4 text-emerald-600" />
            <span>List ({pagination?.totalCount ?? listings.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileView('map')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition ${
              mobileView === 'map'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MapIcon className="h-4 w-4 text-emerald-600" />
            <span>Map ({markers.length})</span>
          </button>
        </div>
      </div>

      {/* Two-Panel Layout */}
      <div className="flex-1 flex flex-row overflow-hidden relative min-h-0">
        {/* Left Panel: Property Cards List */}
        <section
          className={`w-full lg:w-5/12 xl:w-1/2 flex flex-col h-full bg-slate-50 border-r border-slate-200 overflow-y-auto ${
            mobileView === 'map' ? 'hidden sm:flex' : 'flex'
          }`}
          aria-label="Property results"
        >
          {/* Results Summary Header */}
          <div className="px-4 py-3 bg-white/70 backdrop-blur border-b border-slate-200 flex items-center justify-between sticky top-0 z-10 text-xs">
            <span className="font-semibold text-slate-700">
              {isListingsLoading ? (
                'Loading properties...'
              ) : totalFound === 0 || listings.length === 0 ? (
                'No properties found'
              ) : totalFound === 1 ? (
                <>
                  <span className="text-emerald-700 font-bold">1</span> property found
                  {searchState.q ? ` in "${searchState.q}"` : ''}
                </>
              ) : (
                <>
                  <span className="text-emerald-700 font-bold">{totalFound}</span> properties found
                  {searchState.q ? ` in "${searchState.q}"` : ''}
                </>
              )}
            </span>

            {isListingsFetching && !isListingsLoading && (
              <span className="text-slate-400 text-[11px] font-medium">Updating...</span>
            )}
          </div>

          {/* Cards Container */}
          <div className="flex-1 p-4 space-y-3.5">
            {/* Loading Skeletons */}
            {isListingsLoading && (
              <>
                <PropertyCardSkeleton />
                <PropertyCardSkeleton />
                <PropertyCardSkeleton />
                <PropertyCardSkeleton />
              </>
            )}

            {/* Error State */}
            {!isListingsLoading &&
              isListingsError &&
              !(
                listingsError instanceof RequestAbortError ||
                (listingsError instanceof Error && listingsError.name === 'AbortError')
              ) && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
                  <AlertCircle className="mx-auto h-8 w-8 text-rose-600 mb-2" />
                  <h4 className="font-bold text-base text-rose-900">Failed to Load Properties</h4>
                  <p className="mt-1 text-xs text-rose-700">
                    {listingsError instanceof NetworkError
                      ? `Unable to connect to the ${siteName} API server. Please ensure the backend is running.`
                      : listingsError instanceof Error
                        ? listingsError.message
                        : `A network error occurred while connecting to the ${siteName} API.`}
                  </p>
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        refetchListings();
                        refetchMap();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 transition"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Try Again</span>
                    </button>
                  </div>
                </div>
              )}

            {/* Empty State */}
            {!isListingsLoading && !isListingsError && listings.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 my-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 mb-3">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-base text-slate-900">
                  No properties in{' '}
                  <span className="text-emerald-700">
                    {searchState.city || searchState.state || searchState.q || 'this place'}
                  </span>{' '}
                  yet
                </h4>
                <p className="mt-1.5 text-xs text-slate-500 max-w-sm mx-auto">
                  Explore properties in nearby states and active cities across India:
                </p>

                {/* Popular / Nearby Suggestions */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 max-w-md mx-auto">
                  {[
                    { label: 'Bengaluru', type: 'city' as const, val: 'Bengaluru' },
                    { label: 'Mumbai', type: 'city' as const, val: 'Mumbai' },
                    { label: 'Kerala', type: 'state' as const, val: 'Kerala' },
                    { label: 'Goa', type: 'state' as const, val: 'Goa' },
                    { label: 'Delhi', type: 'state' as const, val: 'Delhi' },
                    { label: 'Rajasthan', type: 'state' as const, val: 'Rajasthan' },
                  ].map((sug) => (
                    <button
                      key={sug.label}
                      type="button"
                      onClick={() => {
                        if (sug.type === 'state') {
                          const meta = getStateByNameOrAlias(sug.val);
                          updateState({
                            state: sug.val,
                            city: undefined,
                            q: undefined,
                            minLat: meta?.bbox[0],
                            minLng: meta?.bbox[1],
                            maxLat: meta?.bbox[2],
                            maxLng: meta?.bbox[3],
                            page: 1,
                          });
                        } else {
                          updateState({
                            city: sug.val,
                            state: undefined,
                            q: undefined,
                            minLat: undefined,
                            minLng: undefined,
                            maxLat: undefined,
                            maxLng: undefined,
                            page: 1,
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200 transition"
                    >
                      <MapPin className="h-3 w-3 text-emerald-600" />
                      <span>{sug.label}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-700 transition"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Filters</span>
                  </button>
                  {(searchState.minLat !== undefined || searchState.maxLat !== undefined) && (
                    <button
                      type="button"
                      onClick={() =>
                        updateState({
                          minLat: undefined,
                          minLng: undefined,
                          maxLat: undefined,
                          maxLng: undefined,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      <span>Show All India Map</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Property Cards List */}
            {!isListingsLoading &&
              !isListingsError &&
              listings.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  isHighlighted={selectedCardId === property.id || activeCardId === property.id}
                  onHover={setActiveCardId}
                />
              ))}
          </div>

          {/* Pagination Controls */}
          {pagination && pagination.totalPages > 1 && (
            <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between text-xs font-medium text-slate-600 shrink-0">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => updateState({ page: pagination.page - 1 })}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>

              <span>
                Page <strong className="text-slate-900">{pagination.page}</strong> of{' '}
                <strong className="text-slate-900">{pagination.totalPages}</strong>
              </span>

              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => updateState({ page: pagination.page + 1 })}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>

        {/* Right Panel: Interactive Leaflet Map */}
        <section
          className={`flex-1 h-full min-h-[400px] relative ${
            mobileView === 'list' ? 'hidden sm:block' : 'block'
          }`}
          aria-label="Property map"
        >
          <LeafletMap
            markers={markers}
            activeCardId={activeCardId}
            onMarkerSelect={handleMarkerSelect}
            onViewportChange={handleViewportChange}
            isRefreshing={isMapFetching}
            isTruncated={isTruncated}
            totalFound={totalFound}
            initialBounds={initialBounds}
            initialCenter={initialCenter}
            initialZoom={initialZoom}
            isVisible={mobileView === 'map' || (typeof window !== 'undefined' && window.innerWidth >= 640)}
          />
        </section>
      </div>
    </div>
  );
};
