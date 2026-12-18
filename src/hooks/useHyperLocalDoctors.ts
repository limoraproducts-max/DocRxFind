import { useEffect, useState } from 'react';
import type { DepartmentSlug, DistrictOption } from '../data/doctorsKhojData';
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

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const fetchNearby = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          lat: String(location.lat),
          lng: String(location.lng),
        });
        if (department) {
          params.set('department', department);
        }

        const res = await fetch(`/api/location/nearby-healthcare?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          if (active) setLiveClinics([]);
          return;
        }
        const data = (await res.json()) as { providers?: HealthcareProvider[] };
        if (!active) return;

        const allowedCategories: ProviderCategory[] = department
          ? ['doctor', 'hospital']
          : ['doctor', 'hospital', 'diagnostic', 'pharmacy', 'blood_bank'];

        const mapped: HyperLocalClinicResult[] = (data.providers || [])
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

        setLiveClinics(mapped);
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
  }, [location.lat, location.lng, department]);

  return { liveClinics, loading };
}
