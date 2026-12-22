import { useCallback, useEffect, useRef, useState } from 'react';
import { SPECIALIST_DOCTORS, type DepartmentSlug, type DistrictOption } from '../data/doctorsKhojData';
import { fetchPhotonNearbyClient } from '../lib/locationSearch';
import type { HealthcareProvider, ProviderCategory } from '../types/healthcare';

export interface HyperLocalClinicResult {
  id: string;
  name: string;
  specialtyEn: string;
  specialtyBn: string;
  address: string;
  distanceKm: number;
  phone: string;
  lat: number;
  lng: number;
  googleMapsUri: string;
  category: ProviderCategory;
  is24x7: boolean;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function useHyperLocalDoctors(
  location: DistrictOption,
  department?: DepartmentSlug
) {
  const [liveClinics, setLiveClinics] = useState<HyperLocalClinicResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>('');
  const [refreshTick, setRefreshTick] = useState(0);
  const forceFreshRef = useRef(false);

  const refreshNow = useCallback(() => {
    forceFreshRef.current = true;
    setRefreshTick((t) => t + 1);
  }, []);

  // Automatic silent hyper-local refresh every 60 seconds while app tab is visible
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setRefreshTick((t) => t + 1);
      }
    }, 60000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const shouldForceFresh = forceFreshRef.current;
    forceFreshRef.current = false;

    const fetchNearby = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          lat: String(location.lat),
          lng: String(location.lng),
          location: location.fullLabel || location.nameEn,
        });
        if (department) {
          params.set('department', department);
        }
        if (shouldForceFresh) {
          params.set('nocache', '1');
        }

        let rawProviders: HealthcareProvider[] = [];
        let fetchedIso = new Date().toISOString();
        try {
          const res = await fetch(`/api/location/nearby-healthcare?${params.toString()}`, {
            signal: controller.signal,
            cache: 'no-store',
          });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            const data = (await res.json()) as {
              providers?: HealthcareProvider[];
              fetchedAt?: string;
            };
            if (Array.isArray(data.providers)) {
              rawProviders = data.providers;
            }
            if (typeof data.fetchedAt === 'string') {
              fetchedIso = data.fetchedAt;
            }
          }
        } catch {
          // Backend unreachable (e.g. static host / APK WebView) -> direct Photon fallback below
        }

        if (!active) return;

        // Direct CORS Photon fallback when backend returned empty or is unreachable
        if (rawProviders.length === 0) {
          rawProviders = await fetchPhotonNearbyClient(
            location.lat,
            location.lng,
            controller.signal
          );
          fetchedIso = new Date().toISOString();
        }

        if (!active) return;

        const allowedCategories: ProviderCategory[] = department
          ? ['doctor', 'hospital']
          : ['doctor', 'hospital', 'diagnostic', 'pharmacy', 'blood_bank'];

        let mapped: HyperLocalClinicResult[] = rawProviders
          .filter((p) => allowedCategories.includes(p.category))
          .slice(0, 24)
          .map((p) => ({
            id: p.id,
            name: p.name.en,
            specialtyEn: p.specialty.en,
            specialtyBn: p.specialty.bn,
            address: p.address.en,
            distanceKm:
              typeof p.distanceKm === 'number'
                ? p.distanceKm
                : calculateDistanceKm(
                    location.lat,
                    location.lng,
                    p.coordinates.lat,
                    p.coordinates.lng
                  ),
            phone: p.phone || '',
            lat: p.coordinates.lat,
            lng: p.coordinates.lng,
            googleMapsUri:
              p.googleMapsUri ||
              `https://www.google.com/maps/dir/?api=1&destination=${p.coordinates.lat},${p.coordinates.lng}`,
            category: p.category,
            is24x7: p.is24x7,
          }));

        // Final offline-safe fallback: sort curated doctors by distance from selected locality
        if (mapped.length === 0) {
          mapped = SPECIALIST_DOCTORS.filter((d) => !department || d.departmentId === department)
            .map((doc) => ({
              id: `curated-${doc.id}`,
              name: doc.name,
              specialtyEn: doc.hospital,
              specialtyBn: doc.nameBn,
              address: `${doc.hospital}, ${doc.area}`,
              distanceKm: calculateDistanceKm(location.lat, location.lng, doc.lat, doc.lng),
              phone: doc.phone,
              lat: doc.lat,
              lng: doc.lng,
              googleMapsUri: `https://www.google.com/maps/dir/?api=1&destination=${doc.lat},${doc.lng}`,
              category: 'doctor' as ProviderCategory,
              is24x7: false,
            }))
            .sort((a, b) => a.distanceKm - b.distanceKm)
            .slice(0, 10);
        }

        setLiveClinics(mapped);
        setLastUpdatedAt(fetchedIso);
      } catch {
        if (active) setLiveClinics([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchNearby();

    return () => {
      active = false;
      controller.abort();
    };
  }, [location.lat, location.lng, location.nameEn, location.fullLabel, department, refreshTick]);

  return { liveClinics, loading, lastUpdatedAt, refreshNow };
}
