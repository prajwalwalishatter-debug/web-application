export type PropertyType = 'APARTMENT' | 'HOUSE' | 'VILLA' | 'PLOT' | 'COMMERCIAL';

export type ListingType = 'SALE' | 'RENT';

export type ListingStatus =
  'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SOLD_OR_RENTED' | 'SOLD' | 'RENTED';

export type AvailabilityStatus = 'AVAILABLE' | 'BOOKED' | 'SOLD_OR_RENTED';

export type BookingType = 'SALE_TOKEN' | 'RENT_RESERVATION';

export type BookingStatus =
  | 'PENDING_OWNER'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED';

export type PaymentStatus = 'MOCK_PAID' | 'REFUNDED' | 'PENDING';

export interface ListingImage {
  id: string;
  imageUrl: string;
  altText?: string | null;
  sortOrder: number;
}

export interface AmenityItem {
  id?: string;
  name?: string;
  amenity?: {
    id: string;
    name: string;
  };
}

export interface PropertyListing {
  id: string;
  propertyCode: string;
  title: string;
  description?: string;
  propertyType: PropertyType;
  listingType: ListingType;
  price: number | string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  builtUpAreaSqft?: number | string | null;
  address?: string;
  locality: string;
  city: string;
  state?: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  contactName?: string;
  contactPhone?: string | null;
  contactEmail?: string | null;
  contactRole?: string;
  status: ListingStatus;
  availabilityStatus?: AvailabilityStatus;
  bookingAmount?: number | null;
  bookedAt?: string | null;
  requiredBookingAmount?: number;
  rejectionReason?: string | null;
  ownerId?: string;
  owner?: {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
  } | null;
  viewCount: number;
  createdAt?: string;
  updatedAt?: string;
  images: ListingImage[];
  amenities?: AmenityItem[];
}

export interface MapMarker {
  id: string;
  propertyCode: string;
  title: string;
  price: number | string;
  listingType: ListingType;
  propertyType: PropertyType;
  latitude: number;
  longitude: number;
  availabilityStatus?: AvailabilityStatus;
  isCluster?: boolean;
  count?: number;
  city?: string;
  state?: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ListingsApiResponse {
  listings: PropertyListing[];
  pagination: PaginationMeta;
}

export interface MapMarkersApiResponse {
  markers: MapMarker[];
  totalFound: number;
  isTruncated: boolean;
  cap: number;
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

export interface LocationSuggestApiResponse {
  suggestions: LocationSuggestion[];
  grouped?: {
    states: LocationSuggestion[];
    cities: LocationSuggestion[];
    localities: LocationSuggestion[];
    pinCodes: LocationSuggestion[];
  };
}

export interface ListingFilterState {
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: PropertyType[];
  listingType?: ListingType;
  bedrooms?: number | '4+';
  minArea?: number;
  maxArea?: number;
  amenities?: string[];
  bbox?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'area';
  page?: number;
  pageSize?: number;
}

export interface BookingItem {
  id: string;
  bookingCode: string;
  listingId: string;
  seekerId: string;
  ownerId: string;
  bookingType: BookingType;
  amount: number;
  moveInDate?: string | null;
  leaseMonths?: number | null;
  status: BookingStatus;
  cancelReason?: string | null;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
  listing: PropertyListing;
  seeker?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
  owner?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
}

