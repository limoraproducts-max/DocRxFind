import { Router } from 'express';
import type {
  BloodGroup,
  EmergencyResponsePayload,
  HealthcareProvider,
  ProviderCategory,
} from '../../src/types/healthcare.ts';
import {
  AMBULANCE_SERVICES,
  BLOOD_COMPATIBILITY,
  DEFAULT_USER_COORDS,
  INITIAL_PROVIDERS,
} from '../data/seedData.ts';
import { SYSTEM_BLUEPRINT } from '../schemas/collections.ts';

const VALID_BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const VALID_CATEGORIES: ProviderCategory[] = ['doctor', 'hospital', 'diagnostic', 'blood_bank'];

// In-memory directory store
const providersStore: HealthcareProvider[] = INITIAL_PROVIDERS.map((p) => ({
  ...p,
  reviews: [...p.reviews],
}));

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

function parseCoords(latParam: unknown, lngParam: unknown): { lat: number; lng: number } {
  const lat = Number(latParam);
  const lng = Number(lngParam);
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    return { lat, lng };
  }
  return DEFAULT_USER_COORDS;
}

function attachDistance(provider: HealthcareProvider, origin: { lat: number; lng: number }): HealthcareProvider {
  return {
    ...provider,
    distanceKm: haversineDistanceKm(origin.lat, origin.lng, provider.coordinates.lat, provider.coordinates.lng),
  };
}

export const healthcareRouter = Router();

healthcareRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'doctors-khoj-api' });
});

healthcareRouter.get('/providers', (req, res) => {
  const origin = parseCoords(req.query.lat, req.query.lng);
  const category = typeof req.query.category === 'string' ? req.query.category : 'all';
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const openNowOnly = req.query.openNow === 'true';
  const sortBy = typeof req.query.sort === 'string' ? req.query.sort : 'distance';
  const bloodGroup = typeof req.query.bloodGroup === 'string' ? (req.query.bloodGroup as BloodGroup) : undefined;

  let results = providersStore.map((p) => attachDistance(p, origin));

  if (category !== 'all' && VALID_CATEGORIES.includes(category as ProviderCategory)) {
    results = results.filter((p) => p.category === category);
  }

  if (openNowOnly) {
    results = results.filter((p) => p.isOpenNow || p.is24x7);
  }

  if (bloodGroup && VALID_BLOOD_GROUPS.includes(bloodGroup) && category === 'blood_bank') {
    results = results.filter((p) =>
      p.bloodInventory?.some((item) => item.group === bloodGroup && item.unitsAvailable > 0)
    );
  }

  if (query.length > 0) {
    results = results.filter((p) => {
      const searchable = [
        p.name.en,
        p.name.bn,
        p.name.hi,
        p.specialty.en,
        p.specialty.bn,
        p.specialty.hi,
        p.qualifications ?? '',
        p.address.en,
        p.address.bn,
        p.address.hi,
        p.facilityName?.en ?? '',
        ...p.services.flatMap((s) => [s.en, s.bn, s.hi]),
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }

  if (sortBy === 'rating') {
    results.sort((a, b) => b.rating - a.rating || (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
  } else if (sortBy === 'fee') {
    results.sort((a, b) => a.feeMin - b.feeMin || (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
  } else {
    results.sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
  }

  res.json({
    origin,
    total: results.length,
    providers: results,
  });
});

healthcareRouter.get('/providers/:id', (req, res) => {
  const origin = parseCoords(req.query.lat, req.query.lng);
  const found = providersStore.find((p) => p.id === req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Healthcare provider not found' });
    return;
  }
  res.json(attachDistance(found, origin));
});

healthcareRouter.post('/providers/:id/reviews', (req, res) => {
  const found = providersStore.find((p) => p.id === req.params.id);
  if (!found) {
    res.status(404).json({ error: 'Healthcare provider not found' });
    return;
  }

  const rawName = typeof req.body?.patientName === 'string' ? req.body.patientName.trim() : '';
  const rawComment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
  const rating = Number(req.body?.rating);

  if (rawName.length < 2 || rawName.length > 60) {
    res.status(400).json({ error: 'Please enter a valid name (2-60 characters).' });
    return;
  }
  if (rawComment.length < 5 || rawComment.length > 500) {
    res.status(400).json({ error: 'Please enter a helpful review (5-500 characters).' });
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    return;
  }

  const newReview = {
    id: `rev-${Date.now()}`,
    patientName: rawName,
    rating,
    date: new Date().toISOString().slice(0, 10),
    verifiedVisit: true,
    comment: rawComment,
  };

  found.reviews.unshift(newReview);
  const totalScore = found.rating * found.reviewCount + rating;
  found.reviewCount += 1;
  found.rating = Math.round((totalScore / found.reviewCount) * 10) / 10;

  res.status(201).json({
    review: newReview,
    rating: found.rating,
    reviewCount: found.reviewCount,
  });
});

healthcareRouter.get('/emergency', (req, res) => {
  const origin = parseCoords(req.query.lat, req.query.lng);
  const requestedGroup = typeof req.query.bloodGroup === 'string' ? (req.query.bloodGroup as BloodGroup) : 'O+';
  const userBloodGroup: BloodGroup = VALID_BLOOD_GROUPS.includes(requestedGroup) ? requestedGroup : 'O+';
  const compatibleGroups = BLOOD_COMPATIBILITY[userBloodGroup];

  const emergencyHospitals = providersStore
    .filter((p) => p.category === 'hospital' && p.is24x7)
    .map((p) => attachDistance(p, origin))
    .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));

  const matchingBloodBanks = providersStore
    .filter((p) => p.category === 'blood_bank')
    .map((p) => {
      const withDist = attachDistance(p, origin);
      const exactMatch = p.bloodInventory?.find((item) => item.group === userBloodGroup);
      const compatibleUnits =
        p.bloodInventory
          ?.filter((item) => compatibleGroups.includes(item.group))
          .reduce((sum, item) => sum + item.unitsAvailable, 0) ?? 0;

      return {
        ...withDist,
        matchingUnits: exactMatch ? exactMatch.unitsAvailable : compatibleUnits,
        compatibleGroups,
      };
    })
    .sort((a, b) => {
      if (a.matchingUnits > 0 && b.matchingUnits === 0) return -1;
      if (a.matchingUnits === 0 && b.matchingUnits > 0) return 1;
      return (a.distanceKm ?? 99) - (b.distanceKm ?? 99);
    });

  const payload: EmergencyResponsePayload = {
    userBloodGroup,
    ambulances: AMBULANCE_SERVICES,
    emergencyHospitals,
    matchingBloodBanks,
  };

  res.json(payload);
});

healthcareRouter.get('/blueprint', (_req, res) => {
  res.json(SYSTEM_BLUEPRINT);
});
