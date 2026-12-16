import type { LanguageCode, LocalizedText } from '../types/healthcare';

export function pickText(text: LocalizedText | undefined, lang: LanguageCode): string {
  if (!text) return '';
  return text[lang] || text.en;
}

export interface UIStrings {
  brandName: string;
  navDirectory: string;
  navSaved: string;
  navMap: string;
  navBlueprint: string;
  emergencyButton: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  useMyLocation: string;
  locating: string;
  locationActive: string;
  largeTextOn: string;
  largeTextOff: string;
  yourBloodGroup: string;
  categoryAll: string;
  categoryDoctor: string;
  categoryHospital: string;
  categoryDiagnostic: string;
  categoryBloodBank: string;
  openNowFilter: string;
  sortNearest: string;
  sortRating: string;
  sortFee: string;
  resultsCount: string;
  kmAway: string;
  yearsExp: string;
  open24x7: string;
  openToday: string;
  verified: string;
  verifiedReviews: string;
  wheelchairFriendly: string;
  callNow: string;
  tapToDial: string;
  copyNumber: string;
  copied: string;
  whatsappBook: string;
  directions: string;
  save: string;
  saved: string;
  viewFullProfile: string;
  close: string;
  noResultsTitle: string;
  noResultsDesc: string;
  resetFilters: string;
  emergencyTitle: string;
  emergencySubtitle: string;
  emergencyDisclaimer: string;
  ambulanceHeading: string;
  freeService: string;
  estResponse: string;
  hospitals24x7Heading: string;
  bloodBanksHeading: string;
  unitsAvailable: string;
  compatibleWith: string;
  callEmergencyDesk: string;
  mapTitle: string;
  mapSubtitle: string;
  drivingMode: string;
  walkingMode: string;
  calculatingRoute: string;
  openGoogleMapsNav: string;
  selectProviderPrompt: string;
  savedTitle: string;
  savedSubtitle: string;
  offlineReadyNote: string;
  personalEmergencyCard: string;
  familyIceContact: string;
  editProfile: string;
  saveProfile: string;
  callIceContact: string;
  noSavedTitle: string;
  noSavedDesc: string;
  browseDirectory: string;
  visitingHoursLabel: string;
  servicesOffered: string;
  languagesSpoken: string;
  patientReviewsHeading: string;
  writeReview: string;
  yourName: string;
  yourReview: string;
  submitReview: string;
  reviewSubmitted: string;
  blueprintTitle: string;
  blueprintSubtitle: string;
  tabArchitecture: string;
  tabSchemas: string;
  tabWireframes: string;
  copyMongooseCode: string;
  bloodFinderTitle: string;
  bloodFinderSubtitle: string;
  bloodBanksAvailableFor: string;
  banksHaveStock: string;
  outOfStockNearby: string;
  contactDetailsLabel: string;
  directDeskPhone: string;
  emergencyDeskPhone: string;
  lastUpdatedLabel: string;
  deptFinderTitle: string;
  deptFinderSubtitle: string;
  deptSearchPlaceholder: string;
  deptCountLabel: string;
  deptReachAll: string;
  deptReachNearby: string;
  deptReachNational: string;
  deptLocalBadge: string;
  deptRegionalBadge: string;
  deptNationalBadge: string;
  deptDoctorsFound: string;
  deptShowAllDepts: string;
  deptDirectPhoneLabel: string;
  installAndroidApp: string;
  installModalTitle: string;
  installModalSubtitle: string;
  installAndroidStepsTitle: string;
  installAndroidStep1: string;
  installAndroidStep2: string;
  installAndroidStep3: string;
  installIosStepsTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  offlineBannerTitle: string;
  offlineBannerSubtitle: string;
  navDashboard: string;
  navContactUs: string;
  navAbout: string;
  menuLabel: string;
  signOutLabel: string;
  authSignUpTab: string;
  authLoginTab: string;
  authWelcomeTitle: string;
  authWelcomeSubtitle: string;
  authCompleteProfileTitle: string;
  authCompleteProfileSubtitle: string;
  fieldFullName: string;
  fieldEmail: string;
  fieldPassword: string;
  fieldPasswordHint: string;
  fieldAge: string;
  fieldMobileNumber: string;
  fieldAddress: string;
  fieldHasHealthIssue: string;
  fieldYes: string;
  fieldNo: string;
  fieldHealthIssueDetails: string;
  fieldHealthIssuePlaceholder: string;
  authCreateAccountBtn: string;
  authSignUpGoogleBtn: string;
  authSaveProfileBtn: string;
  authLoginEmailBtn: string;
  authLoginGoogleBtn: string;
  authOrDivider: string;
  authVerifyTitle: string;
  authVerifySubtitle: string;
  authVerifyCheckBtn: string;
  authVerifyResendBtn: string;
  authVerifyResentMsg: string;
  authLoginHint: string;
  authExistingAccountHint: string;
  dashboardWelcome: string;
  dashboardSubtitle: string;
  dashboardPatientProfile: string;
  dashboardHealthStatus: string;
  dashboardNoHealthIssue: string;
  dashboardQuickActions: string;
  dashboardFindDoctors: string;
  dashboardFindBlood: string;
  dashboardFindHospitals: string;
  dashboardOpenMap: string;
  contactTitle: string;
  contactSubtitle: string;
  contactFormTitle: string;
  contactSubjectLabel: string;
  contactSubjectPlaceholder: string;
  contactMessageLabel: string;
  contactMessagePlaceholder: string;
  contactSendBtn: string;
  contactSentSuccess: string;
  contactRecentHeading: string;
  contactHelplineHeading: string;
  aboutTitle: string;
  aboutSubtitle: string;
  aboutMissionTitle: string;
  aboutMissionBody: string;
  whatsappBloodTemplate: (bankName: string, group: string) => string;
  whatsappTemplate: (name: string) => string;
}

