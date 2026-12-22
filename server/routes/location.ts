import net from 'node:net';
import { GoogleGenAI } from '@google/genai';
import { Router, type Request } from 'express';
import { inferHospitalOwnership } from '../../src/data/hospitalCostGuide.ts';
import type {
  DepartmentId,
  GeoCoordinates,
  HealthcareProvider,
  LocalizedText,
  ProviderCategory,
} from '../../src/types/healthcare.ts';

const USER_AGENT = 'DocRxFindHealthcareApp/1.0 (+https://docrxfind.app)';
const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const GMP_PLACES_AUTOCOMPLETE_FIELD_MASK =
  'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat,suggestions.placePrediction.types,suggestions.placePrediction.distanceMeters';
const GMP_PLACE_DETAILS_FIELD_MASK =
  'id,displayName,formattedAddress,shortFormattedAddress,location,addressComponents';
const GMP_NEARBY_FIELD_MASK =
  'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.location,places.types,places.primaryType,places.googleMapsUri,places.nationalPhoneNumber,places.regularOpeningHours,places.rating,places.userRatingCount,places.businessStatus';

function getGeminiLocationClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getServerMapsKey(): string {
  return (
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
    ''
  );
}

function gmpHeaders(mapsKey: string, fieldMask?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Goog-Api-Key': mapsKey,
    'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
  };
  if (fieldMask) {
    headers['X-Goog-FieldMask'] = fieldMask;
  }
  return headers;
}

function isGoogleQuotaOrAuthError(httpStatus: number, payload?: unknown): boolean {
  if (httpStatus === 429) return true;
  if (payload && typeof payload === 'object') {
    const obj = payload as {
      status?: string;
      error?: { status?: string; code?: number; message?: string };
      error_message?: string;
    };
    const statusStr = String(obj.status || obj.error?.status || '').toUpperCase();
    const msg = String(obj.error?.message || obj.error_message || '').toLowerCase();
    if (
      statusStr === 'OVER_QUERY_LIMIT' ||
      statusStr === 'RESOURCE_EXHAUSTED' ||
      statusStr === 'OVER_DAILY_LIMIT' ||
      statusStr === 'REQUEST_DENIED'
    ) {
      return true;
    }
    if (
      httpStatus === 403 &&
      (msg.includes('quota') ||
        msg.includes('billing') ||
        msg.includes('limit') ||
        msg.includes('exceeded') ||
        msg.includes('api key'))
    ) {
      return true;
    }
  }
  return httpStatus === 403;
}

function extractClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === 'string'
    ? forwarded.split(',')[0]
    : req.socket?.remoteAddress || '';
  const trimmed = raw.trim();
  return trimmed.startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
}

function isPrivateOrLoopbackIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === '::1' || ip === '127.0.0.1' || ip === '0.0.0.0') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true;
  if (ip.startsWith('172.')) {
    const second = Number(ip.split('.')[1]);
    if (Number.isInteger(second) && second >= 16 && second <= 31) return true;
  }
  return false;
}

function parseSharedCoordsOrMapsUrl(raw: string): GeoCoordinates | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Plain "lat, lng" (e.g. 22.5726, 88.3639)
  const plainMatch = trimmed.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (plainMatch) {
    return parseCoords(plainMatch[1], plainMatch[2]);
  }

  // Google Maps shared URL patterns
  const patterns = [
    /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/,
    /[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+)(?:%2C|,)\s*(-?\d{1,3}\.\d+)/i,
    /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) {
      const coords = parseCoords(m[1], m[2]);
      if (coords) return coords;
    }
  }
  return null;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 6000
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function parseCoords(latRaw: unknown, lngRaw: unknown): GeoCoordinates | null {
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

function textAll(val: string): LocalizedText {
  return { en: val, bn: val, hi: val };
}

// Short in-memory TTL cache to avoid redundant external lookups (never cached across restarts)
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}
interface ReverseLocationResult {
  label: string;
  shortLabel: string;
  area?: string;
  town?: string;
  state?: string;
  country?: string;
}
interface LocationSearchItem {
  id: string;
  placeId?: string;
  source?: 'google' | 'photon' | 'pin' | 'coords' | 'ai' | 'local';
  label: string;
  shortLabel: string;
  area?: string;
  town?: string;
  state?: string;
  country?: string;
  coordinates: GeoCoordinates;
}
const reverseCache = new Map<string, CacheEntry<ReverseLocationResult>>();
const searchCache = new Map<string, CacheEntry<LocationSearchItem[]>>();
const placeDetailsCache = new Map<string, CacheEntry<LocationSearchItem>>();
const nearbyCache = new Map<string, CacheEntry<HealthcareProvider[]>>();

