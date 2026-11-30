import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix Vite asset URL resolution for default Leaflet markers
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

import { MapMarker } from '../types/listing.types';
import { formatMapBadgePrice, formatDisplayPrice } from '../utils/formatters';
import { LocateFixed, Loader2, AlertCircle } from 'lucide-react';

interface LeafletMapProps {
  markers: MapMarker[];
  activeCardId: string | null;
  onMarkerSelect?: (id: string) => void;
  onBoundsChange?: (bbox: string) => void;
  onViewportChange?: (viewport: {
    minLat: number;
    minLng: number;
    maxLat: number;
    maxLng: number;
    zoom: number;
  }) => void;
  isRefreshing?: boolean;
  isTruncated?: boolean;
  totalFound?: number;
  initialBounds?: {
    minLat: number;
    minLng: number;
    maxLat: number;
    maxLng: number;
  };
  initialCenter?: [number, number];
  initialZoom?: number;
  isVisible?: boolean;
}

const DEFAULT_CENTER: [number, number] = [22.5, 79.0]; // Center of India
const DEFAULT_ZOOM = 5;
const INDIA_MAX_BOUNDS: L.LatLngBoundsExpression = [
  [6.0, 68.0],
  [37.5, 98.0],
];

export const LeafletMap: React.FC<LeafletMapProps> = ({
  markers,
  activeCardId,
  onMarkerSelect,
  onBoundsChange,
  onViewportChange,
  isRefreshing = false,
  isTruncated = false,
  totalFound,
  initialBounds,
  initialCenter = DEFAULT_CENTER,
  initialZoom = DEFAULT_ZOOM,
  isVisible = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const clusterGroupRef = useRef<L.MarkerClusterGroup | null>(null);
  const markersMapRef = useRef<Map<string, L.Marker>>(new Map());

  const [geoError, setGeoError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const isProgrammaticMoveRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      minZoom: 4,
      maxZoom: 19,
      maxBounds: INDIA_MAX_BOUNDS,
      maxBoundsViscosity: 0.8,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    if (
      initialBounds &&
      typeof initialBounds.minLat === 'number' &&
      typeof initialBounds.minLng === 'number' &&
      typeof initialBounds.maxLat === 'number' &&
      typeof initialBounds.maxLng === 'number'
    ) {
      map.fitBounds([
        [initialBounds.minLat, initialBounds.minLng],
        [initialBounds.maxLat, initialBounds.maxLng],
      ]);
    }

    // OpenStreetMap Tile Layer with mandatory attribution
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    // Initialize MarkerClusterGroup with customized styling
    const clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 45,
      spiderfyOnMaxZoom: true,
      zoomToBoundsOnClick: true,
    });
    map.addLayer(clusterGroup);
    clusterGroupRef.current = clusterGroup;

    // Invalidate size once initial frame has painted
    requestAnimationFrame(() => {
      map.invalidateSize();
    });

    // ResizeObserver to automatically resize map when container dimension changes
    const resizeObserver = new ResizeObserver(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    });

    if (mapContainerRef.current) {
      resizeObserver.observe(mapContainerRef.current);
    }

    // Listen to moveend event to report new bounding box
    map.on('moveend', () => {
      if (isProgrammaticMoveRef.current) {
        isProgrammaticMoveRef.current = false;
        return;
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        if (!mapInstanceRef.current) return;
        const bounds = mapInstanceRef.current.getBounds();
        const minLat = bounds.getSouth();
        const minLng = bounds.getWest();
        const maxLat = bounds.getNorth();
        const maxLng = bounds.getEast();
        const zoom = mapInstanceRef.current.getZoom();

        const bboxString = `${minLat.toFixed(6)},${minLng.toFixed(6)},${maxLat.toFixed(6)},${maxLng.toFixed(6)}`;
        onBoundsChange?.(bboxString);
        onViewportChange?.({ minLat, minLng, maxLat, maxLng, zoom });
      }, 350);
    });

    mapInstanceRef.current = map;

    return () => {
      resizeObserver.disconnect();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      map.remove();
      mapInstanceRef.current = null;
      clusterGroupRef.current = null;
    };
  }, []);

  // Invalidate map size when visibility changes (e.g., mobile list/map switch)
  useEffect(() => {
    if (isVisible && mapInstanceRef.current) {
      requestAnimationFrame(() => {
        mapInstanceRef.current?.invalidateSize();
      });
    }
  }, [isVisible]);

  // Center and zoom when initialCenter changes
  useEffect(() => {
    if (mapInstanceRef.current && initialCenter) {
      isProgrammaticMoveRef.current = true;
      mapInstanceRef.current.setView(initialCenter, initialZoom, { animate: false });
    }
  }, [initialCenter, initialZoom]);

  // Update Markers in Cluster Group whenever markers change
  useEffect(() => {
    const cluster = clusterGroupRef.current;
    if (!cluster) return;

    cluster.clearLayers();
    markersMapRef.current.clear();

    const createdMarkers: L.Marker[] = [];

    for (const markerData of markers) {
      if (
        typeof markerData.latitude !== 'number' ||
        typeof markerData.longitude !== 'number' ||
        Number.isNaN(markerData.latitude) ||
        Number.isNaN(markerData.longitude) ||
        markerData.latitude < -90 ||
        markerData.latitude > 90 ||
        markerData.longitude < -180 ||
        markerData.longitude > 180
      ) {
        continue;
      }

      // Check if marker is a server-side aggregated cluster
      if (markerData.isCluster) {
        const clusterIcon = L.divIcon({
          className: 'estate-cluster-container',
          html: `
            <div class="inline-flex items-center justify-center rounded-full bg-emerald-600 text-white font-bold text-xs shadow-md border-2 border-white px-2.5 py-1 hover:bg-emerald-700 cursor-pointer transition transform hover:scale-105">
              ${markerData.count || 1}
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
          popupAnchor: [0, -18],
        });

        const clusterMarker = L.marker([markerData.latitude, markerData.longitude], {
          icon: clusterIcon,
          title: markerData.title,
        });

        clusterMarker.on('click', () => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([markerData.latitude, markerData.longitude], 12);
          }
        });

        markersMapRef.current.set(markerData.id, clusterMarker);
        createdMarkers.push(clusterMarker);
        continue;
      }

      const badgeText = formatMapBadgePrice(markerData.price, markerData.listingType);
      const isRent = markerData.listingType === 'RENT';
      const isBooked = markerData.availabilityStatus === 'BOOKED';
      const isSold = markerData.availabilityStatus === 'SOLD_OR_RENTED';

      let pillClass = isRent ? 'estate-pill-rent' : 'estate-pill-sale';
      let lockPrefix = '';
      if (isBooked) {
        pillClass = 'estate-pill-booked';
        lockPrefix = '🔒 ';
      } else if (isSold) {
        pillClass = 'estate-pill-sold';
        lockPrefix = '✓ ';
      }

      // Custom HTML DivIcon for price pills
      const customIcon = L.divIcon({
        className: 'estate-marker-container',
        html: `
          <div class="estate-pill ${pillClass}" data-marker-id="${markerData.id}" title="${isBooked ? 'Reserved / Under Offer' : isSold ? 'Sold / Rented' : markerData.title}">
            ${lockPrefix}${badgeText}
          </div>
        `,
        iconSize: [64, 28],
        iconAnchor: [32, 14],
        popupAnchor: [0, -16],
      });

      const marker = L.marker([markerData.latitude, markerData.longitude], {
        icon: customIcon,
        title: markerData.title,
      });

      // Rich popup with property preview
      const fullPrice = formatDisplayPrice(markerData.price, markerData.listingType);
      const popupHtml = `
        <div class="p-1 min-w-[200px] max-w-[240px] text-slate-800 font-sans">
          <div class="flex items-center gap-1.5 mb-1">
            <span class="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide ${
              isRent ? 'bg-teal-100 text-teal-800' : 'bg-emerald-100 text-emerald-800'
            }">
              ${markerData.listingType === 'RENT' ? 'For Rent' : 'For Sale'}
            </span>
            ${
              isBooked
                ? '<span class="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide bg-amber-100 text-amber-800">🔒 Reserved</span>'
                : isSold
                  ? '<span class="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide bg-slate-200 text-slate-800">Sold/Rented</span>'
                  : ''
            }
            <span class="text-[11px] font-medium text-slate-500 uppercase">${markerData.propertyType}</span>
          </div>
          <div class="text-base font-extrabold text-slate-900 leading-tight">${fullPrice}</div>
          <div class="text-xs font-semibold text-slate-700 mt-1 line-clamp-1">${markerData.title}</div>
          <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
            <a href="/property/${markerData.id}" class="inline-flex items-center text-xs font-bold text-emerald-600 hover:text-emerald-700">
              View Property &rarr;
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 260 });

      marker.on('click', () => {
        onMarkerSelect?.(markerData.id);
      });

      markersMapRef.current.set(markerData.id, marker);
      createdMarkers.push(marker);
    }

    cluster.addLayers(createdMarkers);

    // Auto-frame map to active markers on initial load or category switch if no explicit bbox is specified
    const isCountryScale = initialZoom === 5 && initialCenter[0] === 22.5 && initialCenter[1] === 79.0;
    if (!initialBounds && !isCountryScale && createdMarkers.length > 0 && mapInstanceRef.current) {
      const bounds = cluster.getBounds();
      if (bounds.isValid()) {
        isProgrammaticMoveRef.current = true;
        mapInstanceRef.current.fitBounds(bounds.pad(0.1));
      }
    }
  }, [markers, onMarkerSelect, initialBounds]);

  // Highlight marker when card is hovered
  useEffect(() => {
    if (!activeCardId) {
      // Clear active styles
      document.querySelectorAll('.estate-pill.is-active').forEach((el) => {
        el.classList.remove('is-active');
      });
      return;
    }

    const marker = markersMapRef.current.get(activeCardId);
    if (marker) {
      // Find dom element and apply class
      const element = document.querySelector(`[data-marker-id="${activeCardId}"]`);
      if (element) {
        element.classList.add('is-active');
      }
    }
  }, [activeCardId]);

  // Handle "Use My Location"
  const handleUseMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        if (mapInstanceRef.current) {
          isProgrammaticMoveRef.current = false; // Allow search bounds to update
          mapInstanceRef.current.setView([latitude, longitude], 14, { animate: true });
        }
      },
      (err) => {
        setIsLocating(false);
        let msg = 'Unable to determine your location.';
        if (err.code === err.PERMISSION_DENIED) {
          msg = 'Location access was denied. You can still search by city or PIN code.';
        } else if (err.code === err.TIMEOUT) {
          msg = 'Location request timed out. Please try again.';
        }
        setGeoError(msg);
        setTimeout(() => setGeoError(null), 6000);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  }, []);

  return (
    <div className="relative w-full h-full min-h-[400px] overflow-hidden bg-slate-100">
      {/* Map DOM Element */}
      <div ref={mapContainerRef} className="absolute inset-0 z-0" tabIndex={0} />

      {/* Floating Status / Truncation Bar */}
      <div className="absolute top-3 left-14 z-10 flex flex-col gap-1.5 pointer-events-none">
        {isRefreshing && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-md backdrop-blur border border-emerald-200 animate-pulse pointer-events-auto">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
            <span>Updating map results...</span>
          </div>
        )}

        {isTruncated && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50/95 px-3 py-1 text-xs font-semibold text-amber-800 shadow-md backdrop-blur border border-amber-200 pointer-events-auto">
            <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
            <span>Showing top 500 of {totalFound} properties. Zoom in for details.</span>
          </div>
        )}
      </div>

      {/* Geolocation Control Button */}
      <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLocating}
          title="Use my location"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-700 shadow-md hover:bg-slate-50 hover:text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 border border-slate-200 transition"
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
        </button>

        {geoError && (
          <div className="max-w-xs rounded-xl bg-rose-50 p-2.5 text-xs text-rose-700 border border-rose-200 shadow-lg animate-in fade-in slide-in-from-top-1">
            {geoError}
          </div>
        )}
      </div>
    </div>
  );
};
