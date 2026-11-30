import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PropertyListing } from '../types/listing.types';
import { formatDisplayPrice, formatArea, formatPropertyType } from '../utils/formatters';
import { MapPin, Bed, Bath, Square, Building2, Eye } from 'lucide-react';

interface PropertyCardProps {
  property: PropertyListing;
  isHighlighted?: boolean;
  onHover?: (id: string | null) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  isHighlighted = false,
  onHover,
}) => {
  const [imageError, setImageError] = useState(false);

  // Extract first photo or fallback
  const firstImage =
    property.images && property.images.length > 0 ? property.images[0]?.imageUrl : null;
  const formattedPrice = formatDisplayPrice(property.price, property.listingType);
  const formattedArea = formatArea(property.builtUpAreaSqft);

  // Determine whether bedrooms/bathrooms apply
  const showBedsAndBaths =
    property.propertyType !== 'PLOT' && property.propertyType !== 'COMMERCIAL';

  return (
    <article
      id={`property-card-${property.id}`}
      onMouseEnter={() => onHover?.(property.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`group relative rounded-2xl bg-white border transition-all duration-200 overflow-hidden flex flex-col sm:flex-row hover:shadow-md ${
        isHighlighted
          ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Property Thumbnail */}
      <div className="relative w-full sm:w-48 md:w-56 h-48 sm:h-auto shrink-0 bg-slate-100 overflow-hidden">
        {firstImage && !imageError ? (
          <img
            src={firstImage}
            alt={property.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-slate-400 bg-slate-100">
            <Building2 className="h-10 w-10 text-slate-300 mb-1" />
            <span className="text-[11px] font-medium text-slate-400">No Image Available</span>
          </div>
        )}

        {/* Transaction Type Tag */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold tracking-wide shadow-sm ${
              property.listingType === 'SALE'
                ? 'bg-emerald-600 text-white'
                : 'bg-teal-600 text-white'
            }`}
          >
            {property.listingType === 'SALE' ? 'For Sale' : 'For Rent'}
          </span>
        </div>

        {/* Availability Badge */}
        {property.availabilityStatus === 'BOOKED' && (
          <div className="absolute top-2.5 right-2.5">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-amber-500 text-white shadow-sm flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
              Reserved
            </span>
          </div>
        )}
        {property.availabilityStatus === 'SOLD_OR_RENTED' && (
          <div className="absolute top-2.5 right-2.5">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-slate-700 text-white shadow-sm">
              {property.listingType === 'SALE' ? 'Sold' : 'Rented'}
            </span>
          </div>
        )}

        {/* View Count Tag */}
        {property.viewCount > 0 && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white backdrop-blur-sm">
            <Eye className="h-3 w-3" />
            <span>{property.viewCount} views</span>
          </div>
        )}
      </div>

      {/* Property Details */}
      <div className="flex-1 p-4 flex flex-col justify-between">
        <div>
          {/* Top row: Price and Property Type Badge */}
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <span className="text-xl font-extrabold text-slate-900 tracking-tight">
              {formattedPrice}
            </span>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded">
              {formatPropertyType(property.propertyType)}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-sm font-semibold text-slate-800 line-clamp-1 group-hover:text-emerald-600 transition-colors">
            <Link to={`/property/${property.id}`} className="focus:outline-none">
              {property.title}
            </Link>
          </h3>

          {/* Location */}
          <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {property.locality}, {property.city}
              {property.pinCode ? ` - ${property.pinCode}` : ''}
            </span>
          </div>
        </div>

        {/* Spec Pill Highlights */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-3">
            {showBedsAndBaths && property.bedrooms != null && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Bed className="h-3.5 w-3.5 text-slate-400" />
                {property.bedrooms} {property.bedrooms === 1 ? 'Bed' : 'Beds'}
              </span>
            )}
            {showBedsAndBaths && property.bathrooms != null && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Bath className="h-3.5 w-3.5 text-slate-400" />
                {property.bathrooms} {property.bathrooms === 1 ? 'Bath' : 'Baths'}
              </span>
            )}
            {formattedArea && (
              <span className="inline-flex items-center gap-1 font-medium">
                <Square className="h-3.5 w-3.5 text-slate-400" />
                {formattedArea}
              </span>
            )}
          </div>

          <Link
            to={`/property/${property.id}`}
            className="inline-flex items-center text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Details &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
};