function getCached<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs: number): void {
  if (cache.size > 150) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

const DEPARTMENT_SEARCH_TERMS: Record<DepartmentId, { query: string; label: LocalizedText }> = {
  general_medicine: {
    query: 'general physician clinic',
    label: { en: 'General Physician & Clinic', bn: 'জেনারেল ফিজিশিয়ান ও ক্লিনিক', hi: 'जनरल फिजिशियन एवं क्लिनिक' },
  },
  cardiology: {
    query: 'cardiology heart hospital',
    label: { en: 'Cardiology & Heart Care', bn: 'হৃদরোগ ও কার্ডিওলজি', hi: 'हृदय रोग एवं कार्डियोलॉजी' },
  },
  oncology: {
    query: 'cancer oncology hospital',
    label: { en: 'Oncology & Cancer Care', bn: 'ক্যান্সার ও অনকোলজি', hi: 'कैंसर एवं ऑन्कोलॉजी' },
  },
  dental: {
    query: 'dental clinic dentist',
    label: { en: 'Dental Clinic & Dentist', bn: 'দন্ত চিকিৎসক ও ডেন্টাল ক্লিনিক', hi: 'दंत चिकित्सक एवं डेंटल क्लिनिक' },
  },
  neurology: {
    query: 'neurology brain hospital',
    label: { en: 'Neurology & Brain Care', bn: 'নিউরোলজি ও স্নায়ু চিকিৎসা', hi: 'न्यूरोलॉजी एवं मस्तिष्क चिकित्सा' },
  },
  orthopedics: {
    query: 'orthopedic bone hospital',
    label: { en: 'Orthopedics & Bone Care', bn: 'অর্থোপেডিক ও হাড়ের চিকিৎসা', hi: 'ऑर्थोपेडिक एवं हड्डी रोग' },
  },
  pediatrics: {
    query: 'pediatric children clinic hospital',
    label: { en: 'Pediatrics & Child Care', bn: 'শিশুরোগ বিশেষজ্ঞ', hi: 'बाल रोग विशेषज्ञ' },
  },
  gynecology: {
    query: 'maternity gynecology hospital',
    label: { en: 'Gynecology & Maternity', bn: 'স্ত্রীরোগ ও প্রসূতি চিকিৎসা', hi: 'स्त्री एवं प्रसूति रोग' },
  },
  ophthalmology: {
    query: 'eye hospital ophthalmology',
    label: { en: 'Eye Hospital & Ophthalmology', bn: 'চক্ষু হাসপাতাল ও চোখের চিকিৎসা', hi: 'नेत्र अस्पताल एवं चक्षु चिकित्सा' },
  },
  ent: {
    query: 'ENT clinic ear nose throat',
    label: { en: 'ENT Specialist Clinic', bn: 'নাক-কান-গলা বিশেষজ্ঞ', hi: 'नाक-कान-गला विशेषज्ञ' },
  },
  dermatology: {
    query: 'skin dermatology clinic',
    label: { en: 'Skin & Dermatology Clinic', bn: 'চর্মরোগ বিশেষজ্ঞ', hi: 'त्वचा रोग विशेषज्ञ' },
  },
  gastroenterology: {
    query: 'gastroenterology liver clinic hospital',
    label: { en: 'Gastro & Liver Care', bn: 'গ্যাস্ট্রো ও লিভার চিকিৎসা', hi: 'गैस्ट्रो एवं लिवर चिकित्सा' },
  },
  pulmonology: {
    query: 'chest pulmonology asthma clinic',
    label: { en: 'Chest & Lung Care', bn: 'বক্ষব্যাধি ও ফুসফুস চিকিৎসা', hi: 'छाती एवं फेफड़े की चिकित्सा' },
  },
  nephrology: {
    query: 'kidney dialysis nephrology hospital',
    label: { en: 'Kidney & Dialysis Care', bn: 'কিডনি ও নেফ্রোলজি', hi: 'किडनी एवं नेफ्रोलॉजी' },
  },
  endocrinology: {
    query: 'diabetes thyroid clinic',
    label: { en: 'Diabetes & Thyroid Care', bn: 'ডায়াবেটিস ও থাইরয়েড', hi: 'मधुमेह एवं थायराइड' },
  },
  psychiatry: {
    query: 'mental health psychiatry clinic',
    label: { en: 'Mental Health & Psychiatry', bn: 'মানসিক স্বাস্থ্য বিশেষজ্ঞ', hi: 'मानसिक स्वास्थ्य विशेषज्ञ' },
  },
  urology: {
    query: 'urology hospital clinic',
    label: { en: 'Urology Care', bn: 'ইউরোলজি বিশেষজ্ঞ', hi: 'यूरोलॉजी विशेषज्ञ' },
  },
  general_surgery: {
    query: 'surgical hospital nursing home',
    label: { en: 'Surgery & Nursing Home', bn: 'সার্জারি ও নার্সিং হোম', hi: 'सर्जरी एवं नर्सिंग होम' },
  },
};

function inferDepartmentFromText(text: string): DepartmentId {
  const lower = text.toLowerCase();
  if (lower.includes('dental') || lower.includes('dentist') || lower.includes('tooth')) return 'dental';
  if (lower.includes('eye') || lower.includes('ophthal') || lower.includes('vision') || lower.includes('netra'))
    return 'ophthalmology';
  if (lower.includes('heart') || lower.includes('cardio')) return 'cardiology';
  if (lower.includes('cancer') || lower.includes('onco') || lower.includes('tumor')) return 'oncology';
  if (lower.includes('ortho') || lower.includes('bone') || lower.includes('spine') || lower.includes('joint'))
    return 'orthopedics';
  if (lower.includes('neuro') || lower.includes('brain')) return 'neurology';
  if (lower.includes('child') || lower.includes('pediatric') || lower.includes('paediatric') || lower.includes('shishu'))
    return 'pediatrics';
  if (lower.includes('maternity') || lower.includes('gyne') || lower.includes('gynae') || lower.includes('women'))
    return 'gynecology';
  if (lower.includes('skin') || lower.includes('derma')) return 'dermatology';
  if (lower.includes('ent') || lower.includes('ear nose')) return 'ent';
  if (lower.includes('gastro') || lower.includes('liver')) return 'gastroenterology';
  if (lower.includes('chest') || lower.includes('pulmo') || lower.includes('lung')) return 'pulmonology';
  if (lower.includes('kidney') || lower.includes('nephro') || lower.includes('dialysis')) return 'nephrology';
  if (lower.includes('diabet') || lower.includes('thyroid') || lower.includes('endocrin')) return 'endocrinology';
  if (lower.includes('psych') || lower.includes('mental')) return 'psychiatry';
  if (lower.includes('urolog')) return 'urology';
  if (lower.includes('surg')) return 'general_surgery';
  return 'general_medicine';
}

function inferHospitalDepartmentsFromText(text: string): DepartmentId[] {
  const lower = text.toLowerCase();
  const specific: DepartmentId[] = [];
  if (lower.includes('cancer') || lower.includes('onco')) specific.push('oncology');
  if (lower.includes('heart') || lower.includes('cardio')) specific.push('cardiology');
  if (lower.includes('eye') || lower.includes('ophthal') || lower.includes('netra')) specific.push('ophthalmology');
  if (lower.includes('dental')) specific.push('dental');
  if (lower.includes('maternity') || lower.includes('matri') || lower.includes('gyne') || lower.includes('women')) {
    specific.push('gynecology', 'pediatrics');
  }
  if (lower.includes('child') || lower.includes('shishu') || lower.includes('pediatric')) specific.push('pediatrics');
  if (lower.includes('ortho') || lower.includes('bone') || lower.includes('trauma')) specific.push('orthopedics');
  if (lower.includes('neuro') || lower.includes('brain')) specific.push('neurology');
  if (lower.includes('kidney') || lower.includes('dialysis') || lower.includes('nephro')) specific.push('nephrology');
  if (lower.includes('chest') || lower.includes('tb') || lower.includes('pulmo')) specific.push('pulmonology');
  if (lower.includes('mental') || lower.includes('psych')) specific.push('psychiatry');
  if (lower.includes('ent')) specific.push('ent');
  if (lower.includes('skin') || lower.includes('derma')) specific.push('dermatology');
  if (lower.includes('gastro') || lower.includes('liver')) specific.push('gastroenterology');
  if (lower.includes('urolog')) specific.push('urology');

  // Multi-specialty, District, Rural, Sadar, Medical College, Nursing Homes cover core general departments
  if (specific.length > 0) {
    return Array.from(new Set([...specific, 'general_medicine']));
  }
  return [
    'general_medicine',
    'general_surgery',
    'gynecology',
    'pediatrics',
    'orthopedics',
    'cardiology',
    'pulmonology',
    'gastroenterology',
    'endocrinology',
    'ent',
    'ophthalmology',
    'dermatology',
    'dental',
    'neurology',
    'nephrology',
    'urology',
    'psychiatry',
  ];
}

interface NominatimItem {
  place_id?: number;
  lat?: string;
  lon?: string;
  name?: string;
  display_name?: string;
  category?: string;
  type?: string;
  address?: Record<string, string | undefined>;
  extratags?: Record<string, string | undefined>;
}

function extractStructuredAddress(address?: Record<string, string | undefined>) {
  if (!address) {
    return { area: '', town: '', state: '', country: '' };
  }
  const area =
    address.neighbourhood ||
    address.hamlet ||
    address.village ||
    address.suburb ||
    address.locality ||
    address.quarter ||
    address.road ||
    '';
  const town =
    address.town ||
    address.city ||
    address.municipality ||
    address.city_district ||
    address.county ||
    address.state_district ||
    '';
  const state = address.state || address.region || '';
  const country = address.country || '';
  return { area, town, state, country };
}

function buildShortLocationLabel(address?: Record<string, string | undefined>, fallback?: string): string {
  if (!address) return fallback || 'Selected Location';
  const { area, town, state, country } = extractStructuredAddress(address);
  const parts = [area, town, state, country].filter((p) => p && p.trim().length > 0);
  const unique = Array.from(new Set(parts));
  return unique.length > 0 ? unique.slice(0, 3).join(', ') : fallback || 'Selected Location';
}

async function fetchNominatimNearby(
  origin: GeoCoordinates,
  query: string,
  category: ProviderCategory,
  radiusDeg: number,
  forcedDepartment?: DepartmentId
): Promise<HealthcareProvider[]> {
  const minLon = origin.lng - radiusDeg;
  const maxLon = origin.lng + radiusDeg;
  const minLat = origin.lat - radiusDeg;
  const maxLat = origin.lat + radiusDeg;

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('viewbox', `${minLon.toFixed(5)},${maxLat.toFixed(5)},${maxLon.toFixed(5)},${minLat.toFixed(5)}`);
  url.searchParams.set('bounded', '1');
  url.searchParams.set('limit', '12');
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('extratags', '1');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'en',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const items = (await res.json()) as NominatimItem[];
    if (!Array.isArray(items)) return [];

    const results: HealthcareProvider[] = [];
    for (const item of items) {
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const rawName = (item.name || item.display_name?.split(',')[0] || '').trim();
      if (rawName.length < 2) continue;

      const displayAddress = (item.display_name || rawName).trim();
      const distanceKm = haversineDistanceKm(origin.lat, origin.lng, lat, lng);
      if (distanceKm > 80) continue;

      const phone =
        item.extratags?.['contact:phone'] ||
        item.extratags?.phone ||
        item.extratags?.['phone:IN'] ||
        '';
      const openingHours = item.extratags?.opening_hours || '';
      const is24x7 =
        category === 'hospital' ||
        category === 'blood_bank' ||
        openingHours.includes('24/7');

      const locality = buildShortLocationLabel(item.address, '');
      const inferredDept =
        category === 'doctor'
          ? forcedDepartment || inferDepartmentFromText(`${rawName} ${displayAddress}`)
          : undefined;

      const specialtyMap: Record<ProviderCategory, LocalizedText> = {
        hospital: {
          en: 'Nearby Hospital & Emergency Care',
          bn: 'কাছাকাছি হাসপাতাল ও জরুরি চিকিৎসা',
          hi: 'नजदीकी अस्पताल एवं आपातकालीन सेवा',
        },
        doctor:
          inferredDept && DEPARTMENT_SEARCH_TERMS[inferredDept]
            ? DEPARTMENT_SEARCH_TERMS[inferredDept].label
            : {
                en: 'Local Doctor & Medical Clinic',
                bn: 'স্থানীয় ডাক্তার ও ক্লিনিক',
                hi: 'स्थानीय डॉक्टर एवं क्लिनिक',
              },
        diagnostic: {
          en: 'Diagnostic & Pathology Center',
          bn: 'ডায়াগনস্টিক ও প্যাথলজি সেন্টার',
          hi: 'डायग्नोस्टिक एवं पैथोलॉजी सेंटर',
        },
        pharmacy: {
          en: 'Pharmacy & Medical Store',
          bn: 'ফার্মেসি ও ওষুধের দোকান',
          hi: 'फार्मेसी एवं मेडिकल स्टोर',
        },
        blood_bank: {
          en: 'Nearby Blood Bank & Transfusion Center',
          bn: 'কাছাকাছি ব্লাড ব্যাংক',
          hi: 'नजदीकी ब्लड बैंक',
        },
      };

      const reachTier = distanceKm <= 25 ? 'nearby' : distanceKm <= 150 ? 'regional' : 'national_top';
      const hospitalType =
        category === 'hospital' ? inferHospitalOwnership(rawName, displayAddress) : undefined;
      const hospitalSupportedDepts: DepartmentId[] | undefined =
        category === 'hospital'
          ? forcedDepartment
            ? [forcedDepartment, 'general_medicine']
            : inferHospitalDepartmentsFromText(`${rawName} ${displayAddress}`)
          : undefined;

      results.push({
        id: `osm-${category}-${item.place_id ?? `${lat.toFixed(4)}-${lng.toFixed(4)}`}`,
        category,
        departmentId: inferredDept,
        supportedDepartments: hospitalSupportedDepts,
        hospitalType,
        bedAvailability:
          category === 'hospital'
            ? {
                generalAvailable: 0,
                generalTotal: 0,
                icuAvailable: 0,
                icuTotal: 0,
                emergencyAvailable: 0,
                emergencyTotal: 0,
                status: 'call_to_confirm',
                lastUpdated: 'Confirm live beds by phone',
              }
            : undefined,
        govtSchemes:
          hospitalType === 'government'
            ? ['Free Govt OPD / Swasthya Sathi / Ayushman Bharat']
            : undefined,
        reachTier,
        cityLabel: locality ? textAll(locality) : undefined,
        name: textAll(rawName),
        specialty:
          category === 'hospital' && hospitalType === 'government'
            ? {
                en: 'Government Hospital (Sarkari) · 24/7 Care',
                bn: 'সরকারি হাসপাতাল · ২৪/৭ চিকিৎসা',
                hi: 'सरकारी अस्पताल · 24/7 सेवा',
              }
            : specialtyMap[category],
        qualifications:
          category === 'hospital'
            ? hospitalType === 'government'
              ? 'Government / Public Hospital · Call desk for live bed availability'
              : 'Private Hospital / Nursing Home · Call desk for live bed availability'
            : category === 'blood_bank'
            ? 'Call blood desk to confirm live group availability'
            : category === 'diagnostic'
            ? 'Pathology & Lab Services'
            : category === 'pharmacy'
            ? 'Medicines & Pharmacy Store'
            : 'Local Clinic / Chamber',
        facilityName: locality ? textAll(locality) : undefined,
        address: textAll(displayAddress),
        coordinates: { lat, lng },
        distanceKm,
        phone,
        whatsapp: phone,
        emergencyPhone: category === 'hospital' || category === 'blood_bank' ? phone || undefined : undefined,
        visitingHours: [
          {
            days: { en: 'Hours', bn: 'সময়সূচী', hi: 'समय' },
            hours: openingHours || (is24x7 ? '24 Hours (Call to confirm)' : 'Call clinic to confirm timings'),
            is24x7,
          },
        ],
        isOpenNow: true,
        is24x7,
        feeMin: 0,
        feeLabel: {
          en: 'Fee / Charges',
          bn: 'ফি / চার্জ',
          hi: 'फीस / शुल्क',
        },
        rating: 4.3,
        reviewCount: 0,
        verified: false,
        wheelchairAccessible: item.extratags?.wheelchair === 'yes',
        languagesSpoken: ['Local', 'Hindi', 'English'],
        services: [specialtyMap[category]],
        isLiveResult: true,
        googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rawName}, ${displayAddress}`)}`,
        reviews: [],
      });
    }

    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

interface PhotonFeature {
  properties?: {
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    type?: string;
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
    coordinates?: [number, number]; // [lng, lat]
  };
}

function formatPhotonSuggestion(feature: PhotonFeature, idx: number, fallbackQuery: string) {
  const coords = feature.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const p = feature.properties || {};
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

async function searchPhotonLocations(query: string, limit = 7) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const url = new URL('https://photon.komoot.io/api/');
    url.searchParams.set('q', query);
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('lang', 'en');
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const features = Array.isArray(data.features) ? data.features : [];
    return features
      .map((f, idx) => formatPhotonSuggestion(f, idx, query))
      .filter((item): item is NonNullable<typeof item> => item !== null);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function reversePhotonLocation(lat: number, lng: number): Promise<ReverseLocationResult | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&lang=en`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const first = data.features?.[0];
    if (!first) return null;
    const mapped = formatPhotonSuggestion(first, 0, '');
    if (!mapped) return null;
    return {
      label: mapped.label,
      shortLabel: mapped.shortLabel,
      area: mapped.area,
      town: mapped.town,
      state: mapped.state,
      country: mapped.country,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchPhotonNearby(
  origin: GeoCoordinates,
  keyword: string,
  osmTag: string,
  category: ProviderCategory,
  radiusDeg: number,
  forcedDepartment?: DepartmentId
): Promise<HealthcareProvider[]> {
  const minLon = origin.lng - radiusDeg;
  const maxLon = origin.lng + radiusDeg;
  const minLat = origin.lat - radiusDeg;
  const maxLat = origin.lat + radiusDeg;

  const url = new URL('https://photon.komoot.io/api/');
  url.searchParams.set('q', keyword);
  if (osmTag) {
    url.searchParams.set('osm_tag', osmTag);
  }
  url.searchParams.set('bbox', `${minLon.toFixed(5)},${minLat.toFixed(5)},${maxLon.toFixed(5)},${maxLat.toFixed(5)}`);
  url.searchParams.set('lat', origin.lat.toFixed(5));
  url.searchParams.set('lon', origin.lng.toFixed(5));
  url.searchParams.set('limit', '10');
  url.searchParams.set('lang', 'en');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url.toString(), { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { features?: PhotonFeature[] };
    const features = Array.isArray(data.features) ? data.features : [];
    const results: HealthcareProvider[] = [];

    for (const f of features) {
      const coords = f.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const p = f.properties || {};
      const rawName = (p.name || '').trim();
      if (rawName.length < 2) continue;

      const distanceKm = haversineDistanceKm(origin.lat, origin.lng, lat, lng);
      if (distanceKm > 75) continue;

      const locality = [p.locality || p.district, p.city || p.county, p.state]
        .filter((s) => s && s.trim())
        .slice(0, 3)
        .join(', ');
      const displayAddress =
        [p.street, p.locality || p.district, p.city || p.county, p.state, p.postcode, p.country]
          .filter((s) => s && s.trim())
          .join(', ') || locality || rawName;

      const is24x7 = category === 'hospital' || category === 'blood_bank';
      const inferredDept =
        category === 'doctor'
          ? forcedDepartment || inferDepartmentFromText(`${rawName} ${displayAddress}`)
          : undefined;

      const specialtyMap: Record<ProviderCategory, LocalizedText> = {
        hospital: {
          en: 'Nearby Hospital & Emergency Care',
          bn: 'কাছাকাছি হাসপাতাল ও জরুরি চিকিৎসা',
          hi: 'नजदीकी अस्पताल एवं आपातकालीन सेवा',
        },
        doctor:
          inferredDept && DEPARTMENT_SEARCH_TERMS[inferredDept]
            ? DEPARTMENT_SEARCH_TERMS[inferredDept].label
            : {
                en: 'Local Doctor & Medical Clinic',
                bn: 'স্থানীয় ডাক্তার ও ক্লিনিক',
                hi: 'स्थानीय डॉक्टर एवं क्लिनिक',
              },
        diagnostic: {
          en: 'Diagnostic & Pathology Center',
          bn: 'ডায়াগনস্টিক ও প্যাথলজি সেন্টার',
          hi: 'डायग्नोस्टिक एवं पैथोलॉजी सेंटर',
        },
        pharmacy: {
          en: 'Pharmacy & Medical Store',
          bn: 'ফার্মেসি ও ওষুধের দোকান',
          hi: 'फार्मेसी एवं मेडिकल स्टोर',
        },
        blood_bank: {
          en: 'Nearby Blood Bank & Transfusion Center',
          bn: 'কাছাকাছি ব্লাড ব্যাংক',
          hi: 'नजदीकी ब्लड बैंक',
        },
      };

      const hospitalType =
        category === 'hospital' ? inferHospitalOwnership(rawName, displayAddress) : undefined;
      const hospitalSupportedDepts: DepartmentId[] | undefined =
        category === 'hospital'
          ? forcedDepartment
            ? [forcedDepartment, 'general_medicine']
            : inferHospitalDepartmentsFromText(`${rawName} ${displayAddress}`)
          : undefined;

      results.push({
        id: `photon-${category}-${p.osm_id ?? `${lat.toFixed(4)}-${lng.toFixed(4)}`}`,
        category,
        departmentId: inferredDept,
        supportedDepartments: hospitalSupportedDepts,
        hospitalType,
        bedAvailability:
          category === 'hospital'
            ? {
                generalAvailable: 0,
                generalTotal: 0,
                icuAvailable: 0,
                icuTotal: 0,
                emergencyAvailable: 0,
                emergencyTotal: 0,
                status: 'call_to_confirm',
                lastUpdated: 'Confirm live beds by phone',
              }
            : undefined,
        govtSchemes:
          hospitalType === 'government'
            ? ['Free Govt OPD / Swasthya Sathi / Ayushman Bharat']
            : undefined,
        reachTier: distanceKm <= 25 ? 'nearby' : distanceKm <= 150 ? 'regional' : 'national_top',
        cityLabel: locality ? textAll(locality) : undefined,
        name: textAll(rawName),
        specialty:
          category === 'hospital' && hospitalType === 'government'
            ? {
                en: 'Government Hospital (Sarkari) · 24/7 Care',
                bn: 'সরকারি হাসপাতাল · ২৪/৭ চিকিৎসা',
                hi: 'सरकारी अस्पताल · 24/7 सेवा',
              }
            : specialtyMap[category],
        qualifications:
          category === 'hospital'
            ? hospitalType === 'government'
              ? 'Government / Public Hospital · Call desk for live bed availability'
              : 'Private Hospital / Nursing Home · Call desk for live bed availability'
            : category === 'blood_bank'
            ? 'Call blood desk to confirm live group availability'
            : category === 'diagnostic'
            ? 'Pathology & Lab Services'
            : category === 'pharmacy'
            ? 'Medicines & Pharmacy Store'
            : 'Local Clinic / Chamber',
        facilityName: locality ? textAll(locality) : undefined,
        address: textAll(displayAddress),
        coordinates: { lat, lng },
        distanceKm,
        phone: '',
        whatsapp: '',
        emergencyPhone: undefined,
        visitingHours: [
          {
            days: { en: 'Hours', bn: 'সময়সূচী', hi: 'समय' },
            hours: is24x7 ? '24 Hours (Call to confirm)' : 'Call clinic to confirm timings',
            is24x7,
          },
        ],
        isOpenNow: true,
        is24x7,
        feeMin: 0,
        feeLabel: { en: 'Fee / Charges', bn: 'ফি / চার্জ', hi: 'फीस / शुल्क' },
        rating: 4.3,
        reviewCount: 0,
        verified: false,
        wheelchairAccessible: false,
        languagesSpoken: ['Local', 'Hindi', 'English'],
        services: [specialtyMap[category]],
        isLiveResult: true,
        googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${rawName}, ${displayAddress}`)}`,
        reviews: [],
      });
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

interface GoogleAddressComponent {
  long_name?: string;
  short_name?: string;
  longText?: string;
  shortText?: string;
  types?: string[];
}

interface GooglePlaceItem {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  types?: string[];
  primaryType?: string;
  googleMapsUri?: string;
  nationalPhoneNumber?: string;
  regularOpeningHours?: {
    openNow?: boolean;
    weekdayDescriptions?: string[];
  };
  rating?: number;
  userRatingCount?: number;
  businessStatus?: string;
  addressComponents?: GoogleAddressComponent[];
}

function pickAddressComponent(
  components: GoogleAddressComponent[] | undefined,
  types: string[]
): string {
  if (!Array.isArray(components)) return '';
  for (const t of types) {
    const match = components.find((c) => Array.isArray(c.types) && c.types.includes(t));
    if (match) {
      const val = (match.longText || match.long_name || '').trim();
      if (val) return val;
    }
  }
  return '';
}

function buildGoogleReverseLabel(data: {
  results?: Array<{
    formatted_address?: string;
    address_components?: GoogleAddressComponent[];
  }>;
  address_descriptor?: {
    landmarks?: Array<{
      display_name?: { text?: string };
      spatial_relationship?: string;
    }>;
    areas?: Array<{
      display_name?: { text?: string };
      containment?: string;
    }>;
  };
}): ReverseLocationResult | null {
  const top = data.results?.[0];
  if (!top) return null;
  const comps = top.address_components || [];

  const sub2 = pickAddressComponent(comps, ['sublocality_level_3', 'sublocality_level_2', 'neighborhood', 'premise']);
  const sub1 = pickAddressComponent(comps, ['sublocality_level_1', 'sublocality']);
  const route = pickAddressComponent(comps, ['route']);
  const town = pickAddressComponent(comps, ['locality', 'administrative_area_level_3', 'administrative_area_level_2']);
  const state = pickAddressComponent(comps, ['administrative_area_level_1']);
  const country = pickAddressComponent(comps, ['country']);

  const landmark = data.address_descriptor?.landmarks?.[0]?.display_name?.text?.trim() || '';
  const areaDescriptor = data.address_descriptor?.areas?.[0]?.display_name?.text?.trim() || '';

  const area = sub2 || sub1 || areaDescriptor || route || '';
  const shortParts: string[] = [];
  if (area) shortParts.push(area);
  else if (landmark) shortParts.push(`Near ${landmark}`);
  if (town && town.toLowerCase() !== area.toLowerCase()) shortParts.push(town);
  if (shortParts.length === 0 && state) shortParts.push(state);

  const shortLabel =
    shortParts.slice(0, 2).join(', ') ||
    (top.formatted_address ? top.formatted_address.split(',').slice(0, 3).join(', ').trim() : '');

  if (!shortLabel && !top.formatted_address) return null;

  const fullLabel = top.formatted_address || [landmark ? `Near ${landmark}` : '', area, town, state, country].filter(Boolean).join(', ');
  return {
    label: fullLabel,
    shortLabel: shortLabel || fullLabel,
    area: area || undefined,
    town: town || undefined,
    state: state || undefined,
    country: country || undefined,
  };
}

async function resolveReverseGeocodeInternal(
  coords: GeoCoordinates
): Promise<{ result: ReverseLocationResult | null; source: string; quotaExceeded: boolean }> {
  const cacheKey = `${coords.lat.toFixed(4)},${coords.lng.toFixed(4)}`;
  const cached = getCached(reverseCache, cacheKey);
  if (cached) {
    return { result: cached, source: 'cache', quotaExceeded: false };
  }

  let quotaExceeded = false;
  const mapsKey = getServerMapsKey();
  if (mapsKey) {
    try {
      const geoUrl =
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${coords.lat},${coords.lng}` +
        `&region=in&language=en&extra_computations=ADDRESS_DESCRIPTORS&key=${encodeURIComponent(mapsKey)}`;
      const gRes = await fetchWithTimeout(geoUrl, {
        headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
      }, 6000);
      const gData = (await gRes.json().catch(() => ({}))) as {
        status?: string;
        error_message?: string;
        results?: Array<{
          formatted_address?: string;
          address_components?: GoogleAddressComponent[];
        }>;
        address_descriptor?: {
          landmarks?: Array<{ display_name?: { text?: string }; spatial_relationship?: string }>;
          areas?: Array<{ display_name?: { text?: string }; containment?: string }>;
        };
      };
      if (isGoogleQuotaOrAuthError(gRes.status, gData)) {
        quotaExceeded = true;
      } else if (gRes.ok && gData.status === 'OK') {
        const built = buildGoogleReverseLabel(gData);
        if (built) {
          setCached(reverseCache, cacheKey, built, 10 * 60 * 1000);
          return { result: built, source: 'google', quotaExceeded: false };
        }
      }
    } catch {
      // Fall through to Photon without retrying Google
    }
  }

  const photonResult = await reversePhotonLocation(coords.lat, coords.lng);
  if (photonResult) {
    setCached(reverseCache, cacheKey, photonResult, 10 * 60 * 1000);
    return { result: photonResult, source: 'photon', quotaExceeded };
  }

  const nomController = new AbortController();
  const nomTimeout = setTimeout(() => nomController.abort(), 5000);
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.lat}&lon=${coords.lng}&zoom=18&addressdetails=1`;
    const nRes = await fetch(nomUrl, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
      signal: nomController.signal,
    });
    if (nRes.ok) {
      const nData = (await nRes.json()) as NominatimItem;
      const structured = extractStructuredAddress(nData.address);
      const shortLabel = buildShortLocationLabel(nData.address, nData.display_name);
      const label = nData.display_name || shortLabel;
      const result: ReverseLocationResult = { label, shortLabel, ...structured };
      setCached(reverseCache, cacheKey, result, 10 * 60 * 1000);
      return { result, source: 'nominatim', quotaExceeded };
    }
  } catch {
    // Fallback to formatted coordinate label
  } finally {
    clearTimeout(nomTimeout);
  }

  return { result: null, source: 'coords', quotaExceeded };
}

function mapGooglePlaceToProvider(
  p: GooglePlaceItem,
  origin: GeoCoordinates,
  forcedCategory: ProviderCategory,
  forcedDepartment?: DepartmentId
): HealthcareProvider | null {
  const lat = p.location?.latitude;
  const lng = p.location?.longitude;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  const rawName = (p.displayName?.text || '').trim();
  if (rawName.length < 2) return null;

  const displayAddress = (p.formattedAddress || p.shortFormattedAddress || rawName).trim();
  const shortAddr = (p.shortFormattedAddress || displayAddress.split(',').slice(0, 3).join(',').trim()).trim();
  const distanceKm = haversineDistanceKm(origin.lat, origin.lng, lat, lng);
  const phone = (p.nationalPhoneNumber || '').trim();
  const openNow = p.regularOpeningHours?.openNow ?? true;
  const weekdayLines = Array.isArray(p.regularOpeningHours?.weekdayDescriptions)
    ? p.regularOpeningHours!.weekdayDescriptions!
    : [];
  const is24x7 =
    weekdayLines.some((d) => d.toLowerCase().includes('open 24 hours')) ||
    forcedCategory === 'hospital' ||
    forcedCategory === 'blood_bank';
  const hoursSummary =
    weekdayLines.length > 0
      ? weekdayLines[0].replace(/^[A-Za-z]+:\s*/, '')
      : is24x7
      ? 'Open 24 Hours (Call to confirm)'
      : 'Call or check Maps for timings';

  const inferredDept =
    forcedCategory === 'doctor'
      ? forcedDepartment || inferDepartmentFromText(`${rawName} ${p.primaryType || ''} ${displayAddress}`)
      : undefined;

  const specialtyMap: Record<ProviderCategory, LocalizedText> = {
    hospital: {
      en: 'Hospital & Emergency Care',
      bn: 'হাসপাতাল ও জরুরি চিকিৎসা',
      hi: 'अस्पताल एवं आपातकालीन सेवा',
    },
    doctor:
      inferredDept && DEPARTMENT_SEARCH_TERMS[inferredDept]
        ? DEPARTMENT_SEARCH_TERMS[inferredDept].label
        : {
            en: 'Doctor / Clinic Chamber',
            bn: 'স্থানীয় ডাক্তার ও ক্লিনিক',
            hi: 'स्थानीय डॉक्टर एवं क्लिनिक',
          },
    diagnostic: {
      en: 'Diagnostic & Pathology Lab',
      bn: 'ডায়াগনস্টিক ও প্যাথলজি ল্যাব',
      hi: 'डायग्नोस्टिक एवं पैथोलॉजी लैब',
    },
    pharmacy: {
      en: 'Pharmacy & Medical Store',
      bn: 'ফার্মেসি ও ওষুধের দোকান',
      hi: 'फार्मेसी एवं मेडिकल स्टोर',
    },
    blood_bank: {
      en: 'Blood Bank & Transfusion Center',
      bn: 'ব্লাড ব্যাংক ও রক্ত কেন্দ্র',
      hi: 'ब्लड बैंक एवं रक्त केंद्र',
    },
  };

  const hospitalType =
    forcedCategory === 'hospital' ? inferHospitalOwnership(rawName, displayAddress) : undefined;
  const hospitalSupportedDepts: DepartmentId[] | undefined =
    forcedCategory === 'hospital'
      ? forcedDepartment
        ? [forcedDepartment, 'general_medicine']
        : inferHospitalDepartmentsFromText(`${rawName} ${displayAddress}`)
      : undefined;

  return {
    id: `gmp-${forcedCategory}-${p.id || `${lat.toFixed(5)}-${lng.toFixed(5)}`}`,
    category: forcedCategory,
    departmentId: inferredDept,
    supportedDepartments: hospitalSupportedDepts,
    hospitalType,
    bedAvailability:
      forcedCategory === 'hospital'
        ? {
            generalAvailable: 0,
            generalTotal: 0,
            icuAvailable: 0,
            icuTotal: 0,
            emergencyAvailable: 0,
            emergencyTotal: 0,
            status: 'call_to_confirm',
            lastUpdated: 'Confirm live beds by phone',
          }
        : undefined,
    govtSchemes:
      hospitalType === 'government'
        ? ['Free Govt OPD / Swasthya Sathi / Ayushman Bharat']
        : undefined,
    reachTier: distanceKm <= 25 ? 'nearby' : distanceKm <= 150 ? 'regional' : 'national_top',
    cityLabel: shortAddr ? textAll(shortAddr) : undefined,
    name: textAll(rawName),
    specialty:
      forcedCategory === 'hospital' && hospitalType === 'government'
        ? {
            en: 'Government Hospital (Sarkari) · 24/7 Care',
            bn: 'সরকারি হাসপাতাল · ২৪/৭ চিকিৎসা',
            hi: 'सरकारी अस्पताल · 24/7 सेवा',
          }
        : specialtyMap[forcedCategory],
    qualifications:
      forcedCategory === 'hospital'
        ? hospitalType === 'government'
          ? 'Government / Public Hospital · Call desk for live beds'
          : 'Private Hospital / Nursing Home · Call desk for live beds'
        : forcedCategory === 'blood_bank'
        ? 'Call blood bank desk to confirm live blood group stock'
        : forcedCategory === 'diagnostic'
        ? 'Pathology, Blood Test & Scan Services'
        : forcedCategory === 'pharmacy'
        ? 'Medicines & Pharmacy Store'
        : 'Doctor Chamber / Medical Clinic',
    facilityName: shortAddr ? textAll(shortAddr) : undefined,
    address: textAll(displayAddress),
    coordinates: { lat, lng },
    distanceKm,
    phone,
    whatsapp: phone,
    emergencyPhone: forcedCategory === 'hospital' || forcedCategory === 'blood_bank' ? phone || undefined : undefined,
    visitingHours: [
      {
        days: { en: 'Hours', bn: 'সময়সূচী', hi: 'समय' },
        hours: hoursSummary,
        is24x7,
      },
    ],
    isOpenNow: openNow,
    is24x7,
    feeMin: 0,
    feeLabel: { en: 'Fee / Charges', bn: 'ফি / চার্জ', hi: 'फीस / शुल्क' },
    rating: typeof p.rating === 'number' ? p.rating : 0,
    reviewCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : 0,
    verified: p.businessStatus === 'OPERATIONAL',
    wheelchairAccessible: false,
    languagesSpoken: ['Local', 'Bengali', 'Hindi', 'English'],
    services: [specialtyMap[forcedCategory]],
    isLiveResult: true,
    googleMapsUri:
      p.googleMapsUri ||
      `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    reviews: [],
  };
}

