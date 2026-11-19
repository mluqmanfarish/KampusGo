/// <reference types="google.maps" />
import React, { useCallback, useEffect, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
  useApiIsLoaded,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Search,
} from 'lucide-react';
import { useGoogleMapsApiKey } from '../lib/mapsContext';
import type { DetectedUserLocation } from '../types';
export type { DetectedUserLocation };

interface RealCampusPlace {
  id: string;
  name: string;
  address: string;
  location: google.maps.LatLngLiteral;
  googleMapsURI: string | null;
}

interface RealCampusGoogleMapProps {
  heightClass?: string;
  title?: string;
  onLocationDetected?: (info: DetectedUserLocation) => void;
  autoDetectOnMount?: boolean;
}

const DEFAULT_CAMPUS_QUERY = 'Centre for Foundation Studies IIUM Gambang';

function isQuotaError(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('QuotaExceededError') ||
    text.includes('429')
  );
}

function latLngToLiteral(
  loc: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): google.maps.LatLngLiteral | null {
  if (!loc) return null;
  if (typeof (loc as google.maps.LatLng).lat === 'function') {
    const ll = loc as google.maps.LatLng;
    return { lat: ll.lat(), lng: ll.lng() };
  }
  const lit = loc as google.maps.LatLngLiteral;
  return typeof lit.lat === 'number' && typeof lit.lng === 'number' ? lit : null;
}

