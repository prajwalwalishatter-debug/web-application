import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient, ApiResponse } from '../lib/api';
import { PropertyListing, LocationSuggestion } from '../types/listing.types';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyCardSkeleton } from '../components/PropertyCardSkeleton';
import { LocationSearchBar } from '../components/LocationSearchBar';
import { useAuth } from '../context/AuthContext';
import { getAllStates, getStateByNameOrAlias, CITY_ALIASES } from '../utils/india-states';
import { siteName } from '../config/brand';
import { themeConfig } from '../config/theme';
import {
  MapPin,
  ShieldCheck,
  Mail,
  Sparkles,
  ArrowRight,
  AlertCircle,
  RefreshCw,
  Building2,
  Compass,
} from 'lucide-react';

interface CityItem {
  name: string;
  state: string;
  tagline: string;
}

interface CitySummary {
  city: string;
  count: number;
  latitude: number;
  longitude: number;
  state: string;
}

interface StateSummary {
  name: string;
  slug: string;
  code: string;
  type: 'STATE' | 'UNION_TERRITORY';
  count: number;
  center: { lat: number; lng: number };
  bbox: [number, number, number, number];
  aliases: string[];
}

const POPULAR_CITIES: CityItem[] = [
  {
    name: 'Bengaluru',
    state: 'Karnataka',
    tagline: 'Silicon Valley & tech corridors with premium residential communities.',
  },
  {
    name: 'Hyderabad',
    state: 'Telangana',
    tagline: 'Cyberabad, Financial District & fast-growing gated townships.',
  },
  {
    name: 'Pune',
    state: 'Maharashtra',
    tagline: 'IT parks, cultural heritage, and green suburban developments.',
  },
];

