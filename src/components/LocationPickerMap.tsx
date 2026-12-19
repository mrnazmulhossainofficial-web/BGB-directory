/// <reference types="google.maps" />
import {
  AdvancedMarker,
  APILoadingStatus,
  Map as GoogleMap,
  type MapMouseEvent,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatCoords,
  getGoogleMapsSearchUrl,
  parseGoogleMapsCoords,
} from '../utils/formatters';

export const BANGLADESH_CENTER = { lat: 23.685, lng: 90.3563 };
const DEFAULT_BD_ZOOM = 7;
const PIN_FOCUS_ZOOM = 14;

function isQuotaError(err: unknown): boolean {
  const msg = String(err ?? '').toUpperCase();
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QUOTA') ||
    msg.includes('429')
  );
}

interface UsePlaceSuggestionsResult {
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoading: boolean;
  error: string | null;
  resetSession: () => void;
}

/**
 * Debounced Places API (New) autocomplete suggestions biased to Bangladesh.
 * Follows session-token reuse, primitive effect dependencies, and error latching.
 */
function useBdPlaceSuggestions(
  query: string,
  enabled: boolean
): UsePlaceSuggestionsResult {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = query.trim();

  useEffect(() => {
    if (!enabled || !placesLib) return;

    if (trimmed.length < 2) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = trimmed.toLowerCase();
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        includedRegionCodes: ['bd'],
        language: 'en',
        region: 'bd',
        locationBias: {
          center: BANGLADESH_CENTER,
          radius: 50000,
        },
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res?.suggestions ?? []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          setSuggestions([]);
          setIsLoading(false);
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            setError('Search quota reached. You can still click on the map or paste coordinates.');
          } else {
            setError('Area search is unavailable right now. Click on the map or paste coordinates.');
          }
          console.error('Place autocomplete failed:', err);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [enabled, placesLib, trimmed]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
    setError(null);
    setIsLoading(false);
  }, []);

  return { suggestions, isLoading, error, resetSession };
}

interface CameraCommand {
  lat: number;
  lng: number;
  zoom?: number;
  viewport?: google.maps.LatLngBoundsLiteral;
  version: number;
}

function PickerCameraController({ command }: { command: CameraCommand | null }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !command) return;
    if (command.viewport) {
      map.fitBounds(command.viewport, 48);
    } else {
      map.panTo({ lat: command.lat, lng: command.lng });
      if (typeof command.zoom === 'number') {
        map.setZoom(command.zoom);
      }
    }
    // Only re-run when a new imperative pan command is issued.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, command?.version]);

  return null;
}

interface PlaceSearchBoxProps {
  onSelectPlace: (payload: {
    lat: number;
    lng: number;
    label: string;
    viewport?: google.maps.LatLngBoundsLiteral;
  }) => void;
}

