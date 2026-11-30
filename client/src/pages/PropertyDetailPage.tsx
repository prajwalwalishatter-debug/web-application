import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiClient, ApiResponse } from '../lib/api';
import { PropertyListing } from '../types/listing.types';
import { formatDisplayPrice, formatArea, formatPropertyType } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { PropertyCard } from '../components/PropertyCard';
import { BookingModal } from '../components/BookingModal';
import { siteName } from '../config/brand';
import {
  ArrowLeft,
  MapPin,
  Bed,
  Bath,
  Square,
  Building2,
  Phone,
  Mail,
  User,
  Eye,
  CheckCircle2,
  AlertCircle,
  Heart,
  Share2,
  ExternalLink,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Compass,
  Waves,
  Dumbbell,
  Shield,
  Zap,
  Car,
  Wifi,
  Video,
  Smile,
  Home,
  PhoneCall,
  Flame,
  Trees,
  Sun,
  CloudRain,
  BatteryCharging,
  ArrowUpDown,
  Check,
  Lock,
  BookmarkCheck,
} from 'lucide-react';

// Map amenity names to corresponding Lucide icons
function getAmenityIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('pool')) return <Waves className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('gym')) return <Dumbbell className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('security') || lower.includes('guard'))
    return <Shield className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('power') || lower.includes('backup'))
    return <Zap className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('park') || lower.includes('car'))
    return <Car className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('wi-fi') || lower.includes('wifi') || lower.includes('internet'))
    return <Wifi className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('cctv') || lower.includes('surveillance'))
    return <Video className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('children') || lower.includes('play'))
    return <Smile className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('clubhouse') || lower.includes('club'))
    return <Home className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('intercom')) return <PhoneCall className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('fire')) return <Flame className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('garden') || lower.includes('landscape'))
    return <Trees className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('solar')) return <Sun className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('rain')) return <CloudRain className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('ev') || lower.includes('charging'))
    return <BatteryCharging className="h-4 w-4 text-emerald-600" />;
  if (lower.includes('lift') || lower.includes('elevator'))
    return <ArrowUpDown className="h-4 w-4 text-emerald-600" />;
  return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
}