async function fetchGooglePlacesNearby(
  mapsKey: string,
  origin: GeoCoordinates,
  includedTypes: string[],
  forcedCategory: ProviderCategory,
  maxResultCount: number,
  radiusMeters: number,
  forcedDepartment?: DepartmentId
): Promise<{ providers: HealthcareProvider[]; quotaExceeded: boolean }> {
  try {
    const res = await fetchWithTimeout(
      'https://places.googleapis.com/v1/places:searchNearby',
      {
        method: 'POST',
        headers: gmpHeaders(mapsKey, GMP_NEARBY_FIELD_MASK),
        body: JSON.stringify({
          includedTypes,
          maxResultCount: Math.min(20, Math.max(1, maxResultCount)),
          rankPreference: 'DISTANCE',
          languageCode: 'en',
          regionCode: 'in',
          locationRestriction: {
            circle: {
              center: { latitude: origin.lat, longitude: origin.lng },
              radius: Math.min(50000, Math.max(500, radiusMeters)),
            },
          },
        }),
      },
      7000
    );
    const data = (await res.json().catch(() => ({}))) as {
      places?: GooglePlaceItem[];
      error?: { status?: string; message?: string };
    };
    if (isGoogleQuotaOrAuthError(res.status, data)) {
      return { providers: [], quotaExceeded: true };
    }
    if (!res.ok || !Array.isArray(data.places)) {
      return { providers: [], quotaExceeded: false };
    }
    const providers = data.places
      .map((pl) => mapGooglePlaceToProvider(pl, origin, forcedCategory, forcedDepartment))
      .filter((item): item is HealthcareProvider => item !== null);
    return { providers, quotaExceeded: false };
  } catch {
    return { providers: [], quotaExceeded: false };
  }
}

