import { GoogleGenAI } from '@google/genai';
import { Router } from 'express';
import { inferHospitalOwnership } from '../../src/data/hospitalCostGuide.ts';
import type {
  DepartmentId,
  GeoCoordinates,
  HealthcareProvider,
  LocalizedText,
  ProviderCategory,
} from '../../src/types/healthcare.ts';

const USER_AGENT = 'DocRxFindHealthcareApp/1.0 (+https://docrxfind.app)';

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
const reverseCache = new Map<string, CacheEntry<ReverseLocationResult>>();
const searchCache = new Map<
  string,
  CacheEntry<
    Array<{
      id: string;
      label: string;
      shortLabel: string;
      area?: string;
      town?: string;
      state?: string;
      country?: string;
      coordinates: GeoCoordinates;
    }>
  >
>();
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

export const locationRouter = Router();

// Reverse geocode coordinates -> human-readable town/village/area name
locationRouter.get('/location/reverse', async (req, res) => {
  const coords = parseCoords(req.query.lat, req.query.lng);
  if (!coords) {
    res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    return;
  }

  const cacheKey = `${coords.lat.toFixed(3)},${coords.lng.toFixed(3)}`;
  const cached = getCached(reverseCache, cacheKey);
  if (cached) {
    res.json({ ...cached, coordinates: coords });
    return;
  }

  const mapsKey = getServerMapsKey();
  if (mapsKey) {
    try {
      const geoUrl = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${coords.lat},${coords.lng}&key=${encodeURIComponent(mapsKey)}`;
      const gRes = await fetch(geoUrl);
      if (gRes.ok) {
        const gData = (await gRes.json()) as {
          status?: string;
          results?: Array<{ formatted_address?: string }>;
        };
        if (gData.status === 'OK' && gData.results?.[0]?.formatted_address) {
          const full = gData.results[0].formatted_address;
          const short = full.split(',').slice(0, 3).join(',').trim();
          const result = { label: full, shortLabel: short || full };
          setCached(reverseCache, cacheKey, result, 15 * 60 * 1000);
          res.json({ ...result, coordinates: coords });
          return;
        }
      }
    } catch {
      // Fall through to Nominatim reverse geocode
    }
  }

  try {
    const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.lat}&lon=${coords.lng}&zoom=18&addressdetails=1`;
    const nRes = await fetch(nomUrl, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
    });
    if (nRes.ok) {
      const nData = (await nRes.json()) as NominatimItem;
      const structured = extractStructuredAddress(nData.address);
      const shortLabel = buildShortLocationLabel(nData.address, nData.display_name);
      const label = nData.display_name || shortLabel;
      const result: ReverseLocationResult = { label, shortLabel, ...structured };
      setCached(reverseCache, cacheKey, result, 15 * 60 * 1000);
      res.json({ ...result, coordinates: coords });
      return;
    }
  } catch {
    // Fallback to formatted coordinate label
  }

  const fallback = `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
  res.json({ label: fallback, shortLabel: fallback, coordinates: coords });
});

// Forward geocode any typed area, village, city, or PIN code -> coordinates + suggestions
locationRouter.get('/location/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 2 || q.length > 160) {
    res.status(400).json({ error: 'Please enter at least 2 characters for a location.' });
    return;
  }

  const cacheKey = q.toLowerCase();
  const cached = getCached(searchCache, cacheKey);
  if (cached) {
    res.json({ results: cached });
    return;
  }

  const mapsKey = getServerMapsKey();
  const isIndianPin = /^\d{6}$/.test(q);
  if (mapsKey) {
    try {
      const geoUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(q)}${isIndianPin ? '&region=in' : ''}&key=${encodeURIComponent(mapsKey)}`;
      const gRes = await fetch(geoUrl);
      if (gRes.ok) {
        const gData = (await gRes.json()) as {
          status?: string;
          results?: Array<{
            place_id?: string;
            formatted_address?: string;
            geometry?: { location?: { lat?: number; lng?: number } };
          }>;
        };
        if (gData.status === 'OK' && Array.isArray(gData.results) && gData.results.length > 0) {
          const mapped = gData.results
            .filter(
              (r) =>
                typeof r.geometry?.location?.lat === 'number' &&
                typeof r.geometry?.location?.lng === 'number'
            )
            .slice(0, 5)
            .map((r, idx) => {
              const full = r.formatted_address || q;
              return {
                id: r.place_id || `geo-${idx}`,
                label: full,
                shortLabel: full.split(',').slice(0, 3).join(',').trim() || full,
                coordinates: {
                  lat: r.geometry!.location!.lat!,
                  lng: r.geometry!.location!.lng!,
                },
              };
            });
          if (mapped.length > 0) {
            setCached(searchCache, cacheKey, mapped, 10 * 60 * 1000);
            res.json({ results: mapped });
            return;
          }
        }
      }
    } catch {
      // Fall through to Nominatim
    }
  }

  const queryNominatim = async (indiaOnly: boolean) => {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', q);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '7');
    url.searchParams.set('addressdetails', '1');
    if (indiaOnly) url.searchParams.set('countrycodes', 'in');

    const nRes = await fetch(url.toString(), {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
    });
    if (!nRes.ok) return [];
    const data = (await nRes.json()) as NominatimItem[];
    return Array.isArray(data) ? data : [];
  };

  try {
    // Support 6-digit Indian PIN codes directly via India Post + Nominatim for village/locality precision
    const pinMatch = q.match(/\b(\d{6})\b/);
    let pinHintQueries: Array<{ label: string; shortLabel: string; searchTerm: string; state?: string; district?: string }> = [];

    if (pinMatch) {
      const pin = pinMatch[1];
      try {
        const pinController = new AbortController();
        const pinTimeout = setTimeout(() => pinController.abort(), 3500);
        const pinRes = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
          signal: pinController.signal,
        });
        clearTimeout(pinTimeout);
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
            pinHintQueries = offices.slice(0, 4).map((po) => {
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
                searchTerm: [name, district, state, pin].filter(Boolean).join(', '),
              };
            });
          }
        }
      } catch {
        // Continue smoothly with Nominatim search
      }
    }

    // Query worldwide Nominatim directly (or India-first when a 6-digit Indian PIN code is detected)
    let items = isIndianPin ? await queryNominatim(true) : await queryNominatim(false);
    if (items.length === 0 && pinHintQueries.length > 0) {
      const primaryUrl = new URL('https://nominatim.openstreetmap.org/search');
      primaryUrl.searchParams.set('q', pinHintQueries[0].searchTerm);
      primaryUrl.searchParams.set('format', 'jsonv2');
      primaryUrl.searchParams.set('limit', '6');
      primaryUrl.searchParams.set('addressdetails', '1');
      const fallbackRes = await fetch(primaryUrl.toString(), {
        headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
      });
      if (fallbackRes.ok) {
        const data = (await fallbackRes.json()) as NominatimItem[];
        if (Array.isArray(data)) items = data;
      }
    }
    if (items.length === 0 && isIndianPin) {
      items = await queryNominatim(false);
    }

    let mapped = items
      .filter((it) => Number.isFinite(Number(it.lat)) && Number.isFinite(Number(it.lon)))
      .slice(0, 7)
      .map((it, idx) => {
        const full = it.display_name || it.name || q;
        const structured = extractStructuredAddress(it.address);
        return {
          id: String(it.place_id ?? `nom-${idx}`),
          label: full,
          shortLabel: buildShortLocationLabel(it.address, full.split(',').slice(0, 3).join(',')),
          ...structured,
          coordinates: { lat: Number(it.lat), lng: Number(it.lon) },
        };
      });

    // Gemini location intelligence fallback for any tiny village, spelling variation, or global landmark
    if (mapped.length === 0) {
      const ai = getGeminiLocationClient();
      if (ai) {
        try {
          const interaction = await ai.interactions.create({
            model: 'gemini-4-hydrogen',
            store: false,
            system_instruction:
              'You are a worldwide geographic resolver. Given any village, town, neighborhood, street, ZIP/PIN code, or landmark globally, return up to 3 most likely real geographic matches with accurate latitude/longitude, local area/town, state, and country.',
            input: `Resolve geographic location suggestions worldwide for: "${q}"`,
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
          // Return empty list if AI location lookup cannot resolve
        }
      }
    }

    // If India Post returned specific villages/localities for a PIN code and we have coordinates, prepend crisp village labels
    if (pinHintQueries.length > 0 && mapped.length > 0) {
      const baseCoords = mapped[0].coordinates;
      const pinEntries = pinHintQueries.slice(0, 3).map((hint, i) => ({
        id: `pin-${pinMatch![1]}-${i}`,
        label: hint.label,
        shortLabel: hint.shortLabel,
        area: hint.shortLabel.split(',')[0]?.trim(),
        town: hint.district,
        state: hint.state,
        country: 'India',
        coordinates: baseCoords,
      }));
      const merged = [...pinEntries, ...mapped].slice(0, 7);
      setCached(searchCache, cacheKey, merged, 10 * 60 * 1000);
      res.json({ results: merged });
      return;
    }

    setCached(searchCache, cacheKey, mapped, 10 * 60 * 1000);
    res.json({ results: mapped });
  } catch {
    res.status(502).json({ error: 'Location search is temporarily unavailable. Please try again.' });
  }
});