export const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuth();

  // Booking Modal State
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);

  // Lightbox Modal State
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Mini-map ref
  const miniMapContainerRef = React.useRef<HTMLDivElement>(null);
  const miniMapInstanceRef = React.useRef<L.Map | null>(null);

  // 1. Fetch Property Details
  const {
    data: detailData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['property-detail', id],
    queryFn: () => apiClient.get<ApiResponse<{ listing: PropertyListing }>>(`/listings/${id}`),
    enabled: !!id,
  });

  const listing = detailData?.data?.listing;

  useEffect(() => {
    document.title = listing ? `${listing.title} | ${siteName}` : `Property Details | ${siteName}`;
  }, [listing]);

  // 2. Fetch Favorite Status
  const { data: favoriteData } = useQuery({
    queryKey: ['favorite-status', id],
    queryFn: () => apiClient.get<ApiResponse<{ isFavorited: boolean }>>(`/favorites/${id}/status`),
    enabled: !!id,
  });

  const isFavorited = favoriteData?.data?.isFavorited || false;

  // 3. Fetch Similar Listings
  const { data: similarData } = useQuery({
    queryKey: ['similar-listings', id],
    queryFn: () =>
      apiClient.get<ApiResponse<{ listings: PropertyListing[] }>>(`/listings/${id}/similar`),
    enabled: !!id && !!listing,
  });

  const similarListings = similarData?.data?.listings || [];

  // Favorite Toggle Mutation
  const favoriteMutation = useMutation({
    mutationFn: async () => {
      if (isFavorited) {
        return apiClient.delete(`/favorites/${id}`);
      } else {
        return apiClient.post(`/favorites/${id}`);
      }
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['favorite-status', id] });
      const prevData = queryClient.getQueryData(['favorite-status', id]);
      queryClient.setQueryData(['favorite-status', id], {
        data: { isFavorited: !isFavorited },
      });
      return { prevData };
    },
    onError: (_err, _vars, context) => {
      if (context?.prevData) {
        queryClient.setQueryData(['favorite-status', id], context.prevData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite-status', id] });
      queryClient.invalidateQueries({ queryKey: ['favorites-list'] });
    },
  });

  const handleFavoriteClick = () => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: location,
          message: 'Sign in to save this property to your favorites.',
        },
      });
      return;
    }
    favoriteMutation.mutate();
  };

  // Share Button Handler
  const handleShareClick = async () => {
    const canonicalUrl = window.location.href;
    const shareTitle = listing ? `${listing.title} | ${siteName}` : `${siteName} Property`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: `Check out this property on ${siteName}: ${shareTitle}`,
          url: canonicalUrl,
        });
        return;
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') {
          return; // User cancelled share dialog
        }
      }
    }

    // Fallback: Clipboard copy
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(canonicalUrl);
        setCopyFeedback('Property link copied to clipboard!');
      } else {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = canonicalUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopyFeedback('Property link copied to clipboard!');
      }
    } catch {
      setCopyFeedback(
        'Unable to copy automatically. Please copy the URL from your browser address bar.'
      );
    }

    setTimeout(() => setCopyFeedback(null), 4000);
  };

  // Lightbox keyboard controls
  const handleLightboxKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (lightboxIndex === null || !listing?.images?.length) return;
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev! + 1) % listing.images.length);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev! - 1 + listing.images.length) % listing.images.length);
      }
    },
    [lightboxIndex, listing?.images]
  );

  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleLightboxKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleLightboxKeyDown);
    };
  }, [lightboxIndex, handleLightboxKeyDown]);

  // Exact-Location Mini Map Initialization
  useEffect(() => {
    if (!listing || !miniMapContainerRef.current) return;

    const lat =
      typeof listing.latitude === 'string' ? parseFloat(listing.latitude) : listing.latitude;
    const lng =
      typeof listing.longitude === 'string' ? parseFloat(listing.longitude) : listing.longitude;

    if (isNaN(lat) || isNaN(lng)) return;

    // Destroy any existing map instance on re-render
    if (miniMapInstanceRef.current) {
      miniMapInstanceRef.current.remove();
      miniMapInstanceRef.current = null;
    }

    const map = L.map(miniMapContainerRef.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: false,
      scrollWheelZoom: false,
      dragging: !L.Browser.mobile,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    // Custom price pin marker
    const isRent = listing.listingType === 'RENT';
    const customIcon = L.divIcon({
      className: 'estate-marker-container',
      html: `
        <div class="estate-pill ${isRent ? 'estate-pill-rent' : 'estate-pill-sale'} shadow-lg scale-110">
          ${formatDisplayPrice(listing.price, listing.listingType)}
        </div>
      `,
      iconSize: [80, 32],
      iconAnchor: [40, 16],
    });

    L.marker([lat, lng], { icon: customIcon }).addTo(map);
    miniMapInstanceRef.current = map;

    return () => {
      map.remove();
      miniMapInstanceRef.current = null;
    };
  }, [listing]);

  // Clean formatted values
  const formattedPrice = useMemo(() => {
    if (!listing) return '';
    return formatDisplayPrice(listing.price, listing.listingType);
  }, [listing]);

  const formattedArea = useMemo(() => {
    if (!listing) return null;
    return formatArea(listing.builtUpAreaSqft);
  }, [listing]);

  const formattedPostedDate = useMemo(() => {
    if (!listing?.createdAt) return null;
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(listing.createdAt));
    } catch {
      return null;
    }
  }, [listing?.createdAt]);

  // Check if bedrooms/bathrooms are applicable
  const isResidential = listing?.propertyType !== 'PLOT' && listing?.propertyType !== 'COMMERCIAL';
  const showBedrooms =
    isResidential &&
    listing?.bedrooms !== null &&
    listing?.bedrooms !== undefined &&
    listing.bedrooms > 0;
  const showBathrooms =
    isResidential && listing?.bathrooms !== null && listing?.bathrooms !== undefined;

  // Normalized amenities list
  const normalizedAmenities = useMemo(() => {
    if (!listing?.amenities || !Array.isArray(listing.amenities)) return [];
    return listing.amenities.map((item) => {
      if ('amenity' in item && item.amenity) {
        return item.amenity;
      }
      return item as { id: string; name: string };
    });
  }, [listing?.amenities]);

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="flex-1 bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
          <div className="h-4 w-32 bg-slate-200 rounded-lg" />
          <div className="h-96 bg-slate-200 rounded-3xl" />
          <div className="bg-white p-8 rounded-3xl border border-slate-200 space-y-4">
            <div className="h-8 w-2/3 bg-slate-200 rounded-lg" />
            <div className="h-4 w-1/3 bg-slate-200 rounded-lg" />
            <div className="grid grid-cols-4 gap-4 py-6 border-y border-slate-100">
              <div className="h-16 bg-slate-100 rounded-2xl" />
              <div className="h-16 bg-slate-100 rounded-2xl" />
              <div className="h-16 bg-slate-100 rounded-2xl" />
              <div className="h-16 bg-slate-100 rounded-2xl" />
            </div>
            <div className="space-y-2">
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-4 bg-slate-100 rounded w-5/6" />
              <div className="h-4 bg-slate-100 rounded w-3/4" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Not Found / Error State
  if (isError || !listing) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Property Not Found</h2>
          <p className="mt-2 text-xs text-slate-500 leading-relaxed">
            {error instanceof Error
              ? error.message
              : 'The requested listing does not exist or may not be approved for public view.'}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <span>Retry</span>
            </button>
            <Link
              to="/search"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Map Search</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const images = listing.images || [];
  const primaryCoverImage = images[0]?.imageUrl || null;
  const additionalImages = images.slice(1);

  return (
    <div className="flex-1 bg-slate-50 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Navigation Breadcrumb & Actions Bar */}
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Map Search</span>
          </Link>

          <div className="flex items-center gap-2">
            {/* Share Button */}
            <button
              type="button"
              onClick={handleShareClick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 hover:text-emerald-700 transition"
              title="Share this property"
            >
              <Share2 className="h-3.5 w-3.5 text-slate-500" />
              <span>Share</span>
            </button>

            {/* Favorite Button */}
            <button
              type="button"
              onClick={handleFavoriteClick}
              disabled={favoriteMutation.isPending}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-sm transition ${
                isFavorited
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-rose-600'
              }`}
              title={isFavorited ? 'Remove from favorites' : 'Save to favorites'}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  isFavorited ? 'fill-rose-600 text-rose-600' : 'text-slate-500'
                }`}
              />
              <span>{isFavorited ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Copy Toast Feedback */}
        {copyFeedback && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 shadow-sm flex items-center justify-between animate-in fade-in slide-in-from-top-1">
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{copyFeedback}</span>
            </span>
            <button
              type="button"
              onClick={() => setCopyFeedback(null)}
              className="text-emerald-600 hover:text-emerald-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* 2.2 Photo Gallery & Lightbox Trigger */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          {images.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 p-2 bg-slate-100">
              {/* Primary Cover Image */}
              <div
                className={`overflow-hidden rounded-2xl relative cursor-pointer group ${
                  images.length === 1 ? 'md:col-span-3 h-80 sm:h-96' : 'md:col-span-2 h-72 sm:h-96'
                }`}
                onClick={() => setLightboxIndex(0)}
              >
                <img
                  src={primaryCoverImage || ''}
                  alt={images[0]?.altText || listing.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    // Graceful image fallback
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                  <span className="text-xs font-semibold text-white bg-black/40 px-2.5 py-1 rounded-lg backdrop-blur">
                    Click to view full photo gallery ({images.length} photos)
                  </span>
                </div>
              </div>

              {/* Secondary Thumbnails */}
              {images.length > 1 && (
                <div className="hidden md:flex flex-col gap-2 h-96">
                  {additionalImages.slice(0, 2).map((img, idx) => (
                    <div
                      key={img.id || idx}
                      className="flex-1 overflow-hidden rounded-2xl relative cursor-pointer group"
                      onClick={() => setLightboxIndex(idx + 1)}
                    >
                      <img
                        src={img.imageUrl}
                        alt={img.altText || `${listing.title} Photo ${idx + 2}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';
                        }}
                      />
                      {idx === 1 && images.length > 3 && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold text-sm backdrop-blur-[2px]">
                          +{images.length - 3} more photos
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="h-64 sm:h-80 flex flex-col items-center justify-center text-slate-400 bg-slate-50 p-6 text-center">
              <Building2 className="h-12 w-12 text-slate-300 mb-2" />
              <span className="text-sm font-semibold text-slate-700">No Photos Available</span>
              <span className="text-xs text-slate-400 mt-1">
                The owner has not attached photos for this listing yet.
              </span>
            </div>
          )}

          {/* 2.1 Detailed Property Information */}
          <div className="p-6 sm:p-8 space-y-6">
            {/* Header: Status badges, Title, Location, and Price */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm ${
                      listing.listingType === 'SALE' ? 'bg-emerald-600' : 'bg-teal-600'
                    }`}
                  >
                    {listing.listingType === 'SALE' ? 'For Sale' : 'For Rent'}
                  </span>

                  {/* Availability Badge */}
                  {listing.availabilityStatus === 'BOOKED' ? (
                    <span className="bg-amber-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      <span>Reserved / Under Offer</span>
                    </span>
                  ) : listing.availabilityStatus === 'SOLD_OR_RENTED' ? (
                    <span className="bg-slate-700 text-white px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      <span>{listing.listingType === 'SALE' ? 'Sold' : 'Rented'}</span>
                    </span>
                  ) : (
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold shadow-sm inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Available</span>
                    </span>
                  )}

                  <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                    {formatPropertyType(listing.propertyType)}
                  </span>

                  <span className="text-xs text-slate-500 font-mono bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                    {listing.propertyCode}
                  </span>

                  {formattedPostedDate && (
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <span>{formattedPostedDate}</span>
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                  {listing.title}
                </h1>

                {/* Full Address */}
                <div className="flex items-start gap-1.5 text-xs sm:text-sm text-slate-600">
                  <MapPin className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {listing.address ? `${listing.address}, ` : ''}
                    {listing.locality}, {listing.city}
                    {listing.state ? `, ${listing.state}` : ''}
                    {listing.pinCode ? ` - ${listing.pinCode}` : ''}
                  </span>
                </div>
              </div>

              {/* Price & Views */}
              <div className="text-left md:text-right shrink-0 pt-2 md:pt-0">
                <div className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                  {formattedPrice}
                </div>
                <div className="text-xs text-slate-400 mt-1 flex items-center md:justify-end gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  <span>{listing.viewCount} views</span>
                </div>
              </div>
            </div>

            {/* Spec Highlights Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-slate-100">
              {showBedrooms && (
                <div className="rounded-2xl bg-slate-50 p-3 text-center border border-slate-100">
                  <Bed className="mx-auto h-5 w-5 text-emerald-600 mb-1" />
                  <div className="text-sm font-bold text-slate-800">{listing.bedrooms} BHK</div>
                  <div className="text-[11px] text-slate-500">Bedrooms</div>
                </div>
              )}

              {showBathrooms && (
                <div className="rounded-2xl bg-slate-50 p-3 text-center border border-slate-100">
                  <Bath className="mx-auto h-5 w-5 text-teal-600 mb-1" />
                  <div className="text-sm font-bold text-slate-800">{listing.bathrooms}</div>
                  <div className="text-[11px] text-slate-500">Bathrooms</div>
                </div>
              )}

              {formattedArea && (
                <div className="rounded-2xl bg-slate-50 p-3 text-center border border-slate-100">
                  <Square className="mx-auto h-5 w-5 text-indigo-600 mb-1" />
                  <div className="text-sm font-bold text-slate-800">{formattedArea}</div>
                  <div className="text-[11px] text-slate-500">Built-Up Area</div>
                </div>
              )}

              <div className="rounded-2xl bg-slate-50 p-3 text-center border border-slate-100">
                <Compass className="mx-auto h-5 w-5 text-emerald-600 mb-1" />
                <div
                  className="text-xs font-mono font-bold text-slate-800 truncate"
                  title={`${listing.latitude}, ${listing.longitude}`}
                >
                  {typeof listing.latitude === 'number'
                    ? listing.latitude.toFixed(4)
                    : listing.latitude}
                  ,{' '}
                  {typeof listing.longitude === 'number'
                    ? listing.longitude.toFixed(4)
                    : listing.longitude}
                </div>
                <div className="text-[11px] text-slate-500">GPS Coordinates</div>
              </div>
            </div>

            {/* Description */}
            {listing.description && (
              <div>
                <h2 className="text-base font-bold text-slate-900 mb-2">About This Property</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {listing.description}
                </p>
              </div>
            )}

            {/* 2.3 Amenities Checklist */}
            {normalizedAmenities.length > 0 && (
              <div>
                <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Amenities & Features</span>
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                  {normalizedAmenities.map((amenity) => (
                    <div
                      key={amenity.id || amenity.name}
                      className="flex items-center gap-2 rounded-xl bg-slate-50 p-2.5 text-xs font-semibold text-slate-700 border border-slate-100"
                    >
                      {getAmenityIcon(amenity.name)}
                      <span className="truncate" title={amenity.name}>
                        {amenity.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2.4 Exact-Location Mini Map */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  <span>Property Location</span>
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${listing.latitude},${listing.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-600 hover:underline font-semibold"
                  >
                    <span>Google Maps</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <span className="text-slate-300">|</span>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${listing.latitude}&mlon=${listing.longitude}#map=16/${listing.latitude}/${listing.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-600 hover:underline font-semibold"
                  >
                    <span>OpenStreetMap</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              {/* Embedded Leaflet Mini Map */}
              <div className="h-56 sm:h-64 rounded-2xl overflow-hidden border border-slate-200 relative bg-slate-100">
                <div ref={miniMapContainerRef} className="w-full h-full z-0" />
              </div>
            </div>

            {/* 2.7 Property Booking & Reservation Card */}
            <div className="rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-50/50 via-white to-slate-50 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <BookmarkCheck className="h-5 w-5 text-emerald-600" />
                    <h3 className="text-base font-bold text-slate-900">
                      Reserve This Property
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {listing.listingType === 'SALE'
                      ? 'Secure this property with an initial token deposit. Blocks duplicate bookings.'
                      : 'Lock in your move-in date and rental agreement term.'}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[11px] font-semibold text-slate-500 block uppercase tracking-wider">
                    {listing.listingType === 'SALE' ? 'Booking Token' : 'Holding Deposit'}
                  </span>
                  <span className="text-lg font-extrabold text-emerald-700">
                    ₹{(
                      listing.bookingAmount ||
                      (listing.listingType === 'SALE'
                        ? Math.max(10000, Math.round(Number(listing.price) * 0.01))
                        : Number(listing.price))
                    ).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {listing.availabilityStatus === 'BOOKED' ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-center gap-2 text-amber-800 font-bold text-xs sm:text-sm">
                    <Lock className="h-4 w-4 shrink-0" />
                    <span>Currently Under Active Reservation</span>
                  </div>
                  <p className="text-xs text-amber-700 mt-1">
                    An applicant has placed a reservation on this listing. If the booking is released or rejected, it will become available again.
                  </p>
                </div>
              ) : listing.availabilityStatus === 'SOLD_OR_RENTED' ? (
                <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 text-center">
                  <div className="flex items-center justify-center gap-2 text-slate-700 font-bold text-xs sm:text-sm">
                    <Lock className="h-4 w-4" />
                    <span>This property has been marked {listing.listingType === 'SALE' ? 'Sold' : 'Rented'}.</span>
                  </div>
                </div>
              ) : !isAuthenticated ? (
                <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    <span className="font-bold text-slate-800">Ready to secure this home?</span> Sign in with your Seeker account to place a reservation.
                  </div>
                  <Link
                    to="/login"
                    state={{
                      from: location,
                      message: 'Please sign in to place a booking reservation on this property.',
                    }}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition shrink-0"
                  >
                    <BookmarkCheck className="h-4 w-4" />
                    <span>Sign In to Book</span>
                  </Link>
                </div>
              ) : user?.id === listing.ownerId ? (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-800 font-medium">
                  You are the owner of this listing. You cannot book your own property. Track incoming bookings in your <Link to="/my-listings?tab=bookings" className="font-bold underline text-blue-900">Received Bookings</Link> dashboard.
                </div>
              ) : user?.role !== 'SEEKER' ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 font-medium">
                  You are logged in as an <strong className="text-slate-800">{user?.role}</strong>. Property booking is reserved exclusively for Seeker accounts.
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-600">
                    Guaranteed exclusive reservation backed by PostgreSQL concurrency locking.
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBookingModalOpen(true)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-700 transition"
                  >
                    <BookmarkCheck className="h-4 w-4" />
                    <span>{listing.listingType === 'SALE' ? 'Book with Token' : 'Reserve Property'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* 2.8 Owner / Agent Contact Card with Server-Enforced Privacy */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <User className="h-4 w-4 text-emerald-600" />
                <span>Representative Contact Information</span>
              </h3>

              {isAuthenticated ? (
                /* Authenticated User View: Unmasked Contact Info */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block mb-0.5">Contact Person</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">
                        {listing.contactName || 'Property Representative'}
                      </span>
                      {listing.contactRole && (
                        <span className="text-[10px] uppercase font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                          {listing.contactRole}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {listing.contactPhone ? (
                      <div>
                        <span className="text-xs text-slate-500 block mb-0.5">Direct Phone</span>
                        <a
                          href={`tel:${listing.contactPhone}`}
                          className="font-bold text-emerald-600 hover:underline inline-flex items-center gap-1.5"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{listing.contactPhone}</span>
                        </a>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400 italic">No direct phone provided</div>
                    )}

                    {listing.contactEmail && (
                      <div>
                        <span className="text-xs text-slate-500 block mb-0.5">Email Address</span>
                        <a
                          href={`mailto:${listing.contactEmail}`}
                          className="font-semibold text-slate-700 hover:underline inline-flex items-center gap-1.5"
                        >
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          <span>{listing.contactEmail}</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Unauthenticated Visitor View: Privacy Prompt */
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-center">
                  <p className="text-xs font-semibold text-slate-700">
                    Direct phone number and representative email are protected for privacy.
                  </p>
                  <div className="mt-3">
                    <Link
                      to="/login"
                      state={{
                        from: location,
                        message: 'Sign in to view direct phone and email contact details.',
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
                    >
                      <User className="h-3.5 w-3.5" />
                      <span>Log in to view contact</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2.5 Similar Listings Section */}
        {similarListings.length > 0 && (
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Similar Properties Nearby</h2>
                <p className="text-xs text-slate-500">
                  Recommended properties in {listing.locality || listing.city} matching your
                  criteria
                </p>
              </div>
              <Link
                to={`/search?q=${encodeURIComponent(listing.locality || listing.city)}`}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                View all in {listing.locality || listing.city} &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {similarListings.map((similar) => (
                <PropertyCard key={similar.id} property={similar} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2.2 Fullscreen Lightbox Modal */}
      {lightboxIndex !== null && images.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-between p-4 backdrop-blur-md animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-label="Image gallery lightbox"
        >
          {/* Top Controls Bar */}
          <div className="w-full flex items-center justify-between text-white text-xs z-10 px-2 py-1">
            <span className="font-semibold text-slate-300">
              {lightboxIndex + 1} / {images.length} —{' '}
              {images[lightboxIndex]?.altText || listing.title}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition focus:outline-none"
              aria-label="Close photo gallery"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Centered Image with Navigation Arrows */}
          <div className="relative w-full flex-1 flex items-center justify-center p-2 select-none">
            {images.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) => (prev! - 1 + images.length) % images.length)
                }
                className="absolute left-2 sm:left-4 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur transition"
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <img
              src={images[lightboxIndex]?.imageUrl}
              alt={images[lightboxIndex]?.altText || listing.title}
              className="max-h-[80vh] max-w-full object-contain rounded-xl shadow-2xl transition"
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIndex((prev) => (prev! + 1) % images.length)}
                className="absolute right-2 sm:right-4 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur transition"
                aria-label="Next photo"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Bottom Thumbnails Strip */}
          {images.length > 1 && (
            <div className="w-full flex items-center justify-center gap-2 overflow-x-auto py-2 px-4 max-w-3xl">
              {images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className={`h-14 w-20 rounded-lg overflow-hidden border-2 transition shrink-0 ${
                    lightboxIndex === idx
                      ? 'border-emerald-500 scale-105'
                      : 'border-transparent opacity-50 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img.imageUrl}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {/* Property Booking Modal */}
      {listing && (
        <BookingModal
          listing={listing}
          isOpen={isBookingModalOpen}
          onClose={() => setIsBookingModalOpen(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['property-detail', id] });
            refetch();
          }}
        />
      )}
    </div>
  );
};