async function fetchGooglePlacesText(
  mapsKey: string,
  origin: GeoCoordinates,
  textQuery: string,
  forcedCategory: ProviderCategory,
  maxResultCount: number,
  radiusMeters: number,
  forcedDepartment?: DepartmentId
): Promise<{ providers: HealthcareProvider[]; quotaExceeded: boolean }> {
  try {
    const res = await fetchWithTimeout(
      'https://places.googleapis.com/v1/places:searchText',
      {
        method: 'POST',
        headers: gmpHeaders(mapsKey, GMP_NEARBY_FIELD_MASK),
        body: JSON.stringify({
          textQuery,
          maxResultCount: Math.min(20, Math.max(1, maxResultCount)),
          rankPreference: 'DISTANCE',
          languageCode: 'en',
          regionCode: 'in',
          locationBias: {
            circle: {
              center: { latitude: origin.lat, longitude: origin.lng },
              radius: Math.min(50000, Math.max(1000, radiusMeters)),
            },
          },
        }),
      },
      7000
    );
    const data = (await res.json().catch(() => ({}))) as {
      places?: GooglePlaceItem[];
      error?: { status?: string; message?: string };
    };
    if (isGoogleQuotaOrAuthError(res.status, data)) {
      return { providers: [], quotaExceeded: true };
    }
    if (!res.ok || !Array.isArray(data.places)) {
      return { providers: [], quotaExceeded: false };
    }
    const providers = data.places
      .map((pl) => mapGooglePlaceToProvider(pl, origin, forcedCategory, forcedDepartment))
      .filter((item): item is HealthcareProvider => item !== null);
    return { providers, quotaExceeded: false };
  } catch {
    return { providers: [], quotaExceeded: false };
  }
}

