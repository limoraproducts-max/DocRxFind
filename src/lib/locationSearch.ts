import { WEST_BENGAL_DISTRICTS } from '../data/doctorsKhojData';
import type { HealthcareProvider, ProviderCategory } from '../types/healthcare';

export interface LocationSuggestion {
  id: string;
  placeId?: string;
  source?: 'google' | 'photon' | 'pin' | 'coords' | 'ai' | 'local';
  label: string;
  shortLabel: string;
  area?: string;
  town?: string;
  state?: string;
  country?: string;
  coordinates: { lat: number; lng: number };
}

export function dispatchGmpQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function parseDirectCoordsOrMapsLink(raw: string): { lat: number; lng: number } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isValid = (lat: number, lng: number) =>
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  const plain = trimmed.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (plain) {
    const lat = Number(plain[1]);
    const lng = Number(plain[2]);
    if (isValid(lat, lng)) return { lat, lng };
  }

  const patterns = [
    /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/,
    /[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i,
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (isValid(lat, lng)) return { lat, lng };
    }
  }
  return null;
}

export async function resolveGooglePlaceDetails(
  placeId: string,
  sessionToken?: string
): Promise<LocationSuggestion | null> {
  const { signal, cleanup } = combineSignals(undefined, 6500);
  try {
    const params = new URLSearchParams({ placeId });
    if (sessionToken) params.set('sessionToken', sessionToken);
    const res = await fetch(`/api/location/place-details?${params.toString()}`, { signal });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return null;
    const data = (await res.json()) as {
      place?: LocationSuggestion | null;
      quotaExceeded?: boolean;
    };
    if (data.quotaExceeded) {
      dispatchGmpQuotaExceeded();
    }
    if (!res.ok || !data.place) return null;
    return data.place;
  } catch {
    return null;
  } finally {
    cleanup();
  }
}

