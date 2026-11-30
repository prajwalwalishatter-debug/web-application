import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiClient, ApiResponse } from '../lib/api';
import { PropertyListing, PropertyType, ListingType, ListingImage } from '../types/listing.types';
import { useAuth } from '../context/AuthContext';
import { siteName } from '../config/brand';
import { formatDisplayPrice } from '../utils/formatters';
import { parseInrAmount } from '../features/search/search-state';
import {
  MapPin,
  Check,
  ChevronRight,
  ChevronLeft,
  UploadCloud,
  X,
  Star,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Edit2,
} from 'lucide-react';

interface StagedImage {
  id: string; // generated client ID or existing server image ID
  file?: File;
  previewUrl: string;
  isExisting?: boolean;
}

interface FormState {
  // Step 1: Basics
  title: string;
  propertyType: PropertyType;
  listingType: ListingType;
  price: string | number;

  // Step 2: Property details
  bedrooms: number | '';
  bathrooms: number | '';
  builtUpAreaSqft: string | number;
  description: string;

  // Step 3: Location
  address: string;
  locality: string;
  city: string;
  state: string;
  pinCode: string;
  latitude: number;
  longitude: number;

  // Step 4: Amenities
  amenityIds: string[];

  // Step 5: Images
  images: StagedImage[];

  // Step 6: Contact
  contactName: string;
  contactRole: 'OWNER' | 'AGENT';
  contactPhone: string;
  contactEmail: string;
}

const DEFAULT_CENTER: [number, number] = [12.9716, 77.5946]; // Bengaluru
const INDIA_BOUNDS = {
  minLat: 6.0,
  maxLat: 38.0,
  minLng: 68.0,
  maxLng: 98.0,
};

const STEP_TITLES = [
  'Basic Info',
  'Property Details',
  'Location & Pin',
  'Amenities',
  'Photos',
  'Contact Details',
  'Review & Submit',
];