async function fetchGoogleAutocomplete(
  mapsKey: string,
  input: string,
  options: {
    bias?: GeoCoordinates | null;
    sessionToken?: string;
    indiaOnly?: boolean;
  }
): Promise<{ results: LocationSearchItem[]; quotaExceeded: boolean }> {
  const body: Record<string, unknown> = {
    input,
    languageCode: 'en',
    regionCode: 'in',
  };
  if (options.indiaOnly) {
    body.includedRegionCodes = ['in'];
  }
  if (options.sessionToken) {
    body.sessionToken = options.sessionToken;
  }
  if (options.bias) {
    body.locationBias = {
      circle: {
        center: { latitude: options.bias.lat, longitude: options.bias.lng },
        radius: 50000.0,
      },
    };
  }
  try {
    const res = await fetchWithTimeout(
      'https://places.googleapis.com/v1/places:autocomplete',
      {
        method: 'POST',
        headers: gmpHeaders(mapsKey, GMP_PLACES_AUTOCOMPLETE_FIELD_MASK),
        body: JSON.stringify(body),
      },
      6000
    );
    const data = (await res.json().catch(() => ({}))) as {
      suggestions?: Array<{
        placePrediction?: {
          placeId?: string;
          text?: { text?: string };
          structuredFormat?: {
            mainText?: { text?: string };
            secondaryText?: { text?: string };
          };
          distanceMeters?: number;
        };
      }>;
      error?: { status?: string; message?: string };
    };
    if (isGoogleQuotaOrAuthError(res.status, data)) {
      return { results: [], quotaExceeded: true };
    }
    if (!res.ok || !Array.isArray(data.suggestions)) {
      return { results: [], quotaExceeded: false };
    }
    const results: LocationSearchItem[] = [];
    for (const s of data.suggestions) {
      const pred = s.placePrediction;
      if (!pred?.placeId) continue;
      const mainText = (pred.structuredFormat?.mainText?.text || pred.text?.text || '').trim();
      const secondaryText = (pred.structuredFormat?.secondaryText?.text || '').trim();
      const fullLabel = (pred.text?.text || [mainText, secondaryText].filter(Boolean).join(', ')).trim();
      if (!mainText) continue;
      const shortLabel = secondaryText
        ? `${mainText}, ${secondaryText.split(',')[0].trim()}`
        : mainText;
      results.push({
        id: pred.placeId,
        placeId: pred.placeId,
        source: 'google',
        label: fullLabel,
        shortLabel,
        area: mainText,
        town: secondaryText.split(',')[0]?.trim() || undefined,
        coordinates: options.bias ? { ...options.bias } : { lat: 0, lng: 0 },
      });
    }
    return { results, quotaExceeded: false };
  } catch {
    return { results: [], quotaExceeded: false };
  }
}

export const locationRouter = Router();

// Last-resort approximate IP location when browser/WebView blocks GPS
locationRouter.get('/location/ip-approx', async (req, res) => {
  const clientIp = extractClientIp(req);
  if (net.isIP(clientIp) === 0 || isPrivateOrLoopbackIp(clientIp)) {
    res.json({ found: false, reason: 'local_network' });
    return;
  }

  try {
    const resp = await fetchWithTimeout(
      `http://ip-api.com/json/${encodeURIComponent(clientIp)}?fields=status,country,regionName,city,zip,lat,lon`,
      { headers: { Accept: 'application/json' } },
      4000
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
        status?: string;
        country?: string;
        regionName?: string;
        city?: string;
        zip?: string;
        lat?: number;
        lon?: number;
      };
      if (data.status === 'success' && Number.isFinite(data.lat) && Number.isFinite(data.lon)) {
        const shortParts = [data.city, data.regionName].filter(Boolean);
        res.json({
          found: true,
          source: 'ip',
          shortLabel: shortParts.join(', ') || data.country || 'Approximate Area',
          label: [data.city, data.regionName, data.zip, data.country].filter(Boolean).join(', '),
          coordinates: { lat: data.lat!, lng: data.lon! },
        });
        return;
      }
    }
  } catch {
    // Fall through to ipwho.is
  }

  try {
    const resp = await fetchWithTimeout(
      `https://ipwho.is/${encodeURIComponent(clientIp)}`,
      { headers: { Accept: 'application/json' } },
      4000
    );
    if (resp.ok) {
      const data = (await resp.json()) as {
        success?: boolean;
        country?: string;
        region?: string;
        city?: string;
        postal?: string;
        latitude?: number;
        longitude?: number;
      };
      if (data.success && Number.isFinite(data.latitude) && Number.isFinite(data.longitude)) {
        const shortParts = [data.city, data.region].filter(Boolean);
        res.json({
          found: true,
          source: 'ip',
          shortLabel: shortParts.join(', ') || data.country || 'Approximate Area',
          label: [data.city, data.region, data.postal, data.country].filter(Boolean).join(', '),
          coordinates: { lat: data.latitude!, lng: data.longitude! },
        });
        return;
      }
    }
  } catch {
    // Safe no-op
  }

  res.json({ found: false, reason: 'unavailable' });
});

