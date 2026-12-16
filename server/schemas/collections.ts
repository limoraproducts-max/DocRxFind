import type { SystemBlueprintData } from '../../src/types/healthcare.ts';

export const SYSTEM_BLUEPRINT: SystemBlueprintData = {
  appName: 'Doctors Khoj',
  architectureSummary: {
    layers: [
      {
        name: 'Presentation Layer (Elderly-First Accessible PWA)',
        technology: 'React 19 + TypeScript + Tailwind CSS v4 + Multilingual i18n (English / বাংলা / हिन्दी)',
        responsibilities: [
          'WCAG AA/AAA high-contrast surfaces, minimum 48px touch hitboxes, and one-tap Large Text mode',
          'Offline-first localStorage sync for saved favorite doctors, blood group, and family ICE numbers',
          'Sticky red Emergency SOS button visible across every screen for 1-tap crisis access',
          'Integrated Google Maps JS API (@vis.gl/react-google-maps) with modern Routes API polylines',
        ],
      },
      {
        name: 'API & Geo-Proximity Service Layer',
        technology: 'Node.js + Express REST API + MongoDB 2dsphere / Haversine Distance Engine',
        responsibilities: [
          'Unified geospatial search endpoint (/api/providers) supporting radius, specialty, open-now, and fee sorting',
          'Emergency aggregation endpoint (/api/emergency) returning nearest 24/7 hospitals, ambulances, and blood-group-matched banks',
          'Appointment serial inquiry & verified patient review management with atomic rating aggregation',
          'User profile & bookmark synchronization (/api/user/profile) with offline fallback',
        ],
      },
      {
        name: 'MongoDB / Mongoose Data Layer (5 Core Collections + Appointments)',
        technology: 'MongoDB + Mongoose ODM with GeoJSON 2dsphere & Compound Indexes',
        responsibilities: [
          'Users: Blood group, preferred regional language, accessibility flags, bookmarked providers, ICE contact',
          'Doctors: Medical degrees, experience, hospital/chamber refs, visiting hours, fees, direct Call/WhatsApp',
          'Hospitals: 24/7 emergency flag, ICU/Trauma departments, linked doctors, ER reception & ambulance numbers',
          'DiagnosticCenters: NABL accreditation, test cost catalog, home sample pickup, linked referral doctors',
          'BloodBanks: Live blood group unit inventory (A+..O-) with compatibility matching & 24/7 issue desk',
        ],
      },
    ],
    threeClickFlow: [
      'Click 1 (Home Screen): Tap a large Category tile (Doctors, Hospitals, Diagnostics, Blood Banks) or type in the high-contrast search bar',
      'Click 2 (Search & Filter Results): Scan verified qualifications, experience, distance, visiting hours, and fee directly on uncluttered result cards',
      'Click 3 (Details & Direct Action): Open the Doctor/Hospital Profile or immediately tap Call Now, WhatsApp Serial Inquiry, or Google Maps Directions',
    ],
    entityRelationships: [
      {
        from: 'Doctor',
        to: 'Hospital',
        cardinality: 'Many-to-Many (M:N)',
        foreignKey: 'chambers[].hospitalId -> Hospital._id',
        purpose: 'Links doctors to multiple hospital OPD chambers and private clinics with independent visiting schedules and GeoJSON coordinates.',
      },
      {
        from: 'User',
        to: 'Doctor / Hospital / DiagnosticCenter / BloodBank',
        cardinality: 'One-to-Many (Polymorphic Ref)',
        foreignKey: 'savedProviders[].providerId + refModel',
        purpose: 'Enables offline-accessible bookmarking of favorite family doctors and emergency contacts.',
      },
      {
        from: 'Appointment (Serial Inquiry)',
        to: 'User, Doctor, Hospital, DiagnosticCenter',
        cardinality: 'Many-to-One (N:1)',
        foreignKey: 'userId -> User._id, doctorId -> Doctor._id, hospitalId -> Hospital._id',
        purpose: 'Tracks OPD serial bookings, WhatsApp inquiry handoffs, diagnostic home collections, and verified visit reviews.',
      },
      {
        from: 'Hospital',
        to: 'BloodBank',
        cardinality: 'Many-to-Many (M:N)',
        foreignKey: 'partnerBloodBankIds[] -> BloodBank._id',
        purpose: 'Speeds up Emergency SOS routing by pairing nearest 24/7 ER hospitals with nearby compatible blood inventory.',
      },
    ],
  },
  collections: [
    {
      collectionName: 'users',
      title: '1. User Model (Mongoose)',
      purpose: 'Stores user identity, blood group for SOS matching, accessibility preferences (Large Text & language), ICE family contact, and polymorphic bookmarks.',
      indexes: ['phone (unique)', 'bloodGroup', 'homeLocation (2dsphere)'],
      relationships: [
        'References Doctor, Hospital, DiagnosticCenter, and BloodBank via savedProviders.providerId (refPath)',
        'Referenced by Appointment.userId and Review.userId',
      ],
      fields: [
        { field: '_id', type: 'ObjectId', required: true, indexed: true, description: 'MongoDB primary key' },
        { field: 'fullName', type: 'String', required: true, description: 'Patient or family caregiver full name' },
        { field: 'phone', type: 'String', required: true, indexed: true, description: 'Unique E.164 mobile number' },
        { field: 'bloodGroup', type: 'Enum(A+..O-)', required: true, indexed: true, description: 'Drives Emergency SOS blood bank matching' },
        { field: 'preferredLanguage', type: 'Enum(en|bn|hi)', required: true, description: 'English, Bengali, or Hindi UI preference' },
        { field: 'accessibility.largeText', type: 'Boolean', required: true, description: 'Persists senior-friendly enlarged typography' },
        { field: 'homeLocation', type: 'GeoJSON Point', required: false, indexed: true, description: '2dsphere indexed home location fallback' },
        { field: 'savedProviders', type: 'Array<{ providerId, providerModel }>', required: true, description: 'Polymorphic favorites synced for offline access' },
        { field: 'emergencyContact', type: '{ name, phone, relation }', required: false, description: 'One-tap family ICE contact' },
      ],
      mongooseCode: `import mongoose, { Schema } from 'mongoose';

const GeoPointSchema = new Schema({
  type: { type: String, enum: ['Point'], default: 'Point', required: true },
  coordinates: { type: [Number], required: true }, // [longitude, latitude]
}, { _id: false });

const UserSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 80 },
  phone: { type: String, required: true, unique: true, index: true },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    required: true,
    index: true,
  },
  preferredLanguage: { type: String, enum: ['en', 'bn', 'hi'], default: 'en' },
  accessibility: {
    largeText: { type: Boolean, default: false },
    highContrast: { type: Boolean, default: true },
  },
  homeLocation: { type: GeoPointSchema, index: '2dsphere' },
  savedProviders: [{
    providerId: { type: Schema.Types.ObjectId, required: true, refPath: 'savedProviders.providerModel' },
    providerModel: { type: String, required: true, enum: ['Doctor', 'Hospital', 'DiagnosticCenter', 'BloodBank'] },
    savedAt: { type: Date, default: Date.now },
  }],
  emergencyContact: {
    name: { type: String, trim: true },
    phone: { type: String, trim: true },
    relation: { type: String, trim: true },
  },
}, { timestamps: true });

export const UserModel = mongoose.model('User', UserSchema);`,
      sampleDocument: {
        _id: '6752a1b4e91f0012a8c00001',
        fullName: 'Subrata Chatterjee',
        phone: '+919830011223',
        bloodGroup: 'O+',
        preferredLanguage: 'bn',
        accessibility: { largeText: true, highContrast: true },
        savedProviders: [{ providerId: '6752a1b4e91f0012a8c00101', providerModel: 'Doctor' }],
        emergencyContact: { name: 'Ananya Chatterjee', phone: '+919830099887', relation: 'Daughter' },
      },
    },
    {
      collectionName: 'doctors',
      title: '2. Doctor Model (Mongoose)',
      purpose: 'Stores specialist doctors, degrees, years of experience, verified registration IDs, multi-chamber geospatial locations, visiting hours, consultation fees, and appointment slots.',
      indexes: ['chambers.location (2dsphere)', 'specialty.en + isOpenNow', 'rating (-1) + consultationFee (1)'],
      relationships: [
        'Links to Hospital via chambers[].hospitalId (ObjectId ref: Hospital)',
        'Referenced by Appointment.doctorId and User.savedProviders',
      ],
      fields: [
        { field: 'name / specialty', type: '{ en, bn, hi }', required: true, indexed: true, description: 'Multilingual doctor name and specialty' },
        { field: 'qualifications', type: 'String', required: true, description: 'Degrees (MBBS, MD, DM, MS)' },
        { field: 'experienceYears', type: 'Number', required: true, description: 'Verified years of clinical experience' },
        { field: 'registrationNumber', type: 'String', required: true, indexed: true, description: 'Medical Council registration number' },
        { field: 'chambers[]', type: 'Subdocument[]', required: true, indexed: true, description: 'Linked Hospital ref, address, 2dsphere GeoPoint, phone, WhatsApp, visiting hours' },
        { field: 'consultationFee', type: 'Number', required: true, description: 'OPD consultation fee estimate in INR' },
        { field: 'rating / reviewCount', type: 'Number', required: true, description: 'Verified patient rating summary' },
        { field: 'wheelchairAccessible', type: 'Boolean', required: true, description: 'Senior accessibility flag' },
      ],
      mongooseCode: `const ChamberSchema = new Schema({
  hospitalId: { type: Schema.Types.ObjectId, ref: 'Hospital', default: null },
  chamberName: { en: String, bn: String, hi: String },
  address: { en: { type: String, required: true }, bn: String, hi: String },
  landmark: { en: String, bn: String, hi: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  phone: { type: String, required: true },
  whatsapp: { type: String, required: true },
  visitingHours: [{
    days: { en: String, bn: String, hi: String },
    openTime: String,
    closeTime: String,
    maxSerialsPerSession: { type: Number, default: 25 },
  }],
  wheelchairAccessible: { type: Boolean, default: true },
});

const DoctorSchema = new Schema({
  name: { en: { type: String, required: true }, bn: String, hi: String },
  specialty: { en: { type: String, required: true, index: true }, bn: String, hi: String },
  qualifications: { type: String, required: true },
  experienceYears: { type: Number, required: true, min: 0 },
  registrationNumber: { type: String, required: true, unique: true },
  consultationFee: { type: Number, required: true, min: 0 },
  languagesSpoken: [{ type: String }],
  chambers: { type: [ChamberSchema], required: true },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  verified: { type: Boolean, default: true },
  isOpenNow: { type: Boolean, default: true, index: true },
}, { timestamps: true });

DoctorSchema.index({ 'chambers.location': '2dsphere' });
DoctorSchema.index({ 'specialty.en': 1, isOpenNow: 1, rating: -1 });

export const DoctorModel = mongoose.model('Doctor', DoctorSchema);`,
      sampleDocument: {
        _id: '6752a1b4e91f0012a8c00101',
        name: { en: 'Dr. Arindam Sen', bn: 'ডাঃ অরিন্দম সেন', hi: 'डॉ. अरिंदम सेन' },
        specialty: { en: 'Cardiology', bn: 'হৃদরোগ বিশেষজ্ঞ', hi: 'हृदय रोग विशेषज्ञ' },
        qualifications: 'MBBS, MD (Medicine), DM (Cardiology)',
        experienceYears: 19,
        registrationNumber: 'WBMC-44821',
        consultationFee: 800,
        chambers: [{ hospitalId: '6752a1b4e91f0012a8c00201', location: { type: 'Point', coordinates: [88.3639, 22.5176] } }],
      },
    },
    {
      collectionName: 'hospitals',
      title: '3. Hospital Model (Mongoose)',
      purpose: 'Stores multi-specialty and 24/7 emergency hospitals with geospatial 2dsphere index, direct ER & reception numbers, ambulance availability, and linked doctors/blood banks.',
      indexes: ['location (2dsphere)', 'is24x7Emergency + hasICU', 'rating (-1)'],
      relationships: [
        'Links to affiliated Doctors (doctorIds[]) and partner BloodBanks (partnerBloodBankIds[])',
        'Referenced by Doctor.chambers[].hospitalId and Appointment.hospitalId',
      ],
      fields: [
        { field: 'name / address', type: '{ en, bn, hi }', required: true, description: 'Multilingual hospital name and full street address' },
        { field: 'location', type: 'GeoJSON Point', required: true, indexed: true, description: '2dsphere coordinates for nearest ER sorting' },
        { field: 'is24x7Emergency', type: 'Boolean', required: true, indexed: true, description: 'Primary filter for Emergency SOS modal' },
        { field: 'emergencyPhone / receptionPhone', type: 'String', required: true, description: 'Direct 1-tap ER casualty and OPD lines' },
        { field: 'whatsapp', type: 'String', required: true, description: 'Quick admission / OPD inquiry number' },
        { field: 'erEstimateFee', type: '{ min, max }', required: true, description: 'Transparent ER triage / OPD cost range' },
        { field: 'partnerBloodBankIds', type: 'ObjectId[]', required: false, description: 'Ref to BloodBank collection' },
      ],
      mongooseCode: `const HospitalSchema = new Schema({
  name: { en: { type: String, required: true }, bn: String, hi: String },
  address: { en: { type: String, required: true }, bn: String, hi: String },
  landmark: { en: String, bn: String, hi: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  is24x7Emergency: { type: Boolean, default: true, index: true },
  hasICU: { type: Boolean, default: true },
  hasAmbulance: { type: Boolean, default: true },
  emergencyPhone: { type: String, required: true },
  receptionPhone: { type: String, required: true },
  whatsapp: { type: String, required: true },
  departments: [{ en: String, bn: String, hi: String }],
  erEstimateFee: { min: Number, max: Number },
  wheelchairAccessible: { type: Boolean, default: true },
  partnerBloodBankIds: [{ type: Schema.Types.ObjectId, ref: 'BloodBank' }],
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  verified: { type: Boolean, default: true },
}, { timestamps: true });

HospitalSchema.index({ location: '2dsphere' });
HospitalSchema.index({ is24x7Emergency: 1, hasICU: 1 });

export const HospitalModel = mongoose.model('Hospital', HospitalSchema);`,
      sampleDocument: {
        _id: '6752a1b4e91f0012a8c00201',
        name: { en: 'SouthCity 24/7 Emergency & Trauma Hospital' },
        is24x7Emergency: true,
        emergencyPhone: '+91 33 6620 4108',
        location: { type: 'Point', coordinates: [88.3596, 22.5015] },
      },
    },
    {
      collectionName: 'diagnostic_centers',
      title: '4. Diagnostic Center Model (Mongoose)',
      purpose: 'Stores NABL pathology labs and imaging centers with test cost catalog, senior home sample pickup flag, and geospatial search support.',
      indexes: ['location (2dsphere)', 'tests.testName', 'homeCollectionAvailable'],
      relationships: [
        'Optional affiliation with Hospital (affiliatedHospitalId)',
        'Referenced by Appointment.diagnosticCenterId for lab test & home collection booking',
      ],
      fields: [
        { field: 'name / accreditation', type: 'LocalizedText + String', required: true, description: 'Facility name and NABL / ISO code' },
        { field: 'location', type: 'GeoJSON Point', required: true, indexed: true, description: '2dsphere coordinates for proximity sorting' },
        { field: 'tests[]', type: 'Array<{ testName, priceEstimate, fastingRequired }>', required: true, description: 'Structured test menu and transparent pricing' },
        { field: 'homeCollectionAvailable', type: 'Boolean', required: true, indexed: true, description: 'Home blood draw availability for seniors' },
        { field: 'visitingHours', type: 'VisitingSchedule[]', required: true, description: 'Morning fasting test & report timings' },
        { field: 'phone / whatsapp', type: 'String', required: true, description: 'Direct booking and PDF report WhatsApp' },
      ],
      mongooseCode: `const DiagnosticCenterSchema = new Schema({
  name: { en: { type: String, required: true }, bn: String, hi: String },
  accreditation: { type: String, trim: true }, // e.g., NABL-MC-2814
  address: { en: { type: String, required: true }, bn: String, hi: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: { type: [Number], required: true },
  },
  phone: { type: String, required: true },
  whatsapp: { type: String, required: true },
  homeCollectionAvailable: { type: Boolean, default: false, index: true },
  tests: [{
    testName: { en: String, bn: String, hi: String },
    category: { type: String, enum: ['Pathology', 'Radiology', 'Cardiology'] },
    priceEstimate: { type: Number, required: true },
    fastingRequired: { type: Boolean, default: false },
  }],
  priceRange: { min: Number, max: Number },
  affiliatedHospitalId: { type: Schema.Types.ObjectId, ref: 'Hospital', default: null },
  visitingHours: [{ days: { en: String, bn: String, hi: String }, hours: String }],
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  verified: { type: Boolean, default: true },
}, { timestamps: true });

DiagnosticCenterSchema.index({ location: '2dsphere' });

export const DiagnosticCenterModel = mongoose.model('DiagnosticCenter', DiagnosticCenterSchema);`,
      sampleDocument: {
        _id: '6752a1b4e91f0012a8c00301',
        name: { en: 'Suraksha NABL Pathology & Imaging' },
        accreditation: 'NABL-MC-2814',
        homeCollectionAvailable: true,
        priceRange: { min: 350, max: 3200 },
      },
    },
    {
      collectionName: 'blood_banks',
      title: '5. Blood Bank & Appointment Models (Mongoose)',
      purpose: 'Tracks licensed 24/7 blood banks with live unit counts per blood group for SOS matching, plus the Appointment/Serial Inquiry schema linking Users to Providers.',
      indexes: ['location (2dsphere)', 'inventory.group + inventory.unitsAvailable', 'appointments: doctorId + appointmentDate'],
      relationships: [
        'BloodBank linked to Hospital via hospitalId (optional for hospital-attached banks)',
        'Appointment links User -> Doctor / Hospital / DiagnosticCenter with serial numbers & WhatsApp status',
      ],
      fields: [
        { field: 'licenseNumber', type: 'String', required: true, indexed: true, description: 'Government Blood Bank license ID' },
        { field: 'is24x7', type: 'Boolean', required: true, indexed: true, description: '24-hour emergency blood issue desk flag' },
        { field: 'inventory[]', type: 'Array<{ group, component, unitsAvailable, lastUpdated }>', required: true, indexed: true, description: 'Live stock per blood group (A+..O-)' },
        { field: 'location', type: 'GeoJSON Point', required: true, indexed: true, description: '2dsphere index for SOS nearest-match queries' },
        { field: 'Appointment.serialNumber', type: 'Number', required: true, description: 'Assigned OPD serial token for doctor chambers' },
        { field: 'Appointment.channel', type: 'Enum(phone|whatsapp|in_app)', required: true, description: 'Tracks how the patient booked their inquiry' },
      ],
      mongooseCode: `const BloodBankSchema = new Schema({
  name: { en: { type: String, required: true }, bn: String, hi: String },
  licenseNumber: { type: String, required: true, unique: true },
  hospitalId: { type: Schema.Types.ObjectId, ref: 'Hospital', default: null },
  address: { en: { type: String, required: true }, bn: String, hi: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point', required: true },
    coordinates: { type: [Number], required: true },
  },
  is24x7: { type: Boolean, default: true, index: true },
  emergencyPhone: { type: String, required: true },
  whatsapp: { type: String, required: true },
  processingFeeEstimate: { min: Number, max: Number },
  inventory: [{
    group: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: true },
    component: { type: String, enum: ['WholeBlood', 'PRBC', 'Platelets', 'Plasma'], default: 'PRBC' },
    unitsAvailable: { type: Number, required: true, min: 0 },
    lastUpdated: { type: Date, default: Date.now },
  }],
  verified: { type: Boolean, default: true },
}, { timestamps: true });

BloodBankSchema.index({ location: '2dsphere' });
BloodBankSchema.index({ 'inventory.group': 1, 'inventory.unitsAvailable': -1 });

// Appointment & Serial Inquiry Management Model
const AppointmentSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor', index: true },
  hospitalId: { type: Schema.Types.ObjectId, ref: 'Hospital' },
  diagnosticCenterId: { type: Schema.Types.ObjectId, ref: 'DiagnosticCenter' },
  appointmentDate: { type: Date, required: true, index: true },
  serialNumber: { type: Number },
  bookingChannel: { type: String, enum: ['whatsapp', 'direct_call', 'in_app'], default: 'whatsapp' },
  status: { type: String, enum: ['requested', 'confirmed', 'completed', 'cancelled'], default: 'requested' },
  patientNotes: { type: String, maxlength: 300 },
}, { timestamps: true });

AppointmentSchema.index({ doctorId: 1, appointmentDate: 1 });

export const BloodBankModel = mongoose.model('BloodBank', BloodBankSchema);
export const AppointmentModel = mongoose.model('Appointment', AppointmentSchema);`,
      sampleDocument: {
        _id: '6752a1b4e91f0012a8c00401',
        name: { en: 'Central Red Cross 24/7 Blood Bank' },
        licenseNumber: 'WB-BB-1094',
        is24x7: true,
        inventory: [
          { group: 'O+', component: 'PRBC', unitsAvailable: 18 },
          { group: 'O-', component: 'PRBC', unitsAvailable: 5 },
        ],
      },
    },
  ],
  wireframes: [
    {
      stepNumber: 1,
      screenName: 'Home Screen with Sticky Red Emergency SOS',
      route: '/ (Home & Quick Entry)',
      clickDepth: 'Entry (0 Clicks)',
      primaryGoal: 'Give elderly users and distressed families immediate clarity: one dominant red Emergency SOS button, language/text-size controls, and 4 huge category entry buttons.',
      keyElements: [
        '3-Zone Top Bar: Doctors Khoj wordmark · 4 clear single-line nav tabs · High-contrast red Emergency SOS button (always reachable)',
        'Accessibility Strip: Instant Language toggle (English | বাংলা | हिन्दी), A+ Large Text toggle, and User Blood Group selector',
        'Single high-contrast Search Bar with voice-friendly placeholder and one-tap GPS Locate Me button',
        '4 Oversized Category Buttons (Doctors, Hospitals, Diagnostics, Blood Banks) with 52px minimum height',
      ],
      accessibilityNotes: '15:1 charcoal-on-white contrast, zero clutter or decorative badges, sticky bottom red SOS bar on mobile kept strictly under 15% screen height.',
      userActions: [
        'Tap Red SOS -> Jumps immediately to 24/7 Hospitals, Ambulances & Blood Banks (Step 5)',
        'Tap a Category or type a specialty -> Filters results live in place (Step 2)',
      ],
      asciiWireframe: `+----------------------------------------------------------------------+
| Doctors Khoj     Directory   Saved   Map View   Blueprint   [  SOS  ]|
+----------------------------------------------------------------------+
| [English | বাংলা | हिन्दी]   [ A+ Large Text ]   Blood: [ O+ v ]     |
+----------------------------------------------------------------------+
| Find a Doctor, 24/7 Hospital, Lab, or Blood Bank in 3 Clicks         |
| [ Search doctor, specialty, area, or blood group...     ] [Use GPS]  |
|                                                                      |
| [   Doctors   ]  [  Hospitals  ]  [ Diagnostics ]  [  Blood Banks  ] |
+----------------------------------------------------------------------+
| Mobile Sticky Footer (<= 10% height): [  EMERGENCY SOS · 24/7 HELP ] |
+----------------------------------------------------------------------+`,
    },
    {
      stepNumber: 2,
      screenName: 'Search & Filter Results Screen',
      route: '/?category=doctor (Directory Grid)',
      clickDepth: 'Click 1 -> 2',
      primaryGoal: 'Display scannable, uncluttered cards sorted by distance so users see qualifications, experience, distance, visiting hours, fee, and 1-tap Call/WhatsApp/Directions without opening extra pages.',
      keyElements: [
        'Simple Filter Row: Open Now toggle + Sort by Nearest / Highest Rated / Lowest Fee',
        'Clean Card Anatomy: Portrait + Name + Unboxed metadata line (Specialty · Degrees · Experience yrs)',
        'Key Facts Grid: Distance (1.4 km), Open/Close timings, Consultation Fee (₹800), Verified Rating (4.9 ★)',
        '4 High-Contrast Direct Action Buttons (48px tall): Direct Call, WhatsApp Serial, Google Maps Directions, Save Bookmark',
      ],
      accessibilityNotes: 'Tabular numerals for distance/fee/phone numbers; zero pill badge clutter; explicit text labels alongside every icon for color-blind clarity.',
      userActions: [
        'Tap "Call Now" -> Reveals full spaced phone number & triggers tel: dialer in 2 clicks total',
        'Tap "WhatsApp" -> Opens pre-filled appointment serial inquiry in EN/BN/HI',
        'Tap card title or "Full Profile" -> Opens Doctor/Hospital Details Profile (Step 3)',
      ],
      asciiWireframe: `+----------------------------------------------------------------------+
| Showing 4 Doctors near you  ·  [x] Open Now   Sort: [ Nearest v ]    |
+-----------------------------------+----------------------------------+
| [Photo] Dr. Arindam Sen           | [Photo] Dr. Priya Sharma         |
| Cardiology · MD, DM · 19 yrs exp  | Pediatrics · MD, DCH · 14 yrs    |
| 1.4 km · 42 Gariahat Rd, Kolkata  | 0.8 km · 18 Ballygunge Cir Rd    |
| Open Today · 10 AM – 8:30 PM      | Open Today · 9:30 AM – 8:00 PM   |
| Fee: ₹800 · ★ 4.9 (184 verified)  | Fee: ₹600 · ★ 4.8 (142 verified) |
| [ Call ] [ WhatsApp ] [ Map ] [★] | [ Call ] [ WhatsApp ] [ Map ][★] |
+-----------------------------------+----------------------------------+`,
    },
    {
      stepNumber: 3,
      screenName: 'Doctor / Hospital Details Profile',
      route: '/provider/:id (Accessible Detail Modal)',
      clickDepth: 'Click 2 -> 3',
      primaryGoal: 'Provide complete clinical credentials, full address with landmark, visiting hours schedule, cost estimates, and verified patient reviews with a pinned Direct Action footer.',
      keyElements: [
        'Header: Full name, specialty, qualifications (MBBS, MD, DM), experience years, and State Registration / NABL ID',
        'Location & Accessibility Block: Full street address, nearby landmark, exact distance, wheelchair ramp indicator, languages spoken',
        'Visiting Hours & Fee Schedule: Day-by-day chamber timings or 24/7 ER status + transparent consultation/test cost estimate',
        'Verified Patient Reviews & Live Add-Review Form so families can read and contribute trusted experiences',
        'Pinned Bottom Action Bar: Oversized Reveal & Call button, WhatsApp Serial Inquiry, Live Google Maps Route, Save',
      ],
      accessibilityNotes: 'Single-column 65ch reading width, generous 24px spacing, Escape key & oversized Close button with visible focus ring.',
      userActions: [
        'Tap "Call +91 33 2461 8800" -> Direct phone call to chamber reception',
        'Tap "Get Directions" -> Transitions smoothly to Interactive Google Maps Route View (Step 4)',
      ],
      asciiWireframe: `+-----------------------------------------------------------------+
| Dr. Arindam Sen                                        [ Close ]|
| Cardiology · MBBS, MD, DM · 19 yrs exp · Reg: WBMC-44821        |
+-----------------------------------------------------------------+
| Chamber: HeartCare Chamber, 42 Gariahat Rd (1.4 km away)        |
| Landmark: Opposite Ramakrishna Mission · Wheelchair Accessible  |
|                                                                 |
| Visiting Hours                     Consultation Fee             |
| Mon–Sat: 10 AM–2 PM, 5:30–8:30 PM  ₹800 per visit               |
| Sunday:  10 AM–12:30 PM            Languages: EN, বাংলা, हिन्दी |
|-----------------------------------------------------------------|
| Verified Patient Reviews (★ 4.9 · 184 reviews)                  |
| "Very patient with elderly parents..." — Tapas Mukherjee        |
| [ + Write a Verified Review ]                                   |
+-----------------------------------------------------------------+
| [ CALL +91 33 2461 8800 ]  [ WhatsApp ]  [ Google Maps Route ]  |
+-----------------------------------------------------------------+`,
    },
    {
      stepNumber: 4,
      screenName: 'Integrated Google Maps & Live Directions',
      route: '/map (Map View Tab)',
      clickDepth: 'Click 3 (Navigation)',
      primaryGoal: 'Guide users straight to the doctor’s chamber, hospital emergency entrance, or blood bank using live Google Maps Routes API polylines and 1-tap turn-by-turn launch.',
      keyElements: [
        'Interactive Google Map with color-differentiated AdvancedMarkers for Doctors, 24/7 Hospitals, Labs, and Blood Banks',
        'Live Routes API path drawn from user coordinates to selected destination with Driving / Walking toggle',
        'Clear tabular readout of exact Road Distance (km) and Travel ETA (mins)',
        'High-contrast "Open Turn-by-Turn Navigation" link to Google Maps + 1-tap Call Reception button',
      ],
      accessibilityNotes: 'Split-pane layout on desktop (destination details left, full-height map right); stacked card + map on mobile.',
      userActions: [
        'Switch Driving / Walking mode to see updated route ETA',
        'Tap "Open Turn-by-Turn" to launch native Google Maps navigation',
      ],
      asciiWireframe: `+----------------------------------------------------------------------+
| Destination: SouthCity 24/7 Emergency (2.1 km · 8 min drive)         |
+---------------------------+------------------------------------------+
| [ Driving ]  [ Walking ]  |                                          |
|                           |      [ Interactive Google Map ]          |
| 310 Prince Anwar Shah Rd  |        (You) ===============> [ER Pin]   |
| Near South City Mall      |        Routes API Live Polyline          |
|                           |                                          |
| [ Open Turn-by-Turn Map ] |                                          |
| [ Call ER +91 33 6620... ]|                                          |
+---------------------------+------------------------------------------+`,
    },
    {
      stepNumber: 5,
      screenName: 'Emergency SOS Triage Screen',
      route: '/emergency (1-Tap Sticky Red Button)',
      clickDepth: '1 Tap From Any Screen',
      primaryGoal: 'Eliminate panic during medical distress by grouping 1-tap ambulance dialing, nearest 24/7 ER hospitals, and blood banks matching the user’s blood group on one calm high-contrast screen.',
      keyElements: [
        'Instant 1-Tap Ambulance Strip: 108 Free Trauma, 102 Transport, 112 Helpline, and 24/7 ICU Cardiac Ambulance',
        'Interactive Blood Group Selector (A+, A-, B+, B-, AB+, AB-, O+, O-) auto-loaded from user profile',
        'Left Column: Nearest 24/7 Emergency Hospitals sorted by distance with oversized red Call ER & Directions buttons',
        'Right Column: Nearest 24/7 Blood Banks highlighting live units available matching the selected blood group',
      ],
      accessibilityNotes: 'Oversized 56px red Call buttons, spaced tabular phone numbers (+91 33 6620 4108), clear medical emergency notice.',
      userActions: [
        'Tap 108 / Hospital ER -> Immediate phone dial',
        'Change Blood Group -> Instantly re-ranks compatible blood banks by unit count & proximity',
      ],
      asciiWireframe: `+----------------------------------------------------------------------+
| EMERGENCY SOS — 24/7 HOSPITALS, AMBULANCE & BLOOD BANKS      [Close] |
+----------------------------------------------------------------------+
| 1-TAP AMBULANCE:  [ CALL 108 ]  [ CALL 102 ]  [ CALL 112 ]  [ ICU ]  |
+----------------------------------------------------------------------+
| Match Blood Group: [O+] [O-] [A+] [A-] [B+] [B-] [AB+] [AB-]         |
+-----------------------------------+----------------------------------+
| NEAREST 24/7 EMERGENCY HOSPITALS  | BLOOD BANKS WITH O+ AVAILABLE    |
| 1. Dhakuria Hospital (1.2 km)     | 1. Central Red Cross (0.6 km)    |
|    [ CALL ER ]  [ DIRECTIONS ]    |    18 units O+ · [ CALL ] [ MAP ]|
| 2. SouthCity Trauma (2.3 km)      | 2. LifeLine Blood Bank (1.9 km)  |
|    [ CALL ER ]  [ DIRECTIONS ]    |    12 units O+ · [ CALL ] [ MAP ]|
+-----------------------------------+----------------------------------+`,
    },
  ],
};
