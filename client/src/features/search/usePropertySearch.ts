import { useQuery } from '@tanstack/react-query';
import { apiClient, ApiResponse } from '../../lib/api';
import {
  ListingsApiResponse,
  MapMarkersApiResponse,
  PropertyListing,
  MapMarker,
  PaginationMeta,
} from '../../types/listing.types';
import { SearchState, buildListingsRequestParams, buildMapRequestParams } from './search-state';

export interface AmenityCatalogItem {
  id: string;
  name: string;
}

export interface UsePropertySearchResult {
  // Listings
  listings: PropertyListing[];
  pagination?: PaginationMeta;
  isListingsLoading: boolean;
  isListingsFetching: boolean;
  isListingsError: boolean;
  listingsError: unknown;
  refetchListings: () => void;

  // Map Markers
  markers: MapMarker[];
  totalFound: number;
  isTruncated: boolean;
  isMapFetching: boolean;
  refetchMap: () => void;

  // Amenities Catalog
  amenitiesCatalog: AmenityCatalogItem[];
  isAmenitiesLoading: boolean;
}

export function usePropertySearch(state: SearchState): UsePropertySearchResult {
  const listingsParams = buildListingsRequestParams(state);
  const mapParams = buildMapRequestParams(state);

  // 1. Fetch Paginated Property Listings
  const {
    data: listingsData,
    isLoading: isListingsLoading,
    isFetching: isListingsFetching,
    isError: isListingsError,
    error: listingsError,
    refetch: refetchListings,
  } = useQuery({
    queryKey: ['listings', listingsParams],
    queryFn: ({ signal }) =>
      apiClient.get<ApiResponse<ListingsApiResponse>>(`/listings?${listingsParams}`, { signal }),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 5, // 5 seconds fresh
  });

  // 2. Fetch Lightweight Map Markers
  const {
    data: mapData,
    isFetching: isMapFetching,
    refetch: refetchMap,
  } = useQuery({
    queryKey: ['listings-map', mapParams],
    queryFn: ({ signal }) =>
      apiClient.get<ApiResponse<MapMarkersApiResponse>>(`/listings/map?${mapParams}`, { signal }),
    placeholderData: (prev) => prev,
    staleTime: 1000 * 5,
  });

  // 3. Fetch Amenities Catalog (Cached for 10 minutes)
  const { data: amenitiesData, isLoading: isAmenitiesLoading } = useQuery({
    queryKey: ['amenities-catalog'],
    queryFn: ({ signal }) =>
      apiClient.get<ApiResponse<{ amenities: AmenityCatalogItem[] }>>('/amenities', { signal }),
    staleTime: 1000 * 60 * 10,
  });

  const listings = listingsData?.data?.listings || [];
  const pagination = listingsData?.data?.pagination;
  const markers = mapData?.data?.markers || [];
  const totalFound = mapData?.data?.totalFound ?? pagination?.totalCount ?? 0;
  const isTruncated = mapData?.data?.isTruncated || false;
  const amenitiesCatalog = amenitiesData?.data?.amenities || [];

  return {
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
  };
}