// Resolve Google Places (New) Place ID -> exact lat/lng + full address (closes autocomplete session)
locationRouter.get('/location/place-details', async (req, res) => {
  const placeId = typeof req.query.placeId === 'string' ? req.query.placeId.trim() : '';
  const sessionToken =
    typeof req.query.sessionToken === 'string' ? req.query.sessionToken.trim().slice(0, 128) : '';
  if (!placeId || placeId.length > 260) {
    res.status(400).json({ error: 'Valid placeId is required.' });
    return;
  }

  const cached = getCached(placeDetailsCache, placeId);
  if (cached) {
    res.json({ place: cached, source: 'google-cache', quotaExceeded: false });
    return;
  }

  const mapsKey = getServerMapsKey();
  if (!mapsKey) {
    res.status(503).json({ error: 'Google Maps key is not configured.', quotaExceeded: false });
    return;
  }

  const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
  url.searchParams.set('languageCode', 'en');
  if (sessionToken) {
    url.searchParams.set('sessionToken', sessionToken);
  }

  try {
    const gRes = await fetchWithTimeout(
      url.toString(),
      {
        method: 'GET',
        headers: gmpHeaders(mapsKey, GMP_PLACE_DETAILS_FIELD_MASK),
      },
      6000
    );
    const data = (await gRes.json().catch(() => ({}))) as GooglePlaceItem & {
      error?: { status?: string; message?: string };
    };
    if (isGoogleQuotaOrAuthError(gRes.status, data)) {
      res.json({ place: null, source: 'google', quotaExceeded: true });
      return;
    }
    const lat = data.location?.latitude;
    const lng = data.location?.longitude;
    if (!gRes.ok || typeof lat !== 'number' || typeof lng !== 'number') {
      res.status(404).json({ error: 'Place coordinates could not be resolved.', quotaExceeded: false });
      return;
    }

    const comps = data.addressComponents || [];
    const mainName = (data.displayName?.text || '').trim();
    const sublocality = pickAddressComponent(comps, ['sublocality_level_2', 'sublocality_level_1', 'neighborhood']);
    const town = pickAddressComponent(comps, ['locality', 'administrative_area_level_2']);
    const state = pickAddressComponent(comps, ['administrative_area_level_1']);
    const country = pickAddressComponent(comps, ['country']);
    const fullLabel = data.formattedAddress || data.shortFormattedAddress || mainName;
    const shortParts = Array.from(
      new Set([mainName || sublocality, town && town !== mainName ? town : '', state && !mainName ? state : ''].filter(Boolean))
    );
    const place: LocationSearchItem = {
      id: data.id || placeId,
      placeId: data.id || placeId,
      source: 'google',
      label: fullLabel,
      shortLabel: shortParts.slice(0, 2).join(', ') || data.shortFormattedAddress || fullLabel,
      area: mainName || sublocality || undefined,
      town: town || undefined,
      state: state || undefined,
      country: country || undefined,
      coordinates: { lat, lng },
    };
    setCached(placeDetailsCache, placeId, place, 10 * 60 * 1000);
    res.json({ place, source: 'google', quotaExceeded: false });
  } catch {
    res.status(502).json({ error: 'Failed to resolve place details.', quotaExceeded: false });
  }
});