export const RealCampusGoogleMap: React.FC<RealCampusGoogleMapProps> = ({
  heightClass = 'h-[320px] md:h-[380px]',
  title = 'CFS IIUM Gambang · Google Maps Visual & Location Detection',
  onLocationDetected,
  autoDetectOnMount = false,
}) => {
  const map = useMap('cfs-gambang-map');
  const placesLib = useMapsLibrary('places');
  const isLoaded = useApiIsLoaded();
  const loadingStatus = useApiLoadingStatus();

  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState<string | null>(null);
  const [campusPlaces, setCampusPlaces] = useState<RealCampusPlace[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<RealCampusPlace | null>(null);

  const [detecting, setDetecting] = useState(false);
  const [detectedLocation, setDetectedLocation] = useState<DetectedUserLocation | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [showUserInfo, setShowUserInfo] = useState(false);
  const [initialSearchDone, setInitialSearchDone] = useState(false);
  const [autoDetectDone, setAutoDetectDone] = useState(false);

  const runPlaceSearch = useCallback(
    async (queryText: string, centerOnFirst = true) => {
      if (!placesLib || !queryText.trim()) return;
      setSearching(true);
      setSearchMessage(null);
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: queryText.trim(),
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
          maxResultCount: 6,
          language: 'en',
          region: 'MY',
        });

        const normalized: RealCampusPlace[] = (places || [])
          .map((p: google.maps.places.Place, index: number) => {
            const loc = latLngToLiteral(p.location);
            if (!loc) return null;
            return {
              id: p.id || `place-${index}`,
              name: p.displayName || queryText,
              address: p.formattedAddress || 'Gambang, Pahang',
              location: loc,
              googleMapsURI: p.googleMapsURI || null,
            };
          })
          .filter((item): item is RealCampusPlace => item !== null);

        setCampusPlaces(normalized);

        if (normalized.length > 0 && centerOnFirst && map) {
          const primary = places?.[0];
          if (primary?.viewport) {
            map.fitBounds(primary.viewport);
          } else {
            map.setCenter(normalized[0].location);
            map.setZoom(16);
          }
          setSelectedPlace(normalized[0]);
        } else if (normalized.length === 0) {
          setSearchMessage(`No Google Maps results for "${queryText}".`);
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSearchMessage('Unable to fetch campus places right now. Check connection or API access.');
      } finally {
        setSearching(false);
      }
    },
    [placesLib, map]
  );

  // Resolve real CFS IIUM Gambang campus bounds once Places library & map mount
  useEffect(() => {
    if (!placesLib || !map || initialSearchDone) return;
    setInitialSearchDone(true);
    void runPlaceSearch(DEFAULT_CAMPUS_QUERY, true);
  }, [placesLib, map, initialSearchDone, runPlaceSearch]);

  const handleDetectMyLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setDetecting(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        const accuracyMeters = Math.round(position.coords.accuracy || 0);

        if (map) {
          map.panTo(coords);
          map.setZoom(17);
        }

        let nearestPlaceName: string | null = null;
        let nearestAddress: string | null = null;

        if (placesLib) {
          try {
            const { places } = await placesLib.Place.searchNearby({
              fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
              locationRestriction: {
                center: coords,
                radius: 650,
              },
              maxResultCount: 5,
              language: 'en',
              region: 'MY',
            });

            if (places && places.length > 0) {
              nearestPlaceName = places[0].displayName || null;
              nearestAddress = places[0].formattedAddress || null;
              const nearbyList: RealCampusPlace[] = places
                .map((p: google.maps.places.Place, idx: number) => {
                  const loc = latLngToLiteral(p.location);
                  if (!loc) return null;
                  return {
                    id: p.id || `nearby-${idx}`,
                    name: p.displayName || 'Nearby Campus Place',
                    address: p.formattedAddress || '',
                    location: loc,
                    googleMapsURI: p.googleMapsURI || null,
                  };
                })
                .filter((x): x is RealCampusPlace => x !== null);
              if (nearbyList.length > 0) {
                setCampusPlaces(nearbyList);
              }
            }
          } catch (err) {
            if (isQuotaError(err)) {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            }
          }
        }

        const nextDetected: DetectedUserLocation = {
          lat: coords.lat,
          lng: coords.lng,
          accuracyMeters,
          nearestPlaceName,
          nearestAddress,
        };

        setDetectedLocation(nextDetected);
        setShowUserInfo(true);
        onLocationDetected?.(nextDetected);
        setDetecting(false);
      },
      (geoErr) => {
        setDetecting(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setLocationError('Location permission denied. Allow location access in your browser to detect your position.');
        } else if (geoErr.code === geoErr.TIMEOUT) {
          setLocationError('Location request timed out. Try again outdoors or near a window.');
        } else {
          setLocationError('Could not detect device location.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 15000,
      }
    );
  }, [map, placesLib, onLocationDetected]);

  useEffect(() => {
    if (!autoDetectOnMount || autoDetectDone || !isLoaded) return;
    setAutoDetectDone(true);
    handleDetectMyLocation();
  }, [autoDetectOnMount, autoDetectDone, isLoaded, handleDetectMyLocation]);

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center space-y-2">
        <p className="text-sm font-semibold text-amber-600 dark:text-amber-300">
          Google Maps could not be initialized
        </p>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          Verify your Google Maps API key restrictions or network connection and reload.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#14161B] overflow-hidden">
      {/* Header Bar */}
      <div className="px-4 py-3 border-b border-zinc-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-orange-500 shrink-0" />
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-[#2C2C2E] text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/15 transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-orange-500" />
            <span>{mapTypeId === 'roadmap' ? 'Satellite' : 'Map'}</span>
          </button>

          <button
            type="button"
            disabled={detecting}
            onClick={handleDetectMyLocation}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 disabled:opacity-60 active:scale-95 transition-all whitespace-nowrap"
          >
            {detecting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            <span>{detecting ? 'Detecting...' : 'Detect My Location'}</span>
          </button>
        </div>
      </div>

      {/* Campus Place Visual Search Strip */}
      <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#181A20] flex flex-col sm:flex-row sm:items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runPlaceSearch(searchQuery, true);
          }}
          className="flex gap-2 flex-1"
        >
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find CFS IIUM landmark or Mahallah on Google Maps..."
              aria-label="Search campus place on Google Maps"
              className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-full bg-white dark:bg-[#2C2C2E] border border-black/8 dark:border-white/10 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:border-orange-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !searchQuery.trim()}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold disabled:opacity-40 shrink-0"
          >
            {searching ? '...' : 'Find'}
          </button>
        </form>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
          {[
            { label: 'CFS IIUM', query: 'Centre for Foundation Studies IIUM Gambang' },
            { label: 'Masjid CFS', query: 'Masjid IIUM Gambang' },
            { label: 'Mahallah', query: 'Mahallah IIUM Gambang' },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setSearchQuery(preset.query);
                void runPlaceSearch(preset.query, true);
              }}
              className="min-h-[32px] px-3 py-1 rounded-full bg-white dark:bg-[#2C2C2E] border border-black/8 dark:border-white/10 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:border-orange-500 whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Google Map Canvas (explicit height prevents 0x0 collapse) */}
      <div className={`relative w-full ${heightClass} bg-zinc-200 dark:bg-[#0F1116]`}>
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-100/80 dark:bg-[#0F1116]/80 text-xs text-zinc-500 gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
            <span>Loading Google Maps...</span>
          </div>
        )}

        <GoogleMap
          id="cfs-gambang-map"
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={{ lat: 0, lng: 0 }}
          defaultZoom={2}
          mapTypeId={mapTypeId}
          gestureHandling="greedy"
          streetViewControl={false}
          fullscreenControl={true}
          mapTypeControl={false}
          style={{ width: '100%', height: '100%' }}
          onClick={() => {
            setSelectedPlace(null);
            setShowUserInfo(false);
          }}
        >
          {/* Real Places API (New) Campus Markers */}
          {campusPlaces.map((place) => (
            <AdvancedMarker
              key={place.id}
              position={place.location}
              title={place.name}
              onClick={() => {
                setShowUserInfo(false);
                setSelectedPlace(place);
              }}
            >
              <Pin
                background={selectedPlace?.id === place.id ? '#EA580C' : '#18181B'}
                borderColor="#F97316"
                glyphColor="#FFFFFF"
                scale={selectedPlace?.id === place.id ? 1.15 : 0.95}
              />
            </AdvancedMarker>
          ))}

          {/* Detected User Device Location Marker */}
          {detectedLocation && (
            <AdvancedMarker
              position={{ lat: detectedLocation.lat, lng: detectedLocation.lng }}
              title="Detected Student Location"
              zIndex={50}
              onClick={() => {
                setSelectedPlace(null);
                setShowUserInfo(true);
              }}
            >
              <Pin
                background="#0EA5E9"
                borderColor="#0369A1"
                glyphColor="#FFFFFF"
                scale={1.2}
              />
            </AdvancedMarker>
          )}

          {selectedPlace && (
            <InfoWindow
              position={selectedPlace.location}
              maxWidth={250}
              onCloseClick={() => setSelectedPlace(null)}
            >
              <div className="p-1 text-zinc-900 space-y-1">
                <p className="text-xs font-bold leading-snug">{selectedPlace.name}</p>
                <p className="text-[11px] text-zinc-600 leading-snug">{selectedPlace.address}</p>
                {selectedPlace.googleMapsURI && (
                  <a
                    href={selectedPlace.googleMapsURI}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-600 hover:underline pt-0.5"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </InfoWindow>
          )}

          {detectedLocation && showUserInfo && (
            <InfoWindow
              position={{ lat: detectedLocation.lat, lng: detectedLocation.lng }}
              maxWidth={240}
              onCloseClick={() => setShowUserInfo(false)}
            >
              <div className="p-1 text-zinc-900 space-y-1">
                <p className="text-xs font-bold">Your Detected Location</p>
                {detectedLocation.nearestPlaceName && (
                  <p className="text-[11px] font-medium text-sky-700">
                    Near: {detectedLocation.nearestPlaceName}
                  </p>
                )}
                <p className="text-[11px] font-mono text-zinc-600">
                  {detectedLocation.lat.toFixed(5)}, {detectedLocation.lng.toFixed(5)} (±
                  {detectedLocation.accuracyMeters}m)
                </p>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>

      {/* Location Detection Readout & Status Footer */}
      <div className="px-4 py-2.5 border-t border-zinc-200 dark:border-white/10 bg-zinc-50/90 dark:bg-[#161920] flex flex-wrap items-center justify-between gap-2 text-xs">
        {locationError ? (
          <span className="text-amber-600 dark:text-amber-400 font-medium">{locationError}</span>
        ) : detectedLocation ? (
          <div className="flex flex-wrap items-center gap-2 text-zinc-700 dark:text-zinc-200">
            <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <span className="font-medium">
              {detectedLocation.nearestPlaceName
                ? `Detected near ${detectedLocation.nearestPlaceName}`
                : 'Location detected'}
            </span>
            <span className="font-mono-tabular text-zinc-500 dark:text-zinc-400">
              {detectedLocation.lat.toFixed(5)}, {detectedLocation.lng.toFixed(5)} (±
              {detectedLocation.accuracyMeters}m)
            </span>
          </div>
        ) : searchMessage ? (
          <span className="text-amber-600 dark:text-amber-400">{searchMessage}</span>
        ) : (
          <span className="text-zinc-500 dark:text-zinc-400">
            Visual campus map &amp; GPS location detection · Tap “Detect My Location” to pinpoint your spot.
          </span>
        )}
      </div>
    </div>
  );
};

export const GoogleMapsHost: React.FC<RealCampusGoogleMapProps> = (props) => {
  const apiKey = useGoogleMapsApiKey();
  if (!apiKey) return null;

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['places', 'marker', 'core']}
      language="en"
      region="MY"
    >
      <RealCampusGoogleMap {...props} />
    </APIProvider>
  );
};