// Live nearby healthcare discovery around ANY coordinates (fallback when client Places API is unavailable or quota-limited)
locationRouter.get('/location/nearby-healthcare', async (req, res) => {
  const coords = parseCoords(req.query.lat, req.query.lng);
  if (!coords) {
    res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    return;
  }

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
  const targetCategory: ProviderCategory =
    rawTargetCategory === 'hospital' ? 'hospital' : 'doctor';

  const cacheKey = `${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}:${targetCategory}:${department || 'all'}`;
  const cached = getCached(nearbyCache, cacheKey);
  if (cached) {
    const recalculated = cached
      .map((p) => ({
        ...p,
        distanceKm: haversineDistanceKm(coords.lat, coords.lng, p.coordinates.lat, p.coordinates.lng),
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    res.json({ providers: recalculated, source: 'live-location' });
    return;
  }

  // Search ~28km box around the exact user coordinates
  const radiusDeg = 0.26;
  const tasks: Array<Promise<HealthcareProvider[]>> = department
    ? targetCategory === 'hospital'
      ? [
          fetchNominatimNearby(
            coords,
            `${DEPARTMENT_SEARCH_TERMS[department].query} hospital`,
            'hospital',
            0.35,
            department
          ),
          fetchNominatimNearby(coords, 'government hospital', 'hospital', 0.35, department),
        ]
      : [
          fetchNominatimNearby(
            coords,
            DEPARTMENT_SEARCH_TERMS[department].query,
            'doctor',
            radiusDeg,
            department
          ),
        ]
    : [
        fetchNominatimNearby(coords, 'doctor', 'doctor', radiusDeg),
        fetchNominatimNearby(coords, 'clinic', 'doctor', radiusDeg),
        fetchNominatimNearby(coords, 'hospital', 'hospital', radiusDeg),
        fetchNominatimNearby(coords, 'diagnostic', 'diagnostic', radiusDeg),
        fetchNominatimNearby(coords, 'pharmacy', 'pharmacy', radiusDeg),
        fetchNominatimNearby(coords, 'blood bank', 'blood_bank', 0.42),
      ];

  const batches = await Promise.all(tasks);
  let combined = batches.flat();

  // If sparse rural area worldwide has very few results in 28km, expand smoothly to ~55km
  if (!department && combined.length < 3) {
    const wideBatches = await Promise.all([
      fetchNominatimNearby(coords, 'hospital', 'hospital', 0.55),
      fetchNominatimNearby(coords, 'pharmacy', 'pharmacy', 0.55),
      fetchNominatimNearby(coords, 'clinic', 'doctor', 0.55),
    ]);
    combined = [...combined, ...wideBatches.flat()];
  }

  // Deduplicate by normalized name + proximity
  const seen = new Set<string>();
  const deduped: HealthcareProvider[] = [];
  for (const item of combined) {
    const key = `${item.category}:${item.name.en.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24)}:${item.coordinates.lat.toFixed(2)},${item.coordinates.lng.toFixed(2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }

  deduped.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

  if (deduped.length > 0) {
    setCached(nearbyCache, cacheKey, deduped, 5 * 60 * 1000);
  }

  res.json({ providers: deduped, source: 'live-location' });
});
