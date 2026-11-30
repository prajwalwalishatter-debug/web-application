import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PropertyType, ListingType } from '../types/listing.types';
import { apiClient, ApiResponse } from '../lib/api';
import { getAllStates } from '../utils/india-states';
import {
  SearchState,
  BUY_BUDGET_PRESETS,
  RENT_BUDGET_PRESETS,
  formatInrCompact,
  parseInrAmount,
  areBedroomsApplicable,
  getActiveFilterChips,
} from '../features/search/search-state';
import { AmenityCatalogItem } from '../features/search/usePropertySearch';
import { Filter, ChevronDown, RotateCcw, X, AlertCircle, Sparkles, Loader2, Compass, MapPin } from 'lucide-react';

interface SearchFiltersProps {
  state: SearchState;
  amenitiesCatalog: AmenityCatalogItem[];
  isAmenitiesLoading: boolean;
  onUpdate: (updates: Partial<SearchState>) => void;
  onClearAll: () => void;
}

export const SearchFilters: React.FC<SearchFiltersProps> = ({
  state,
  amenitiesCatalog,
  isAmenitiesLoading,
  onUpdate,
  onClearAll,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [customMinPriceInput, setCustomMinPriceInput] = useState<string>('');
  const [customMaxPriceInput, setCustomMaxPriceInput] = useState<string>('');
  const [priceValidationError, setPriceValidationError] = useState<string | null>(null);

  const [customMinAreaInput, setCustomMinAreaInput] = useState<string>('');
  const [customMaxAreaInput, setCustomMaxAreaInput] = useState<string>('');
  const [areaValidationError, setAreaValidationError] = useState<string | null>(null);

  const [amenitySearchQuery, setAmenitySearchQuery] = useState('');

  // Fetch All-India States with live listing counts
  const { data: statesResponse } = useQuery({
    queryKey: ['filter-states'],
    queryFn: () =>
      apiClient.get<ApiResponse<{ states: Array<{ name: string; count: number; slug: string }> }>>(
        '/locations/states'
      ),
    staleTime: 1000 * 60 * 10,
  });

  // Fetch Cities in currently selected State
  const { data: citiesResponse } = useQuery({
    queryKey: ['filter-cities', state.state],
    queryFn: () =>
      apiClient.get<ApiResponse<{ cities: Array<{ city: string; state: string; count: number }> }>>(
        state.state
          ? `/locations/cities?state=${encodeURIComponent(state.state)}`
          : '/locations/cities'
      ),
    staleTime: 1000 * 60 * 5,
  });

  const fallbackStates = getAllStates();
  const statesList =
    statesResponse?.data?.states ||
    fallbackStates.map((s) => ({ name: s.name, count: 0, slug: s.slug }));
  const citiesList = citiesResponse?.data?.cities || [];

  // Determine available budget presets based on Buy / Rent
  const isRent = state.listingType === 'RENT';
  const budgetPresets = isRent ? RENT_BUDGET_PRESETS : BUY_BUDGET_PRESETS;

  // Check if bedroom filter is applicable for current property types
  const bedroomsAllowed = areBedroomsApplicable(state.propertyType);

  // Active filter chips list
  const activeChips = getActiveFilterChips(state, onUpdate);
  const hasActiveFilters = activeChips.length > 0 || state.listingType !== 'SALE';

  // Toggle Buy vs Rent
  const handleListingTypeToggle = (type: ListingType) => {
    if (type === state.listingType) return;

    // Reset budget if incompatible when switching between SALE and RENT
    let resetBudget = false;
    if (type === 'RENT' && (state.maxPrice || state.minPrice || 0) > 500000) {
      resetBudget = true;
    } else if (type === 'SALE' && (state.maxPrice || 0) < 500000 && state.maxPrice !== undefined) {
      resetBudget = true;
    }

    onUpdate({
      listingType: type,
      minPrice: resetBudget ? undefined : state.minPrice,
      maxPrice: resetBudget ? undefined : state.maxPrice,
      page: 1,
    });
  };

  // Toggle Property Type
  const handlePropertyTypeToggle = (type: PropertyType) => {
    const current = state.propertyType || [];
    const exists = current.includes(type);
    const updated = exists ? current.filter((t) => t !== type) : [...current, type];

    // If new property type set is strictly PLOT and/or COMMERCIAL, clear bedrooms
    const nowBedroomsAllowed = areBedroomsApplicable(updated);

    onUpdate({
      propertyType: updated.length > 0 ? updated : undefined,
      bedrooms: nowBedroomsAllowed ? state.bedrooms : undefined,
      page: 1,
    });
  };

  // Apply Budget Preset
  const handleApplyBudgetPreset = (min?: number, max?: number) => {
    setPriceValidationError(null);
    setCustomMinPriceInput('');
    setCustomMaxPriceInput('');
    onUpdate({
      minPrice: min,
      maxPrice: max,
      page: 1,
    });
  };

  // Apply Custom Budget
  const handleApplyCustomBudget = () => {
    const parsedMin = parseInrAmount(customMinPriceInput);
    const parsedMax = parseInrAmount(customMaxPriceInput);

    if (parsedMin !== undefined && parsedMax !== undefined && parsedMin > parsedMax) {
      setPriceValidationError('Minimum price cannot exceed maximum price');
      return;
    }

    setPriceValidationError(null);
    onUpdate({
      minPrice: parsedMin,
      maxPrice: parsedMax,
      page: 1,
    });
  };

  // Apply Custom Area
  const handleApplyCustomArea = () => {
    const min = customMinAreaInput.trim() ? parseFloat(customMinAreaInput) : undefined;
    const max = customMaxAreaInput.trim() ? parseFloat(customMaxAreaInput) : undefined;

    if (
      (min !== undefined && (isNaN(min) || min < 0)) ||
      (max !== undefined && (isNaN(max) || max < 0))
    ) {
      setAreaValidationError('Area must be a positive number');
      return;
    }

    if (min !== undefined && max !== undefined && min > max) {
      setAreaValidationError('Min area cannot exceed max area');
      return;
    }

    setAreaValidationError(null);
    onUpdate({
      minArea: min,
      maxArea: max,
      page: 1,
    });
  };

  // Toggle Amenity
  const handleAmenityToggle = (amenityName: string) => {
    const current = state.amenities || [];
    const exists = current.includes(amenityName);
    const updated = exists ? current.filter((a) => a !== amenityName) : [...current, amenityName];
    onUpdate({
      amenities: updated.length > 0 ? updated : undefined,
      page: 1,
    });
  };

  // Filter amenities catalog by search query
  const filteredAmenities = amenitiesCatalog.filter((item) =>
    item.name.toLowerCase().includes(amenitySearchQuery.toLowerCase())
  );

  return (
    <div className="bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-20">
      {/* Primary Bar: Segmented Buy/Rent, Bedrooms, Expand Filters Button, Sort, and Clear All */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* A. Buy / Rent Segmented Control */}
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => handleListingTypeToggle('SALE')}
              className={`px-3.5 py-1.5 rounded-lg transition-all ${
                state.listingType === 'SALE'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Buy
            </button>
            <button
              type="button"
              onClick={() => handleListingTypeToggle('RENT')}
              className={`px-3.5 py-1.5 rounded-lg transition-all ${
                state.listingType === 'RENT'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Rent
            </button>
          </div>

          {/* D. Quick Bedrooms Segmented Control */}
          <div
            className={`inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 text-xs font-medium transition ${
              !bedroomsAllowed ? 'opacity-40 pointer-events-none' : ''
            }`}
            title={
              !bedroomsAllowed
                ? 'Bedrooms filter is disabled for Plot and Commercial properties'
                : 'Filter by Bedrooms'
            }
          >
            <button
              type="button"
              onClick={() => onUpdate({ bedrooms: undefined, page: 1 })}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                state.bedrooms === undefined
                  ? 'bg-white text-slate-900 font-semibold shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Any BHK
            </button>
            {[1, 2, 3].map((bed) => (
              <button
                key={bed}
                type="button"
                onClick={() =>
                  onUpdate({
                    bedrooms: state.bedrooms === bed ? undefined : bed,
                    page: 1,
                  })
                }
                className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                  state.bedrooms === bed
                    ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {bed} BHK
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  bedrooms: state.bedrooms === '4+' ? undefined : '4+',
                  page: 1,
                })
              }
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                state.bedrooms === '4+'
                  ? 'bg-emerald-600 text-white font-semibold shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              4+ BHK
            </button>
          </div>

          {/* More Filters Toggle */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              isExpanded || activeChips.length > 0
                ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="h-3.5 w-3.5 text-emerald-600" />
            <span>More Filters</span>
            {activeChips.length > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                {activeChips.length}
              </span>
            )}
            <ChevronDown
              className={`h-3 w-3 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            />
          </button>

          {/* J. Clear All Action */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 transition"
              title="Reset all optional filters while keeping search keyword and map position"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear all</span>
            </button>
          )}
        </div>

        {/* G. Sort Dropdown */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-500 hidden sm:inline">Sort:</span>
          <select
            value={state.sort}
            onChange={(e) =>
              onUpdate({
                sort: e.target.value as SearchState['sort'],
                page: 1,
              })
            }
            className="rounded-xl border border-slate-200 bg-white py-1.5 pl-2.5 pr-8 text-xs font-semibold text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="area">Area: Largest First</option>
          </select>
        </div>
      </div>

      {/* I. Active Filter Chips Row */}
      {activeChips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[11px] font-medium text-slate-400 mr-1">Active Filters:</span>
          {activeChips.map((chip) => (
            <span
              key={chip.id}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 border border-emerald-200 shadow-sm"
            >
              <span className="font-semibold text-emerald-700">{chip.category}:</span>
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                className="text-emerald-500 hover:text-emerald-800 p-0.5 rounded-full hover:bg-emerald-100 transition"
                aria-label={`Remove filter ${chip.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Expanded Multi-Filter Panel */}
      {isExpanded && (
        <div className="mt-3.5 pt-3.5 border-t border-slate-200 space-y-4 text-xs animate-in fade-in slide-in-from-top-1">
          {/* Row 0: State and Dependent City Dropdowns */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="filter-state-select"
                  className="text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5"
                >
                  <Compass className="h-3.5 w-3.5 text-indigo-600" />
                  <span>State / Union Territory</span>
                </label>
                <select
                  id="filter-state-select"
                  value={state.state || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdate({
                      state: val || undefined,
                      city: undefined,
                      minLat: undefined,
                      minLng: undefined,
                      maxLat: undefined,
                      maxLng: undefined,
                      page: 1,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="">All States & UTs (All India)</option>
                  {statesList.map((st) => (
                    <option key={st.slug} value={st.name}>
                      {st.name} {st.count > 0 ? `(${st.count})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-city-select"
                  className="text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5"
                >
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  <span>City {state.state ? `in ${state.state}` : ''}</span>
                </label>
                <select
                  id="filter-city-select"
                  value={state.city || ''}
                  disabled={!state.state && citiesList.length === 0}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdate({
                      city: val || undefined,
                      minLat: undefined,
                      minLng: undefined,
                      maxLat: undefined,
                      maxLng: undefined,
                      page: 1,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-400"
                >
                  <option value="">
                    {state.state ? `All Cities in ${state.state}` : 'Select a state first'}
                  </option>
                  {citiesList.map((c) => (
                    <option key={`${c.city}-${c.state}`} value={c.city}>
                      {c.city} ({c.count} properties)
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Row 1: Budget Presets & Custom Inputs */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-900 flex items-center gap-1.5">
                <span>Budget ({isRent ? 'Monthly Rental' : 'Total Price'})</span>
                {(state.minPrice !== undefined || state.maxPrice !== undefined) && (
                  <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    Selected: {formatInrCompact(state.minPrice) || '₹0'} –{' '}
                    {formatInrCompact(state.maxPrice) || 'Any'}
                  </span>
                )}
              </label>
              {(state.minPrice !== undefined || state.maxPrice !== undefined) && (
                <button
                  type="button"
                  onClick={() => onUpdate({ minPrice: undefined, maxPrice: undefined, page: 1 })}
                  className="text-[11px] text-slate-400 hover:text-rose-600"
                >
                  Clear Budget
                </button>
              )}
            </div>

            {/* Presets Row */}
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {budgetPresets.map((preset) => {
                const isSelected =
                  state.minPrice === preset.minPrice && state.maxPrice === preset.maxPrice;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyBudgetPreset(preset.minPrice, preset.maxPrice)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Custom Min/Max Inputs */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-500 font-medium text-[11px]">Or Custom Range:</span>
              <input
                type="text"
                placeholder={isRent ? 'e.g. 15k or 15000' : 'e.g. 50L or 5000000'}
                value={customMinPriceInput}
                onChange={(e) => setCustomMinPriceInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyCustomBudget()}
                className="w-36 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
              />
              <span className="text-slate-400">to</span>
              <input
                type="text"
                placeholder={isRent ? 'e.g. 45k or 45000' : 'e.g. 1.5Cr or 15000000'}
                value={customMaxPriceInput}
                onChange={(e) => setCustomMaxPriceInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyCustomBudget()}
                className="w-36 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyCustomBudget}
                className="rounded-lg bg-slate-800 px-3 py-1 font-semibold text-white hover:bg-slate-900 transition"
              >
                Apply Range
              </button>
            </div>
            {priceValidationError && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-600">
                <AlertCircle className="h-3 w-3" />
                <span>{priceValidationError}</span>
              </p>
            )}
          </div>

          {/* Row 2: Property Types & Built-up Area */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            {/* C. Property Types Checkboxes */}
            <div>
              <label className="font-bold text-slate-900 block mb-1.5">Property Type</label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['APARTMENT', 'Apartment'],
                    ['HOUSE', 'Independent House'],
                    ['VILLA', 'Villa'],
                    ['PLOT', 'Plot / Land'],
                    ['COMMERCIAL', 'Commercial'],
                  ] as const
                ).map(([type, label]) => {
                  const isChecked = state.propertyType?.includes(type);
                  return (
                    <label
                      key={type}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border cursor-pointer select-none text-xs font-medium transition ${
                        isChecked
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked || false}
                        onChange={() => handlePropertyTypeToggle(type)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 h-3.5 w-3.5"
                      />
                      <span>{label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* E. Built-Up Area Controls */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-bold text-slate-900">Built-Up Area (sq ft)</label>
                {(state.minArea !== undefined || state.maxArea !== undefined) && (
                  <button
                    type="button"
                    onClick={() => onUpdate({ minArea: undefined, maxArea: undefined, page: 1 })}
                    className="text-[11px] text-slate-400 hover:text-rose-600"
                  >
                    Clear Area
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder="Min sq ft (e.g. 800)"
                  min={0}
                  value={customMinAreaInput}
                  onChange={(e) => setCustomMinAreaInput(e.target.value)}
                  onBlur={handleApplyCustomArea}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyCustomArea()}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="number"
                  placeholder="Max sq ft (e.g. 2500)"
                  min={0}
                  value={customMaxAreaInput}
                  onChange={(e) => setCustomMaxAreaInput(e.target.value)}
                  onBlur={handleApplyCustomArea}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyCustomArea()}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              {areaValidationError && (
                <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-600">
                  <AlertCircle className="h-3 w-3" />
                  <span>{areaValidationError}</span>
                </p>
              )}
            </div>
          </div>

          {/* Row 3: F. Amenities Checklist from Database API */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                <span>Amenities (Strict AND Matching)</span>
                {state.amenities && state.amenities.length > 0 && (
                  <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    {state.amenities.length} selected
                  </span>
                )}
              </label>

              {/* Amenity Search Input */}
              <input
                type="text"
                placeholder="Search amenities..."
                value={amenitySearchQuery}
                onChange={(e) => setAmenitySearchQuery(e.target.value)}
                className="w-44 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {isAmenitiesLoading ? (
              <div className="flex items-center gap-2 py-3 text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                <span>Loading amenities catalog from database...</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-h-40 overflow-y-auto p-1 border border-slate-100 rounded-xl bg-slate-50/50">
                {filteredAmenities.map((amenity) => {
                  const isChecked = state.amenities?.includes(amenity.name);
                  return (
                    <label
                      key={amenity.id}
                      className={`flex items-center gap-1.5 px-2 py-1 rounded-md cursor-pointer select-none text-[11px] transition ${
                        isChecked
                          ? 'bg-emerald-100/70 font-semibold text-emerald-950'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked || false}
                        onChange={() => handleAmenityToggle(amenity.name)}
                        className="rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 h-3 w-3"
                      />
                      <span className="truncate" title={amenity.name}>
                        {amenity.name}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Row 4: Availability & Booking Filter */}
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={!!state.showBooked}
                onChange={(e) => onUpdate({ showBooked: e.target.checked, page: 1 })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <span>Show Booked / Reserved Properties</span>
            </label>
            <span className="text-[11px] text-slate-400">
              {state.showBooked ? 'Showing both available and booked' : 'Showing available properties only'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