// Reverse geocode coordinates -> human-readable basti/para/village/area name
locationRouter.get('/location/reverse', async (req, res) => {
  const coords = parseCoords(req.query.lat, req.query.lng);
  if (!coords) {
    res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    return;
  }

  const { result, source, quotaExceeded } = await resolveReverseGeocodeInternal(coords);
  if (result) {
    res.json({ ...result, source, quotaExceeded, coordinates: coords });
    return;
  }

  const fallback = `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
  res.json({ label: fallback, shortLabel: fallback, source: 'coords', quotaExceeded, coordinates: coords });
});

// Forward autocomplete any Indian basti, para, gali, village, landmark, PIN code, or pasted Maps link
locationRouter.get('/location/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2 || q.length > 500) {
    res.status(400).json({ error: 'Please enter at least 2 characters for a location.' });
    return;
  }

  // Direct coordinate or shared Google Maps link pasted into search box
  const sharedCoords = parseSharedCoordsOrMapsUrl(q);
  if (sharedCoords) {
    const rev = await resolveReverseGeocodeInternal(sharedCoords);
    const label = rev.result?.label || `${sharedCoords.lat.toFixed(5)}, ${sharedCoords.lng.toFixed(5)}`;
    const shortLabel = rev.result?.shortLabel || label;
    res.json({
      results: [
        {
          id: `coords-${sharedCoords.lat.toFixed(5)}-${sharedCoords.lng.toFixed(5)}`,
          source: 'coords',
          label,
          shortLabel,
          area: rev.result?.area,
          town: rev.result?.town,
          state: rev.result?.state,
          country: rev.result?.country,
          coordinates: sharedCoords,
        },
      ],
      source: 'coords',
      quotaExceeded: rev.quotaExceeded,
    });
    return;
  }

  const bias = parseCoords(req.query.lat, req.query.lng);
  const sessionToken =
    typeof req.query.sessionToken === 'string' ? req.query.sessionToken.trim().slice(0, 128) : '';
  const biasKey = bias ? `${bias.lat.toFixed(1)},${bias.lng.toFixed(1)}` : 'global';
  const cacheKey = `${q.toLowerCase()}::${biasKey}`;
  const cached = getCached(searchCache, cacheKey);
  if (cached) {
    res.json({ results: cached, source: cached[0]?.source || 'cache', quotaExceeded: false });
    return;
  }

  let quotaExceeded = false;
  const mapsKey = getServerMapsKey();
  const isIndianPin = /^\d{6}$/.test(q);

  // Step 1: Google Maps Places API (New) Autocomplete (best coverage for Indian bastis, paras, galis, villages & landmarks)
  if (mapsKey) {
    const acIndia = await fetchGoogleAutocomplete(mapsKey, q, {
      bias,
      sessionToken: sessionToken || undefined,
      indiaOnly: true,
    });
    if (acIndia.quotaExceeded) {
      quotaExceeded = true;
    } else if (acIndia.results.length > 0) {
      setCached(searchCache, cacheKey, acIndia.results, 10 * 60 * 1000);
      res.json({ results: acIndia.results, source: 'google', quotaExceeded: false });
      return;
    } else if (!isIndianPin) {
      // Allow global queries (e.g. Dhaka, London) when India-scoped autocomplete returned empty
      const acGlobal = await fetchGoogleAutocomplete(mapsKey, q, {
        bias,
        sessionToken: sessionToken || undefined,
        indiaOnly: false,
      });
      if (acGlobal.quotaExceeded) {
        quotaExceeded = true;
      } else if (acGlobal.results.length > 0) {
        setCached(searchCache, cacheKey, acGlobal.results, 10 * 60 * 1000);
        res.json({ results: acGlobal.results, source: 'google', quotaExceeded: false });
        return;
      }
    }

    // Fallback to Google Geocoding for exact 6-digit Indian PIN codes if autocomplete had no hits
    if (!quotaExceeded && isIndianPin) {
      try {
        const geoUrl =
          `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(q)}` +
          `&region=in&language=en&key=${encodeURIComponent(mapsKey)}`;
        const gRes = await fetchWithTimeout(geoUrl, {
          headers: { 'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID },
        }, 5500);
        const gData = (await gRes.json().catch(() => ({}))) as {
          status?: string;
          results?: Array<{
            place_id?: string;
            formatted_address?: string;
            geometry?: { location?: { lat?: number; lng?: number } };
          }>;
        };
        if (isGoogleQuotaOrAuthError(gRes.status, gData)) {
          quotaExceeded = true;
        } else if (gRes.ok && gData.status === 'OK' && Array.isArray(gData.results) && gData.results.length > 0) {
          const mappedPin: LocationSearchItem[] = gData.results
            .filter(
              (r) =>
                typeof r.geometry?.location?.lat === 'number' &&
                typeof r.geometry?.location?.lng === 'number'
            )
            .slice(0, 5)
            .map((r, idx) => {
              const full = r.formatted_address || q;
              return {
                id: r.place_id || `geo-pin-${idx}`,
                placeId: r.place_id,
                source: 'pin',
                label: full,
                shortLabel: full.split(',').slice(0, 3).join(',').trim() || full,
                coordinates: {
                  lat: r.geometry!.location!.lat!,
                  lng: r.geometry!.location!.lng!,
                },
              };
            });
          if (mappedPin.length > 0) {
            setCached(searchCache, cacheKey, mappedPin, 10 * 60 * 1000);
            res.json({ results: mappedPin, source: 'google', quotaExceeded: false });
            return;
          }
        }
      } catch {
        // Fall through to Photon + India Post
      }
    }
  }

  const queryNominatimSafe = async (searchText: string, indiaOnly: boolean): Promise<NominatimItem[]> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('q', searchText);
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('limit', '7');
      url.searchParams.set('addressdetails', '1');
      if (indiaOnly) url.searchParams.set('countrycodes', 'in');

      const nRes = await fetch(url.toString(), {
        headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
        signal: controller.signal,
      });
      if (!nRes.ok) return [];
      const data = (await nRes.json()) as NominatimItem[];
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    } finally {
      clearTimeout(timeout);
    }
  };

  // Fallback sources: Photon Komoot + India Post PIN API
  const pinMatch = q.match(/\b(\d{6})\b/);
  let pinHintQueries: Array<{ label: string; shortLabel: string; searchTerm: string; state?: string; district?: string }> = [];

  const pinLookupPromise = (async () => {
    if (!pinMatch) return;
    const pin = pinMatch[1];
    const pinController = new AbortController();
    const pinTimeout = setTimeout(() => pinController.abort(), 4500);
    try {
      const pinRes = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
        signal: pinController.signal,
      });
      if (pinRes.ok) {
        const pinJson = (await pinRes.json()) as Array<{
          Status?: string;
          PostOffice?: Array<{
            Name?: string;
            Block?: string;
            District?: string;
            State?: string;
            Pincode?: string;
          }>;
        }>;
        const offices = pinJson?.[0]?.PostOffice;
        if (Array.isArray(offices) && offices.length > 0) {
          pinHintQueries = offices.slice(0, 5).map((po) => {
            const name = po.Name || po.Block || pin;
            const district = po.District || '';
            const state = po.State || 'India';
            const shortLabel = [name, district, state].filter(Boolean).join(', ');
            const label = [name, po.Block !== name ? po.Block : '', district, state, 'India', pin]
              .filter(Boolean)
              .join(', ');
            return {
              label,
              shortLabel,
              state,
              district,
              searchTerm: [name, district, state].filter(Boolean).join(', '),
            };
          });
        }
      }
    } catch {
      // Safe no-op
    } finally {
      clearTimeout(pinTimeout);
    }
  })();

  const [photonPrimary] = await Promise.all([
    searchPhotonLocations(q, 7),
    pinLookupPromise,
  ]);

  let mapped: LocationSearchItem[] = photonPrimary.map((item) => ({ ...item, source: 'photon' as const }));

  if (mapped.length === 0 && pinHintQueries.length > 0) {
    mapped = (await searchPhotonLocations(pinHintQueries[0].searchTerm, 5)).map((item) => ({
      ...item,
      source: 'photon' as const,
    }));
    if (mapped.length === 0 && pinHintQueries[0].district) {
      mapped = (
        await searchPhotonLocations(
          `${pinHintQueries[0].district}, ${pinHintQueries[0].state || 'India'}`,
          4
        )
      ).map((item) => ({ ...item, source: 'photon' as const }));
    }
  }

  if (mapped.length === 0) {
    let items = isIndianPin
      ? await queryNominatimSafe(q, true)
      : await queryNominatimSafe(q, false);
    if (items.length === 0 && pinHintQueries.length > 0) {
      items = await queryNominatimSafe(pinHintQueries[0].searchTerm, true);
    }
    if (items.length === 0 && isIndianPin) {
      items = await queryNominatimSafe(q, false);
    }

    mapped = items
      .filter((it) => Number.isFinite(Number(it.lat)) && Number.isFinite(Number(it.lon)))
      .slice(0, 7)
      .map((it, idx) => {
        const full = it.display_name || it.name || q;
        const structured = extractStructuredAddress(it.address);
        return {
          id: String(it.place_id ?? `nom-${idx}`),
          source: 'photon' as const,
          label: full,
          shortLabel: buildShortLocationLabel(it.address, full.split(',').slice(0, 3).join(',')),
          area: structured.area || undefined,
          town: structured.town || undefined,
          state: structured.state || undefined,
          country: structured.country || undefined,
          coordinates: { lat: Number(it.lat), lng: Number(it.lon) },
        };
      });
  }

  // Final AI fallback for spelling variations or unmapped hamlets
  if (mapped.length === 0) {
    const ai = getGeminiLocationClient();
    if (ai) {
      try {
        const hintSuffix =
          pinHintQueries.length > 0
            ? ` (India Post hint: ${pinHintQueries.map((h) => h.shortLabel).join('; ')})`
            : '';
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          store: false,
          system_instruction:
            'You are a worldwide geographic resolver. Given any village, basti, para, town, neighborhood, street, ZIP/PIN code, or landmark, return 1 to 4 most likely real geographic matches with accurate latitude/longitude, local area/town, state, and country.',
          input: `Resolve geographic location suggestions for: "${q}"${hintSuffix}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                matches: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      shortLabel: { type: 'string' },
                      fullLabel: { type: 'string' },
                      area: { type: 'string' },
                      town: { type: 'string' },
                      state: { type: 'string' },
                      country: { type: 'string' },
                      lat: { type: 'number' },
                      lng: { type: 'number' },
                    },
                    required: ['shortLabel', 'fullLabel', 'area', 'town', 'state', 'country', 'lat', 'lng'],
                  },
                },
              },
              required: ['matches'],
            },
          },
        });

        const parsed = JSON.parse((interaction.output_text ?? '{}').trim()) as {
          matches?: Array<{
            shortLabel: string;
            fullLabel: string;
            area: string;
            town: string;
            state: string;
            country: string;
            lat: number;
            lng: number;
          }>;
        };

        if (Array.isArray(parsed.matches) && parsed.matches.length > 0) {
          mapped = parsed.matches
            .filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng))
            .slice(0, 4)
            .map((m, i) => ({
              id: `gem-${i}-${m.lat.toFixed(3)}`,
              source: 'ai' as const,
              label: m.fullLabel || m.shortLabel,
              shortLabel: m.shortLabel,
              area: m.area,
              town: m.town,
              state: m.state,
              country: m.country,
              coordinates: { lat: m.lat, lng: m.lng },
            }));
        }
      } catch {
        // Continue cleanly
      }
    }
  }

  if (pinHintQueries.length > 0 && mapped.length > 0) {
    const baseCoords = mapped[0].coordinates;
    const pinEntries: LocationSearchItem[] = pinHintQueries.slice(0, 4).map((hint, i) => ({
      id: `pin-${pinMatch![1]}-${i}`,
      source: 'pin',
      label: hint.label,
      shortLabel: hint.shortLabel,
      area: hint.shortLabel.split(',')[0]?.trim(),
      town: hint.district,
      state: hint.state,
      country: 'India',
      coordinates: baseCoords,
    }));
    const merged = [...pinEntries, ...mapped].slice(0, 8);
    setCached(searchCache, cacheKey, merged, 10 * 60 * 1000);
    res.json({ results: merged, source: 'pin', quotaExceeded });
    return;
  }

  if (mapped.length > 0) {
    setCached(searchCache, cacheKey, mapped, 10 * 60 * 1000);
  }
  res.json({ results: mapped, source: mapped[0]?.source || 'photon', quotaExceeded });
});

