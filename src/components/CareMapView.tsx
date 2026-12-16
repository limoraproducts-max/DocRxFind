import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Car, ExternalLink, Footprints, Navigation, Phone } from 'lucide-react';
import { pickText, type UIStrings } from '../i18n/translations';
import type { GeoCoordinates, HealthcareProvider, LanguageCode } from '../types/healthcare';

interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

interface RouteLayerProps {
  origin: GeoCoordinates;
  destination: GeoCoordinates | null;
  travelMode: 'DRIVING' | 'WALKING';
  onRouteSummary: (summary: RouteSummary | null) => void;
  onRouteStatus: (status: { loading: boolean; error: string | null }) => void;
}

function RouteLayer({
  origin,
  destination,
  travelMode,
  onRouteSummary,
  onRouteStatus,
}: RouteLayerProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);

  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onRouteSummaryRef = useRef(onRouteSummary);
  const onRouteStatusRef = useRef(onRouteStatus);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onRouteSummaryRef.current = onRouteSummary;
    onRouteStatusRef.current = onRouteStatus;
  });

  const originKey = `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}`;
  const destKey = destination ? `${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}` : '';

  useEffect(() => {
    if (!destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onRouteSummaryRef.current(null);
      onRouteStatusRef.current({ loading: false, error: null });
      return;
    }

    if (!routesLib || !map || !destinationRef.current) {
      return;
    }

    const requestKey = `${originKey}->${destKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: originRef.current,
        destination: destinationRef.current,
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onRouteStatusRef.current({ loading: true, error: null });

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onRouteStatusRef.current({ loading: false, error: null });

        if (!routes || routes.length === 0) {
          onRouteSummaryRef.current(null);
          onRouteStatusRef.current({ loading: false, error: 'Route preview unavailable for this location.' });
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#1d4ed8',
            strokeWeight: 6,
            strokeOpacity: 0.92,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        onRouteSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteSummaryRef.current(null);
        onRouteStatusRef.current({
          loading: false,
          error: 'Live route overlay unavailable right now. Use the button below for Google Maps navigation.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function MapCameraSync({ center }: { center: GeoCoordinates }) {
  const map = useMap();
  const key = `${center.lat.toFixed(4)},${center.lng.toFixed(4)}`;
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!map || lastKeyRef.current === key) return;
    lastKeyRef.current = key;
    map.panTo(center);
  }, [map, key]);

  return null;
}

interface CareMapViewProps {
  providers: HealthcareProvider[];
  selectedProvider: HealthcareProvider | null;
  onSelectProvider: (provider: HealthcareProvider) => void;
  userCoords: GeoCoordinates;
  lang: LanguageCode;
  t: UIStrings;
  hasMapsApiKey: boolean;
}

export function CareMapView({
  providers,
  selectedProvider,
  onSelectProvider,
  userCoords,
  lang,
  t,
  hasMapsApiKey,
}: CareMapViewProps) {
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING'>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeStatus, setRouteStatus] = useState<{ loading: boolean; error: string | null }>({
    loading: false,
    error: null,
  });

  const activeTarget = selectedProvider ?? providers[0] ?? null;

  const googleMapsNavUrl = activeTarget
    ? `https://www.google.com/maps/dir/?api=1&origin=${userCoords.lat},${userCoords.lng}&destination=${activeTarget.coordinates.lat},${activeTarget.coordinates.lng}&travelmode=${travelMode === 'WALKING' ? 'walking' : 'driving'}`
    : '#';

  const getPinColors = (category: HealthcareProvider['category'], isSelected: boolean) => {
    if (isSelected) return { background: '#0f172a', borderColor: '#ffffff', glyphColor: '#ffffff' };
    if (category === 'hospital') return { background: '#dc2626', borderColor: '#991b1b', glyphColor: '#ffffff' };
    if (category === 'blood_bank') return { background: '#be123c', borderColor: '#881337', glyphColor: '#ffffff' };
    if (category === 'diagnostic') return { background: '#1d4ed8', borderColor: '#1e3a8a', glyphColor: '#ffffff' };
    return { background: '#1d4ed8', borderColor: '#1e3a8a', glyphColor: '#ffffff' };
  };

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-extrabold text-slate-900">{t.mapTitle}</h1>
        <p className="text-sm text-slate-600">{t.mapSubtitle}</p>
      </div>

      {/* Interactive Google Map First (Native Android Map Feel) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden min-h-[340px] relative">
        {hasMapsApiKey ? (
          <div className="w-full h-[340px]">
            <GoogleMap
              defaultCenter={userCoords}
              defaultZoom={13}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            >
              <MapCameraSync center={userCoords} />
              {/* User Location Pin */}
              <AdvancedMarker position={userCoords} title="Your Location">
                <Pin background="#0284c7" borderColor="#ffffff" glyphColor="#ffffff" />
              </AdvancedMarker>

              {/* Healthcare Providers Markers */}
              {providers.map((provider) => {
                const isSelected = activeTarget?.id === provider.id;
                const colors = getPinColors(provider.category, isSelected);
                return (
                  <AdvancedMarker
                    key={provider.id}
                    position={provider.coordinates}
                    title={pickText(provider.name, lang)}
                    onClick={() => onSelectProvider(provider)}
                  >
                    <Pin
                      background={colors.background}
                      borderColor={colors.borderColor}
                      glyphColor={colors.glyphColor}
                      scale={isSelected ? 1.25 : 1}
                    />
                  </AdvancedMarker>
                );
              })}

              {activeTarget && (
                <InfoWindow position={activeTarget.coordinates} pixelOffset={[0, -34]}>
                  <div className="p-1 max-w-[210px] text-slate-900">
                    <p className="font-bold text-sm leading-snug">
                      {pickText(activeTarget.name, lang)}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {pickText(activeTarget.specialty, lang)}
                    </p>
                    <p className="text-xs font-mono font-semibold text-blue-800 mt-1">
                      {activeTarget.emergencyPhone || activeTarget.phone}
                    </p>
                  </div>
                </InfoWindow>
              )}

              <RouteLayer
                origin={userCoords}
                destination={activeTarget ? activeTarget.coordinates : null}
                travelMode={travelMode}
                onRouteSummary={setRouteSummary}
                onRouteStatus={setRouteStatus}
              />
            </GoogleMap>
          </div>
        ) : (
          <div className="h-[300px] flex flex-col items-center justify-center p-6 text-center space-y-2.5 bg-slate-50">
            <Navigation className="w-9 h-9 text-blue-700" />
            <p className="text-base font-bold text-slate-900">Google Maps API Key Required for Live Map</p>
            <p className="text-xs text-slate-600">
              You can still launch direct Google Maps turn-by-turn navigation using the button below.
            </p>
          </div>
        )}
      </div>

      {/* Active Destination Controls */}
      {activeTarget ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 leading-snug">
              {pickText(activeTarget.name, lang)}
            </h2>
            <p className="text-xs font-semibold text-blue-800">
              {pickText(activeTarget.specialty, lang)}
            </p>
            <p className="text-xs text-slate-600">{pickText(activeTarget.address, lang)}</p>
          </div>

          {/* Travel Mode Segmented Control */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setTravelMode('DRIVING')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                travelMode === 'DRIVING'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>{t.drivingMode}</span>
            </button>
            <button
              type="button"
              onClick={() => setTravelMode('WALKING')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                travelMode === 'WALKING'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Footprints className="w-4 h-4" />
              <span>{t.walkingMode}</span>
            </button>
          </div>

          {/* Live Route ETA Readout */}
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5">
            {routeStatus.loading ? (
              <p className="text-sm font-medium text-blue-900">{t.calculatingRoute}</p>
            ) : routeSummary ? (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-blue-800">Live Route Distance</p>
                  <p className="text-lg font-mono font-bold text-slate-900 tabular-nums">
                    {(routeSummary.distanceMeters / 1000).toFixed(1)} km
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-medium text-blue-800">Estimated Time</p>
                  <p className="text-lg font-mono font-bold text-blue-900 tabular-nums">
                    {Math.max(1, Math.round(routeSummary.durationMillis / 60000))} min
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-blue-900 font-medium">
                {routeStatus.error ||
                  (activeTarget.distanceKm !== undefined
                    ? `${activeTarget.distanceKm.toFixed(1)} ${t.kmAway}`
                    : t.selectProviderPrompt)}
              </p>
            )}
          </div>

          {/* Turn-by-Turn External Navigation + Direct Call */}
          <div className="space-y-2">
            <a
              href={googleMapsNavUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Navigation className="w-4 h-4 shrink-0" />
              <span>{t.openGoogleMapsNav}</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
            {(activeTarget.emergencyPhone || activeTarget.phone) ? (
              <a
                href={`tel:${(activeTarget.emergencyPhone || activeTarget.phone).replace(/\s+/g, '')}`}
                className="w-full min-h-[48px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span className="font-mono tabular-nums">
                  {activeTarget.emergencyPhone || activeTarget.phone}
                </span>
              </a>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Nearby List to Switch Destination in 1 Tap */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 text-sm font-bold text-slate-900">
          {providers.length} {t.resultsCount}
        </div>
        <div className="max-h-[280px] overflow-y-auto divide-y divide-slate-100">
          {providers.map((item) => {
            const isSelected = activeTarget?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectProvider(item)}
                className={`w-full text-left px-4 py-3 min-h-[54px] transition-colors cursor-pointer ${
                  isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-slate-900 text-sm leading-snug">
                    {pickText(item.name, lang)}
                  </span>
                  <span className="font-mono text-xs font-semibold text-blue-800 whitespace-nowrap tabular-nums">
                    {item.distanceKm?.toFixed(1)} km
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 truncate">
                  {pickText(item.specialty, lang)}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