export async function fetchApproxIpLocation(): Promise<{
  label: string;
  shortLabel: string;
  lat: number;
  lng: number;
} | null> {
  // 1. Try server-side IP lookup using the real client x-forwarded-for IP
  try {
    const { signal, cleanup } = combineSignals(undefined, 4500);
    try {
      const res = await fetch('/api/location/ip-approx', { signal, cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as {
          found?: boolean;
          label?: string;
          shortLabel?: string;
          coordinates?: { lat: number; lng: number };
        };
        if (
          data.found &&
          data.coordinates &&
          Number.isFinite(data.coordinates.lat) &&
          Number.isFinite(data.coordinates.lng)
        ) {
          return {
            label: data.label || data.shortLabel || 'Approximate Area',
            shortLabel: data.shortLabel || data.label || 'Approximate Area',
            lat: data.coordinates.lat,
            lng: data.coordinates.lng,
          };
        }
      }
    } finally {
      cleanup();
    }
  } catch {
    // Fall through to browser CORS IP fallback
  }

  // 2. Direct browser IP lookup fallback (works in static WebViews / local dev)
  try {
    const { signal, cleanup } = combineSignals(undefined, 4500);
    try {
      const res = await fetch('https://ipwho.is/', { signal });
      if (res.ok) {
        const data = (await res.json()) as {
          success?: boolean;
          city?: string;
          region?: string;
          postal?: string;
          country?: string;
          latitude?: number;
          longitude?: number;
        };
        if (data.success && Number.isFinite(data.latitude) && Number.isFinite(data.longitude)) {
          const shortParts = [data.city, data.region].filter(Boolean);
          const fullParts = [data.city, data.region, data.postal, data.country].filter(Boolean);
          return {
            shortLabel: shortParts.join(', ') || data.country || 'Approximate Area',
            label: fullParts.join(', ') || data.country || 'Approximate Area',
            lat: data.latitude!,
            lng: data.longitude!,
          };
        }
      }
    } finally {
      cleanup();
    }
  } catch {
    // Return null cleanly
  }
  return null;
}

interface PhotonFeature {
  properties?: {
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
    postcode?: string;
  };
  geometry?: {
    coordinates?: [number, number];
  };
}

interface PostalPostOffice {
  Name?: string;
  Block?: string;
  District?: string;
  State?: string;
  Pincode?: string;
}

const INDIA_PIN_PREFIX_COORDS: Record<string, { name: string; state: string; lat: number; lng: number }> = {
  '700': { name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  '711': { name: 'Howrah', state: 'West Bengal', lat: 22.5958, lng: 88.2636 },
  '712': { name: 'Hooghly', state: 'West Bengal', lat: 22.8963, lng: 88.2461 },
  '713': { name: 'Bardhaman', state: 'West Bengal', lat: 23.2324, lng: 87.8615 },
  '721': { name: 'Medinipur', state: 'West Bengal', lat: 22.4257, lng: 87.3199 },
  '722': { name: 'Bankura', state: 'West Bengal', lat: 23.2313, lng: 87.0784 },
  '723': { name: 'Purulia', state: 'West Bengal', lat: 23.3322, lng: 86.3616 },
  '731': { name: 'Birbhum', state: 'West Bengal', lat: 23.8402, lng: 87.6186 },
  '732': { name: 'Malda', state: 'West Bengal', lat: 25.0108, lng: 88.1411 },
  '733': { name: 'Islampur / Raiganj', state: 'West Bengal', lat: 26.2651, lng: 88.1897 },
  '734': { name: 'Siliguri / Darjeeling', state: 'West Bengal', lat: 26.7271, lng: 88.3953 },
  '735': { name: 'Jalpaiguri', state: 'West Bengal', lat: 26.5435, lng: 88.7205 },
  '736': { name: 'Cooch Behar', state: 'West Bengal', lat: 26.3452, lng: 89.4482 },
  '741': { name: 'Nadia', state: 'West Bengal', lat: 23.4013, lng: 88.4902 },
  '742': { name: 'Murshidabad', state: 'West Bengal', lat: 24.0984, lng: 88.2684 },
  '743': { name: '24 Parganas', state: 'West Bengal', lat: 22.6845, lng: 88.4412 },
  '110': { name: 'New Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  '400': { name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  '560': { name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  '600': { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  '500': { name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  '751': { name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245 },
  '781': { name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  '800': { name: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
};

const KNOWN_LOCALITIES_INDEX: Array<{
  keywords: string[];
  shortLabel: string;
  label: string;
  lat: number;
  lng: number;
}> = [
  ...WEST_BENGAL_DISTRICTS.map((d) => ({
    keywords: [d.nameEn.toLowerCase(), d.nameBn],
    shortLabel: d.nameEn,
    label: `${d.nameEn}, West Bengal, India`,
    lat: d.lat,
    lng: d.lng,
  })),
  {
    keywords: ['shyampur', '711314', '711315'],
    shortLabel: 'Shyampur, Howrah',
    label: 'Shyampur, Howrah, West Bengal, India',
    lat: 22.3034,
    lng: 88.0564,
  },
  {
    keywords: ['andul', 'mouri', 'argori', '711302'],
    shortLabel: 'Andul - Mouri, Howrah',
    label: 'Andul - Mouri, Howrah, West Bengal 711302, India',
    lat: 22.5812,
    lng: 88.2028,
  },
  {
    keywords: ['islampur', '733202'],
    shortLabel: 'Islampur, Uttar Dinajpur',
    label: 'Islampur, Uttar Dinajpur, West Bengal 733202, India',
    lat: 26.2651,
    lng: 88.1897,
  },
  {
    keywords: ['dhaka', 'bangladesh'],
    shortLabel: 'Dhaka, Bangladesh',
    label: 'Dhaka, Bangladesh',
    lat: 23.8103,
    lng: 90.4125,
  },
  {
    keywords: ['delhi', 'new delhi', '110001'],
    shortLabel: 'New Delhi, India',
    label: 'New Delhi, Delhi, India',
    lat: 28.6139,
    lng: 77.209,
  },
  {
    keywords: ['mumbai', '400001'],
    shortLabel: 'Mumbai, Maharashtra',
    label: 'Mumbai, Maharashtra, India',
    lat: 19.076,
    lng: 72.8777,
  },
  {
    keywords: ['london'],
    shortLabel: 'London, United Kingdom',
    label: 'London, United Kingdom',
    lat: 51.5074,
    lng: -0.1278,
  },
  {
    keywords: ['new york', '10001', 'nyc'],
    shortLabel: 'New York, USA',
    label: 'New York, NY, United States',
    lat: 40.7128,
    lng: -74.006,
  },
];

function combineSignals(parentSignal: AbortSignal | undefined, timeoutMs: number): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener('abort', onParentAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      window.clearTimeout(timer);
      parentSignal?.removeEventListener('abort', onParentAbort);
    },
  };
}

function formatPhotonFeature(f: PhotonFeature, idx: number, fallbackQuery: string): LocationSuggestion | null {
  const coords = f.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const p = f.properties || {};
  const area = p.locality || p.district || p.street || p.name || '';
  const town = p.city || p.county || '';
  const state = p.state || '';
  const country = p.country || '';

  const shortParts = Array.from(
    new Set([p.name || area, town !== p.name ? town : '', state].filter((s) => s && s.trim()))
  );
  const fullParts = Array.from(
    new Set([p.name, p.street, p.locality, p.district, town, state, p.postcode, country].filter((s) => s && s.trim()))
  );

  const shortLabel = shortParts.slice(0, 3).join(', ') || fallbackQuery;
  const label = fullParts.join(', ') || shortLabel;

  return {
    id: `photon-${p.osm_id ?? idx}-${lat.toFixed(4)}`,
    label,
    shortLabel,
    area: area || undefined,
    town: town || undefined,
    state: state || undefined,
    country: country || undefined,
    coordinates: { lat, lng },
  };
}

async function fetchPhotonDirect(
  query: string,
  limit = 7,
  parentSignal?: AbortSignal
): Promise<LocationSuggestion[]> {
  const { signal, cleanup } = combineSignals(parentSignal, 4800);
  try {
    const url = new URL('https://photon.komoot.io/api/');
    url.searchParams.set('q', query);
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('lang', 'en');
    const res = await fetch(url.toString(), { signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const features = Array.isArray(data.features) ? data.features : [];
    return features
      .map((f, idx) => formatPhotonFeature(f, idx, query))
      .filter((item): item is LocationSuggestion => item !== null);
  } catch {
    return [];
  } finally {
    cleanup();
  }
}

async function fetchIndiaPostDirect(
  pin: string,
  parentSignal?: AbortSignal
): Promise<PostalPostOffice[]> {
  const { signal, cleanup } = combineSignals(parentSignal, 4800);
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal });
    if (!res.ok) return [];
    const json = (await res.json()) as Array<{
      Status?: string;
      PostOffice?: PostalPostOffice[];
    }>;
    const offices = json?.[0]?.PostOffice;
    return Array.isArray(offices) ? offices : [];
  } catch {
    return [];
  } finally {
    cleanup();
  }
}

async function fetchServerSearch(
  query: string,
  options?: {
    signal?: AbortSignal;
    lat?: number;
    lng?: number;
    sessionToken?: string;
  }
): Promise<LocationSuggestion[]> {
  const { signal, cleanup } = combineSignals(options?.signal, 7000);
  try {
    const params = new URLSearchParams({ q: query });
    if (typeof options?.lat === 'number' && typeof options?.lng === 'number') {
      params.set('lat', String(options.lat));
      params.set('lng', String(options.lng));
    }
    if (options?.sessionToken) {
      params.set('sessionToken', options.sessionToken);
    }
    const res = await fetch(`/api/location/search?${params.toString()}`, { signal });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return [];
    const data = (await res.json()) as {
      results?: LocationSuggestion[];
      quotaExceeded?: boolean;
    };
    if (data.quotaExceeded) {
      dispatchGmpQuotaExceeded();
    }
    if (!res.ok) return [];
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  } finally {
    cleanup();
  }
}

async function fetchGeminiLocationFallback(
  query: string,
  parentSignal?: AbortSignal
): Promise<LocationSuggestion[]> {
  const { signal, cleanup } = combineSignals(parentSignal, 7500);
  try {
    const res = await fetch('/api/ai/resolve-location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
      signal,
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return [];
    const data = (await res.json()) as { results?: LocationSuggestion[] };
    return Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  } finally {
    cleanup();
  }
}

function getLocalFallbackMatches(
  query: string,
  indiaPostOffices: PostalPostOffice[],
  pin?: string
): LocationSuggestion[] {
  const lower = query.toLowerCase();

  // Check India Post offices paired with PIN prefix coordinates if Photon was unavailable
  if (indiaPostOffices.length > 0 && pin) {
    const prefix = pin.slice(0, 3);
    const base = INDIA_PIN_PREFIX_COORDS[prefix] || {
      name: indiaPostOffices[0].District || 'India',
      state: indiaPostOffices[0].State || 'India',
      lat: 22.5726,
      lng: 88.3639,
    };
    return indiaPostOffices.slice(0, 4).map((po, i) => {
      const name = po.Name || po.Block || pin;
      const district = po.District || base.name;
      const state = po.State || base.state;
      const shortLabel = [name, district, state].filter(Boolean).join(', ');
      return {
        id: `local-pin-${pin}-${i}`,
        label: [name, district, state, 'India', pin].filter(Boolean).join(', '),
        shortLabel,
        area: name,
        town: district,
        state,
        country: 'India',
        coordinates: { lat: base.lat, lng: base.lng },
      };
    });
  }

  // Match known localities index
  const knownMatches = KNOWN_LOCALITIES_INDEX.filter((item) =>
    item.keywords.some((kw) => kw.includes(lower) || lower.includes(kw))
  ).map((item, idx) => ({
    id: `known-${idx}-${item.lat.toFixed(3)}`,
    label: item.label,
    shortLabel: item.shortLabel,
    coordinates: { lat: item.lat, lng: item.lng },
  }));

  if (knownMatches.length > 0) return knownMatches;

  // Match Indian PIN prefix even offline
  if (pin) {
    const prefix = pin.slice(0, 3);
    const region = INDIA_PIN_PREFIX_COORDS[prefix];
    if (region) {
      return [
        {
          id: `pin-prefix-${pin}`,
          label: `PIN ${pin}, ${region.name}, ${region.state}, India`,
          shortLabel: `${pin} · ${region.name}, ${region.state}`,
          town: region.name,
          state: region.state,
          country: 'India',
          coordinates: { lat: region.lat, lng: region.lng },
        },
      ];
    }
  }

  return [];
}

/**
 * Multi-source Indian hyper-local & worldwide location search:
 * 0. Raw "lat, lng" or shared Google Maps link pasted directly
 * 1. Backend /api/location/search (Google Maps Places API (New) Autocomplete first -> basti, para, gali, village, landmark, PIN)
 * 2. Photon Komoot API + India Post PIN fallback
 * 3. Gemini AI /api/ai/resolve-location fallback
 * 4. Local curated/PIN-prefix fallback when resolveOnSubmit=true
 */
export async function searchLocationsMultiSource(
  rawQuery: string,
  options?: {
    signal?: AbortSignal;
    resolveOnSubmit?: boolean;
    lat?: number;
    lng?: number;
    sessionToken?: string;
  }
): Promise<LocationSuggestion[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];
  const signal = options?.signal;

  // Step 0: Direct coordinates or Google Maps shared link
  const parsedCoords = parseDirectCoordsOrMapsLink(q);
  if (parsedCoords) {
    const rev = await reverseGeocodeMultiSource(parsedCoords.lat, parsedCoords.lng);
    const label = rev?.label || `${parsedCoords.lat.toFixed(5)}, ${parsedCoords.lng.toFixed(5)}`;
    const shortLabel = rev?.shortLabel || label;
    return [
      {
        id: `coords-${parsedCoords.lat.toFixed(5)}-${parsedCoords.lng.toFixed(5)}`,
        source: 'coords',
        label,
        shortLabel,
        coordinates: parsedCoords,
      },
    ];
  }

  // Step 1: Google-first backend search (Places API (New) Autocomplete with session token & India bias)
  const serverResults = await fetchServerSearch(q, {
    signal,
    lat: options?.lat,
    lng: options?.lng,
    sessionToken: options?.sessionToken,
  });
  if (signal?.aborted) return [];
  if (serverResults.length > 0) {
    return serverResults;
  }

  // Step 2: Client-side fallback (Photon Komoot + India Post when 6-digit PIN detected)
  const pinMatch = q.match(/\b(\d{6})\b/);
  const pin = pinMatch?.[1];
  const [photonPrimary, indiaPostOffices] = await Promise.all([
    fetchPhotonDirect(q, 7, signal),
    pin ? fetchIndiaPostDirect(pin, signal) : Promise.resolve([]),
  ]);

  if (signal?.aborted) return [];

  let coordinateResults = photonPrimary;

  if (coordinateResults.length === 0 && indiaPostOffices.length > 0) {
    const first = indiaPostOffices[0];
    const searchStr = [first.Name, first.District, first.State, 'India'].filter(Boolean).join(', ');
    coordinateResults = await fetchPhotonDirect(searchStr, 4, signal);
    if (coordinateResults.length === 0 && first.District) {
      coordinateResults = await fetchPhotonDirect(
        `${first.District}, ${first.State || 'India'}`,
        4,
        signal
      );
    }
  }

  if (signal?.aborted) return [];

  if (indiaPostOffices.length > 0 && coordinateResults.length > 0 && pin) {
    const baseCoords = coordinateResults[0].coordinates;
    const pinEntries: LocationSuggestion[] = indiaPostOffices.slice(0, 4).map((po, i) => {
      const name = po.Name || po.Block || pin;
      const district = po.District || '';
      const state = po.State || 'India';
      const shortLabel = [name, district, state].filter(Boolean).join(', ');
      const label = [name, po.Block !== name ? po.Block : '', district, state, 'India', pin]
        .filter(Boolean)
        .join(', ');
      return {
        id: `pin-${pin}-${i}`,
        source: 'pin',
        label,
        shortLabel,
        area: name,
        town: district,
        state,
        country: 'India',
        coordinates: baseCoords,
      };
    });
    return [...pinEntries, ...coordinateResults].slice(0, 8);
  }

  if (coordinateResults.length > 0) {
    return coordinateResults.map((item) => ({ ...item, source: 'photon' as const }));
  }

  // Step 3: Dedicated Gemini AI fallback
  const aiQuery =
    indiaPostOffices.length > 0 && pin
      ? `${q} (${indiaPostOffices[0].Name || ''}, ${indiaPostOffices[0].District || ''}, ${indiaPostOffices[0].State || 'India'})`
      : q;
  const aiResults = await fetchGeminiLocationFallback(aiQuery, signal);
  if (signal?.aborted) return [];
  if (aiResults.length > 0) {
    return aiResults.map((item) => ({ ...item, source: 'ai' as const }));
  }

  // Step 4: Local/PIN-prefix fallback
  const localMatches = getLocalFallbackMatches(q, indiaPostOffices, pin);
  if (localMatches.length > 0) {
    return localMatches.map((item) => ({ ...item, source: 'local' as const }));
  }

  if (options?.resolveOnSubmit) {
    return [
      {
        id: `custom-${Date.now()}`,
        source: 'local',
        label: q,
        shortLabel: q,
        coordinates: { lat: 22.5726, lng: 88.3639 },
      },
    ];
  }

  return [];
}

/**
 * Multi-source reverse geocode for GPS coordinates (Google Geocoding via backend first for exact Indian basti/para/landmark names, then Photon fallback)
 */
export async function reverseGeocodeMultiSource(
  lat: number,
  lng: number
): Promise<{ label: string; shortLabel: string } | null> {
  // 1. Backend /api/location/reverse (Google Geocoding API with ADDRESS_DESCRIPTORS -> crisp basti/para/landmark label)
  try {
    const { signal, cleanup } = combineSignals(undefined, 6500);
    try {
      const res = await fetch(
        `/api/location/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
        { signal }
      );
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = (await res.json()) as {
          label?: string;
          shortLabel?: string;
          quotaExceeded?: boolean;
          source?: string;
        };
        if (data.quotaExceeded) {
          dispatchGmpQuotaExceeded();
        }
        if (res.ok && data.source !== 'coords' && (data.shortLabel || data.label)) {
          return {
            label: data.label || data.shortLabel || '',
            shortLabel: data.shortLabel || data.label || '',
          };
        }
      }
    } finally {
      cleanup();
    }
  } catch {
    // Fall through to Photon direct reverse
  }

  // 2. Direct CORS Photon reverse fallback
  const { signal, cleanup } = combineSignals(undefined, 4500);
  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&lang=en`,
      { signal }
    );
    if (res.ok) {
      const data = (await res.json()) as { features?: PhotonFeature[] };
      const first = data.features?.[0];
      if (first) {
        const mapped = formatPhotonFeature(first, 0, '');
        if (mapped) {
          return { label: mapped.label, shortLabel: mapped.shortLabel };
        }
      }
    }
  } catch {
    // Return null cleanly
  } finally {
    cleanup();
  }

  return null;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) * 10) / 10;
}

/**
 * Direct browser Photon nearby healthcare fallback (works even in static APK WebViews or offline backend)
 */
export async function fetchPhotonNearbyClient(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<HealthcareProvider[]> {
  const radiusDeg = 0.35;
  const bbox = `${(lng - radiusDeg).toFixed(4)},${(lat - radiusDeg).toFixed(4)},${(lng + radiusDeg).toFixed(4)},${(lat + radiusDeg).toFixed(4)}`;

  const queries: Array<{ keyword: string; tag: string; category: ProviderCategory; labelEn: string; labelBn: string }> = [
    { keyword: 'hospital', tag: 'amenity:hospital', category: 'hospital', labelEn: 'Hospital & Emergency Care', labelBn: 'হাসপাতাল ও জরুরি চিকিৎসা' },
    { keyword: 'clinic', tag: 'amenity:clinic', category: 'doctor', labelEn: 'Local Doctor & Clinic', labelBn: 'স্থানীয় ডাক্তার ও ক্লিনিক' },
    { keyword: 'doctor', tag: 'amenity:doctors', category: 'doctor', labelEn: 'Doctor Chamber', labelBn: 'ডাক্তার চেম্বার' },
    { keyword: 'diagnostic', tag: '', category: 'diagnostic', labelEn: 'Diagnostic & Pathology Lab', labelBn: 'ডায়াগনস্টিক ও প্যাথলজি ল্যাব' },
    { keyword: 'blood bank', tag: '', category: 'blood_bank', labelEn: 'Blood Bank & Transfusion Center', labelBn: 'ব্লাড ব্যাংক' },
    { keyword: 'pharmacy', tag: 'amenity:pharmacy', category: 'pharmacy', labelEn: 'Pharmacy & Medical Store', labelBn: 'ফার্মেসি ও ওষুধের দোকান' },
  ];

  const batches = await Promise.all(
    queries.map(async (qItem) => {
      const { signal: combinedSignal, cleanup } = combineSignals(signal, 5000);
      try {
        const url = new URL('https://photon.komoot.io/api/');
        url.searchParams.set('q', qItem.keyword);
        if (qItem.tag) url.searchParams.set('osm_tag', qItem.tag);
        url.searchParams.set('bbox', bbox);
        url.searchParams.set('lat', lat.toFixed(5));
        url.searchParams.set('lon', lng.toFixed(5));
        url.searchParams.set('limit', '8');
        url.searchParams.set('lang', 'en');
        const res = await fetch(url.toString(), { signal: combinedSignal });
        if (!res.ok) return [] as HealthcareProvider[];
        const data = (await res.json()) as { features?: PhotonFeature[] };
        const features = Array.isArray(data.features) ? data.features : [];
        return features
          .map((f, idx): HealthcareProvider | null => {
            const coords = f.geometry?.coordinates;
            if (!Array.isArray(coords) || coords.length < 2) return null;
            const pLng = Number(coords[0]);
            const pLat = Number(coords[1]);
            if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
            const p = f.properties || {};
            const name = (p.name || '').trim();
            if (name.length < 2) return null;
            const dist = haversineKm(lat, lng, pLat, pLng);
            if (dist > 70) return null;
            const address =
              [p.street, p.locality || p.district, p.city || p.county, p.state, p.postcode]
                .filter((s) => s && s.trim())
                .join(', ') || name;
            return {
              id: `cphoton-${qItem.category}-${p.osm_id ?? idx}`,
              category: qItem.category,
              reachTier: dist <= 25 ? 'nearby' : 'regional',
              name: { en: name, bn: name, hi: name },
              specialty: { en: qItem.labelEn, bn: qItem.labelBn, hi: qItem.labelEn },
              qualifications: qItem.labelEn,
              address: { en: address, bn: address, hi: address },
              coordinates: { lat: pLat, lng: pLng },
              distanceKm: dist,
              phone: '',
              whatsapp: '',
              visitingHours: [
                {
                  days: { en: 'Hours', bn: 'সময়সূচী', hi: 'समय' },
                  hours: qItem.category === 'hospital' ? '24 Hours' : 'Verify timings on Maps',
                  is24x7: qItem.category === 'hospital',
                },
              ],
              isOpenNow: true,
              is24x7: qItem.category === 'hospital',
              feeMin: 0,
              feeLabel: { en: 'Fee', bn: 'ফি', hi: 'फीस' },
              rating: 4.3,
              reviewCount: 0,
              verified: false,
              wheelchairAccessible: false,
              languagesSpoken: ['Local', 'English'],
              services: [{ en: qItem.labelEn, bn: qItem.labelBn, hi: qItem.labelEn }],
              isLiveResult: true,
              googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`,
              reviews: [],
            };
          })
          .filter((item): item is HealthcareProvider => item !== null);
      } catch {
        return [] as HealthcareProvider[];
      } finally {
        cleanup();
      }
    })
  );

  const flat = batches.flat().sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  return flat;
}