export const HomePage: React.FC = () => {
  useEffect(() => {
    document.title = `Home | ${siteName}`;
  }, []);

  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [typedQuery, setTypedQuery] = useState('');

  // 1. Fetch Latest Approved / Featured Listings from Real Listings API
  const {
    data: featuredData,
    isLoading: isFeaturedLoading,
    isError: isFeaturedError,
    error: featuredError,
    refetch: refetchFeatured,
  } = useQuery({
    queryKey: ['featured-properties'],
    queryFn: () =>
      apiClient.get<ApiResponse<{ listings: PropertyListing[] }>>(
        '/listings?pageSize=6&sort=newest'
      ),
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  });

  // 2. Fetch Live City Counts from GET /locations/cities
  const { data: citiesData } = useQuery({
    queryKey: ['location-cities-summary'],
    queryFn: () =>
      apiClient.get<ApiResponse<{ cities: CitySummary[] }>>('/locations/cities'),
    staleTime: 1000 * 60 * 5,
  });

  // 3. Fetch Live State Counts from GET /locations/states
  const { data: statesData } = useQuery({
    queryKey: ['location-states-summary'],
    queryFn: () =>
      apiClient.get<ApiResponse<{ states: StateSummary[] }>>('/locations/states'),
    staleTime: 1000 * 60 * 5,
  });

  const cityCountsMap = useMemo(() => {
    const map = new Map<string, number>();
    const citiesList = citiesData?.data?.cities || [];
    citiesList.forEach((c) => {
      map.set(c.city.toLowerCase(), c.count);
    });
    return map;
  }, [citiesData]);

  const fallbackStates = getAllStates();
  const allStatesList: StateSummary[] = useMemo(() => {
    if (statesData?.data?.states && statesData.data.states.length > 0) {
      return statesData.data.states;
    }
    return fallbackStates.map((s) => ({
      name: s.name,
      slug: s.slug,
      code: s.code,
      type: s.type,
      count: 0,
      center: s.center,
      bbox: s.bbox,
      aliases: s.aliases,
    }));
  }, [statesData, fallbackStates]);

  const featuredListings = featuredData?.data?.listings || [];

  const handleSearch = (value: string, suggestion?: LocationSuggestion) => {
    const trimmed = value.trim();
    if (!trimmed) {
      navigate('/search');
      return;
    }

    if (suggestion) {
      if (suggestion.type === 'STATE') {
        navigate(`/search?state=${encodeURIComponent(suggestion.value)}`);
        return;
      } else if (suggestion.type === 'CITY') {
        navigate(`/search?city=${encodeURIComponent(suggestion.value)}`);
        return;
      }
    }

    const matchedState = getStateByNameOrAlias(trimmed);
    if (matchedState) {
      navigate(`/search?state=${encodeURIComponent(matchedState.name)}`);
      return;
    }

    const resolvedCity = CITY_ALIASES[trimmed.toLowerCase()];
    if (resolvedCity) {
      navigate(`/search?city=${encodeURIComponent(resolvedCity)}`);
      return;
    }

    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleExploreMap = () => {
    const trimmed = typedQuery.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/search');
    }
  };

  // Direct enquiries target link based on auth status
  const enquiriesLink = !isAuthenticated
    ? '/search'
    : user?.role === 'SEEKER'
    ? '/my-enquiries'
    : user?.role === 'OWNER'
    ? '/my-listings'
    : '/search';

  const enquiriesActionText = !isAuthenticated
    ? 'Browse listings to inquire'
    : user?.role === 'SEEKER'
    ? 'View my enquiries'
    : 'Manage property enquiries';

  return (
    <div className="flex-1 w-full flex flex-col">
      {/* 1. Hero Welcome Section with Map-Themed Wallpaper */}
      <section className="relative w-full overflow-hidden pt-10 pb-16 sm:pb-20 px-4 sm:px-6 lg:px-8 border-b border-emerald-100/50">
        {/* Background Wallpaper Container */}
        <div
          className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden"
          aria-hidden="true"
        >
          {/* Responsive <picture> for optimized WebP serving */}
          <picture className="w-full h-full block">
            <source
              media="(max-width: 768px)"
              srcSet={themeConfig.hero.mobileWebp}
              type="image/webp"
            />
            <source
              media="(min-width: 769px)"
              srcSet={themeConfig.hero.desktopWebp}
              type="image/webp"
            />
            <img
              src={themeConfig.hero.svgFallback}
              alt=""
              width={themeConfig.hero.width}
              height={themeConfig.hero.height}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-center"
            />
          </picture>

          {/* Soft white radial gradient overlay for guaranteed WCAG AA readability */}
          <div className="absolute inset-0 bg-white/70 backdrop-blur-[0.5px] [background:var(--bg-hero-overlay)]" />

          {/* Smooth bottom fade into next section (no hard edge) */}
          <div className="absolute inset-x-0 bottom-0 h-24 [background:var(--hero-fade-bottom)]" />
        </div>

        {/* Hero Content (z-10 relative) */}
        <div className="relative z-10 text-center max-w-3xl mx-auto pt-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 border border-emerald-200 mb-6 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <span>Next-Generation Geo-Tagged Real Estate Discovery</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Find Your Perfect Home With{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600">
              Interactive Map Search
            </span>
          </h1>

          <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Explore properties by location with interactive map search. Discover geo-tagged property
            listings and connect directly with property owners, powered by high-performance
            bounding-box spatial queries and OpenStreetMap.
          </p>

          {/* Live Autocomplete Search Bar */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-2 max-w-xl mx-auto bg-white p-2 rounded-2xl shadow-md border border-slate-200">
            <div className="flex-1 w-full text-left">
              <LocationSearchBar
                initialValue={typedQuery}
                onChange={setTypedQuery}
                onSearch={handleSearch}
                placeholder="Search by city, locality, PIN code or state"
                inputClassName="border-0 shadow-none focus:ring-0 py-2.5 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleExploreMap}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-700 transition shrink-0 cursor-pointer"
              title="Explore Interactive Map"
            >
              <span>Explore Map</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Page Content */}
      <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-16">
        {/* 2. Featured Properties Section */}
      <section aria-labelledby="featured-properties-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-2 border border-emerald-200">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              <span>Fresh on the Market</span>
            </div>
            <h2
              id="featured-properties-heading"
              className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
            >
              Featured Properties
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Explore the latest verified properties listed for sale and rent across top locations.
            </p>
          </div>

          <Link
            to="/search"
            className="inline-flex items-center gap-2 text-sm font-bold text-emerald-600 hover:text-emerald-700 transition shrink-0 group"
          >
            <span>View all properties</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Loading State: Skeletons */}
        {isFeaturedLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <PropertyCardSkeleton key={idx} />
            ))}
          </div>
        )}

        {/* Error State: Graceful retry notice */}
        {isFeaturedError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-6 w-6 text-rose-600 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-rose-900">
                  Unable to load featured properties
                </h3>
                <p className="text-xs text-rose-700 mt-0.5">
                  {featuredError instanceof Error
                    ? featuredError.message
                    : 'Failed to retrieve listings from server. Please try again.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refetchFeatured()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-800 shadow-sm hover:bg-rose-100 transition shrink-0 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State: Graceful notice */}
        {!isFeaturedLoading && !isFeaturedError && featuredListings.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <Building2 className="h-10 w-10 text-slate-400 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No approved properties yet</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Newly approved listings will appear here once verified. You can also explore map
              search or submit a new listing.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <Link
                to="/search"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Explore Map Search</span>
              </Link>
            </div>
          </div>
        )}

        {/* Populated State: Property Cards (capped at 6) */}
        {!isFeaturedLoading && !isFeaturedError && featuredListings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredListings.slice(0, 6).map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>

      {/* 3. Browse by City Section */}
      <section aria-labelledby="browse-by-city-heading">
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-2 border border-emerald-200">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            <span>Top Metros</span>
          </div>
          <h2
            id="browse-by-city-heading"
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
          >
            Browse by City
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore homes, apartments, and villas in India&apos;s leading technology and business
            hubs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {POPULAR_CITIES.map((city) => {
            const count = cityCountsMap.get(city.name.toLowerCase());
            const countText =
              count !== undefined ? `${count} properties` : 'View properties';

            return (
              <Link
                key={city.name}
                to={`/search?city=${encodeURIComponent(city.name)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-emerald-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 flex flex-col justify-between cursor-pointer"
                aria-label={`Browse ${city.name} properties, ${countText}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-200">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        {countText}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-0.5 rounded-full">
                        {city.state}
                      </span>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                    {city.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{city.tagline}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-600 group-hover:text-emerald-700">
                  <span>Explore Properties</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3b. Browse by State & Union Territory Section */}
      <section aria-labelledby="browse-by-state-heading" className="pt-2">
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full mb-2 border border-indigo-200">
            <Compass className="h-3.5 w-3.5 text-indigo-600" />
            <span>Pan-India Coverage</span>
          </div>
          <h2
            id="browse-by-state-heading"
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
          >
            Browse by State & Union Territory
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore verified properties across all 28 states and 8 union territories of India.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {allStatesList.map((stateItem) => {
            const count = stateItem.count;
            const countText = count > 0 ? `${count} listings` : '0 listings';

            return (
              <Link
                key={stateItem.slug}
                to={`/search?state=${encodeURIComponent(stateItem.name)}`}
                className="group rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm hover:border-emerald-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all flex flex-col justify-between"
                aria-label={`Browse ${stateItem.name} properties, ${countText}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                      {stateItem.code}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {stateItem.type === 'UNION_TERRITORY' ? 'UT' : 'State'}
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-emerald-600 transition-colors line-clamp-1">
                    {stateItem.name}
                  </h3>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-emerald-600">
                  <span>{countText}</span>
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Feature Highlights Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-slate-200">
        {/* Dynamic Map Bounds Card - Whole card clickable */}
        <Link
          to="/search"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:border-emerald-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 flex flex-col justify-between group cursor-pointer"
          aria-label="Open Interactive Map with dynamic map bounds"
        >
          <div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-200">
              <MapPin className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">
              Dynamic Map Bounds
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Pan and zoom seamlessly. Listings update dynamically based on viewport coordinates with
              cluster markers and instant card synchronization.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-600 group-hover:text-emerald-700">
            <span>Explore Interactive Map</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Direct Enquiries Card - Routes to /search for visitors, /my-enquiries for seekers */}
        <Link
          to={enquiriesLink}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:border-emerald-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200 flex flex-col justify-between group cursor-pointer"
          aria-label="Direct Enquiries: submit and track enquiries"
        >
          <div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-200">
              <Mail className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">
              Direct Enquiries
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Seekers can submit verified enquiries directly to property owners, tracking enquiry
              responses and updates through their dedicated dashboard.
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-600 group-hover:text-emerald-700 capitalize">
            <span>{enquiriesActionText}</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Admin Moderation Card - Informational with 'Open admin panel' when ADMIN is logged in */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow transition flex flex-col justify-between">
          <div>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Admin Moderation & RBAC</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Comprehensive audit logs, listing approval workflows, user suspension controls, and
              strict server-side authorization across all operations.
            </p>
          </div>

          {isAuthenticated && user?.role === 'ADMIN' ? (
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 transition"
              >
                <span>Open admin panel</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span>Admin verification active</span>
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            </div>
          )}
        </div>
      </section>
      </div>
    </div>
  );
};