function PlaceSearchBox({ onSelectPlace }: PlaceSearchBoxProps) {
  const placesLib = useMapsLibrary('places');
  const [searchText, setSearchText] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { suggestions, isLoading, error, resetSession } = useBdPlaceSuggestions(
    searchText,
    isOpen
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChooseSuggestion = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    const prediction = suggestion.placePrediction;
    if (!prediction) return;
    setIsResolving(true);
    setLocalError(null);
    try {
      const place = prediction.toPlace();
      await place.fetchFields({
        fields: ['location', 'viewport', 'displayName', 'formattedAddress'],
      });
      const loc = place.location;
      if (!loc) {
        setLocalError('Selected place has no map coordinates.');
        return;
      }
      const lat = loc.lat();
      const lng = loc.lng();
      const label =
        place.formattedAddress ||
        place.displayName ||
        prediction.text?.text ||
        searchText.trim();
      const vp = place.viewport ? place.viewport.toJSON() : undefined;

      setSearchText(prediction.text?.text || label);
      setIsOpen(false);
      resetSession();
      onSelectPlace({ lat, lng, label, viewport: vp });
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setLocalError('Search quota reached. Try clicking directly on the map.');
      } else {
        setLocalError('Could not load details for that place. Try another query.');
      }
      console.error('fetchFields failed:', err);
    } finally {
      setIsResolving(false);
    }
  };

  const handleTextSearchSubmit = async () => {
    const q = searchText.trim();
    if (!q) return;

    // Also allow typing coordinates directly into the search bar
    const parsedCoords = parseGoogleMapsCoords(q);
    if (parsedCoords.ok) {
      setIsOpen(false);
      resetSession();
      setLocalError(null);
      onSelectPlace({
        lat: parsedCoords.lat,
        lng: parsedCoords.lng,
        label: '',
      });
      return;
    }

    if (suggestions.length > 0) {
      await handleChooseSuggestion(suggestions[0]);
      return;
    }

    if (!placesLib?.Place?.searchByText) {
      setLocalError('Search is still loading. Please try again in a moment.');
      return;
    }

    setIsResolving(true);
    setLocalError(null);
    try {
      const { places } = await placesLib.Place.searchByText({
        textQuery: `${q}, Bangladesh`,
        fields: ['location', 'viewport', 'displayName', 'formattedAddress'],
        maxResultCount: 1,
        region: 'bd',
        language: 'en',
        locationBias: {
          center: BANGLADESH_CENTER,
          radius: 50000,
        },
      });
      const first = places?.[0];
      if (!first?.location) {
        setLocalError(`No location found for "${q}". Try a district or area name.`);
        return;
      }
      const label = first.formattedAddress || first.displayName || q;
      const vp = first.viewport ? first.viewport.toJSON() : undefined;
      setSearchText(first.displayName || label);
      setIsOpen(false);
      resetSession();
      onSelectPlace({
        lat: first.location.lat(),
        lng: first.location.lng(),
        label,
        viewport: vp,
      });
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        setLocalError('Search quota reached. Click on the map or paste coordinates.');
      } else {
        setLocalError('Area search failed. Click directly on the map to drop a pin.');
      }
      console.error('searchByText failed:', err);
    } finally {
      setIsResolving(false);
    }
  };

  const displayError = localError || error;

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setSearchText(e.target.value);
              setLocalError(null);
              setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleTextSearchSubmit();
              } else if (e.key === 'Escape' && isOpen && (isLoading || suggestions.length > 0)) {
                e.preventDefault();
                e.stopPropagation();
                setIsOpen(false);
              }
            }}
            placeholder="Search area or district (e.g. Teknaf, Pilkhana, Rangpur)..."
            className="w-full h-9 pl-8.5 pr-8 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#064E3B] focus:outline-none"
          />
          {searchText && (
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setLocalError(null);
                resetSession();
              }}
              className="w-6 h-6 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 inline-flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          disabled={isResolving || !searchText.trim()}
          onClick={() => void handleTextSearchSubmit()}
          className="h-9 px-3 rounded-lg bg-[#064E3B] hover:bg-[#04392B] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        >
          {isResolving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Search className="w-3.5 h-3.5" />
          )}
          <span>Find</span>
        </button>
      </div>

      {displayError && (
        <p className="mt-1 text-[11px] text-amber-800 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{displayError}</span>
        </p>
      )}

      {isOpen && (isLoading || suggestions.length > 0) && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden max-h-56 overflow-y-auto clean-scroll">
          {isLoading && suggestions.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-slate-500 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#064E3B]" />
              <span>Searching Bangladesh locations...</span>
            </div>
          ) : (
            suggestions.map((sug, idx) => {
              const pred = sug.placePrediction;
              if (!pred) return null;
              const mainText = pred.mainText?.text || pred.text?.text || '';
              const secondaryText = pred.secondaryText?.text || '';
              return (
                <button
                  key={`${pred.placeId || mainText}-${idx}`}
                  type="button"
                  onClick={() => void handleChooseSuggestion(sug)}
                  className="w-full px-3 py-2 text-left hover:bg-[#ECFDF5] border-b last:border-b-0 border-slate-100 flex items-start gap-2 transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#064E3B] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {mainText}
                    </div>
                    {secondaryText && (
                      <div className="text-[11px] text-slate-500 truncate">
                        {secondaryText}
                      </div>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

interface PickerMapCanvasProps {
  pickedCoords: { lat: number; lng: number } | null;
  cameraCommand: CameraCommand | null;
  quotaExceeded: boolean;
  onMapPick: (lat: number, lng: number) => void;
  onSelectPlace: (payload: {
    lat: number;
    lng: number;
    label: string;
    viewport?: google.maps.LatLngBoundsLiteral;
  }) => void;
}

function PickerMapCanvas({
  pickedCoords,
  cameraCommand,
  quotaExceeded,
  onMapPick,
  onSelectPlace,
}: PickerMapCanvasProps) {
  const status = useApiLoadingStatus();

  const handleMapClick = (ev: MapMouseEvent) => {
    const ll = ev.detail.latLng;
    if (!ll) return;
    onMapPick(ll.lat, ll.lng);
  };

  if (
    quotaExceeded ||
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="h-[240px] w-full rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-5 text-center">
        <MapPin className="w-7 h-7 text-[#064E3B] mb-2" />
        <p className="text-xs font-semibold text-slate-800">
          Interactive map preview is temporarily unavailable
        </p>
        <p className="text-[11px] text-slate-500 mt-1 max-w-sm">
          You can still set exact coordinates by pasting a Google Maps link or typing Latitude and Longitude manually below.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <PlaceSearchBox onSelectPlace={onSelectPlace} />
      <div className="h-[300px] sm:h-[330px] w-full rounded-xl overflow-hidden border border-slate-300 bg-slate-100 relative">
        <GoogleMap
          defaultCenter={pickedCoords ?? BANGLADESH_CENTER}
          defaultZoom={pickedCoords ? PIN_FOCUS_ZOOM : DEFAULT_BD_ZOOM}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          streetViewControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={handleMapClick}
          style={{ width: '100%', height: '100%' }}
        >
          <PickerCameraController command={cameraCommand} />
          {pickedCoords && (
            <AdvancedMarker
              position={pickedCoords}
              draggable
              title="Drag to adjust unit location"
              onDragEnd={(e) => {
                if (!e.latLng) return;
                onMapPick(e.latLng.lat(), e.latLng.lng());
              }}
            >
              <Pin
                background="#DC2626"
                borderColor="#FFFFFF"
                glyphColor="#FFFFFF"
                scale={1.15}
              />
            </AdvancedMarker>
          )}
        </GoogleMap>
      </div>
    </div>
  );
}

export interface LocationPickerSectionProps {
  lat: string;
  lng: string;
  onCoordsChange: (nextLat: string, nextLng: string) => void;
  onSuggestedAddress?: (address: string) => void;
  hasMapsKey: boolean;
  quotaExceeded: boolean;
  compact?: boolean;
}

/**
 * Combined 3-way location editor:
 * 1) Interactive Pin-Drop Map Picker with area/district search
 * 2) Two-way synced manual Latitude & Longitude inputs
 * 3) Google Maps URL Auto-Extractor
 */
export function LocationPickerSection({
  lat,
  lng,
  onCoordsChange,
  onSuggestedAddress,
  hasMapsKey,
  quotaExceeded,
  compact = false,
}: LocationPickerSectionProps) {
  const [mapsUrlInput, setMapsUrlInput] = useState('');
  const [extractStatus, setExtractStatus] = useState<
    { type: 'success' | 'error'; message: string } | null
  >(null);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null);
  const panVersionRef = useRef(0);

  const parsedLat = lat.trim() !== '' ? Number.parseFloat(lat.trim()) : NaN;
  const parsedLng = lng.trim() !== '' ? Number.parseFloat(lng.trim()) : NaN;
  const hasValidPair =
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;
  const pickedCoords = hasValidPair ? { lat: parsedLat, lng: parsedLng } : null;

  const issueCameraPan = useCallback(
    (
      targetLat: number,
      targetLng: number,
      zoom?: number,
      viewport?: google.maps.LatLngBoundsLiteral
    ) => {
      panVersionRef.current += 1;
      setCameraCommand({
        lat: targetLat,
        lng: targetLng,
        zoom,
        viewport,
        version: panVersionRef.current,
      });
    },
    []
  );

  const handleMapPick = useCallback(
    (nextLat: number, nextLng: number) => {
      onCoordsChange(nextLat.toFixed(6), nextLng.toFixed(6));
      setExtractStatus(null);
    },
    [onCoordsChange]
  );

  const handleSelectPlace = useCallback(
    (payload: {
      lat: number;
      lng: number;
      label: string;
      viewport?: google.maps.LatLngBoundsLiteral;
    }) => {
      onCoordsChange(payload.lat.toFixed(6), payload.lng.toFixed(6));
      issueCameraPan(
        payload.lat,
        payload.lng,
        payload.viewport ? undefined : PIN_FOCUS_ZOOM,
        payload.viewport
      );
      if (payload.label && onSuggestedAddress) {
        onSuggestedAddress(payload.label);
      }
      setExtractStatus({
        type: 'success',
        message: `Pin placed at ${payload.lat.toFixed(5)}, ${payload.lng.toFixed(5)}`,
      });
    },
    [onCoordsChange, issueCameraPan, onSuggestedAddress]
  );

  const handleManualCoordChange = (field: 'lat' | 'lng', value: string) => {
    const nextLatStr = field === 'lat' ? value : lat;
    const nextLngStr = field === 'lng' ? value : lng;
    onCoordsChange(nextLatStr, nextLngStr);
    setExtractStatus(null);

    const nLat = Number.parseFloat(nextLatStr.trim());
    const nLng = Number.parseFloat(nextLngStr.trim());
    if (
      nextLatStr.trim() !== '' &&
      nextLngStr.trim() !== '' &&
      Number.isFinite(nLat) &&
      Number.isFinite(nLng) &&
      nLat >= -90 &&
      nLat <= 90 &&
      nLng >= -180 &&
      nLng <= 180
    ) {
      issueCameraPan(nLat, nLng, Math.max(PIN_FOCUS_ZOOM, 12));
    }
  };

  const runExtractFromUrl = (rawValue: string) => {
    const res = parseGoogleMapsCoords(rawValue);
    if (!res.ok) {
      setExtractStatus({ type: 'error', message: res.error });
      return;
    }
    const formattedLat = res.lat.toFixed(6);
    const formattedLng = res.lng.toFixed(6);
    onCoordsChange(formattedLat, formattedLng);
    issueCameraPan(res.lat, res.lng, PIN_FOCUS_ZOOM);
    setExtractStatus({
      type: 'success',
      message: `Extracted ${formattedLat}, ${formattedLng} from ${res.source}.`,
    });
  };

  const handleClearPin = () => {
    onCoordsChange('', '');
    setMapsUrlInput('');
    setExtractStatus(null);
    issueCameraPan(BANGLADESH_CENTER.lat, BANGLADESH_CENTER.lng, DEFAULT_BD_ZOOM);
  };

  return (
    <div
      className={`rounded-xl border border-emerald-200/80 bg-emerald-50/40 ${
        compact ? 'p-3.5 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-[#064E3B] text-white inline-flex items-center justify-center shrink-0">
            <Crosshair className="w-3.5 h-3.5" />
          </span>
          <div>
            <h4 className="text-xs font-bold text-slate-900">
              Map Location & GPS Coordinates
            </h4>
            <p className="text-[11px] text-slate-600">
              Search an area, click or drag the pin, enter coordinates manually, or paste a Google Maps link.
            </p>
          </div>
        </div>
        {pickedCoords && (
          <div className="flex items-center gap-1.5">
            <a
              href={getGoogleMapsSearchUrl(pickedCoords.lat, pickedCoords.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 px-2.5 rounded-md border border-[#064E3B]/25 bg-white hover:bg-[#ECFDF5] text-[#064E3B] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Verify</span>
            </a>
            <button
              type="button"
              onClick={handleClearPin}
              className="h-7 px-2 rounded-md border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 text-slate-600 hover:text-red-600 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Clear coordinates"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          </div>
        )}
      </div>

      {/* 1. Interactive Pin-Drop Map Picker */}
      {hasMapsKey ? (
        <PickerMapCanvas
          pickedCoords={pickedCoords}
          cameraCommand={cameraCommand}
          quotaExceeded={quotaExceeded}
          onMapPick={handleMapPick}
          onSelectPlace={handleSelectPlace}
        />
      ) : (
        <div className="h-[180px] w-full rounded-xl border border-slate-200 bg-white flex flex-col items-center justify-center p-5 text-center">
          <MapPin className="w-6 h-6 text-[#064E3B] mb-1.5" />
          <p className="text-xs font-semibold text-slate-800">
            Map picker requires a Google Maps API key
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 max-w-sm">
            Paste a Google Maps link or enter Latitude and Longitude manually below.
          </p>
        </div>
      )}

      {/* Map status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="text-slate-600">
          {pickedCoords ? (
            <span className="font-mono tabular-nums font-semibold text-[#064E3B]">
              Selected Pin: {formatCoords(pickedCoords.lat, pickedCoords.lng)}
            </span>
          ) : (
            <span>No pin dropped yet — click anywhere on the map to place one.</span>
          )}
        </div>
        {hasMapsKey && (
          <button
            type="button"
            onClick={() =>
              issueCameraPan(
                BANGLADESH_CENTER.lat,
                BANGLADESH_CENTER.lng,
                DEFAULT_BD_ZOOM
              )
            }
            className="text-[#064E3B] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Center on Bangladesh</span>
          </button>
        )}
      </div>

      {/* 2. Google Maps URL Auto-Extractor */}
      <div className="space-y-1.5 pt-2 border-t border-emerald-200/70">
        <label className="block text-[11px] font-semibold text-slate-700">
          Paste Google Maps Link (Auto-Extract Coordinates)
        </label>
        <div className="flex flex-col sm:flex-row gap-1.5">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={mapsUrlInput}
              onChange={(e) => {
                setMapsUrlInput(e.target.value);
                if (extractStatus) setExtractStatus(null);
              }}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData('text');
                if (pasted && pasted.trim()) {
                  setMapsUrlInput(pasted);
                  window.setTimeout(() => runExtractFromUrl(pasted), 0);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  runExtractFromUrl(mapsUrlInput);
                }
              }}
              placeholder="https://www.google.com/maps/@23.733,90.371,17z or ?q=23.733,90.371"
              className="w-full h-9 pl-8.5 pr-3 rounded-lg border border-slate-300 bg-white font-mono text-[11px] text-slate-900 placeholder:text-slate-400 focus:border-[#064E3B] focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={!mapsUrlInput.trim()}
            onClick={() => runExtractFromUrl(mapsUrlInput)}
            className="h-9 px-3.5 rounded-lg border border-[#064E3B]/30 bg-white hover:bg-[#ECFDF5] disabled:opacity-45 text-[#064E3B] text-xs font-semibold shrink-0 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            Extract Coordinates
          </button>
        </div>
        {extractStatus && (
          <p
            className={`text-[11px] flex items-start gap-1.5 ${
              extractStatus.type === 'success'
                ? 'text-[#064E3B] font-medium'
                : 'text-red-700'
            }`}
          >
            {extractStatus.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            )}
            <span>{extractStatus.message}</span>
          </p>
        )}
      </div>

      {/* 3. Manual Latitude & Longitude Inputs (Two-Way Synced with Map Pin) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Latitude
          </label>
          <input
            type="number"
            step="any"
            min={-90}
            max={90}
            value={lat}
            onChange={(e) => handleManualCoordChange('lat', e.target.value)}
            placeholder="e.g. 23.733000"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Longitude
          </label>
          <input
            type="number"
            step="any"
            min={-180}
            max={180}
            value={lng}
            onChange={(e) => handleManualCoordChange('lng', e.target.value)}
            placeholder="e.g. 90.371000"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
