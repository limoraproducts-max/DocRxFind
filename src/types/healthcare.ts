export type LanguageCode = 'en' | 'bn' | 'hi';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export type ProviderCategory = 'doctor' | 'hospital' | 'diagnostic' | 'blood_bank' | 'pharmacy';

export type DepartmentId =
  | 'cardiology'
  | 'oncology'
  | 'dental'
  | 'neurology'
  | 'orthopedics'
  | 'general_medicine'
  | 'pediatrics'
  | 'gynecology'
  | 'ophthalmology'
  | 'ent'
  | 'dermatology'
  | 'gastroenterology'
  | 'pulmonology'
  | 'nephrology'
  | 'endocrinology'
  | 'psychiatry'
  | 'urology'
  | 'general_surgery';

export type DoctorReachTier = 'nearby' | 'regional' | 'national_top';

export interface LocalizedText {
  en: string;
  bn: string;
  hi: string;
}

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface VisitingSchedule {
  days: LocalizedText;
  hours: string;
  is24x7?: boolean;
}

export interface PatientReview {
  id: string;
  patientName: string;
  rating: number;
  date: string;
  verifiedVisit: boolean;
  comment: string;
}

export interface BloodInventoryItem {
  group: BloodGroup;
  unitsAvailable: number;
  lastUpdated: string;
}

export type HospitalOwnership = 'government' | 'private';

export interface HospitalBedAvailability {
  generalAvailable: number;
  generalTotal: number;
  icuAvailable: number;
  icuTotal: number;
  emergencyAvailable: number;
  emergencyTotal: number;
  status: 'available' | 'limited' | 'full' | 'call_to_confirm';
  lastUpdated: string;
}

export interface DiseaseCostEstimate {
  opdMin: number;
  opdMax: number;
  wardPerDayMin: number;
  wardPerDayMax: number;
  treatmentMin: number;
  treatmentMax: number;
  packageNote: LocalizedText;
}

export interface HealthcareProvider {
  id: string;
  category: ProviderCategory;
  departmentId?: DepartmentId;
  supportedDepartments?: DepartmentId[];
  hospitalType?: HospitalOwnership;
  bedAvailability?: HospitalBedAvailability;
  departmentCosts?: Partial<Record<DepartmentId, DiseaseCostEstimate>>;
  govtSchemes?: string[];
  reachTier?: DoctorReachTier;
  cityLabel?: LocalizedText;
  name: LocalizedText;
  specialty: LocalizedText;
  qualifications?: string;
  experienceYears?: number;
  registrationNumber?: string;
  facilityName?: LocalizedText;
  address: LocalizedText;
  landmark?: LocalizedText;
  coordinates: GeoCoordinates;
  distanceKm?: number;
  phone: string;
  whatsapp: string;
  emergencyPhone?: string;
  visitingHours: VisitingSchedule[];
  isOpenNow: boolean;
  is24x7: boolean;
  feeMin: number;
  feeMax?: number;
  feeLabel: LocalizedText;
  rating: number;
  reviewCount: number;
  verified: boolean;
  wheelchairAccessible: boolean;
  languagesSpoken: string[];
  services: LocalizedText[];
  bloodInventory?: BloodInventoryItem[];
  imageUrl?: string;
  isLiveResult?: boolean;
  googleMapsUri?: string;
  reviews: PatientReview[];
}

export interface AmbulanceService {
  id: string;
  name: LocalizedText;
  type: 'government' | 'icu_cardiac' | 'private_24x7';
  phone: string;
  responseEstimateMins: number;
  coverageArea: LocalizedText;
  isFree?: boolean;
}

export interface EmergencyResponsePayload {
  userBloodGroup: BloodGroup;
  ambulances: AmbulanceService[];
  emergencyHospitals: HealthcareProvider[];
  matchingBloodBanks: Array<
    HealthcareProvider & {
      matchingUnits: number;
      compatibleGroups: BloodGroup[];
    }
  >;
}

export interface UserProfile {
  id: string;
  fullName: string;
  age?: number;
  mobileNumber?: string;
  address?: string;
  hasHealthIssue?: boolean;
  healthIssueDetails?: string;
  bloodGroup: BloodGroup;
  preferredLanguage: LanguageCode;
  largeTextMode: boolean;
  savedProviderIds: string[];
  emergencyContactName: string;
  emergencyContactPhone: string;
}

export interface ContactMessageRecord {
  id: string;
  uid: string;
  senderName: string;
  mobileNumber: string;
  subject: string;
  message: string;
  status: 'submitted';
  createdAtText: string;
}

export interface CollectionFieldSpec {
  field: string;
  type: string;
  required: boolean;
  indexed?: boolean;
  description: string;
}

export interface CollectionSchemaSpec {
  collectionName: string;
  title: string;
  purpose: string;
  indexes: string[];
  relationships: string[];
  fields: CollectionFieldSpec[];
  mongooseCode: string;
  sampleDocument: Record<string, unknown>;
}

export interface WireframeScreenSpec {
  stepNumber: number;
  screenName: string;
  route: string;
  clickDepth: string;
  primaryGoal: string;
  keyElements: string[];
  accessibilityNotes: string;
  userActions: string[];
  asciiWireframe: string;
}

export interface SystemBlueprintData {
  appName: string;
  architectureSummary: {
    layers: Array<{
      name: string;
      technology: string;
      responsibilities: string[];
    }>;
    threeClickFlow: string[];
    entityRelationships: Array<{
      from: string;
      to: string;
      cardinality: string;
      foreignKey: string;
      purpose: string;
    }>;
  };
  collections: CollectionSchemaSpec[];
  wireframes: WireframeScreenSpec[];
}