export const ListPropertyPage: React.FC = () => {
  const { id } = useParams<{ id: string }>(); // If id present, Edit Mode
  const isEditMode = !!id;
  const navigate = useNavigate();
  const { user } = useAuth();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Amenity catalog query
  const { data: amenitiesData, isLoading: isAmenitiesLoading } = useQuery({
    queryKey: ['amenities-catalog'],
    queryFn: () =>
      apiClient.get<ApiResponse<{ amenities: Array<{ id: string; name: string }> }>>('/amenities'),
    staleTime: 1000 * 60 * 10,
  });

  const amenitiesCatalog = amenitiesData?.data?.amenities || [];
  const [amenityFilterText, setAmenityFilterText] = useState('');

  // Initial Form State
  const [form, setForm] = useState<FormState>({
    title: '',
    propertyType: 'APARTMENT',
    listingType: 'SALE',
    price: '',
    bedrooms: 2,
    bathrooms: 2,
    builtUpAreaSqft: '',
    description: '',
    address: '',
    locality: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pinCode: '',
    latitude: DEFAULT_CENTER[0],
    longitude: DEFAULT_CENTER[1],
    amenityIds: [],
    images: [],
    contactName: user?.name || '',
    contactRole: 'OWNER',
    contactPhone: user?.phone || '',
    contactEmail: user?.email || '',
  });

  useEffect(() => {
    document.title = isEditMode ? `Edit Property | ${siteName}` : `List Property | ${siteName}`;
  }, [isEditMode]);

  // Pre-fill user contact info when user loads
  useEffect(() => {
    if (user && !isEditMode) {
      setForm((prev) => ({
        ...prev,
        contactName: prev.contactName || user.name || '',
        contactPhone: prev.contactPhone || user.phone || '',
        contactEmail: prev.contactEmail || user.email || '',
      }));
    }
  }, [user, isEditMode]);

  // Load existing listing in Edit Mode
  const { data: existingData, isLoading: isLoadingExisting } = useQuery({
    queryKey: ['property-edit', id],
    queryFn: () => apiClient.get<ApiResponse<{ listing: PropertyListing }>>(`/listings/${id}`),
    enabled: isEditMode,
  });

  useEffect(() => {
    if (existingData?.data?.listing) {
      const listing = existingData.data.listing;
      setForm({
        title: listing.title,
        propertyType: listing.propertyType,
        listingType: listing.listingType,
        price: listing.price,
        bedrooms: listing.bedrooms ?? '',
        bathrooms: listing.bathrooms ?? '',
        builtUpAreaSqft: listing.builtUpAreaSqft ?? '',
        description: listing.description || '',
        address: listing.address || '',
        locality: listing.locality,
        city: listing.city,
        state: listing.state || 'Karnataka',
        pinCode: listing.pinCode,
        latitude:
          typeof listing.latitude === 'string' ? parseFloat(listing.latitude) : listing.latitude,
        longitude:
          typeof listing.longitude === 'string' ? parseFloat(listing.longitude) : listing.longitude,
        amenityIds: (listing.amenities || [])
          .map((a) => ('amenity' in a && a.amenity ? a.amenity.id : a.id || ''))
          .filter(Boolean),
        images: (listing.images || []).map((img: ListingImage) => ({
          id: img.id,
          previewUrl: img.imageUrl,
          isExisting: true,
        })),
        contactName: listing.contactName || user?.name || '',
        contactRole: (listing.contactRole as 'OWNER' | 'AGENT') || 'OWNER',
        contactPhone: listing.contactPhone || user?.phone || '',
        contactEmail: listing.contactEmail || user?.email || '',
      });
    }
  }, [existingData, user]);

  // Leaflet Map & Draggable Pin Refs for Step 3
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerInstanceRef = useRef<L.Marker | null>(null);
  const reverseGeocodeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [reverseGeocodingStatus, setReverseGeocodingStatus] = useState<string | null>(null);

  // Reverse Geocoding helper
  const triggerReverseGeocode = useCallback((lat: number, lng: number) => {
    if (reverseGeocodeTimerRef.current) {
      clearTimeout(reverseGeocodeTimerRef.current);
    }

    setReverseGeocodingStatus('Detecting locality...');
    reverseGeocodeTimerRef.current = setTimeout(async () => {
      try {
        const res = await apiClient.get<
          ApiResponse<{
            displayName?: string;
            locality?: string;
            city?: string;
            state?: string;
            pinCode?: string;
            road?: string;
          } | null>
        >(`/locations/reverse-geocode?lat=${lat}&lng=${lng}`);

        if (res.data) {
          const info = res.data;
          setForm((prev) => ({
            ...prev,
            locality: info.locality || prev.locality,
            city: info.city || prev.city,
            state: info.state || prev.state,
            pinCode: info.pinCode || prev.pinCode,
            // Keep manually entered address if already typed; otherwise suggest road
            address: prev.address ? prev.address : info.road || '',
          }));
          setReverseGeocodingStatus(null);
        } else {
          setReverseGeocodingStatus(null);
        }
      } catch {
        setReverseGeocodingStatus(null);
      }
    }, 600);
  }, []);

  // Initialize Step 3 Map with Draggable Pin
  useEffect(() => {
    if (currentStep !== 3 || !mapContainerRef.current) return;

    const lat = form.latitude || DEFAULT_CENTER[0];
    const lng = form.longitude || DEFAULT_CENTER[1];

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom: 14,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    const customMarkerIcon = L.divIcon({
      className: 'estate-marker-container',
      html: `
        <div class="h-8 w-8 rounded-full bg-emerald-600 border-2 border-white shadow-xl flex items-center justify-center text-white cursor-grab active:cursor-grabbing scale-110 animate-bounce">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 21s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 7.2c0 7.3-8 11.8-8 11.8z" />
            <circle cx="12" cy="10" r="3" fill="currentColor" />
          </svg>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });

    const marker = L.marker([lat, lng], {
      icon: customMarkerIcon,
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setForm((prev) => ({
        ...prev,
        latitude: parseFloat(pos.lat.toFixed(6)),
        longitude: parseFloat(pos.lng.toFixed(6)),
      }));
      triggerReverseGeocode(pos.lat, pos.lng);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      setForm((prev) => ({
        ...prev,
        latitude: parseFloat(e.latlng.lat.toFixed(6)),
        longitude: parseFloat(e.latlng.lng.toFixed(6)),
      }));
      triggerReverseGeocode(e.latlng.lat, e.latlng.lng);
    });

    mapInstanceRef.current = map;
    markerInstanceRef.current = marker;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerInstanceRef.current = null;
    };
  }, [currentStep, triggerReverseGeocode]);

  // Validation function per step
  const validateStep = (step: number): boolean => {
    const errors: Record<string, string> = {};

    if (step === 1) {
      if (!form.title.trim() || form.title.trim().length < 5) {
        errors.title = 'Title must be at least 5 characters long.';
      } else if (form.title.trim().length > 150) {
        errors.title = 'Title cannot exceed 150 characters.';
      }

      const numPrice = typeof form.price === 'string' ? parseInrAmount(form.price) : form.price;
      if (!numPrice || isNaN(numPrice) || numPrice <= 0) {
        errors.price = 'Please specify a valid positive price in INR.';
      }
    }

    if (step === 2) {
      const isResidential = form.propertyType !== 'PLOT' && form.propertyType !== 'COMMERCIAL';
      if (isResidential && (form.bedrooms === '' || Number(form.bedrooms) < 0)) {
        errors.bedrooms = 'Bedrooms must be 0 or more.';
      }
      if (isResidential && (form.bathrooms === '' || Number(form.bathrooms) < 0)) {
        errors.bathrooms = 'Bathrooms must be 0 or more.';
      }
      if (!form.builtUpAreaSqft || Number(form.builtUpAreaSqft) <= 0) {
        errors.builtUpAreaSqft = 'Built-up area must be greater than 0 sq ft.';
      }
      if (!form.description.trim() || form.description.trim().length < 20) {
        errors.description = 'Description must be at least 20 characters long.';
      }
    }

    if (step === 3) {
      if (!form.address.trim() || form.address.trim().length < 5) {
        errors.address = 'Street address must be at least 5 characters.';
      }
      if (!form.locality.trim() || form.locality.trim().length < 2) {
        errors.locality = 'Locality is required.';
      }
      if (!form.city.trim()) {
        errors.city = 'City is required.';
      }
      if (!form.pinCode.trim() || !/^[1-9][0-9]{5}$/.test(form.pinCode.trim())) {
        errors.pinCode = 'Must be a valid 6-digit Indian PIN code (e.g. 560034).';
      }
      if (
        form.latitude < INDIA_BOUNDS.minLat ||
        form.latitude > INDIA_BOUNDS.maxLat ||
        form.longitude < INDIA_BOUNDS.minLng ||
        form.longitude > INDIA_BOUNDS.maxLng
      ) {
        errors.coordinates =
          'Pin location must be within India (Lat 6.0° - 38.0° N, Lng 68.0° - 98.0° E). Drag pin to adjust.';
      }
    }

    if (step === 5) {
      if (form.images.length === 0) {
        errors.images = 'Please attach at least one photo for the property.';
      }
    }

    if (step === 6) {
      if (!form.contactName.trim() || form.contactName.trim().length < 2) {
        errors.contactName = 'Contact representative name is required.';
      }
      if (!form.contactPhone.trim() || form.contactPhone.trim().length < 7) {
        errors.contactPhone = 'Valid phone number is required.';
      }
      if (!form.contactEmail.trim() || !/\S+@\S+\.\S+/.test(form.contactEmail.trim())) {
        errors.contactEmail = 'Valid contact email is required.';
      }
    }

    setStepErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setStepErrors({});
      setCurrentStep((prev) => Math.min(prev + 1, 7));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setStepErrors({});
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Image Upload Handlers for Step 5
  const handleImageFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newStaged: StagedImage[] = [];
    const maxFiles = 10;
    const currentCount = form.images.length;

    for (let i = 0; i < files.length; i++) {
      if (currentCount + newStaged.length >= maxFiles) break;
      const file = files[i];

      // File size validation (5MB max)
      if (file && file.size > 5 * 1024 * 1024) {
        setStepErrors((prev) => ({
          ...prev,
          images: `"${file.name}" exceeds the 5MB file size limit.`,
        }));
        continue;
      }

      // Format validation
      if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setStepErrors((prev) => ({
          ...prev,
          images: `"${file.name}" is not a supported format. Only JPG, PNG, and WebP are allowed.`,
        }));
        continue;
      }

      if (file) {
        const previewUrl = URL.createObjectURL(file);
        newStaged.push({
          id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          previewUrl,
          isExisting: false,
        });
      }
    }

    if (newStaged.length > 0) {
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...newStaged],
      }));
      setStepErrors((prev) => {
        const copy = { ...prev };
        delete copy.images;
        return copy;
      });
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleSetCoverImage = (indexToCover: number) => {
    if (indexToCover === 0) return;
    setForm((prev) => {
      const selected = prev.images[indexToCover];
      if (!selected) return prev;
      const rest = prev.images.filter((_, idx) => idx !== indexToCover);
      return {
        ...prev,
        images: [selected, ...rest],
      };
    });
  };

  const handleMoveImage = (fromIdx: number, toIdx: number) => {
    setForm((prev) => {
      const next = [...prev.images];
      const target = next[fromIdx];
      if (!target) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, target);
      return { ...prev, images: next };
    });
  };

  // Final Submit Handler
  const handleSubmit = async () => {
    if (
      !validateStep(1) ||
      !validateStep(2) ||
      !validateStep(3) ||
      !validateStep(5) ||
      !validateStep(6)
    ) {
      setSubmitError('Please resolve all validation errors in the previous steps.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const parsedPrice =
        typeof form.price === 'string' ? parseInrAmount(form.price) : Number(form.price);

      const isResidential = form.propertyType !== 'PLOT' && form.propertyType !== 'COMMERCIAL';

      const payload = {
        title: form.title.trim(),
        propertyType: form.propertyType,
        listingType: form.listingType,
        price: parsedPrice,
        bedrooms: isResidential ? Number(form.bedrooms || 0) : 0,
        bathrooms: isResidential && form.bathrooms !== '' ? Number(form.bathrooms) : null,
        builtUpAreaSqft: Number(form.builtUpAreaSqft),
        description: form.description.trim(),
        address: form.address.trim(),
        locality: form.locality.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pinCode.trim(),
        latitude: form.latitude,
        longitude: form.longitude,
        contactName: form.contactName.trim(),
        contactRole: form.contactRole,
        contactPhone: form.contactPhone.trim(),
        contactEmail: form.contactEmail.trim().toLowerCase(),
        amenityIds: form.amenityIds,
      };

      let listingId = id;

      if (isEditMode) {
        // Update Listing
        const res = await apiClient.put<ApiResponse<{ listing: PropertyListing }>>(
          `/listings/${id}`,
          payload
        );
        listingId = res.data?.listing.id || id;
      } else {
        // Create Listing
        const res = await apiClient.post<ApiResponse<{ listing: PropertyListing }>>(
          '/listings',
          payload
        );
        listingId = res.data?.listing.id;
      }

      if (!listingId) {
        throw new Error('Failed to obtain listing ID from server response.');
      }

      // Upload any new staged image files sequentially
      const newImages = form.images.filter((img) => !img.isExisting && img.file);
      for (const staged of newImages) {
        if (!staged.file) continue;
        const formData = new FormData();
        formData.append('image', staged.file);
        formData.append('altText', `${form.title} photo`);
        await apiClient.post(`/listings/${listingId}/images`, formData);
      }

      // If in edit mode and image order changed, sync image orders
      if (isEditMode && form.images.length > 1) {
        const existingImages = form.images.filter((img) => img.isExisting);
        if (existingImages.length > 0) {
          const imageOrders = existingImages.map((img, idx) => ({
            id: img.id,
            sortOrder: idx,
          }));
          await apiClient.put(`/listings/${listingId}/images/reorder`, { imageOrders });
        }
      }

      // Redirect to My Listings with confirmation
      navigate('/my-listings', {
        state: {
          successMessage: isEditMode
            ? 'Listing updated successfully and resubmitted for moderation.'
            : 'Property listed successfully! Your listing has been submitted for review.',
        },
      });
    } catch (err: unknown) {
      setIsSubmitting(false);
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while saving the listing. Please try again.'
      );
    }
  };

  if (isEditMode && isLoadingExisting) {
    return (
      <div className="flex-1 flex items-center justify-center p-12">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-2" />
          <p className="text-xs font-semibold text-slate-600">Loading listing for edit...</p>
        </div>
      </div>
    );
  }

  const isResidential = form.propertyType !== 'PLOT' && form.propertyType !== 'COMMERCIAL';

  return (
    <div className="flex-1 bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/my-listings"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Cancel and return to My Listings</span>
          </Link>
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Step {currentStep} of 7: {STEP_TITLES[currentStep - 1]}
          </span>
        </div>

        {/* Wizard Main Card */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Progress Bar & Steps Tabs */}
          <div className="border-b border-slate-100 bg-slate-50/50 p-4 sm:p-6">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {isEditMode ? 'Edit Property Listing' : 'List New Property'}
              </h1>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                {Math.round((currentStep / 7) * 100)}% Complete
              </span>
            </div>

            {/* Stepper Dots */}
            <div className="flex items-center gap-1.5 pt-2">
              {[1, 2, 3, 4, 5, 6, 7].map((s) => (
                <div
                  key={s}
                  className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                    s < currentStep
                      ? 'bg-emerald-600'
                      : s === currentStep
                        ? 'bg-emerald-500 ring-2 ring-emerald-200'
                        : 'bg-slate-200'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Form Content Area */}
          <div className="p-6 sm:p-8">
            {submitError && (
              <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* ==================================================== */}
            {/* STEP 1: BASICS */}
            {/* ==================================================== */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Step 1: Basic Information</h2>
                  <p className="text-xs text-slate-500">
                    Provide the primary marketing title and transaction type for your property.
                  </p>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Property Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Spacious 3 BHK Luxury Apartment in Whitefield"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {stepErrors.title && (
                    <p className="mt-1 text-xs text-rose-600 font-medium">{stepErrors.title}</p>
                  )}
                </div>

                {/* Listing Type: Buy vs Rent */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    Listing Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, listingType: 'SALE' })}
                      className={`p-3.5 rounded-2xl border-2 text-left transition ${
                        form.listingType === 'SALE'
                          ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="text-sm font-bold">For Sale</div>
                      <div className="text-xs text-slate-500 font-normal">
                        Selling outright to prospective buyers
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setForm({ ...form, listingType: 'RENT' })}
                      className={`p-3.5 rounded-2xl border-2 text-left transition ${
                        form.listingType === 'RENT'
                          ? 'border-teal-600 bg-teal-50/50 text-teal-950 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="text-sm font-bold">For Rent</div>
                      <div className="text-xs text-slate-500 font-normal">
                        Leasing on a monthly rental basis
                      </div>
                    </button>
                  </div>
                </div>

                {/* Property Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    Property Type <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {(['APARTMENT', 'HOUSE', 'VILLA', 'PLOT', 'COMMERCIAL'] as PropertyType[]).map(
                      (type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setForm({ ...form, propertyType: type })}
                          className={`p-3 rounded-xl border text-xs font-bold text-center transition ${
                            form.propertyType === type
                              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                          }`}
                        >
                          {type}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Price in INR */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-800">
                      {form.listingType === 'SALE'
                        ? 'Total Selling Price (INR)'
                        : 'Monthly Rent (INR)'}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    {form.price && (
                      <span className="text-xs font-bold text-emerald-700">
                        Preview: {formatDisplayPrice(form.price, form.listingType)}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="e.g. 9500000 or 95L or 25k"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  {stepErrors.price && (
                    <p className="mt-1 text-xs text-rose-600 font-medium">{stepErrors.price}</p>
                  )}
                  <p className="mt-1 text-[11px] text-slate-400">
                    Supports numbers or Indian shorthands such as 45L (₹45 Lakhs), 1.5Cr (₹1.5
                    Crores), or 25k.
                  </p>
                </div>
              </div>
            )}

            {/* ==================================================== */}
            {/* STEP 2: PROPERTY DETAILS */}
            {/* ==================================================== */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Step 2: Property Specifications
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define dimensions, layout rooms, and a rich marketing description.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Built-Up Area */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Built-Up Area (sq. ft.) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={form.builtUpAreaSqft}
                      onChange={(e) => setForm({ ...form, builtUpAreaSqft: e.target.value })}
                      placeholder="e.g. 1850"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.builtUpAreaSqft && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        {stepErrors.builtUpAreaSqft}
                      </p>
                    )}
                  </div>

                  {/* Bedrooms */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Bedrooms {isResidential && <span className="text-rose-500">*</span>}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      disabled={!isResidential}
                      value={form.bedrooms}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          bedrooms: e.target.value === '' ? '' : parseInt(e.target.value, 10),
                        })
                      }
                      placeholder={!isResidential ? 'N/A for Plot/Commercial' : 'e.g. 3'}
                      className={`w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none ${
                        !isResidential ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : ''
                      }`}
                    />
                    {stepErrors.bedrooms && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        {stepErrors.bedrooms}
                      </p>
                    )}
                  </div>

                  {/* Bathrooms */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Bathrooms {isResidential && <span className="text-rose-500">*</span>}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="20"
                      disabled={!isResidential}
                      value={form.bathrooms}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          bathrooms: e.target.value === '' ? '' : parseInt(e.target.value, 10),
                        })
                      }
                      placeholder={!isResidential ? 'N/A for Plot/Commercial' : 'e.g. 3'}
                      className={`w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none ${
                        !isResidential ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : ''
                      }`}
                    />
                    {stepErrors.bathrooms && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        {stepErrors.bathrooms}
                      </p>
                    )}
                  </div>
                </div>

                {/* Full Description */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-800">
                      Full Property Description <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">
                      {form.description.length} / 5000 characters
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Highlight key selling points, neighborhood proximity, interior furnishings, balconies, and ventilation..."
                    className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                  />
                  {stepErrors.description && (
                    <p className="mt-1 text-xs text-rose-600 font-medium">
                      {stepErrors.description}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ==================================================== */}
            {/* STEP 3: LOCATION & DRAGGABLE MAP PIN */}
            {/* ==================================================== */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Step 3: Location and Draggable Map Pin
                  </h2>
                  <p className="text-xs text-slate-500">
                    Drag the green pin or click on the map to pinpoint your property's exact
                    location in India.
                  </p>
                </div>

                {/* Interactive Leaflet Map with Draggable Marker */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-emerald-600" />
                      <span>Drag Pin to Exact Location</span>
                    </label>

                    <div className="flex items-center gap-2">
                      {reverseGeocodingStatus && (
                        <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1 animate-pulse">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>{reverseGeocodingStatus}</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            latitude: DEFAULT_CENTER[0],
                            longitude: DEFAULT_CENTER[1],
                          }));
                          if (mapInstanceRef.current && markerInstanceRef.current) {
                            mapInstanceRef.current.setView(DEFAULT_CENTER, 14);
                            markerInstanceRef.current.setLatLng(DEFAULT_CENTER);
                          }
                        }}
                        className="text-[11px] text-slate-500 hover:text-emerald-700 font-semibold underline"
                      >
                        Reset to Bengaluru
                      </button>
                    </div>
                  </div>

                  <div className="h-64 sm:h-80 rounded-2xl overflow-hidden border border-slate-200 relative bg-slate-100 shadow-inner">
                    <div ref={mapContainerRef} className="w-full h-full z-0" />
                  </div>

                  {stepErrors.coordinates && (
                    <p className="text-xs text-rose-600 font-medium flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>{stepErrors.coordinates}</span>
                    </p>
                  )}

                  <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span>
                      Selected Coordinates:{' '}
                      <strong className="text-slate-800 font-mono">
                        {form.latitude}, {form.longitude}
                      </strong>
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Restricted to India (6.0° - 38.0° N, 68.0° - 98.0° E)
                    </span>
                  </div>
                </div>

                {/* Address Form Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Street Address / Building <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="e.g. Flat 402, Palm Heights, 1st Cross"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.address && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">{stepErrors.address}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Locality / Suburb <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.locality}
                      onChange={(e) => setForm({ ...form, locality: e.target.value })}
                      placeholder="e.g. Indiranagar"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.locality && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        {stepErrors.locality}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      City <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                      placeholder="e.g. Bengaluru"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.city && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">{stepErrors.city}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">State</label>
                    <input
                      type="text"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      placeholder="e.g. Karnataka"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      6-Digit PIN Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={form.pinCode}
                      onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
                      placeholder="e.g. 560038"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.pinCode && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">{stepErrors.pinCode}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ==================================================== */}
            {/* STEP 4: AMENITIES */}
            {/* ==================================================== */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Step 4: Amenities</h2>
                    <p className="text-xs text-slate-500">
                      Select all standard amenities present at the property.
                    </p>
                  </div>
                  <input
                    type="text"
                    placeholder="Filter amenities..."
                    value={amenityFilterText}
                    onChange={(e) => setAmenityFilterText(e.target.value)}
                    className="w-52 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {isAmenitiesLoading ? (
                  <div className="flex items-center gap-2 py-8 justify-center text-slate-500">
                    <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
                    <span className="text-xs font-semibold">Loading amenities catalog...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto p-1">
                    {amenitiesCatalog
                      .filter((a) => a.name.toLowerCase().includes(amenityFilterText.toLowerCase()))
                      .map((amenity) => {
                        const isSelected = form.amenityIds.includes(amenity.id);
                        return (
                          <label
                            key={amenity.id}
                            className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer select-none text-xs transition ${
                              isSelected
                                ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950 font-bold shadow-sm'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {
                                const current = form.amenityIds;
                                setForm({
                                  ...form,
                                  amenityIds: isSelected
                                    ? current.filter((id) => id !== amenity.id)
                                    : [...current, amenity.id],
                                });
                              }}
                              className="rounded text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5 border-slate-300"
                            />
                            <span className="truncate" title={amenity.name}>
                              {amenity.name}
                            </span>
                          </label>
                        );
                      })}
                  </div>
                )}

                <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
                  <span>Selected: {form.amenityIds.length} amenities</span>
                  {form.amenityIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, amenityIds: [] })}
                      className="text-rose-600 hover:underline font-semibold"
                    >
                      Clear All Selections
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ==================================================== */}
            {/* STEP 5: IMAGES */}
            {/* ==================================================== */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Step 5: Photos & Media</h2>
                  <p className="text-xs text-slate-500">
                    Upload high-resolution property photos. The first image will be displayed as the
                    primary cover photo.
                  </p>
                </div>

                {/* Drag and Drop Dropzone */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleImageFilesSelected(e.dataTransfer.files);
                  }}
                  className="rounded-3xl border-2 border-dashed border-slate-300 hover:border-emerald-500 p-8 text-center bg-slate-50/50 hover:bg-emerald-50/30 transition flex flex-col items-center justify-center cursor-pointer relative"
                >
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleImageFilesSelected(e.target.files)}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Drag and drop your photos here, or browse
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Supports JPG, PNG, and WebP up to 5MB each. Maximum 10 photos.
                  </p>
                </div>

                {stepErrors.images && (
                  <p className="text-xs text-rose-600 font-medium flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>{stepErrors.images}</span>
                  </p>
                )}

                {/* Staged Images Previews */}
                {form.images.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
                      <span>Attached Photos ({form.images.length})</span>
                      <span className="text-[11px] text-slate-400">
                        First photo is the Cover Photo. Use arrows to reorder.
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {form.images.map((staged, idx) => (
                        <div
                          key={staged.id}
                          className="group relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 h-36 flex flex-col justify-between"
                        >
                          <img
                            src={staged.previewUrl}
                            alt={`Upload ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />

                          {/* Top Badges */}
                          <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10">
                            {idx === 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">
                                <Star className="h-3 w-3 fill-white" />
                                <span>Cover</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetCoverImage(idx)}
                                className="inline-flex items-center gap-1 rounded-full bg-black/60 hover:bg-black/80 px-2 py-0.5 text-[10px] font-semibold text-white shadow backdrop-blur transition"
                              >
                                Set Cover
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              className="p-1 rounded-full bg-rose-600/90 text-white shadow hover:bg-rose-700 transition"
                              title="Delete photo"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* Bottom Reorder Arrows */}
                          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between z-10 bg-black/40 backdrop-blur rounded-lg px-2 py-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveImage(idx, idx - 1)}
                              className="text-white disabled:opacity-20 hover:text-emerald-400"
                              title="Move left"
                            >
                              <ArrowLeft className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-[10px] text-white font-mono font-bold">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              disabled={idx === form.images.length - 1}
                              onClick={() => handleMoveImage(idx, idx + 1)}
                              className="text-white disabled:opacity-20 hover:text-emerald-400"
                              title="Move right"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ==================================================== */}
            {/* STEP 6: CONTACT INFORMATION */}
            {/* ==================================================== */}
            {currentStep === 6 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Step 6: Contact Information</h2>
                  <p className="text-xs text-slate-500">
                    Your direct phone and email will only be revealed to authenticated platform
                    users. Anonymous visitors will be prompted to log in.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Representative Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.contactName}
                      onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                      placeholder="e.g. Rajesh Sharma"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.contactName && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        {stepErrors.contactName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Contact Role <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={form.contactRole}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          contactRole: e.target.value as 'OWNER' | 'AGENT',
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 bg-white focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="OWNER">Owner (Direct Property Owner)</option>
                      <option value="AGENT">Agent (Authorized Real Estate Representative)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Direct Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={form.contactPhone}
                      onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.contactPhone && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        {stepErrors.contactPhone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Contact Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      value={form.contactEmail}
                      onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                      placeholder="e.g. owner@example.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-emerald-500 focus:outline-none"
                    />
                    {stepErrors.contactEmail && (
                      <p className="mt-1 text-xs text-rose-600 font-medium">
                        {stepErrors.contactEmail}
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-emerald-50/50 p-4 text-xs text-slate-700 flex items-start gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <p>
                    <strong>Privacy Guarantee:</strong> {siteName} strictly masks your phone number
                    and email on public search results. Only verified authenticated seekers will be
                    able to contact you directly.
                  </p>
                </div>
              </div>
            )}

            {/* ==================================================== */}
            {/* STEP 7: REVIEW & SUBMIT */}
            {/* ==================================================== */}
            {currentStep === 7 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Step 7: Review & Submit</h2>
                  <p className="text-xs text-slate-500">
                    Carefully review all details before submitting. All newly created or edited
                    listings will enter the <strong>PENDING</strong> moderation queue for
                    verification.
                  </p>
                </div>

                {/* Basics & Price Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      1. Basics & Pricing
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{form.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        {form.listingType === 'SALE' ? 'For Sale' : 'For Rent'}
                      </span>
                      <span className="font-semibold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                        {form.propertyType}
                      </span>
                      <span className="text-base font-extrabold text-slate-900 ml-auto">
                        {formatDisplayPrice(form.price, form.listingType)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Specifications Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      2. Specifications
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Area</span>
                      <span className="font-bold text-slate-800">{form.builtUpAreaSqft} sq.ft</span>
                    </div>
                    {isResidential && (
                      <div>
                        <span className="text-slate-500 block">Bedrooms</span>
                        <span className="font-bold text-slate-800">{form.bedrooms} BHK</span>
                      </div>
                    )}
                    {isResidential && (
                      <div>
                        <span className="text-slate-500 block">Bathrooms</span>
                        <span className="font-bold text-slate-800">{form.bathrooms} Baths</span>
                      </div>
                    )}
                  </div>
                  <div className="pt-2 text-xs text-slate-600 line-clamp-2">
                    <strong className="text-slate-700">Description:</strong> {form.description}
                  </div>
                </div>

                {/* Location Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      3. Location
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-xs font-semibold text-emerald-600 hover:underline flex items-center gap-1"
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-slate-900">{form.address}</div>
                    <div className="text-slate-600">
                      {form.locality}, {form.city}, {form.state} - {form.pinCode}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      GPS: {form.latitude}, {form.longitude}
                    </div>
                  </div>
                </div>

                {/* Amenities & Photos Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Amenities ({form.amenityIds.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(4)}
                        className="text-xs font-semibold text-emerald-600 hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      {form.amenityIds.length > 0
                        ? `${form.amenityIds.length} amenities selected`
                        : 'No amenities selected'}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        Photos ({form.images.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(5)}
                        className="text-xs font-semibold text-emerald-600 hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                    <div className="text-xs text-slate-600">
                      {form.images.length > 0
                        ? `Cover photo + ${form.images.length - 1} additional photos`
                        : 'No photos attached'}
                    </div>
                  </div>
                </div>

                {/* Contact Card */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Contact Representative
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(6)}
                      className="text-xs font-semibold text-emerald-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{form.contactName}</span> (
                      <span className="uppercase text-[10px] text-slate-500">
                        {form.contactRole}
                      </span>
                      )
                    </div>
                    <div className="text-slate-600 font-mono">{form.contactPhone}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Wizard Footer Controls */}
          <div className="border-t border-slate-100 bg-slate-50/50 p-4 sm:p-6 flex items-center justify-between">
            <button
              type="button"
              disabled={currentStep === 1 || isSubmitting}
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            {currentStep < 7 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
              >
                <span>Continue</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting Listing...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{isEditMode ? 'Save and Resubmit' : 'Submit Property Listing'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