// Live nearby healthcare discovery strictly ranked by distance around ANY coordinates
locationRouter.get('/location/nearby-healthcare', async (req, res) => {
  const coords = parseCoords(req.query.lat, req.query.lng);
  if (!coords) {
    res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    return;
  }

  const locationHint =
    typeof req.query.location === 'string' ? req.query.location.trim().slice(0, 120) : '';
  const rawDept = typeof req.query.department === 'string' ? req.query.department.trim() : '';
  const normalizedDept =
    rawDept === 'general_physician'
      ? 'general_medicine'
      : rawDept === 'diabetology'
      ? 'endocrinology'
      : rawDept;
  const rawTargetCategory = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const department = (
    normalizedDept && normalizedDept in DEPARTMENT_SEARCH_TERMS ? normalizedDept : undefined
  ) as DepartmentId | undefined;
  const validCategories: Array<'all' | ProviderCategory> = [
    'all',
    'doctor',
    'hospital',
    'diagnostic',
    'pharmacy',
    'blood_bank',
  ];
  const requestedCategory: 'all' | ProviderCategory = validCategories.includes(
    rawTargetCategory as 'all' | ProviderCategory
  )
    ? (rawTargetCategory as 'all' | ProviderCategory)
    : 'all';

  const noCache = req.query.nocache === '1' || req.query.nocache === 'true';
  const cacheKey = `${coords.lat.toFixed(3)},${coords.lng.toFixed(3)}:${requestedCategory}:${department || 'all'}`;
  const cached = noCache ? null : getCached(nearbyCache, cacheKey);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  if (cached) {
    const recalculated = cached
      .map((p) => ({
        ...p,
        distanceKm: haversineDistanceKm(coords.lat, coords.lng, p.coordinates.lat, p.coordinates.lng),
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    res.json({
      providers: recalculated,
      source: 'live-location',
      quotaExceeded: false,
      fetchedAt: new Date().toISOString(),
    });
    return;
  }

  let combined: HealthcareProvider[] = [];
  let source = 'live-location';
  let quotaExceeded = false;
  const mapsKey = getServerMapsKey();

  // Primary: Google Maps Platform Places API (New) ranked strictly by DISTANCE
  if (mapsKey) {
    const gTasks: Array<Promise<{ providers: HealthcareProvider[]; quotaExceeded: boolean }>> = [];
    if (requestedCategory === 'blood_bank') {
      gTasks.push(
        fetchGooglePlacesText(mapsKey, coords, 'blood bank', 'blood_bank', 12, 25000),
        fetchGooglePlacesText(mapsKey, coords, 'blood donation center hospital', 'blood_bank', 8, 35000)
      );
    } else if (requestedCategory === 'diagnostic') {
      gTasks.push(
        fetchGooglePlacesText(mapsKey, coords, 'diagnostic pathology lab', 'diagnostic', 12, 15000),
        fetchGooglePlacesText(mapsKey, coords, 'xray ultrasound scan center', 'diagnostic', 8, 15000)
      );
    } else if (requestedCategory === 'pharmacy') {
      gTasks.push(fetchGooglePlacesNearby(mapsKey, coords, ['pharmacy', 'drugstore'], 'pharmacy', 15, 8000));
    } else if (requestedCategory === 'hospital') {
      if (department) {
        gTasks.push(
          fetchGooglePlacesText(
            mapsKey,
            coords,
            `${DEPARTMENT_SEARCH_TERMS[department].query} hospital`,
            'hospital',
            12,
            25000,
            department
          )
        );
      } else {
        gTasks.push(fetchGooglePlacesNearby(mapsKey, coords, ['hospital'], 'hospital', 15, 18000));
      }
    } else if (requestedCategory === 'doctor') {
      if (department) {
        gTasks.push(
          fetchGooglePlacesText(
            mapsKey,
            coords,
            DEPARTMENT_SEARCH_TERMS[department].query,
            'doctor',
            15,
            15000,
            department
          )
        );
      } else {
        gTasks.push(
          fetchGooglePlacesNearby(mapsKey, coords, ['doctor', 'medical_clinic', 'dentist'], 'doctor', 15, 12000)
        );
      }
    } else if (department) {
      gTasks.push(
        fetchGooglePlacesText(
          mapsKey,
          coords,
          DEPARTMENT_SEARCH_TERMS[department].query,
          'doctor',
          12,
          18000,
          department
        ),
        fetchGooglePlacesNearby(mapsKey, coords, ['hospital'], 'hospital', 8, 22000, department)
      );
    } else {
      // All nearby categories around exact basti / para / village / town
      gTasks.push(
        fetchGooglePlacesNearby(mapsKey, coords, ['doctor', 'medical_clinic', 'dentist'], 'doctor', 10, 12000),
        fetchGooglePlacesNearby(mapsKey, coords, ['hospital'], 'hospital', 8, 18000),
        fetchGooglePlacesNearby(mapsKey, coords, ['pharmacy'], 'pharmacy', 6, 8000),
        fetchGooglePlacesText(mapsKey, coords, 'diagnostic pathology lab', 'diagnostic', 6, 15000),
        fetchGooglePlacesText(mapsKey, coords, 'blood bank', 'blood_bank', 6, 30000)
      );
    }

    const gBatches = await Promise.all(gTasks);
    quotaExceeded = gBatches.some((b) => b.quotaExceeded);
    combined = gBatches.flatMap((b) => b.providers);
    if (combined.length > 0) {
      source = 'google-places';
    }
  }

  // Fallback: Photon Komoot + Nominatim if Google key absent, quota hit, or empty
  if (combined.length === 0) {
    const radiusDeg = 0.28;
    const tasks: Array<Promise<HealthcareProvider[]>> =
      requestedCategory === 'blood_bank'
        ? [
            fetchNominatimNearby(coords, 'blood bank', 'blood_bank', 0.45),
            fetchPhotonNearby(coords, 'blood bank', '', 'blood_bank', 0.45),
          ]
        : requestedCategory === 'diagnostic'
        ? [
            fetchNominatimNearby(coords, 'diagnostic', 'diagnostic', radiusDeg),
            fetchNominatimNearby(coords, 'pathology lab', 'diagnostic', radiusDeg),
          ]
        : requestedCategory === 'pharmacy'
        ? [
            fetchPhotonNearby(coords, 'pharmacy', 'amenity:pharmacy', 'pharmacy', radiusDeg),
            fetchNominatimNearby(coords, 'pharmacy', 'pharmacy', radiusDeg),
          ]
        : department
        ? requestedCategory === 'hospital'
          ? [
              fetchPhotonNearby(coords, 'hospital', 'amenity:hospital', 'hospital', 0.38, department),
              fetchNominatimNearby(
                coords,
                `${DEPARTMENT_SEARCH_TERMS[department].query} hospital`,
                'hospital',
                0.38,
                department
              ),
            ]
          : [
              fetchPhotonNearby(coords, 'clinic', 'amenity:clinic', 'doctor', radiusDeg, department),
              fetchPhotonNearby(coords, 'doctor', 'amenity:doctors', 'doctor', radiusDeg, department),
              fetchNominatimNearby(
                coords,
                DEPARTMENT_SEARCH_TERMS[department].query,
                'doctor',
                radiusDeg,
                department
              ),
            ]
        : [
            fetchPhotonNearby(coords, 'hospital', 'amenity:hospital', 'hospital', radiusDeg),
            fetchPhotonNearby(coords, 'clinic', 'amenity:clinic', 'doctor', radiusDeg),
            fetchPhotonNearby(coords, 'doctor', 'amenity:doctors', 'doctor', radiusDeg),
            fetchPhotonNearby(coords, 'pharmacy', 'amenity:pharmacy', 'pharmacy', radiusDeg),
            fetchNominatimNearby(coords, 'doctor', 'doctor', radiusDeg),
            fetchNominatimNearby(coords, 'hospital', 'hospital', radiusDeg),
            fetchNominatimNearby(coords, 'diagnostic', 'diagnostic', radiusDeg),
            fetchNominatimNearby(coords, 'pharmacy', 'pharmacy', radiusDeg),
            fetchNominatimNearby(coords, 'blood bank', 'blood_bank', 0.42),
          ];

    const batches = await Promise.all(tasks);
    combined = batches.flat();
    if (combined.length < 4 && requestedCategory === 'all') {
      const wideBatches = await Promise.all([
        fetchPhotonNearby(coords, 'hospital', 'amenity:hospital', 'hospital', 0.58, department),
        fetchPhotonNearby(coords, 'pharmacy', 'amenity:pharmacy', 'pharmacy', 0.58, department),
        fetchNominatimNearby(coords, 'hospital', 'hospital', 0.58, department),
        fetchNominatimNearby(coords, 'clinic', 'doctor', 0.58, department),
      ]);
      combined = [...combined, ...wideBatches.flat()];
    }
    source = 'osm-fallback';
  }

  // Deduplicate by place ID or normalized name + ~1km grid cell
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const deduped: HealthcareProvider[] = [];
  for (const item of combined) {
    if (seenIds.has(item.id)) continue;
    const key = `${item.category}:${item.name.en.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24)}:${item.coordinates.lat.toFixed(2)},${item.coordinates.lng.toFixed(2)}`;
    if (seenKeys.has(key)) continue;
    seenIds.add(item.id);
    seenKeys.add(key);
    deduped.push(item);
  }

  // Final AI fallback only for very sparse rural localities (never invent phone numbers)
  if (deduped.length < 2 && requestedCategory !== 'blood_bank') {
    const ai = getGeminiLocationClient();
    if (ai) {
      try {
        const placeText = locationHint
          ? `${locationHint} (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
          : `coordinates (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          store: false,
          system_instruction:
            'You are a local healthcare directory assistant. List 4 to 6 real nearby healthcare facilities in or closest to the locality. Never invent phone numbers — leave phone empty.',
          input: `List real nearby healthcare facilities (hospitals, clinics/doctors, diagnostic labs, pharmacies) near ${placeText}${department ? ` relevant to ${department}` : ''}.`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                places: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      category: { type: 'string', description: 'One of: doctor, hospital, diagnostic, pharmacy' },
                      specialty: { type: 'string' },
                      address: { type: 'string' },
                      lat: { type: 'number' },
                      lng: { type: 'number' },
                    },
                    required: ['name', 'category', 'specialty', 'address', 'lat', 'lng'],
                  },
                },
              },
              required: ['places'],
            },
          },
        });

        const parsed = JSON.parse((interaction.output_text ?? '{}').trim()) as {
          places?: Array<{
            name: string;
            category: string;
            specialty: string;
            address: string;
            lat: number;
            lng: number;
          }>;
        };

        for (const [idx, p] of (parsed.places || []).slice(0, 6).entries()) {
          const lat = Number.isFinite(p.lat) ? p.lat : coords.lat;
          const lng = Number.isFinite(p.lng) ? p.lng : coords.lng;
          const dist = haversineDistanceKm(coords.lat, coords.lng, lat, lng);
          const cat: ProviderCategory =
            p.category === 'hospital' || p.category === 'diagnostic' || p.category === 'pharmacy'
              ? p.category
              : 'doctor';
          const hospitalType = cat === 'hospital' ? inferHospitalOwnership(p.name, p.address) : undefined;
          deduped.push({
            id: `ai-place-${idx}-${lat.toFixed(3)}`,
            category: cat,
            departmentId: cat === 'doctor' ? department || inferDepartmentFromText(`${p.name} ${p.specialty}`) : undefined,
            hospitalType,
            reachTier: dist <= 25 ? 'nearby' : 'regional',
            cityLabel: locationHint ? textAll(locationHint) : undefined,
            name: textAll(p.name),
            specialty: textAll(p.specialty || (cat === 'hospital' ? 'Hospital & Emergency Care' : 'Local Clinic')),
            qualifications: cat === 'hospital' ? 'Nearby Hospital / Health Center' : 'Local Medical Facility',
            address: textAll(p.address),
            coordinates: { lat, lng },
            distanceKm: dist,
            phone: '',
            whatsapp: '',
            visitingHours: [{ days: { en: 'Hours', bn: 'সময়সূচী', hi: 'समय' }, hours: 'Verify timings on Maps', is24x7: cat === 'hospital' }],
            isOpenNow: true,
            is24x7: cat === 'hospital',
            feeMin: 0,
            feeLabel: { en: 'Fee / Charges', bn: 'ফি / চার্জ', hi: 'फीस / शुल्क' },
            rating: 0,
            reviewCount: 0,
            verified: false,
            wheelchairAccessible: false,
            languagesSpoken: ['Local', 'English'],
            services: [textAll(p.specialty || 'Healthcare')],
            isLiveResult: true,
            googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.address}`)}`,
            reviews: [],
          });
        }
      } catch {
        // Safe no-op
      }
    }
  }

  deduped.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

  if (deduped.length > 0) {
    setCached(nearbyCache, cacheKey, deduped, 2 * 60 * 1000);
  }

  res.json({
    providers: deduped,
    source,
    quotaExceeded,
    fetchedAt: new Date().toISOString(),
  });
});