export const TRANSLATIONS: Record<LanguageCode, UIStrings> = {
  en: {
    brandName: 'Doctors Khoj',
    navDirectory: 'Directory',
    navSaved: 'Saved',
    navMap: 'Map View',
    navBlueprint: 'Blueprint',
    emergencyButton: 'Emergency SOS',
    heroTitle: 'Find trusted doctors, 24/7 hospitals, and blood banks in 3 clicks',
    heroSubtitle: 'Direct chamber phone numbers, WhatsApp serial inquiry, and live Google Maps directions designed for effortless navigation.',
    searchPlaceholder: 'Search doctor, cardiology, hospital, lab, or area...',
    useMyLocation: 'Use My GPS',
    locating: 'Locating...',
    locationActive: 'Sorted by your location',
    largeTextOn: 'Large Text: On',
    largeTextOff: 'Large Text',
    yourBloodGroup: 'Blood Group',
    categoryAll: 'All Care',
    categoryDoctor: 'Doctors',
    categoryHospital: 'Hospitals',
    categoryDiagnostic: 'Diagnostics',
    categoryBloodBank: 'Blood Banks',
    openNowFilter: 'Open Now',
    sortNearest: 'Nearest First',
    sortRating: 'Top Rated',
    sortFee: 'Lowest Cost',
    resultsCount: 'verified listings near you',
    kmAway: 'km away',
    yearsExp: 'yrs exp',
    open24x7: 'Open 24 Hours',
    openToday: 'Open Today',
    verified: 'Verified',
    verifiedReviews: 'verified reviews',
    wheelchairFriendly: 'Wheelchair Accessible',
    callNow: 'Call Now',
    tapToDial: 'Tap to Dial',
    copyNumber: 'Copy',
    copied: 'Copied',
    whatsappBook: 'WhatsApp',
    directions: 'Directions',
    save: 'Save',
    saved: 'Saved',
    viewFullProfile: 'Full Profile & Reviews',
    close: 'Close',
    noResultsTitle: 'No matching healthcare listings found',
    noResultsDesc: 'Try clearing your search or switching to All Care to see nearby verified providers.',
    resetFilters: 'Show All Listings',
    emergencyTitle: '24/7 Emergency SOS',
    emergencySubtitle: 'Immediate ambulance numbers, nearest 24/7 emergency hospitals, and blood banks matching your blood group.',
    emergencyDisclaimer: 'For life-threatening emergencies, dial 108 or 112 immediately. Directory listings and map routes are provided for rapid guidance.',
    ambulanceHeading: 'One-Tap Ambulance Helplines',
    freeService: 'Free Govt Service',
    estResponse: 'min est.',
    hospitals24x7Heading: 'Nearest 24/7 Emergency Hospitals',
    bloodBanksHeading: 'Blood Banks Matching',
    unitsAvailable: 'units in stock',
    compatibleWith: 'Compatible',
    callEmergencyDesk: 'Call ER Desk',
    mapTitle: 'Live Healthcare Map & Directions',
    mapSubtitle: 'Select any doctor, hospital, diagnostic lab, or blood bank to view live routes and travel time.',
    drivingMode: 'Driving',
    walkingMode: 'Walking',
    calculatingRoute: 'Calculating live route...',
    openGoogleMapsNav: 'Open Turn-by-Turn in Google Maps',
    selectProviderPrompt: 'Tap any pin or listing to calculate live Google Maps directions.',
    savedTitle: 'Saved Contacts & Offline Favorites',
    savedSubtitle: 'Stored on your device for instant access during urgent visits or weak mobile network.',
    offlineReadyNote: 'Available offline on this device',
    personalEmergencyCard: 'Personal Emergency Profile',
    familyIceContact: 'Family Emergency Contact (ICE)',
    editProfile: 'Edit Profile',
    saveProfile: 'Save Changes',
    callIceContact: 'Call Family ICE',
    noSavedTitle: 'No saved doctors or hospitals yet',
    noSavedDesc: 'Tap the Save button on any doctor, hospital, or blood bank card to keep their number handy offline.',
    browseDirectory: 'Browse Directory',
    visitingHoursLabel: 'Visiting Hours',
    servicesOffered: 'Services & Care Focus',
    languagesSpoken: 'Languages Spoken',
    patientReviewsHeading: 'Verified Patient Reviews',
    writeReview: 'Add a Patient Review',
    yourName: 'Your Name',
    yourReview: 'Share your experience (wait time, doctor clarity, accessibility)',
    submitReview: 'Post Verified Review',
    reviewSubmitted: 'Thank you — your review has been published.',
    blueprintTitle: 'System Architecture, MongoDB/Mongoose Schema & Wireframes',
    blueprintSubtitle: 'Complete technical blueprint for Doctors Khoj covering 5 Mongoose collections, geospatial indexing, and elderly-accessible UI/UX flows.',
    tabArchitecture: 'Architecture & Relations',
    tabSchemas: 'MongoDB / Mongoose Models',
    tabWireframes: 'Step-by-Step Wireframes',
    copyMongooseCode: 'Copy Mongoose Schema',
    bloodFinderTitle: 'Tap Your Required Blood Group',
    bloodFinderSubtitle: 'Select any blood group below to immediately see which nearby 24/7 blood banks have units available along with direct contact details.',
    bloodBanksAvailableFor: 'Nearby Blood Banks With',
    banksHaveStock: 'banks available',
    outOfStockNearby: 'Currently out of stock at',
    contactDetailsLabel: 'Direct Contact Details',
    directDeskPhone: 'Blood Desk',
    emergencyDeskPhone: '24/7 Helpline',
    lastUpdatedLabel: 'Updated',
    deptFinderTitle: 'Choose Disease or Medical Department',
    deptFinderSubtitle: 'Tap any specialty from Dental to Cancer — view the best verified doctors from nearby chambers to top national referral hospitals with direct phone numbers, fees, and locations.',
    deptSearchPlaceholder: 'Type disease or symptom (e.g., cancer, dental, heart, eye, kidney, fever)...',
    deptCountLabel: 'doctors',
    deptReachAll: 'All (Near to Far)',
    deptReachNearby: 'Nearby Chambers',
    deptReachNational: 'National Top Specialists',
    deptLocalBadge: 'Nearby Chamber',
    deptRegionalBadge: 'Regional Referral',
    deptNationalBadge: 'National Top Specialist',
    deptDoctorsFound: 'specialists listed from nearby to national centers',
    deptShowAllDepts: 'All 18 Departments',
    deptDirectPhoneLabel: 'Chamber / Appointment Phone',
    installAndroidApp: 'Install Android App',
    installModalTitle: 'Install Doctors Khoj on Android',
    installModalSubtitle: 'Add Doctors Khoj to your phone home screen for full-screen Android app navigation, instant 1-tap calling, and offline saved contacts.',
    installAndroidStepsTitle: 'Android (Chrome / Edge)',
    installAndroidStep1: 'Tap the 3-dot menu (⋮) in the top-right corner of Chrome.',
    installAndroidStep2: 'Tap "Install app" or "Add to Home screen".',
    installAndroidStep3: 'Confirm Install — the Doctors Khoj icon will appear in your Android app drawer.',
    installIosStepsTitle: 'iPhone / iPad (Safari)',
    installIosStep1: 'Tap the Share button at the bottom of Safari.',
    installIosStep2: 'Scroll down and tap "Add to Home Screen", then tap Add.',
    offlineBannerTitle: 'Offline Mode Active',
    offlineBannerSubtitle: 'Showing cached doctors & saved emergency numbers. Direct phone calling still works.',
    navDashboard: 'Dashboard',
    navContactUs: 'Contact Us',
    navAbout: 'About',
    menuLabel: 'Menu',
    signOutLabel: 'Sign Out',
    authSignUpTab: 'Sign Up',
    authLoginTab: 'Login',
    authWelcomeTitle: 'Welcome to Doctors Khoj',
    authWelcomeSubtitle: 'Create your patient profile or log in to access 18 medical departments, 24/7 blood banks, hospitals, and emergency SOS.',
    authCompleteProfileTitle: 'Complete Your Patient Profile',
    authCompleteProfileSubtitle: 'Fill in your details once so doctors, hospitals, and Emergency SOS stay personalized for you.',
    fieldFullName: 'Full Name',
    fieldEmail: 'Email Address',
    fieldPassword: 'Password',
    fieldPasswordHint: 'Minimum 6 characters',
    fieldAge: 'Age (Years)',
    fieldMobileNumber: 'Mobile Number',
    fieldAddress: 'Full Address',
    fieldHasHealthIssue: 'Do you have any health problem right now?',
    fieldYes: 'Yes, I have a health issue',
    fieldNo: 'No, currently healthy',
    fieldHealthIssueDetails: 'Describe your health problem / medical condition',
    fieldHealthIssuePlaceholder: 'e.g., Diabetes, High BP, Toothache, Chest pain, Asthma, Thyroid...',
    authCreateAccountBtn: 'Sign Up & Create Profile',
    authSignUpGoogleBtn: 'Sign Up with Google Instead',
    authSaveProfileBtn: 'Save Profile & Open App',
    authLoginEmailBtn: 'Login with Email & Password',
    authLoginGoogleBtn: 'Login with Google Account',
    authOrDivider: 'OR',
    authVerifyTitle: 'Verify Your Email Address',
    authVerifySubtitle: 'We sent a verification link to your email. Click the link in your inbox, then tap below to finish saving your patient profile.',
    authVerifyCheckBtn: 'I Verified My Email — Continue',
    authVerifyResendBtn: 'Resend Verification Link',
    authVerifyResentMsg: 'Verification email sent again. Please check your inbox or spam folder.',
    authLoginHint: 'Log in with your email and password, or use your Google account to open your Dashboard and saved doctors.',
    authExistingAccountHint: 'Your profile is stored privately and never shared publicly.',
    dashboardWelcome: 'Patient Dashboard',
    dashboardSubtitle: 'Your personal health profile, saved medical contacts, and 1-tap care shortcuts.',
    dashboardPatientProfile: 'Your Registered Profile',
    dashboardHealthStatus: 'Health / Medical Note',
    dashboardNoHealthIssue: 'No ongoing health issue reported',
    dashboardQuickActions: 'Quick Healthcare Access',
    dashboardFindDoctors: '18 Doctor Departments',
    dashboardFindBlood: 'Blood Bank Availability',
    dashboardFindHospitals: '24/7 Hospitals & Labs',
    dashboardOpenMap: 'Live Healthcare Map',
    contactTitle: 'Contact Us',
    contactSubtitle: 'Need help finding a specialist doctor, blood unit, or hospital desk? Reach our care desk directly or send us a message.',
    contactFormTitle: 'Send Us a Message',
    contactSubjectLabel: 'Subject',
    contactSubjectPlaceholder: 'e.g., Need Cancer specialist guidance / Blood bank help',
    contactMessageLabel: 'Your Message',
    contactMessagePlaceholder: 'Write your question, city, or how our team can assist you...',
    contactSendBtn: 'Send Message',
    contactSentSuccess: 'Thank you — your message has been saved and sent to the Doctors Khoj support desk.',
    contactRecentHeading: 'Your Submitted Inquiries',
    contactHelplineHeading: 'Direct Care Desk & Emergency Helplines',
    aboutTitle: 'About Doctors Khoj',
    aboutSubtitle: 'An accessibility-first healthcare companion built for families and senior citizens.',
    aboutMissionTitle: 'Our Mission',
    aboutMissionBody: 'Doctors Khoj connects patients and elderly families with verified doctors across 18 medical departments, 24/7 emergency hospitals, NABL diagnostic labs, and live blood group availability within 3 simple clicks — in English, Bengali, and Hindi.',
    whatsappBloodTemplate: (bankName: string, group: string) =>
      `Hello ${bankName}, I found your blood bank on Doctors Khoj. Do you currently have ${group} blood units available for an urgent requirement?`,
    whatsappTemplate: (name: string) =>
      `Hello ${name}, I found your contact on Doctors Khoj. I would like to inquire about an appointment / serial timing today.`,
  },
  bn: {
    brandName: 'ডক্টরস খোঁজ',
    navDirectory: 'ডিরেক্টরি',
    navSaved: 'সংরক্ষিত',
    navMap: 'ম্যাপ দেখুন',
    navBlueprint: 'ব্লুপ্রিন্ট',
    emergencyButton: 'জরুরি SOS',
    heroTitle: 'মাত্র ৩ ক্লিকে বিশ্বস্ত ডাক্তার, ২৪/৭ হাসপাতাল এবং ব্লাড ব্যাংক খুঁজুন',
    heroSubtitle: 'সরাসরি চেম্বারের ফোন নম্বর, হোয়াটসঅ্যাপ সিরিয়াল এবং গুগল ম্যাপস দিকনির্দেশনা — বয়স্কদের জন্য সহজ ও স্পষ্ট।',
    searchPlaceholder: 'ডাক্তার, হৃদরোগ, হাসপাতাল, ল্যাব বা এলাকা লিখুন...',
    useMyLocation: 'আমার লোকেশন',
    locating: 'লোকেশন খোঁজা হচ্ছে...',
    locationActive: 'আপনার অবস্থান অনুযায়ী সাজানো',
    largeTextOn: 'বড় লেখা: চালু',
    largeTextOff: 'বড় লেখা',
    yourBloodGroup: 'রক্তের গ্রুপ',
    categoryAll: 'সব পরিষেবা',
    categoryDoctor: 'ডাক্তার',
    categoryHospital: 'হাসপাতাল',
    categoryDiagnostic: 'ডায়াগনস্টিক',
    categoryBloodBank: 'ব্লাড ব্যাংক',
    openNowFilter: 'এখন খোলা',
    sortNearest: 'সবচেয়ে কাছে',
    sortRating: 'সেরা রেটিং',
    sortFee: 'কম খরচ',
    resultsCount: 'টি যাচাইকৃত তালিকা কাছাকাছি',
    kmAway: 'কিমি দূরে',
    yearsExp: 'বছরের অভিজ্ঞতা',
    open24x7: '২৪ ঘণ্টা খোলা',
    openToday: 'আজ খোলা আছে',
    verified: 'যাচাইকৃত',
    verifiedReviews: 'টি রিভিউ',
    wheelchairFriendly: 'হুইলচেয়ার সুবিধা আছে',
    callNow: 'কল করুন',
    tapToDial: 'ডায়াল করতে ট্যাপ করুন',
    copyNumber: 'কপি',
    copied: 'কপি হয়েছে',
    whatsappBook: 'হোয়াটসঅ্যাপ',
    directions: 'রাস্তা দেখুন',
    save: 'সেভ করুন',
    saved: 'সেভ করা আছে',
    viewFullProfile: 'সম্পূর্ণ তথ্য ও রিভিউ',
    close: 'বন্ধ করুন',
    noResultsTitle: 'কোনো ফলাফল পাওয়া যায়নি',
    noResultsDesc: 'অন্য নাম দিয়ে খুঁজুন অথবা সব পরিষেবা নির্বাচন করুন।',
    resetFilters: 'সব তালিকা দেখুন',
    emergencyTitle: '২৪/৭ জরুরি SOS সহায়তা',
    emergencySubtitle: 'অ্যাম্বুলেন্স নম্বর, নিকটতম ২৪/৭ জরুরি হাসপাতাল এবং আপনার রক্তের গ্রুপের ব্লাড ব্যাংক।',
    emergencyDisclaimer: 'জীবন-সংশয় জরুরি অবস্থায় সাথে সাথে ১০৮ বা ১১২ নম্বরে কল করুন। ম্যাপ ও তালিকা দ্রুত সহায়তার জন্য।',
    ambulanceHeading: 'এক ট্যাপে অ্যাম্বুলেন্স হেল্পলাইন',
    freeService: 'সরকারি বিনামূল্যে সেবা',
    estResponse: 'মিনিট আনুমানিক',
    hospitals24x7Heading: 'নিকটতম ২৪/৭ জরুরি হাসপাতাল',
    bloodBanksHeading: 'রক্তের গ্রুপ অনুযায়ী ব্লাড ব্যাংক:',
    unitsAvailable: 'ইউনিট মজুত আছে',
    compatibleWith: 'সামঞ্জস্যপূর্ণ',
    callEmergencyDesk: 'ইমার্জেন্সি কল',
    mapTitle: 'লাইভ হেলথকেয়ার ম্যাপ ও দিকনির্দেশনা',
    mapSubtitle: 'যেকোনো ডাক্তার, হাসপাতাল বা ব্লাড ব্যাংক নির্বাচন করে সরাসরি রাস্তা এবং সময় দেখুন।',
    drivingMode: 'গাড়িতে',
    walkingMode: 'পায়ে হেঁটে',
    calculatingRoute: 'রাস্তা নির্ণয় করা হচ্ছে...',
    openGoogleMapsNav: 'গুগল ম্যাপে নেভিগেশন খুলুন',
    selectProviderPrompt: 'দিকনির্দেশনা দেখতে যেকোনো পিন বা তালিকায় ট্যাপ করুন।',
    savedTitle: 'সংরক্ষিত ডাক্তার ও জরুরি নম্বর',
    savedSubtitle: 'অফলাইনে দ্রুত দেখার জন্য আপনার ডিভাইসে সংরক্ষিত আছে।',
    offlineReadyNote: 'অফলাইনেও দেখা যাবে',
    personalEmergencyCard: 'ব্যক্তিগত জরুরি প্রোফাইল',
    familyIceContact: 'পরিবারের জরুরি যোগাযোগ (ICE)',
    editProfile: 'তথ্য পরিবর্তন',
    saveProfile: 'সংরক্ষণ করুন',
    callIceContact: 'পরিবারে কল করুন',
    noSavedTitle: 'এখনো কোনো নম্বর সংরক্ষিত নেই',
    noSavedDesc: 'ডাক্তার বা হাসপাতালের কার্ডে সেভ বোতামে ট্যাপ করে দ্রুত ব্যবহারের জন্য রাখুন।',
    browseDirectory: 'ডিরেক্টরি দেখুন',
    visitingHoursLabel: 'দেখার সময়সূচী',
    servicesOffered: 'চিকিৎসা পরিষেবা',
    languagesSpoken: 'ভাষা',
    patientReviewsHeading: 'রোগীদের যাচাইকৃত মতামত',
    writeReview: 'আপনার মতামত লিখুন',
    yourName: 'আপনার নাম',
    yourReview: 'আপনার অভিজ্ঞতা লিখুন',
    submitReview: 'রিভিউ জমা দিন',
    reviewSubmitted: 'ধন্যবাদ — আপনার মতামত প্রকাশিত হয়েছে।',
    blueprintTitle: 'সিস্টেম আর্কিটেকচার, MongoDB/Mongoose স্কিমা ও ওয়্যারফ্রেম',
    blueprintSubtitle: 'ডক্টরস খোঁজ অ্যাপের সম্পূর্ণ ডাটাবেস মডেল এবং সহজলভ্য ইউআই ফ্লো।',
    tabArchitecture: 'আর্কিটেকচার ও সম্পর্ক',
    tabSchemas: 'MongoDB / Mongoose মডেল',
    tabWireframes: 'ধাপে ধাপে ওয়্যারফ্রেম',
    copyMongooseCode: 'Mongoose কোড কপি করুন',
    bloodFinderTitle: 'আপনার প্রয়োজনীয় রক্তের গ্রুপে ট্যাপ করুন',
    bloodFinderSubtitle: 'যেকোনো রক্তের গ্রুপ বেছে নিন — সাথে সাথে আশেপাশের কোন ব্লাড ব্যাংকে সেই রক্ত মজুত আছে এবং তাদের সরাসরি ফোন নম্বর দেখাবে।',
    bloodBanksAvailableFor: 'আশেপাশে যে ব্লাড ব্যাংকে মজুত আছে:',
    banksHaveStock: 'টি ব্যাংকে মজুত',
    outOfStockNearby: 'বর্তমানে স্টক নেই:',
    contactDetailsLabel: 'সরাসরি যোগাযোগের তথ্য',
    directDeskPhone: 'ব্লাড ডেস্ক',
    emergencyDeskPhone: '২৪/৭ হেল্পলাইন',
    lastUpdatedLabel: 'আপডেট',
    deptFinderTitle: 'রোগ বা ডাক্তারি বিভাগ নির্বাচন করুন',
    deptFinderSubtitle: 'দাঁতের সমস্যা থেকে ক্যান্সার — যেকোনো বিভাগে ট্যাপ করুন। আশেপাশের চেম্বার থেকে শুরু করে দেশের সেরা বিশেষজ্ঞ ডাক্তারদের ফোন নম্বর, ফি ও ঠিকানা সাথে সাথে দেখুন।',
    deptSearchPlaceholder: 'রোগ বা বিভাগের নাম লিখুন (যেমন: ক্যান্সার, দাঁত, হার্ট, চোখ, কিডনি, জ্বর)...',
    deptCountLabel: 'জন ডাক্তার',
    deptReachAll: 'সবাই (কাছ থেকে দূর)',
    deptReachNearby: 'কাছের চেম্বার',
    deptReachNational: 'দেশের সেরা বিশেষজ্ঞ',
    deptLocalBadge: 'আশেপাশের চেম্বার',
    deptRegionalBadge: 'আঞ্চলিক বিশেষজ্ঞ',
    deptNationalBadge: 'দেশের সেরা বিশেষজ্ঞ',
    deptDoctorsFound: 'জন বিশেষজ্ঞ ডাক্তার (কাছের থেকে দূরের সেরা হাসপাতাল)',
    deptShowAllDepts: 'সব ১৮টি বিভাগ দেখুন',
    deptDirectPhoneLabel: 'সরাসরি চেম্বার / সিরিয়াল নম্বর',
    installAndroidApp: 'অ্যান্ড্রয়েড অ্যাপ ইনস্টল',
    installModalTitle: 'অ্যান্ড্রয়েডে ডক্টরস খোঁজ ইনস্টল করুন',
    installModalSubtitle: 'ফুল-স্ক্রিন অ্যান্ড্রয়েড অ্যাপের মতো ব্যবহার, দ্রুত কল এবং অফলাইনে সেভ করা নম্বর দেখতে হোম স্ক্রিনে যোগ করুন।',
    installAndroidStepsTitle: 'অ্যান্ড্রয়েড (Chrome ব্রাউজার)',
    installAndroidStep1: 'Chrome ব্রাউজারের উপরে ডানদিকে ৩-ডট মেনুতে (⋮) ট্যাপ করুন।',
    installAndroidStep2: '"Install app" অথবা "Add to Home screen" অপশনে ট্যাপ করুন।',
    installAndroidStep3: 'Install নিশ্চিত করুন — ডক্টরস খোঁজ আইকন আপনার ফোনে অ্যাপ হিসেবে যুক্ত হবে।',
    installIosStepsTitle: 'আইফোন / আইপ্যাড (Safari)',
    installIosStep1: 'Safari-এর নিচে থাকা Share বোতামে ট্যাপ করুন।',
    installIosStep2: '"Add to Home Screen" বেছে নিন এবং Add ট্যাপ করুন।',
    offlineBannerTitle: 'অফলাইন মোড চালু আছে',
    offlineBannerSubtitle: 'সংরক্ষিত ডাক্তার ও জরুরি নম্বর দেখাচ্ছে। সরাসরি ফোন কল করা যাবে।',
    navDashboard: 'ড্যাশবোর্ড',
    navContactUs: 'যোগাযোগ করুন',
    navAbout: 'আমাদের সম্পর্কে',
    menuLabel: 'মেনু',
    signOutLabel: 'লগ আউট',
    authSignUpTab: 'সাইন আপ',
    authLoginTab: 'লগ ইন',
    authWelcomeTitle: 'ডক্টরস খোঁজ-এ স্বাগতম',
    authWelcomeSubtitle: 'নতুন প্রোফাইল তৈরি করুন বা লগ ইন করে ১৮টি ডাক্তারি বিভাগ, ২৪/৭ ব্লাড ব্যাংক এবং ইমার্জেন্সি SOS ব্যবহার করুন।',
    authCompleteProfileTitle: 'আপনার প্রোফাইল সম্পূর্ণ করুন',
    authCompleteProfileSubtitle: 'আপনার নাম, বয়স, মোবাইল, ঠিকানা ও শারীরিক সমস্যার তথ্য দিয়ে শুরু করুন।',
    fieldFullName: 'সম্পূর্ণ নাম',
    fieldEmail: 'ইমেইল ঠিকানা (Email)',
    fieldPassword: 'পাসওয়ার্ড (Password)',
    fieldPasswordHint: 'কমপক্ষে ৬টি অক্ষর',
    fieldAge: 'বয়স (বছর)',
    fieldMobileNumber: 'মোবাইল নম্বর',
    fieldAddress: 'সম্পূর্ণ ঠিকানা',
    fieldHasHealthIssue: 'আপনার কি বর্তমানে কোনো শারীরিক সমস্যা আছে?',
    fieldYes: 'হ্যাঁ, সমস্যা আছে',
    fieldNo: 'না, বর্তমানে সুস্থ',
    fieldHealthIssueDetails: 'কী ধরনের সমস্যা আছে তা লিখুন',
    fieldHealthIssuePlaceholder: 'যেমন: ডায়াবেটিস, উচ্চ রক্তচাপ, দাঁতে ব্যথা, বুকে ব্যথা, হাঁপানি...',
    authCreateAccountBtn: 'সাইন আপ ও প্রোফাইল তৈরি করুন',
    authSignUpGoogleBtn: 'Google দিয়ে সাইন আপ করুন',
    authSaveProfileBtn: 'প্রোফাইল সেভ করে অ্যাপ খুলুন',
    authLoginEmailBtn: 'ইমেইল ও পাসওয়ার্ড দিয়ে লগ ইন করুন',
    authLoginGoogleBtn: 'Google অ্যাকাউন্ট দিয়ে লগ ইন করুন',
    authOrDivider: 'অথবা',
    authVerifyTitle: 'আপনার ইমেইল যাচাই করুন',
    authVerifySubtitle: 'আপনার ইমেইলে একটি ভেরিফিকেশন লিঙ্ক পাঠানো হয়েছে। ইনবক্স থেকে লিঙ্কে ক্লিক করে নিচের বোতামে ট্যাপ করুন।',
    authVerifyCheckBtn: 'ভেরিফাই হয়েছে — এগিয়ে যান',
    authVerifyResendBtn: 'আবার লিঙ্ক পাঠান',
    authVerifyResentMsg: 'ভেরিফিকেশন ইমেইল আবার পাঠানো হয়েছে। ইনবক্স বা স্প্যাম ফোল্ডার দেখুন।',
    authLoginHint: 'আপনার ইমেইল ও পাসওয়ার্ড অথবা Google অ্যাকাউন্ট দিয়ে লগ ইন করে ড্যাশবোর্ড দেখুন।',
    authExistingAccountHint: 'আপনার ব্যক্তিগত তথ্য সম্পূর্ণ সুরক্ষিত ও গোপন রাখা হয়।',
    dashboardWelcome: 'রোগীর ড্যাশবোর্ড',
    dashboardSubtitle: 'আপনার নিবন্ধিত প্রোফাইল, স্বাস্থ্য তথ্য এবং এক-ট্যাপে চিকিৎসা পরিষেবা।',
    dashboardPatientProfile: 'আপনার প্রোফাইল তথ্য',
    dashboardHealthStatus: 'শারীরিক সমস্যার বিবরণ',
    dashboardNoHealthIssue: 'বর্তমানে কোনো শারীরিক সমস্যা নেই',
    dashboardQuickActions: 'দ্রুত চিকিৎসা পরিষেবা',
    dashboardFindDoctors: '১৮টি বিভাগের ডাক্তার',
    dashboardFindBlood: 'ব্লাড ব্যাংক ও রক্তের গ্রুপ',
    dashboardFindHospitals: '২৪/৭ হাসপাতাল ও ল্যাব',
    dashboardOpenMap: 'লাইভ হেলথকেয়ার ম্যাপ',
    contactTitle: 'যোগাযোগ করুন (Contact Us)',
    contactSubtitle: 'বিশেষজ্ঞ ডাক্তার, রক্তের গ্রুপ বা হাসপাতাল সংক্রান্ত যেকোনো সহায়তার জন্য আমাদের সাথে যোগাযোগ করুন।',
    contactFormTitle: 'আমাদের মেসেজ পাঠান',
    contactSubjectLabel: 'বিষয়',
    contactSubjectPlaceholder: 'যেমন: বিশেষজ্ঞ ডাক্তার বা ব্লাড ব্যাংকের সাহায্য প্রয়োজন',
    contactMessageLabel: 'আপনার বার্তা',
    contactMessagePlaceholder: 'আপনার প্রশ্ন বা কীভাবে সাহায্য করতে পারি তা বিস্তারিত লিখুন...',
    contactSendBtn: 'বার্তা পাঠান',
    contactSentSuccess: 'ধন্যবাদ — আপনার বার্তা ডক্টরস খোঁজ সাপোর্ট টিমের কাছে নিরাপদে পাঠানো হয়েছে।',
    contactRecentHeading: 'আপনার পাঠানো বার্তাসমূহ',
    contactHelplineHeading: 'সরাসরি হেল্পলাইন ও জরুরি নম্বর',
    aboutTitle: 'ডক্টরস খোঁজ সম্পর্কে (About)',
    aboutSubtitle: 'বয়স্ক ও পরিবারের সবার জন্য সহজ ও বিশ্বস্ত স্বাস্থ্যসেবা সঙ্গী।',
    aboutMissionTitle: 'আমাদের লক্ষ্য',
    aboutMissionBody: 'ডক্টরস খোঁজ মাত্র ৩ ক্লিকে ১৮টি বিভাগের সেরা ডাক্তার, ২৪/৭ জরুরি হাসপাতাল, ডায়াগনস্টিক ল্যাব এবং নিকটবর্তী ব্লাড ব্যাংকের সরাসরি ফোন নম্বর ও ঠিকানা বাংলা, ইংরেজি ও হিন্দিতে পৌঁছে দেয়।',
    whatsappBloodTemplate: (bankName: string, group: string) =>
      `নমস্কার ${bankName}, ডক্টরস খোঁজ থেকে আপনার নম্বর পেয়েছি। জরুরি প্রয়োজনে আপনাদের কাছে এখন ${group} গ্রুপের রক্ত মজুত আছে কি?`,
    whatsappTemplate: (name: string) =>
      `নমস্কার ${name}, ডক্টরস খোঁজ থেকে আপনার নম্বর পেয়েছি। আজকের সিরিয়াল ও দেখার সময় সম্পর্কে জানতে চাই।`,
  },
  hi: {
    brandName: 'डॉक्टर्स खोज',
    navDirectory: 'डायरेक्टरी',
    navSaved: 'सहेजे गए',
    navMap: 'मैप देखें',
    navBlueprint: 'ब्लूप्रिंट',
    emergencyButton: 'इमरजेंसी SOS',
    heroTitle: '3 क्लिक में भरोसेमंद डॉक्टर, 24/7 अस्पताल और ब्लड बैंक खोजें',
    heroSubtitle: 'सीधे क्लिनिक फोन नंबर, व्हाट्सएप अपॉइंटमेंट और गूगल मैप्स दिशा-निर्देश — वरिष्ठ नागरिकों के लिए सरल।',
    searchPlaceholder: 'डॉक्टर, हृदय रोग, अस्पताल, लैब या क्षेत्र खोजें...',
    useMyLocation: 'मेरी लोकेशन',
    locating: 'लोकेशन खोजी जा रही है...',
    locationActive: 'आपकी लोकेशन के अनुसार दूरी',
    largeTextOn: 'बड़ा टेक्स्ट: चालू',
    largeTextOff: 'बड़ा टेक्स्ट',
    yourBloodGroup: 'ब्लड ग्रुप',
    categoryAll: 'सभी सेवाएं',
    categoryDoctor: 'डॉक्टर',
    categoryHospital: 'अस्पताल',
    categoryDiagnostic: 'डायग्नोस्टिक',
    categoryBloodBank: 'ब्लड बैंक',
    openNowFilter: 'अभी खुला है',
    sortNearest: 'सबसे नजदीक',
    sortRating: 'उच्च रेटिंग',
    sortFee: 'कम शुल्क',
    resultsCount: 'सत्यापित सेवाएं आपके पास',
    kmAway: 'किमी दूर',
    yearsExp: 'वर्ष अनुभव',
    open24x7: '24 घंटे खुला',
    openToday: 'आज खुला है',
    verified: 'सत्यापित',
    verifiedReviews: 'समीक्षाएं',
    wheelchairFriendly: 'व्हीलचेयर सुविधा',
    callNow: 'कॉल करें',
    tapToDial: 'कॉल करने के लिए टैप करें',
    copyNumber: 'कॉपी',
    copied: 'कॉपी हुआ',
    whatsappBook: 'व्हाट्सएप',
    directions: 'रास्ता देखें',
    save: 'सहेजें',
    saved: 'सहेजा गया',
    viewFullProfile: 'पूरी जानकारी और समीक्षा',
    close: 'बंद करें',
    noResultsTitle: 'कोई परिणाम नहीं मिला',
    noResultsDesc: 'कृपया खोज बदलें या सभी सेवाएं चुनें।',
    resetFilters: 'सभी सूची देखें',
    emergencyTitle: '24/7 इमरजेंसी SOS सहायता',
    emergencySubtitle: 'तुरंत एम्बुलेंस नंबर, नजदीकी 24/7 इमरजेंसी अस्पताल और आपके ब्लड ग्रुप वाले ब्लड बैंक।',
    emergencyDisclaimer: 'गंभीर आपात स्थिति में तुरंत 108 या 112 डायल करें। सूची और मैप त्वरित मार्गदर्शन के लिए हैं।',
    ambulanceHeading: 'वन-टैप एम्बुलेंस हेल्पलाइन',
    freeService: 'निःशुल्क सरकारी सेवा',
    estResponse: 'मिनट अनुमानित',
    hospitals24x7Heading: 'नजदीकी 24/7 इमरजेंसी अस्पताल',
    bloodBanksHeading: 'ब्लड ग्रुप के अनुसार ब्लड बैंक:',
    unitsAvailable: 'यूनिट उपलब्ध',
    compatibleWith: 'अनुकूल',
    callEmergencyDesk: 'इमरजेंसी कॉल',
    mapTitle: 'लाइव हेल्थकेयर मैप और दिशा-निर्देश',
    mapSubtitle: 'रास्ता और समय देखने के लिए किसी भी डॉक्टर, अस्पताल या ब्लड बैंक को चुनें।',
    drivingMode: 'कार / ड्राइव',
    walkingMode: 'पैदल',
    calculatingRoute: 'रास्ता निकाला जा रहा है...',
    openGoogleMapsNav: 'गूगल मैप्स में नेविगेशन खोलें',
    selectProviderPrompt: 'दिशा देखने के लिए किसी भी पिन या सूची पर टैप करें।',
    savedTitle: 'सहेजे गए डॉक्टर और इमरजेंसी नंबर',
    savedSubtitle: 'कम नेटवर्क में भी तुरंत उपयोग के लिए आपके डिवाइस में सुरक्षित।',
    offlineReadyNote: 'ऑफ़लाइन उपलब्ध',
    personalEmergencyCard: 'व्यक्तिगत इमरजेंसी प्रोफ़ाइल',
    familyIceContact: 'पारिवारिक आपातकालीन संपर्क (ICE)',
    editProfile: 'प्रोफ़ाइल बदलें',
    saveProfile: 'सहेजें',
    callIceContact: 'परिवार को कॉल करें',
    noSavedTitle: 'अभी कोई नंबर सहेजा नहीं गया है',
    noSavedDesc: 'किसी भी डॉक्टर या अस्पताल कार्ड पर सहेजें बटन दबाकर नंबर पास रखें।',
    browseDirectory: 'डायरेक्टरी देखें',
    visitingHoursLabel: 'मिलने का समय',
    servicesOffered: 'प्रमुख सेवाएं',
    languagesSpoken: 'भाषाएं',
    patientReviewsHeading: 'सत्यापित रोगी समीक्षाएं',
    writeReview: 'अपनी समीक्षा जोड़ें',
    yourName: 'आपका नाम',
    yourReview: 'अपना अनुभव लिखें',
    submitReview: 'समीक्षा प्रकाशित करें',
    reviewSubmitted: 'धन्यवाद — आपकी समीक्षा जोड़ दी गई है।',
    blueprintTitle: 'सिस्टम आर्किटेक्चर, MongoDB/Mongoose स्कीमा और वायरफ्रेम',
    blueprintSubtitle: 'डॉक्टर्स खोज के लिए संपूर्ण 5-कलेक्शन डेटाबेस मॉडल और सरल यूआई प्रवाह।',
    tabArchitecture: 'आर्किटेक्चर और संबंध',
    tabSchemas: 'MongoDB / Mongoose मॉडल',
    tabWireframes: 'चरणबद्ध वायरफ्रेम',
    copyMongooseCode: 'Mongoose कोड कॉपी करें',
    bloodFinderTitle: 'अपना आवश्यक ब्लड ग्रुप चुनें',
    bloodFinderSubtitle: 'नीचे किसी भी ब्लड ग्रुप पर टैप करें — तुरंत पता चलेगा कि पास के किन 24/7 ब्लड बैंकों में वह ब्लड उपलब्ध है और उनके सीधे संपर्क नंबर।',
    bloodBanksAvailableFor: 'नजदीकी ब्लड बैंक जहाँ उपलब्ध है:',
    banksHaveStock: 'बैंकों में उपलब्ध',
    outOfStockNearby: 'फिलहाल स्टॉक उपलब्ध नहीं:',
    contactDetailsLabel: 'सीधे संपर्क विवरण',
    directDeskPhone: 'ब्लड डेस्क',
    emergencyDeskPhone: '24/7 हेल्पलाइन',
    lastUpdatedLabel: 'अपडेट',
    deptFinderTitle: 'रोग या मेडिकल विभाग चुनें',
    deptFinderSubtitle: 'डेंटल से लेकर कैंसर तक किसी भी विभाग पर टैप करें — पास के क्लिनिक से लेकर देश के शीर्ष विशेषज्ञ डॉक्टरों के फोन नंबर, फीस और लोकेशन तुरंत देखें।',
    deptSearchPlaceholder: 'रोग या विभाग खोजें (जैसे: कैंसर, दांत, हृदय, आंख, किडनी, बुखार)...',
    deptCountLabel: 'डॉक्टर',
    deptReachAll: 'सभी (नजदीक से दूर)',
    deptReachNearby: 'नजदीकी क्लिनिक',
    deptReachNational: 'देश के शीर्ष विशेषज्ञ',
    deptLocalBadge: 'नजदीकी क्लिनिक',
    deptRegionalBadge: 'क्षेत्रीय विशेषज्ञ',
    deptNationalBadge: 'देश के शीर्ष विशेषज्ञ',
    deptDoctorsFound: 'विशेषज्ञ डॉक्टर (नजदीकी से देश के शीर्ष केंद्र तक)',
    deptShowAllDepts: 'सभी 18 विभाग',
    deptDirectPhoneLabel: 'सीधा अपॉइंटमेंट फोन नंबर',
    installAndroidApp: 'एंड्रॉइड ऐप इंस्टॉल करें',
    installModalTitle: 'एंड्रॉइड फोन पर डॉक्टर्स खोज इंस्टॉल करें',
    installModalSubtitle: 'फुल-स्क्रीन एंड्रॉइड ऐप अनुभव, तुरंत कॉलिंग और ऑफ़लाइन सेव किए गए नंबरों के लिए इसे अपने होम स्क्रीन पर जोड़ें।',
    installAndroidStepsTitle: 'एंड्रॉइड (Chrome / Edge)',
    installAndroidStep1: 'Chrome के ऊपर दाईं ओर 3-डॉट मेनू (⋮) पर टैप करें।',
    installAndroidStep2: '"Install app" या "Add to Home screen" चुनें।',
    installAndroidStep3: 'Install पर टैप करें — डॉक्टर्स खोज आइकन आपके फोन में ऐप की तरह जुड़ जाएगा।',
    installIosStepsTitle: 'आईफोन / आईपैड (Safari)',
    installIosStep1: 'Safari में नीचे Share आइकन पर टैप करें।',
    installIosStep2: '"Add to Home Screen" चुनें और Add पर टैप करें।',
    offlineBannerTitle: 'ऑफ़लाइन मोड सक्रिय',
    offlineBannerSubtitle: 'सहेजे गए डॉक्टर और इमरजेंसी नंबर दिख रहे हैं। सीधा फोन कॉल चालू है।',
    navDashboard: 'डैशबोर्ड',
    navContactUs: 'संपर्क करें',
    navAbout: 'हमारे बारे में',
    menuLabel: 'मेनू',
    signOutLabel: 'लॉग आउट',
    authSignUpTab: 'साइन अप',
    authLoginTab: 'लॉग इन',
    authWelcomeTitle: 'डॉक्टर्स खोज में आपका स्वागत है',
    authWelcomeSubtitle: '18 मेडिकल विभाग, 24/7 ब्लड बैंक, अस्पताल और इमरजेंसी SOS का उपयोग करने के लिए साइन अप या लॉग इन करें।',
    authCompleteProfileTitle: 'अपना रोगी प्रोफ़ाइल पूरा करें',
    authCompleteProfileSubtitle: 'कृपया अपना नाम, उम्र, मोबाइल नंबर, पता और स्वास्थ्य समस्या की जानकारी भरें।',
    fieldFullName: 'पूरा नाम',
    fieldEmail: 'ईमेल पता (Email)',
    fieldPassword: 'पासवर्ड (Password)',
    fieldPasswordHint: 'कम से कम 6 अक्षर',
    fieldAge: 'उम्र (वर्ष)',
    fieldMobileNumber: 'मोबाइल नंबर',
    fieldAddress: 'पूरा पता',
    fieldHasHealthIssue: 'क्या आपको अभी कोई स्वास्थ्य समस्या है?',
    fieldYes: 'हाँ, स्वास्थ्य समस्या है',
    fieldNo: 'नहीं, अभी स्वस्थ हूँ',
    fieldHealthIssueDetails: 'अपनी स्वास्थ्य समस्या का विवरण लिखें',
    fieldHealthIssuePlaceholder: 'जैसे: मधुमेह, हाई बीपी, दांत दर्द, सीने में दर्द, दमा, थायराइड...',
    authCreateAccountBtn: 'साइन अप व प्रोफ़ाइल बनाएं',
    authSignUpGoogleBtn: 'Google से साइन अप करें',
    authSaveProfileBtn: 'प्रोफ़ाइल सहेजें और ऐप खोलें',
    authLoginEmailBtn: 'ईमेल और पासवर्ड से लॉग इन करें',
    authLoginGoogleBtn: 'Google खाते से लॉग इन करें',
    authOrDivider: 'या',
    authVerifyTitle: 'अपना ईमेल सत्यापित करें',
    authVerifySubtitle: 'हमने आपके ईमेल पर एक सत्यापन लिंक भेजा है। इनबॉक्स में लिंक पर क्लिक करें और नीचे टैप करें।',
    authVerifyCheckBtn: 'ईमेल सत्यापित हो गया — आगे बढ़ें',
    authVerifyResendBtn: 'लिंक फिर से भेजें',
    authVerifyResentMsg: 'सत्यापन ईमेल फिर से भेज दिया गया है। कृपया अपना इनबॉक्स या स्पैम फ़ोल्डर देखें।',
    authLoginHint: 'अपना डैशबोर्ड और सहेजे गए डॉक्टर देखने के लिए ईमेल व पासवर्ड या Google खाते से लॉग इन करें।',
    authExistingAccountHint: 'आपका व्यक्तिगत डेटा पूरी तरह सुरक्षित और निजी रहता है।',
    dashboardWelcome: 'रोगी डैशबोर्ड',
    dashboardSubtitle: 'आपका पंजीकृत प्रोफ़ाइल, स्वास्थ्य जानकारी और त्वरित सेवा शॉर्टकट।',
    dashboardPatientProfile: 'आपका पंजीकृत प्रोफ़ाइल',
    dashboardHealthStatus: 'स्वास्थ्य समस्या नोट',
    dashboardNoHealthIssue: 'अभी कोई स्वास्थ्य समस्या दर्ज नहीं है',
    dashboardQuickActions: 'त्वरित स्वास्थ्य सेवाएं',
    dashboardFindDoctors: '18 मेडिकल विभाग के डॉक्टर',
    dashboardFindBlood: 'ब्लड बैंक उपलब्धता',
    dashboardFindHospitals: '24/7 अस्पताल व लैब',
    dashboardOpenMap: 'लाइव हेल्थकेयर मैप',
    contactTitle: 'संपर्क करें (Contact Us)',
    contactSubtitle: 'किसी भी विशेषज्ञ डॉक्टर, ब्लड बैंक या अस्पताल सहायता के लिए हमें सीधे संदेश भेजें या कॉल करें।',
    contactFormTitle: 'हमें संदेश भेजें',
    contactSubjectLabel: 'विषय',
    contactSubjectPlaceholder: 'जैसे: विशेषज्ञ डॉक्टर या ब्लड बैंक सहायता चाहिए',
    contactMessageLabel: 'आपका संदेश',
    contactMessagePlaceholder: 'अपना प्रश्न या समस्या विस्तार से लिखें...',
    contactSendBtn: 'संदेश भेजें',
    contactSentSuccess: 'धन्यवाद — आपका संदेश डॉक्टर्स खोज सहायता टीम को सफलतापूर्वक भेज दिया गया है।',
    contactRecentHeading: 'आपके भेजे गए संदेश',
    contactHelplineHeading: 'सीधी हेल्पलाइन और इमरजेंसी नंबर',
    aboutTitle: 'डॉक्टर्स खोज के बारे में (About)',
    aboutSubtitle: 'परिवारों और वरिष्ठ नागरिकों के लिए सरल और भरोसेमंद हेल्थकेयर ऐप।',
    aboutMissionTitle: 'हमारा उद्देश्य',
    aboutMissionBody: 'डॉक्टर्स खोज केवल 3 क्लिक में 18 मेडिकल विभागों के सर्वश्रेष्ठ डॉक्टर, 24/7 इमरजेंसी अस्पताल, डायग्नोस्टिक लैब और नजदीकी ब्लड बैंक के सीधे नंबर और लोकेशन अंग्रेजी, बांग्ला और हिंदी में उपलब्ध कराता है।',
    whatsappBloodTemplate: (bankName: string, group: string) =>
      `नमस्ते ${bankName}, मुझे आपका नंबर डॉक्टर्स खोज से मिला। क्या अभी आपके पास ${group} ब्लड ग्रुप की यूनिट उपलब्ध हैं?`,
    whatsappTemplate: (name: string) =>
      `नमस्ते ${name}, मुझे आपका नंबर डॉक्टर्स खोज ऐप से मिला। कृपया आज के अपॉइंटमेंट / सीरियल समय की जानकारी दें।`,
  },
};
