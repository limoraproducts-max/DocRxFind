import type { DepartmentSlug } from './doctorsKhojData';

// ============================================================================
// 1. MOTHER & BABY CARE HUB DATA (Vaccination Calendar, Growth/Feeding, Pregnancy)
// ============================================================================

export interface ChildVaccineItem {
  id: string;
  ageLabelEn: string;
  ageLabelBn: string;
  offsetDays: number;
  vaccinesEn: string;
  vaccinesBn: string;
  protectsAgainst: string;
  category: 'govt_free' | 'optional_private';
  noteBn: string;
}

export const CHILD_VACCINATION_SCHEDULE: ChildVaccineItem[] = [
  {
    id: 'vac-birth',
    ageLabelEn: 'At Birth',
    ageLabelBn: 'জন্মের সময়',
    offsetDays: 0,
    vaccinesEn: 'BCG · OPV-0 · Hepatitis B (Birth Dose)',
    vaccinesBn: 'বিসিজি · পোলিও ০ · হেপাটাইটিস-বি',
    protectsAgainst: 'Tuberculosis, Polio & Hepatitis B',
    category: 'govt_free',
    noteBn: 'সরকারি হাসপাতাল ও স্বাস্থ্যকেন্দ্রে সম্পূর্ণ বিনামূল্যে দেওয়া হয়।',
  },
  {
    id: 'vac-6w',
    ageLabelEn: '6 Weeks (1.5 Months)',
    ageLabelBn: '৬ সপ্তাহ (দেড় মাস)',
    offsetDays: 42,
    vaccinesEn: 'Pentavalent-1 · OPV-1 · Rotavirus-1 · fIPV-1 · PCV-1',
    vaccinesBn: 'পেন্টাভ্যালেন্ট-১ · পোলিও-১ · রোটাভাইরাস · পিসিভি-১',
    protectsAgainst: 'Diphtheria, Pertussis, Tetanus, Hib, Diarrhea & Pneumonia',
    category: 'govt_free',
    noteBn: 'টিকার পর হালকা জ্বর এলে শিশুরোগ বিশেষজ্ঞের পরামর্শে প্যারাসিটামল ড্রপ দিন।',
  },
  {
    id: 'vac-10w',
    ageLabelEn: '10 Weeks (2.5 Months)',
    ageLabelBn: '১০ সপ্তাহ (আড়াই মাস)',
    offsetDays: 70,
    vaccinesEn: 'Pentavalent-2 · OPV-2 · Rotavirus-2',
    vaccinesBn: 'পেন্টাভ্যালেন্ট-২ · পোলিও-২ · রোটাভাইরাস-২',
    protectsAgainst: 'Second primary dose for 5 major infections & severe diarrhea',
    category: 'govt_free',
    noteBn: 'টিকার কার্ড (MCP Card) সঙ্গে নিয়ে যান।',
  },
  {
    id: 'vac-14w',
    ageLabelEn: '14 Weeks (3.5 Months)',
    ageLabelBn: '১৪ সপ্তাহ (সাড়ে ৩ মাস)',
    offsetDays: 98,
    vaccinesEn: 'Pentavalent-3 · OPV-3 · Rotavirus-3 · fIPV-2 · PCV-2',
    vaccinesBn: 'পেন্টাভ্যালেন্ট-৩ · পোলিও-৩ · পিসিভি-২',
    protectsAgainst: 'Completes primary infancy protection',
    category: 'govt_free',
    noteBn: 'এই ডোজের পর শিশুর প্রাথমিক রোগ প্রতিরোধ ক্ষমতা তৈরি হয়।',
  },
  {
    id: 'vac-6m-flu',
    ageLabelEn: '6 Months (Optional)',
    ageLabelBn: '৬ মাস (প্রাইভেট অপশনাল)',
    offsetDays: 180,
    vaccinesEn: 'Influenza (Flu Shot - Dose 1 & 2)',
    vaccinesBn: 'ইনফ্লুয়েঞ্জা (ফ্লু ভ্যাকসিন)',
    protectsAgainst: 'Seasonal Flu & Severe Chest Infections',
    category: 'optional_private',
    noteBn: 'শিশুরোগ বিশেষজ্ঞের পরামর্শে নেওয়া যেতে পারে।',
  },
  {
    id: 'vac-9m',
    ageLabelEn: '9–12 Months',
    ageLabelBn: '৯ থেকে ১২ মাস',
    offsetDays: 275,
    vaccinesEn: 'MR-1 (Measles-Rubella) · JE-1 · PCV Booster · Vitamin A (1st)',
    vaccinesBn: 'হাম-রুবেলা (MR-1) · জাপানিজ এনসেফালাইটিস · ভিটামিন-এ',
    protectsAgainst: 'Measles, Rubella, Japanese Encephalitis & Eye Health',
    category: 'govt_free',
    noteBn: 'পশ্চিমবঙ্গের সব সরকারি ও পুরসভা ক্লিনিকে বিনামূল্যে পাওয়া যায়।',
  },
  {
    id: 'vac-12m-hepa',
    ageLabelEn: '12 Months (Optional)',
    ageLabelBn: '১২ মাস (প্রাইভেট অপশনাল)',
    offsetDays: 365,
    vaccinesEn: 'Hepatitis A (Dose 1) · Typhoid Conjugate (TCV)',
    vaccinesBn: 'হেপাটাইটিস-এ · টাইফয়েড টিকা',
    protectsAgainst: 'Jaundice (Hep A) & Typhoid Fever',
    category: 'optional_private',
    noteBn: 'জলবাহিত জন্ডিস ও টাইফয়েড থেকে সুরক্ষার জন্য অত্যন্ত কার্যকর।',
  },
  {
    id: 'vac-16m',
    ageLabelEn: '16–24 Months',
    ageLabelBn: '১৬ থেকে ২৪ মাস',
    offsetDays: 500,
    vaccinesEn: 'DPT Booster-1 · MR-2 · OPV Booster · JE-2 · Vitamin A',
    vaccinesBn: 'ডিপিটি বুস্টার-১ · এমআর-২ · পোলিও বুস্টার',
    protectsAgainst: 'Long-term booster for Diphtheria, Tetanus, Measles & Polio',
    category: 'govt_free',
    noteBn: 'চিকেনপক্স (Varicella) টিকাও ১৫–১৮ মাসে প্রাইভেটে দেওয়া যায়।',
  },
  {
    id: 'vac-5y',
    ageLabelEn: '5–6 Years',
    ageLabelBn: '৫ থেকে ৬ বছর',
    offsetDays: 1825,
    vaccinesEn: 'DPT Booster-2 (School Entry Booster)',
    vaccinesBn: 'ডিপিটি বুস্টার-২ (স্কুলে ভর্তির সময়)',
    protectsAgainst: 'Diphtheria, Whooping Cough & Tetanus',
    category: 'govt_free',
    noteBn: 'স্কুলে ভর্তি হওয়ার আগে এই বুস্টার টিকা অবশ্যই সম্পন্ন করুন।',
  },
  {
    id: 'vac-10y',
    ageLabelEn: '10–12 Years',
    ageLabelBn: '১০ থেকে ১২ বছর',
    offsetDays: 3650,
    vaccinesEn: 'Td (Tetanus & Diphtheria) · HPV Vaccine (Girls 9–14 yrs)',
    vaccinesBn: 'টিডি (টিটেনাস-ডিপথেরিয়া) · এইচপিভি (কিশোরীদের জন্য)',
    protectsAgainst: 'Tetanus, Diphtheria & Cervical Cancer Prevention',
    category: 'govt_free',
    noteBn: '১০ বছর বয়সে Td সরকারিভাবে ফ্রি; ৯–১৪ বছর মেয়েদের HPV টিকা ক্যান্সার প্রতিরোধ করে।',
  },
];

export interface BabyGrowthStage {
  id: string;
  ageRangeEn: string;
  ageRangeBn: string;
  weightRange: string;
  heightRange: string;
  feedingGuideEn: string;
  feedingGuideBn: string;
  milestoneBn: string;
}

export const BABY_GROWTH_CHART: BabyGrowthStage[] = [
  {
    id: 'grow-0-6',
    ageRangeEn: '0 – 6 Months',
    ageRangeBn: '০ থেকে ৬ মাস',
    weightRange: '3.2 – 7.5 kg',
    heightRange: '50 – 67 cm',
    feedingGuideEn: 'Exclusive breastmilk only (every 2–3 hours). No water, honey, or ghutti.',
    feedingGuideBn: 'শুধুমাত্র মায়ের বুকের দুধ (জল, মধু বা কৌটোর দুধ নয়)।',
    milestoneBn: 'ঘাড় শক্ত করা, হাসা, শব্দের দিকে তাকানো ও ৪–৫ মাসে উপুড় হওয়া।',
  },
  {
    id: 'grow-6-8',
    ageRangeEn: '6 – 8 Months',
    ageRangeBn: '৬ থেকে ৮ মাস',
    weightRange: '7.5 – 8.6 kg',
    heightRange: '67 – 71 cm',
    feedingGuideEn: 'Breastmilk + 2–3 bowls/day of soft mashed dal-rice khichuri, mashed banana/apple.',
    feedingGuideBn: 'মায়ের দুধের সাথে দিনে ২–৩ বার নরম খিচুড়ি, ডাল-ভাত, চটকানো কলা বা সুজি।',
    milestoneBn: 'সাহায্য নিয়ে বসা, খেলনা হাতে ধরা ও আধো-আধো শব্দ করা।',
  },
  {
    id: 'grow-9-12',
    ageRangeEn: '9 – 12 Months',
    ageRangeBn: '৯ থেকে ১২ মাস',
    weightRange: '8.6 – 9.6 kg',
    heightRange: '71 – 76 cm',
    feedingGuideEn: '3–4 soft family meals + 1–2 snacks (egg yolk, soft fish without bones, curd, khichuri).',
    feedingGuideBn: 'দিনে ৩–৪ বার নরম ঘরের খাবার (কাঁটা ছাড়া মাছ, ডিম, দই, খিচুড়ি) + ফল।',
    milestoneBn: 'হামাগুড়ি দেওয়া, কিছু ধরে দাঁড়ানো এবং মা/বাবা বলা।',
  },
  {
    id: 'grow-1-3',
    ageRangeEn: '1 – 3 Years',
    ageRangeBn: '১ থেকে ৩ বছর',
    weightRange: '9.6 – 14.3 kg',
    heightRange: '76 – 96 cm',
    feedingGuideEn: 'Full balanced home diet (rice/roti, dal, leafy greens, egg/fish, milk) + clean water.',
    feedingGuideBn: 'ঘরের পুষ্টিকর খাবার (ভাত-ডাল-শাকসবজি-ডিম-মাছ-দুধ)। প্যাকেটজাত চিপস/মিষ্টি এড়িয়ে চলুন।',
    milestoneBn: 'নিজে হাঁটা-দৌড়ানো, ছোট বাক্য বলা এবং নিজে চামচ দিয়ে খাওয়ার চেষ্টা।',
  },
];

export interface PregnancyTrimesterGuide {
  id: 't1' | 't2' | 't3';
  titleEn: string;
  titleBn: string;
  weeks: string;
  keyCheckupsEn: string[];
  careAndDietBn: string[];
  warningSignsBn: string[];
}

export const PREGNANCY_TRIMESTERS: PregnancyTrimesterGuide[] = [
  {
    id: 't1',
    titleEn: '1st Trimester',
    titleBn: 'প্রথম ৩ মাস',
    weeks: 'Weeks 1 – 12',
    keyCheckupsEn: [
      'Early Dating Ultrasound (6–8 weeks) & Blood Group / Hb / Thyroid / Sugar tests',
      'NT-NB Anomaly Screening Scan at 11–13 weeks',
      'Daily Folic Acid 5mg (as prescribed by Gynecologist)',
    ],
    careAndDietBn: [
      'সকালে বমি ভাব কমাতে অল্প অল্প করে বারবার শুকনো মুড়ি, বিস্কুট বা ডাবের জল খান।',
      'ডাক্তারের পরামর্শ ছাড়া কোনো ব্যথার ওষুধ বা অ্যান্টিবায়োটিক খাবেন না।',
      'পর্যাপ্ত ঘুম ও হালকা হাঁটাচলা বজায় রাখুন।',
    ],
    warningSignsBn: [
      'যোনিপথে রক্তপাত বা তলপেটে তীব্র ব্যথা',
      'টানা বমির ফলে জলও খেতে না পারা বা মাথা ঘুরে পড়ে যাওয়া',
    ],
  },
  {
    id: 't2',
    titleEn: '2nd Trimester',
    titleBn: '৪ থেকে ৬ মাস',
    weeks: 'Weeks 13 – 27',
    keyCheckupsEn: [
      'Level-2 Anomaly Scan (18–20 weeks) to check baby’s full organ growth',
      'Td (Tetanus) Vaccination Dose 1 & Dose 2',
      'Oral Glucose Challenge Test (GCT) for Pregnancy Sugar + Iron & Calcium tablets',
    ],
    careAndDietBn: [
      'আয়রন ও ক্যালসিয়াম ট্যাবলেট একসঙ্গে খাবেন না — অন্তত ২ ঘণ্টা ব্যবধান রাখুন।',
      'প্রতিদিন প্রোটিন (ডাল, ডিম, মাছ, পনির) ও সবুজ শাকসবজি খান।',
      '২০ সপ্তাহের পর থেকে শিশুর নড়াচড়া অনুভব করা শুরু হয়।',
    ],
    warningSignsBn: [
      'হঠাৎ মুখ বা হাত-পা অতিরিক্ত ফুলে যাওয়া ও চোখে ঝাপসা দেখা (High BP)',
      'জল ভাঙা বা প্রবল মাথাব্যথা',
    ],
  },
  {
    id: 't3',
    titleEn: '3rd Trimester',
    titleBn: '৭ থেকে ৯ মাস',
    weeks: 'Weeks 28 – 40',
    keyCheckupsEn: [
      'Growth & Doppler Ultrasound (32–36 weeks) + Hemoglobin recheck',
      'Weekly BP & Fetal Heart Rate monitoring after 36 weeks',
      'Keep Swasthya Sathi Card, MCP Card & Hospital Bag ready',
    ],
    careAndDietBn: [
      'বাম কাত হয়ে ঘুমান — এতে গর্ভের শিশুর কাছে রক্ত চলাচল ভালো হয়।',
      'প্রতিদিন খাওয়ার পর শিশুর অন্তত ১০ বার নড়াচড়া (Kick Count) লক্ষ্য করুন।',
      'হাসপাতালের জরুরি নম্বর ও ১০২ অ্যাম্বুলেন্স নম্বর হাতের কাছে রাখুন।',
    ],
    warningSignsBn: [
      'শিশুর নড়াচড়া হঠাৎ কমে যাওয়া বা বন্ধ হয়ে যাওয়া',
      'নিয়মিত প্রসব বেদনা, রক্তপাত বা জল ভেঙে যাওয়া — অবিলম্বে হাসপাতালে যান',
    ],
  },
];

// ============================================================================
// 2. MAJOR & CHRONIC DISEASE CARE MODULES + DAILY VITALS TRACKER
// ============================================================================

export interface ChronicDiseaseModule {
  id: string;
  nameEn: string;
  nameBn: string;
  departmentId: DepartmentSlug;
  targetSummary: string;
  dailyChecklistBn: string[];
  dietDoBn: string;
  dietAvoidBn: string;
  routineTests: string;
  redFlagsBn: string;
}

export const CHRONIC_DISEASE_MODULES: ChronicDiseaseModule[] = [
  {
    id: 'ch-diabetes',
    nameEn: 'Diabetes Care',
    nameBn: 'ডায়াবেটিস (সুগার)',
    departmentId: 'diabetology',
    targetSummary: 'Fasting: 80–130 mg/dL · PP: <180 · HbA1c: <7.0%',
    dailyChecklistBn: [
      'প্রতিদিন অন্তত ৩০ মিনিট জোরে হাঁটুন ও পায়ে কোনো ক্ষত আছে কিনা দেখুন।',
      'সপ্তাহে ২ বার খালি পেটে ও খাওয়ার ২ ঘণ্টা পর সুগার মেপে লগে লিখুন।',
      'ইনসুলিন বা ওষুধের সময় কখনোই এড়িয়ে যাবেন না।',
    ],
    dietDoBn: 'ওটস, রুটি, শাকসবজি, ডাল, টক দই, শসা, পেয়ারা ও পরিমিত মাছ-ডিম।',
    dietAvoidBn: 'চিনি, মিষ্টি, কোল্ড ড্রিঙ্কস, ময়দা, আলু ভাজা ও অতিরিক্ত সাদা ভাত।',
    routineTests: 'HbA1c (every 3 months), KFT & Eye Retina Check (yearly)',
    redFlagsBn: 'হঠাৎ ঘাম, হাত কাঁপা বা মাথা ঘোরা (Low Sugar <70) হলে সাথে সাথে চিনি/গ্লুকোজ জল খান।',
  },
  {
    id: 'ch-bp',
    nameEn: 'Hypertension (High BP)',
    nameBn: 'উচ্চ রক্তচাপ (BP)',
    departmentId: 'cardiology',
    targetSummary: 'Ideal Target: < 130 / 80 mmHg',
    dailyChecklistBn: [
      'সকালে ও সন্ধ্যায় শান্ত অবস্থায় বসে BP মেপে নোট করুন।',
      'BP স্বাভাবিক এলেও ডাক্তারের পরামর্শ ছাড়া ওষুধ বন্ধ করবেন না।',
      'রোজ ৭ ঘণ্টা ঘুম ও মানসিক চাপ কমানোর জন্য প্রাণায়াম করুন।',
    ],
    dietDoBn: 'কম নুনের খাবার, কলা, ডাবের জল, ওটস, রসুন ও তাজা ফল-সবজি।',
    dietAvoidBn: 'কাঁচা নুন, আচার, পাঁপড়, চানাচুর, ফাস্ট ফুড ও ধূমপান।',
    routineTests: 'ECG, Lipid Profile, Creatinine & Electrolytes (every 6 months)',
    redFlagsBn: 'BP ১৮০/১২০-এর বেশি, বুকে ব্যথা বা মুখ বেঁকে গেলে সাথে সাথে ইমার্জেন্সিতে যান।',
  },
  {
    id: 'ch-heart',
    nameEn: 'Heart Disease Care',
    nameBn: 'হৃদরোগ ও হার্ট কেয়ার',
    departmentId: 'cardiology',
    targetSummary: 'LDL Cholesterol < 70 mg/dL · Pulse 60–90 bpm',
    dailyChecklistBn: [
      'রক্ত পাতলা রাখার ওষুধ ও কোলেস্টেরল ওষুধ প্রতিদিন নির্দিষ্ট সময়ে খান।',
      'হাঁটার সময় বুকে চাপ বা শ্বাসকষ্ট হলে সাথে সাথে বিশ্রাম নিন।',
      'জরুরি প্রয়োজনে ডাক্তারের দেওয়া Sorbitrate/Nitroglycerin কাছে রাখুন।',
    ],
    dietDoBn: 'অল্প তেল (সরিষা/অলিভ/রাইস ব্র্যান), মাছ, শাকসবজি, আমন্ড ও আখরোট।',
    dietAvoidBn: 'ঘি, মাখন, রেড মিট (খাসির মাংস), ডিপ ফ্রাই ভাজাভুজি ও তামাক।',
    routineTests: 'ECG, Echocardiography (Echo), Lipid Profile & TMT',
    redFlagsBn: 'বুকের মাঝখানে ভারী ব্যথা যা বাঁ হাত, পিঠ বা চোয়ালে ছড়ায় — অবিলম্বে ১০৮ ডাকুন।',
  },
  {
    id: 'ch-kidney',
    nameEn: 'Kidney & Dialysis Care',
    nameBn: 'কিডনি ও ডায়ালাইসিস',
    departmentId: 'urology',
    targetSummary: 'Creatinine: 0.7–1.2 mg/dL · Strict Fluid Balance',
    dailyChecklistBn: [
      'ডাক্তার যতটুকু জল মেপে খেতে বলেছেন, ঠিক ততটুকুই পান করুন।',
      'প্রতিদিন ওজন ও পায়ে/চোখের নিচে জল জমা (ফোলা) পরীক্ষা করুন।',
      'ডাক্তারের অনুমতি ছাড়া কোনো পেইনকিলার (Painkiller) একদম খাবেন না।',
    ],
    dietDoBn: 'পরিমিত প্রোটিন, লাউ, পেঁপে, আপেল এবং ডায়ালাইসিস ডায়েটিশিয়ান চার্ট।',
    dietAvoidBn: 'অতিরিক্ত নুন, ডাবের জল (পটাশিয়াম বেশি হলে), কলা ও ব্যথার ওষুধ।',
    routineTests: 'Serum Creatinine, Urea, Potassium, Urine ACR & Kidney USG',
    redFlagsBn: 'প্রস্রাব খুব কমে যাওয়া, তীব্র শ্বাসকষ্ট বা বমি ভাব হলে দ্রুত নেফ্রোলজিস্ট দেখান।',
  },
  {
    id: 'ch-cancer',
    nameEn: 'Cancer & Chemo Support',
    nameBn: 'ক্যান্সার ও কেমোথেরাপি যত্ন',
    departmentId: 'oncology',
    targetSummary: 'Timely Screening · Infection Protection · Nutrition',
    dailyChecklistBn: [
      'কেমোথেরাপির পর সংক্রমণ এড়াতে মাস্ক পরুন ও পরিষ্কার ফুটানো জল খান।',
      'প্রতিদিন শরীরের তাপমাত্রা (জ্বর) মাপুন এবং CBC রিপোর্ট সংরক্ষণ করুন।',
      'স্বাস্থ্যসাথী ও সরকারি ক্যান্সার ইনস্টিটিউট (CNCI) সহায়তা কার্ড সাথে রাখুন।',
    ],
    dietDoBn: 'টাটকা রান্না করা উচ্চ-প্রোটিন খাবার, ডাল, ডিম, ছানা ও হালকা স্যুপ।',
    dietAvoidBn: 'কাঁচা স্যালাড (লো WBC থাকলে), বাইরের খোলা খাবার, ধূমপান ও মদ্যপান।',
    routineTests: 'CBC (before every chemo), LFT, KFT & Oncology Follow-up Scans',
    redFlagsBn: 'কেমোথেরাপির পর ১০০.৪°F বা বেশি জ্বর এলে দেরি না করে হাসপাতালে জানান।',
  },
  {
    id: 'ch-stroke',
    nameEn: 'Stroke & Neuro Rehab',
    nameBn: 'স্ট্রোক ও স্নায়ুরোগ',
    departmentId: 'neurology',
    targetSummary: 'Remember F.A.S.T · Golden Window: First 4.5 Hours',
    dailyChecklistBn: [
      'স্ট্রোক পরবর্তী রিকভারির জন্য প্রতিদিন ফিজিওথেরাপি ও স্পিচ ব্যায়াম করুন।',
      'উচ্চ রক্তচাপ, ডায়াবেটিস ও কোলেস্টেরল কঠোরভাবে নিয়ন্ত্রণে রাখুন।',
      'খাবার গিলতে কষ্ট হলে ধীরে ধীরে বসিয়ে নরম খাবার খাওয়ান।',
    ],
    dietDoBn: 'কম নুন, নরম পুষ্টিকর খাবার, ওমেগা-৩ যুক্ত মাছ ও প্রচুর সবজি।',
    dietAvoidBn: 'অতিরিক্ত নুন, চর্বিযুক্ত খাবার, ধূমপান ও অনিয়মিত ওষুধ।',
    routineTests: 'CT/MRI Brain, Carotid Doppler, Lipid Profile & Blood Sugar',
    redFlagsBn: 'মুখ বেঁকে যাওয়া, এক হাত অবশ হওয়া বা কথা জড়িয়ে গেলে সাথে সাথে নিউরো ইমার্জেন্সি।',
  },
  {
    id: 'ch-asthma',
    nameEn: 'Asthma & COPD Care',
    nameBn: 'হাঁপানি ও শ্বাসকষ্ট',
    departmentId: 'pulmonology',
    targetSummary: 'Normal SpO2: 95% – 100% · Regular Inhaler Technique',
    dailyChecklistBn: [
      'ডাক্তারের দেওয়া কন্ট্রোলার ইনহেলার (Spacer সহ) প্রতিদিন ব্যবহার করে কুলি করুন।',
      'ধুলো, মশার কয়েল, ধূপের ধোঁয়া ও ঠান্ডা বাতাস থেকে দূরে থাকুন।',
      'বাড়িতে পালস অক্সিমিটার রাখুন ও শ্বাসকষ্টে SpO2 মেপে দেখুন।',
    ],
    dietDoBn: 'হালকা গরম জল, আদা-তুলসী চা, পুষ্টিকর গরম খাবার ও ভিটামিন-সি ফল।',
    dietAvoidBn: 'বরফ-ঠান্ডা পানীয়, ধূমপান, ধুলোবালি ও অ্যালার্জি সৃষ্টিকারী খাবার।',
    routineTests: 'Spirometry (PFT), Chest X-Ray & Pulse Oximetry',
    redFlagsBn: 'SpO2 ৯২%-এর নিচে নামলে, ঠোঁট নীল হলে বা ইনহেলারে না কমলে অবিলম্বে অক্সিজেন ও ইমার্জেন্সি।',
  },
];

export interface VitalsLogEntry {
  id: string;
  dateLabel: string;
  sugarFasting: number;
  sugarPP: number;
  bpSys: number;
  bpDia: number;
  spo2: number;
}

export const INITIAL_VITALS_LOG: VitalsLogEntry[] = [
  { id: 'v-1', dateLabel: '06 Dec', sugarFasting: 142, sugarPP: 196, bpSys: 144, bpDia: 88, spo2: 97 },
  { id: 'v-2', dateLabel: '07 Dec', sugarFasting: 136, sugarPP: 188, bpSys: 138, bpDia: 86, spo2: 98 },
  { id: 'v-3', dateLabel: '08 Dec', sugarFasting: 131, sugarPP: 179, bpSys: 134, bpDia: 84, spo2: 98 },
  { id: 'v-4', dateLabel: '09 Dec', sugarFasting: 128, sugarPP: 174, bpSys: 132, bpDia: 82, spo2: 97 },
  { id: 'v-5', dateLabel: '10 Dec', sugarFasting: 124, sugarPP: 168, bpSys: 128, bpDia: 80, spo2: 99 },
];

// ============================================================================
// 3. 24/7 FIRST AID PROTOCOLS & SAFE HOME REMEDIES
// ============================================================================

export interface FirstAidProtocol {
  id: string;
  titleEn: string;
  titleBn: string;
  urgencyLabel: string;
  doSteps: Array<{ en: string; bn: string }>;
  dontSteps: Array<{ en: string; bn: string }>;
}

export const FIRST_AID_PROTOCOLS: FirstAidProtocol[] = [
  {
    id: 'fa-heart',
    titleEn: 'Heart Attack',
    titleBn: 'হার্ট অ্যাটাক (বুকে তীব্র ব্যথা)',
    urgencyLabel: 'CALL 108 IMMEDIATELY',
    doSteps: [
      {
        en: 'Call 108 Ambulance immediately & keep the patient seated half-reclining (knees bent).',
        bn: 'সাথে সাথে ১০৮ অ্যাম্বুলেন্স ডাকুন ও রোগীকে আধা-শোয়া অবস্থায় শান্ত করে বসান।',
      },
      {
        en: 'Loosen tight collar, belt, or clothing and open windows for fresh air.',
        bn: 'জামার বোতাম, বেল্ট ও টাইট পোশাক ঢিলে করে দিন ও খোলা বাতাস চলাচলের ব্যবস্থা করুন।',
      },
      {
        en: 'If conscious and not allergic, let the patient chew 1 Aspirin 300mg/325mg (only if advised/safe).',
        bn: 'জ্ঞান থাকলে ও অ্যালার্জি না থাকলে ডাক্তারের নির্দেশমতো অ্যাসপিরিন চিবিয়ে খেতে দেওয়া হয়।',
      },
    ],
    dontSteps: [
      {
        en: 'Do NOT wait thinking it is just gas/acidity or let the patient walk/drive themselves.',
        bn: 'গ্যাস ভেবে দেরি করবেন না এবং রোগীকে নিজে হাঁটিয়ে বা গাড়ি চালিয়ে নিয়ে যাবেন না।',
      },
      {
        en: 'Do NOT give water or food if the patient is drowsy, vomiting, or unconscious.',
        bn: 'অচেতন বা বমি ভাব অবস্থায় জোর করে জল বা খাবার খাওয়াবেন না।',
      },
    ],
  },
  {
    id: 'fa-snake',
    titleEn: 'Snake Bite',
    titleBn: 'সাপে কামড়ালে (পশ্চিমবঙ্গের জরুরি প্রোটোকল)',
    urgencyLabel: 'RUSH TO GOVT. HOSPITAL FOR ASV',
    doSteps: [
      {
        en: 'Keep the patient completely calm and immobilize the bitten limb using a loose splint (like a fracture).',
        bn: 'রোগীকে শান্ত রাখুন ও কামড়ানো হাত বা পা একদম নাড়াচাড়া না করে হালকা কাঠের সাপোর্ট দিয়ে স্থির রাখুন।',
      },
      {
        en: 'Remove rings, bangles, watches, or tight shoes before swelling starts.',
        bn: 'ফুলে যাওয়ার আগেই হাতের আংটি, চুড়ি, ঘড়ি বা টাইট জুতো খুলে ফেলুন।',
      },
      {
        en: 'Rush immediately to the nearest Govt. Block/District Hospital for free Anti-Snake Venom (ASV).',
        bn: 'দেরি না করে কাছের সরকারি হাসপাতাল বা মেডিকেল কলেজে নিয়ে যান (একমাত্র চিকিৎসা ASV ইনজেকশন)।',
      },
    ],
    dontSteps: [
      {
        en: 'NEVER go to Ojha/Tantrik, NEVER cut the wound, and NEVER try to suck venom by mouth.',
        bn: 'কখনোই ওঝা-গুনিনের কাছে যাবেন না, ক্ষতস্থান কাটবেন না বা মুখ দিয়ে বিষ চোষার চেষ্টা করবেন না।',
      },
      {
        en: 'NEVER tie a tight rope/tourniquet above the bite — it causes gangrene and limb loss.',
        bn: 'কামড়ের উপরে শক্ত করে দড়ি বা বাঁধন দেবেন না — এতে হাত-পায়ে রক্ত চলাচল বন্ধ হয়ে পচন ধরে।',
      },
    ],
  },
  {
    id: 'fa-burns',
    titleEn: 'Burns & Scalds',
    titleBn: 'আগুনে বা গরম জলে পুড়ে গেলে',
    urgencyLabel: 'COOL UNDER RUNNING WATER',
    doSteps: [
      {
        en: 'Hold the burned area under cool (not ice-cold) running tap water for 15–20 continuous minutes.',
        bn: 'পোড়া জায়গাটি টানা ১৫–২০ মিনিট সাধারণ ঠান্ডা কলের জলের নিচে ধরে রাখুন।',
      },
      {
        en: 'Cover gently with a clean non-stick sterile gauze or clean cotton cloth.',
        bn: 'পরিষ্কার সুতির কাপড় বা স্টেরাইল গজ দিয়ে আলতো করে ঢেকে দিন।',
      },
      {
        en: 'Seek emergency care if burns cover face, hands, joints, child’s body, or large areas.',
        bn: 'মুখ, হাত, শিশু বা বড় অংশ পুড়ে গেলে দ্রুত হাসপাতালে নিয়ে যান।',
      },
    ],
    dontSteps: [
      {
        en: 'NEVER apply toothpaste, ink, butter, oil, turmeric, or direct ice on burns.',
        bn: 'পোড়া জায়গায় কখনোই টুথপেস্ট, কালি, তেল, ঘি, হলুদ বা সরাসরি বরফ লাগাবেন না।',
      },
      {
        en: 'Do NOT burst blisters or peel off clothing stuck to burned skin.',
        bn: 'ফোসকা ফাটাবেন না এবং চামড়ায় লেগে থাকা কাপড় টেনে তুলবেন না।',
      },
    ],
  },
  {
    id: 'fa-choking',
    titleEn: 'Choking',
    titleBn: 'গলায় খাবার বা কিছু আটকে গেলে',
    urgencyLabel: 'ACT WITHIN SECONDS',
    doSteps: [
      {
        en: 'If the person can cough, encourage forceful coughing to expel the object.',
        bn: 'রোগী কাশতে পারলে জোরে কাশতে উৎসাহিত করুন।',
      },
      {
        en: 'If unable to breathe/speak: give 5 firm back blows between shoulder blades, then 5 abdominal thrusts (Heimlich).',
        bn: 'শ্বাস আটকে গেলে পিঠের মাঝখানে ৫ বার জোরালো চাপড় দিন, তারপর পেটের উপরের দিকে ৫ বার চাপ (Heimlich) দিন।',
      },
      {
        en: 'For infants (<1 yr): lay face-down along forearm and give 5 gentle back slaps followed by 5 chest thrusts.',
        bn: '১ বছরের কম শিশুর ক্ষেত্রে হাতের উপর উপুড় করে পিঠে ৫ বার হালকা চাপড় ও বুকে ৫ বার চাপ দিন।',
      },
    ],
    dontSteps: [
      {
        en: 'Do NOT blindly poke fingers deep into the throat — it can push the object further down.',
        bn: 'না দেখে গলার ভেতর আঙুল ঢুকিয়ে দেবেন না — এতে জিনিসটি আরও নিচে নেমে যেতে পারে।',
      },
      {
        en: 'Do NOT give water or dry rice while the airway is blocked.',
        bn: 'শ্বাসনালী আটকে থাকা অবস্থায় জল বা শুকনো ভাত খাওয়ানোর চেষ্টা করবেন না।',
      },
    ],
  },
  {
    id: 'fa-child-fever',
    titleEn: 'High Fever in Kids',
    titleBn: 'শিশুর তীব্র জ্বর (১০২°F+) ও খিঁচুনি',
    urgencyLabel: 'SPONGE & MONITOR CLOSELY',
    doSteps: [
      {
        en: 'Sponge the child’s forehead, armpits & body with lukewarm (room-temperature) tap water.',
        bn: 'সাধারণ তাপমাত্রার জল দিয়ে শিশুর কপাল, বগল ও শরীর ভালো করে মুছিয়ে দিন।',
      },
      {
        en: 'Keep the child in light cotton clothes and offer frequent fluids / ORS / breastmilk.',
        bn: 'পাতলা সুতির জামা পরান ও বারবার জল, ORS বা বুকের দুধ খাওয়ান।',
      },
      {
        en: 'If febrile seizure occurs, lay the child safely on their side and rush to a Pediatrician/ER.',
        bn: 'খিঁচুনি হলে শিশুকে এক কাত করে শুইয়ে দিন ও দ্রুত শিশুরোগ বিশেষজ্ঞ বা ইমার্জেন্সিতে যান।',
      },
    ],
    dontSteps: [
      {
        en: 'NEVER use ice-cold water or wrap the feverish child in thick blankets.',
        bn: 'কখনোই বরফ-ঠান্ডা জল দেবেন না বা জ্বর এলে মোটা কম্বল দিয়ে ঢেকে রাখবেন না।',
      },
      {
        en: 'NEVER give Aspirin or adult painkillers to children; never force anything into mouth during a fit.',
        bn: 'শিশুকে কখনোই অ্যাসপিরিন দেবেন না এবং খিঁচুনির সময় মুখে চামচ বা জল দেবেন না।',
      },
    ],
  },
  {
    id: 'fa-fainting',
    titleEn: 'Fainting / Syncope',
    titleBn: 'মাথা ঘুরে অজ্ঞান হয়ে গেলে',
    urgencyLabel: 'ELEVATE LEGS & CHECK BREATHING',
    doSteps: [
      {
        en: 'Lay the person flat on their back in a cool airy place and elevate legs 12 inches.',
        bn: 'রোগীকে ঠান্ডা খোলা জায়গায় চিৎ করে শুইয়ে দিন এবং পা দুটো প্রায় ১ ফুট উঁচুতে তুলে ধরুন।',
      },
      {
        en: 'Check breathing and pulse; loosen tight clothes around neck and waist.',
        bn: 'শ্বাস-প্রশ্বাস ও পালস পরীক্ষা করুন এবং গলা ও কোমরের পোশাক ঢিলে করে দিন।',
      },
      {
        en: 'Once fully awake, offer sips of ORS/water slowly and check blood sugar & BP.',
        bn: 'সম্পূর্ণ জ্ঞান ফিরলে ধীরে ধীরে ORS বা জল দিন এবং সুগার ও BP পরীক্ষা করান।',
      },
    ],
    dontSteps: [
      {
        en: 'Do NOT splash buckets of water or crowd around the patient blocking airflow.',
        bn: 'চারপাশে ভিড় করে বাতাস আটকে দেবেন না বা অচেতন মুখে জল ঢালবেন না।',
      },
      {
        en: 'Do NOT force them to stand up immediately; if unconscious >1 minute, call 108.',
        bn: 'জ্ঞান ফেরার সাথে সাথেই দাঁড় করাবেন না; ১ মিনিটের বেশি অচেতন থাকলে ১০৮ ডাকুন।',
      },
    ],
  },
];

export interface SafeHomeRemedy {
  id: string;
  issueEn: string;
  issueBn: string;
  remedyEn: string;
  remedyBn: string;
  seeDoctorWhenBn: string;
}

export const SAFE_HOME_REMEDIES: SafeHomeRemedy[] = [
  {
    id: 'rem-acidity',
    issueEn: 'Mild Acidity & Bloating',
    issueBn: 'হালকা গ্যাস ও অম্বল',
    remedyEn: 'Sip lukewarm water or cold milk (if tolerated), chew a pinch of fennel (mouri) after meals, stay upright for 2 hrs after dinner.',
    remedyBn: 'খাবারের পর অল্প মৌরি চিবিয়ে খান, পর্যাপ্ত জল পান করুন ও রাতের খাবারের ২ ঘণ্টা পর ঘুমান।',
    seeDoctorWhenBn: 'বুকে চাপ, কালো মল বা ৩ দিনের বেশি ব্যথা থাকলে গ্যাস্ট্রো ডাক্তার দেখান।',
  },
  {
    id: 'rem-cold',
    issueEn: 'Mild Cold & Sore Throat',
    issueBn: 'সাধারণ সর্দি ও গলা ব্যথা',
    remedyEn: 'Warm saline water gargle 3 times/day, steam inhalation, warm ginger-tulsi tea with honey (adults & kids >1 yr only).',
    remedyBn: 'দিনে ৩ বার হালকা গরম নুন-জলে গার্গেল, গরম জলের ভাপ ও আদা-তুলসী-মধু চা (১ বছরের নিচের শিশুকে মধু নয়)।',
    seeDoctorWhenBn: 'শ্বাসকষ্ট, ১০২°F+ জ্বর বা ৫ দিনের বেশি কাশি থাকলে ডাক্তার দেখান।',
  },
  {
    id: 'rem-dehydration',
    issueEn: 'Dehydration & Loose Motion',
    issueBn: 'পাতলা পায়খানা ও জলের ঘাটতি',
    remedyEn: 'Drink WHO-certified ORS mixed in 1 Litre clean boiled water slowly after each loose stool + light rice gruel (chaler mando) & dal water.',
    remedyBn: '১ লিটার বিশুদ্ধ জলে ১ প্যাকেট WHO-ORS গুলে বারবার অল্প অল্প করে খান + ডাল জল ও কাঁচকলা সিদ্ধ।',
    seeDoctorWhenBn: 'রক্ত আমাশয়, টানা বমি, প্রস্রাব বন্ধ হওয়া বা চোখ বসে গেলে সাথে সাথে হাসপাতালে যান।',
  },
  {
    id: 'rem-headache',
    issueEn: 'Mild Tension Headache',
    issueBn: 'হালকা মাথাব্যথা ও ক্লান্তি',
    remedyEn: 'Rest in a quiet dimly lit room, drink 2 glasses of water, apply a cool damp cloth to forehead, avoid mobile screens for 1 hour.',
    remedyBn: 'নিরিবিলি ঘরে বিশ্রাম নিন, ২ গ্লাস জল পান করুন, কপালে ঠান্ডা জলপট্টি দিন ও মোবাইল স্ক্রিন থেকে দূরে থাকুন।',
    seeDoctorWhenBn: 'হঠাৎ তীব্র মাথাব্যথা, বমি বা চোখে ঝাপসা দেখলে দ্রুত নিউরো ডাক্তার দেখান।',
  },
];

// ============================================================================
// 4. LAB TEST & PRICE GUIDE (Govt. / Fair Price vs Private NABL)
// ============================================================================

export interface LabTestGuideItem {
  id: string;
  nameEn: string;
  nameBn: string;
  category: 'blood' | 'imaging' | 'heart';
  whyDoneEn: string;
  whyDoneBn: string;
  preparationEn: string;
  fastingRequired: boolean;
  govtPriceLabel: string;
  privatePriceLabel: string;
  reportTime: string;
}

export const LAB_TEST_GUIDE: LabTestGuideItem[] = [
  {
    id: 'lab-cbc',
    nameEn: 'CBC (Complete Blood Count)',
    nameBn: 'সিবিসি (সম্পূর্ণ রক্ত পরীক্ষা)',
    category: 'blood',
    whyDoneEn: 'Checks Hemoglobin (anemia), WBC (infection), and Platelets (dengue/fever).',
    whyDoneBn: 'রক্তাল্পতা (হিমোগ্লোবিন), ইনফেকশন ও ডেঙ্গু/জ্বরে প্লেটলেট দেখার জন্য।',
    preparationEn: 'No fasting required. Any time of day.',
    fastingRequired: false,
    govtPriceLabel: 'Free – ₹40',
    privatePriceLabel: '₹250 – ₹450',
    reportTime: '4 – 6 Hours',
  },
  {
    id: 'lab-thyroid',
    nameEn: 'Thyroid Profile (T3, T4, TSH)',
    nameBn: 'থাইরয়েড পরীক্ষা (T3, T4, TSH)',
    category: 'blood',
    whyDoneEn: 'Detects hypothyroidism or hyperthyroidism affecting weight, mood, hair & periods.',
    whyDoneBn: 'ওজন বৃদ্ধি/হ্রাস, ক্লান্তি, চুল পড়া ও হরমোনের ভারসাম্য পরীক্ষা করে।',
    preparationEn: 'Morning sample preferred (take thyroid tablet after blood draw).',
    fastingRequired: false,
    govtPriceLabel: 'Free – ₹120',
    privatePriceLabel: '₹450 – ₹750',
    reportTime: 'Same Day',
  },
  {
    id: 'lab-lipid',
    nameEn: 'Lipid Profile (Cholesterol)',
    nameBn: 'লিপিড প্রোফাইল (কোলেস্টেরল ও ট্রাইগ্লিসারাইড)',
    category: 'blood',
    whyDoneEn: 'Measures Total Cholesterol, LDL (bad), HDL (good) & Triglycerides for heart risk.',
    whyDoneBn: 'হার্ট ব্লকেজ ও কোলেস্টেরলের ঝুঁকি নির্ণয়ের জন্য অপরিহার্য পরীক্ষা।',
    preparationEn: '10–12 hours overnight fasting required (only plain water allowed).',
    fastingRequired: true,
    govtPriceLabel: 'Free – ₹150',
    privatePriceLabel: '₹500 – ₹900',
    reportTime: 'Same Day',
  },
  {
    id: 'lab-hba1c',
    nameEn: 'HbA1c (3-Month Diabetes Average)',
    nameBn: 'HbA1c (গত ৩ মাসের গড় সুগার)',
    category: 'blood',
    whyDoneEn: 'Shows average blood sugar control over the past 90 days.',
    whyDoneBn: 'গত ৩ মাসে আপনার ডায়াবেটিস কতটা নিয়ন্ত্রণে আছে তা নির্ভুলভাবে বলে।',
    preparationEn: 'No fasting required.',
    fastingRequired: false,
    govtPriceLabel: '₹100 – ₹220',
    privatePriceLabel: '₹450 – ₹700',
    reportTime: 'Same Day',
  },
  {
    id: 'lab-lft',
    nameEn: 'Liver Function Test (LFT)',
    nameBn: 'লিভার ফাংশন টেস্ট (বিলিরুবিন, SGPT/SGOT)',
    category: 'blood',
    whyDoneEn: 'Checks Bilirubin (jaundice), fatty liver, and liver enzymes.',
    whyDoneBn: 'জন্ডিস, ফ্যাটি লিভার ও লিভারের কর্মক্ষমতা পরীক্ষা করে।',
    preparationEn: '8–10 hours fasting recommended for best accuracy.',
    fastingRequired: true,
    govtPriceLabel: 'Free – ₹150',
    privatePriceLabel: '₹550 – ₹950',
    reportTime: 'Same Day',
  },
  {
    id: 'lab-kft',
    nameEn: 'Kidney Function Test (KFT / Creatinine)',
    nameBn: 'কিডনি পরীক্ষা (ক্রিয়েটিনিন ও ইউরিয়া)',
    category: 'blood',
    whyDoneEn: 'Monitors Urea, Serum Creatinine, Uric Acid & Electrolytes.',
    whyDoneBn: 'কিডনির ফিল্টারিং ক্ষমতা ও ইউরিক অ্যাসিড পরীক্ষা করে।',
    preparationEn: 'No strict fasting required; stay hydrated.',
    fastingRequired: false,
    govtPriceLabel: 'Free – ₹140',
    privatePriceLabel: '₹500 – ₹900',
    reportTime: 'Same Day',
  },
  {
    id: 'lab-usg',
    nameEn: 'USG Whole Abdomen (Ultrasound)',
    nameBn: 'পেটের আল্ট্রাসোনোগ্রাফি (USG)',
    category: 'imaging',
    whyDoneEn: 'Detects gallstones, kidney stones, fatty liver, appendicitis & uterus/ovary health.',
    whyDoneBn: 'পিত্তথলি ও কিডনির পাথর, ফ্যাটি লিভার ও পেটের অঙ্গ পরীক্ষা করে।',
    preparationEn: '6 hours fasting + drink 3–4 glasses of water 1 hr before (full bladder).',
    fastingRequired: true,
    govtPriceLabel: 'Free – ₹350',
    privatePriceLabel: '₹900 – ₹1,600',
    reportTime: '1 – 2 Hours',
  },
  {
    id: 'lab-mri',
    nameEn: 'MRI Scan (Brain / Spine / Knee)',
    nameBn: 'এমআরআই স্ক্যান (মস্তিষ্ক / মেরুদণ্ড / হাঁটু)',
    category: 'imaging',
    whyDoneEn: 'Detailed 3D radiation-free scan for stroke, slip disc, ligaments & tumors.',
    whyDoneBn: 'স্ট্রোক, স্লিপ ডিস্ক, নার্ভ ও হাঁটুর লিগামেন্টের সূক্ষ্ম পরীক্ষা।',
    preparationEn: 'Remove all metal/jewelry; inform technician of pacemakers or implants.',
    fastingRequired: false,
    govtPriceLabel: '₹1,800 – ₹2,800 (PPP Fair Price)',
    privatePriceLabel: '₹5,500 – ₹8,500',
    reportTime: '24 Hours',
  },
  {
    id: 'lab-ecg',
    nameEn: '12-Lead ECG & Echocardiography',
    nameBn: 'ইসিজি (ECG) ও ইকোকার্ডিওগ্রাফি',
    category: 'heart',
    whyDoneEn: 'Evaluates heart rhythm, chest pain, heart attack & heart pumping strength (EF%).',
    whyDoneBn: 'হৃদস্পন্দন, বুকে ব্যথা ও হার্টের পাম্পিং ক্ষমতা যাচাই করে।',
    preparationEn: 'No fasting required. Wear loose comfortable clothing.',
    fastingRequired: false,
    govtPriceLabel: 'ECG Free · Echo ₹450',
    privatePriceLabel: 'ECG ₹300 · Echo ₹1,800',
    reportTime: 'Instant – 2 Hours',
  },
  {
    id: 'lab-vitd',
    nameEn: 'Vitamin D & Vitamin B12 Panel',
    nameBn: 'ভিটামিন ডি ও বি-১২ পরীক্ষা',
    category: 'blood',
    whyDoneEn: 'Diagnoses bone pain, tingling in hands/feet, hair fall & chronic fatigue.',
    whyDoneBn: 'কোমর/হাড় ব্যথা, হাত-পা ঝিনঝিন ও অতিরিক্ত ক্লান্তির কারণ নির্ণয় করে।',
    preparationEn: 'No strict fasting required (morning preferred).',
    fastingRequired: false,
    govtPriceLabel: '₹450 – ₹700',
    privatePriceLabel: '₹1,200 – ₹2,200',
    reportTime: '24 Hours',
  },
];

// ============================================================================
// 5. MEDICINE A-TO-Z & GENERIC FINDER (Uses, Dosage Timing, Side Effects, Warnings)
// ============================================================================

export interface MedicineAtoZEntry {
  id: string;
  brandName: string;
  genericSalt: string;
  janAushadhiName: string;
  categoryEn: string;
  useEn: string;
  useBn: string;
  dosageTimingEn: string;
  dosageTimingBn: string;
  sideEffectsEn: string;
  warningBn: string;
  brandPrice: number;
  genericPrice: number;
  packSize: string;
  rxRequired: boolean;
}

export const MEDICINE_A_TO_Z: MedicineAtoZEntry[] = [
  {
    id: 'med-pan-d',
    brandName: 'Pan-D / Pantocid DSR',
    genericSalt: 'Pantoprazole 40mg + Domperidone 30mg SR',
    janAushadhiName: 'Jan Aushadhi Pantoprazole + Domperidone SR',
    categoryEn: 'Acidity & Gas',
    useEn: 'Relieves acid reflux (GERD), heartburn, gas & nausea.',
    useBn: 'গ্যাস, অম্বল, বুকজ্বালা ও বমি ভাব কমাতে সাহায্য করে।',
    dosageTimingEn: 'Empty stomach, 30–45 minutes before breakfast.',
    dosageTimingBn: 'সকালে খালি পেটে খাওয়ার ৩০–৪৫ মিনিট আগে।',
    sideEffectsEn: 'Dry mouth, mild headache or dizziness.',
    warningBn: 'দীর্ঘদিন নিজে নিজে খাবেন না — ডাক্তারের পরামর্শ ছাড়া ১ মাসের বেশি নয়।',
    brandPrice: 210,
    genericPrice: 44,
    packSize: '15 Capsules',
    rxRequired: true,
  },
  {
    id: 'med-telma',
    brandName: 'Telma 40 / Telmikind 40',
    genericSalt: 'Telmisartan 40mg',
    janAushadhiName: 'Jan Aushadhi Telmisartan 40mg Tablets',
    categoryEn: 'Blood Pressure (BP)',
    useEn: 'Controls high blood pressure & protects heart and kidneys.',
    useBn: 'উচ্চ রক্তচাপ নিয়ন্ত্রণ করে এবং হার্ট ও কিডনি সুরক্ষিত রাখে।',
    dosageTimingEn: 'Once daily at the same time every morning (with or after food).',
    dosageTimingBn: 'প্রতিদিন সকালে একই সময়ে ১টি করে (খাবারের পরে)।',
    sideEffectsEn: 'Mild lightheadedness on standing quickly, raised potassium.',
    warningBn: 'গর্ভাবস্থায় একদমই খাওয়া যাবে না। হঠাৎ ওষুধ বন্ধ করবেন না।',
    brandPrice: 245,
    genericPrice: 26,
    packSize: '15 Tablets',
    rxRequired: true,
  },
  {
    id: 'med-dolo',
    brandName: 'Dolo 650 / Calpol 650',
    genericSalt: 'Paracetamol 650mg',
    janAushadhiName: 'Jan Aushadhi Paracetamol 650mg Tablets',
    categoryEn: 'Fever & Mild Pain',
    useEn: 'Reduces fever, mild headache and body ache.',
    useBn: 'জ্বর, হালকা মাথাব্যথা ও গা-হাত-পা ব্যথা কমায়।',
    dosageTimingEn: 'After food; maintain minimum 6 hours gap between doses.',
    dosageTimingBn: 'ভরা পেটে; দুটি ডোজের মধ্যে অন্তত ৬ ঘণ্টা ব্যবধান রাখুন।',
    sideEffectsEn: 'Generally safe at prescribed dose; overdose harms the liver.',
    warningBn: '২৪ ঘণ্টায় সর্বোচ্চ ডোজ ছাড়াবেন না এবং লিভার রোগ থাকলে ডাক্তারের পরামর্শ নিন।',
    brandPrice: 34,
    genericPrice: 12,
    packSize: '15 Tablets',
    rxRequired: false,
  },
  {
    id: 'med-glycomet',
    brandName: 'Glycomet-GP 1 / Amaryl M1',
    genericSalt: 'Glimepiride 1mg + Metformin 500mg SR',
    janAushadhiName: 'Jan Aushadhi Glimepiride 1mg + Metformin 500mg',
    categoryEn: 'Diabetes (Sugar)',
    useEn: 'Lowers high blood glucose in Type-2 Diabetes mellitus.',
    useBn: 'টাইপ-২ ডায়াবেটিস রোগীদের ব্লাড সুগার নিয়ন্ত্রণে রাখে।',
    dosageTimingEn: 'With or right before first main meal (never skip meal after taking).',
    dosageTimingBn: 'সকাল বা দুপুরের খাবারের সাথে সাথে — ওষুধ খেয়ে উপোস থাকবেন না।',
    sideEffectsEn: 'Low blood sugar (sweating/shaking) if meal is delayed, mild acidity.',
    warningBn: 'নিয়মিত সুগার পরীক্ষা করুন ও ডাক্তারের প্রেসক্রিপশন ছাড়া পাওয়ার বদলাবেন না।',
    brandPrice: 158,
    genericPrice: 29,
    packSize: '15 Tablets',
    rxRequired: true,
  },
  {
    id: 'med-atorva',
    brandName: 'Atorva 10 / Lipitor 10',
    genericSalt: 'Atorvastatin 10mg',
    janAushadhiName: 'Jan Aushadhi Atorvastatin 10mg Tablets',
    categoryEn: 'Cholesterol & Heart',
    useEn: 'Lowers bad LDL cholesterol & reduces heart attack/stroke risk.',
    useBn: 'খারাপ কোলেস্টেরল কমিয়ে হার্ট অ্যাটাক ও স্ট্রোকের ঝুঁকি হ্রাস করে।',
    dosageTimingEn: 'Usually taken once daily at night after dinner.',
    dosageTimingBn: 'সাধারণত রাতে খাওয়ার পর প্রতিদিন ১টি।',
    sideEffectsEn: 'Occasional muscle ache or mild liver enzyme elevation.',
    warningBn: 'তীব্র পেশীতে ব্যথা হলে ডাক্তারকে জানান ও বছরে একবার LFT করান।',
    brandPrice: 118,
    genericPrice: 14,
    packSize: '15 Tablets',
    rxRequired: true,
  },
  {
    id: 'med-augmentin',
    brandName: 'Augmentin 625 Duo',
    genericSalt: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
    janAushadhiName: 'Jan Aushadhi Amoxycillin + Clavulanate 625mg',
    categoryEn: 'Antibiotic (Rx Only)',
    useEn: 'Treats bacterial throat, ear, chest, dental & urinary infections.',
    useBn: 'ব্যাকটেরিয়াল সংক্রমণ (গলা, কান, দাঁত বা বুকের ইনফেকশন) সারায়।',
    dosageTimingEn: 'At the start of a meal to reduce stomach upset.',
    dosageTimingBn: 'খাবারের সাথে — সাধারণত দিনে ২ বার ডাক্তারের নির্দিষ্ট দিন পর্যন্ত।',
    sideEffectsEn: 'Loose stools, nausea, skin rash (if Penicillin allergic).',
    warningBn: 'ডাক্তারের প্রেসক্রিপশন ছাড়া কখনোই অ্যান্টিবায়োটিক খাবেন না ও কোর্স অসম্পূর্ণ রাখবেন না।',
    brandPrice: 223,
    genericPrice: 65,
    packSize: '10 Tablets',
    rxRequired: true,
  },
  {
    id: 'med-montair',
    brandName: 'Montair LC',
    genericSalt: 'Montelukast 10mg + Levocetirizine 5mg',
    janAushadhiName: 'Jan Aushadhi Montelukast + Levocetirizine',
    categoryEn: 'Allergy & Asthma',
    useEn: 'Controls sneezing, runny nose, skin hives & night-time allergy.',
    useBn: 'অ্যালার্জি, হাঁচি, নাক দিয়ে জল পড়া ও রাতের শ্বাসকষ্টে উপকারী।',
    dosageTimingEn: 'Once daily in the evening / bedtime (may cause mild drowsiness).',
    dosageTimingBn: 'রাতে ঘুমানোর আগে ১টি (হালকা ঘুম আসতে পারে)।',
    sideEffectsEn: 'Mild drowsiness, dry mouth.',
    warningBn: 'এই ওষুধ খেয়ে ভারী গাড়ি চালানো বা মেশিন চালানো এড়িয়ে চলুন।',
    brandPrice: 215,
    genericPrice: 32,
    packSize: '10 Tablets',
    rxRequired: true,
  },
  {
    id: 'med-thyronorm',
    brandName: 'Thyronorm 50 / Eltroxin 50',
    genericSalt: 'Levothyroxine Sodium 50mcg',
    janAushadhiName: 'Jan Aushadhi Levothyroxine 50mcg Tablets',
    categoryEn: 'Thyroid Hormone',
    useEn: 'Replaces underactive thyroid hormone in Hypothyroidism.',
    useBn: 'হাইপোথাইরয়েডিজমে থাইরয়েড হরমোনের ঘাটতি পূরণ করে।',
    dosageTimingEn: 'Strictly empty stomach on waking; wait 45–60 mins before tea/food.',
    dosageTimingBn: 'সকালে ঘুম থেকে উঠে একদম খালি পেটে (৪৫–৬০ মিনিট পর চা বা খাবার)।',
    sideEffectsEn: 'Palpitations or weight loss if dose is higher than needed.',
    warningBn: 'ক্যালসিয়াম বা আয়রন ট্যাবলেট এই ওষুধের অন্তত ৪ ঘণ্টা পর খাবেন।',
    brandPrice: 162,
    genericPrice: 48,
    packSize: '120 Tablets',
    rxRequired: true,
  },
  {
    id: 'med-shelcal',
    brandName: 'Shelcal 500',
    genericSalt: 'Calcium 500mg + Vitamin D3 250 IU',
    janAushadhiName: 'Jan Aushadhi Calcium + Vitamin D3 Tablets',
    categoryEn: 'Bone & Joint Health',
    useEn: 'Supports strong bones, joints & pregnancy calcium needs.',
    useBn: 'হাড় ও জয়েন্টের শক্তি বাড়ায় এবং গর্ভাবস্থায় ক্যালসিয়ামের ঘাটতি মেটায়।',
    dosageTimingEn: 'After lunch or dinner for best absorption.',
    dosageTimingBn: 'দুপুরে বা রাতে খাওয়ার পর ১টি।',
    sideEffectsEn: 'Mild constipation or bloating if water intake is low.',
    warningBn: 'কিডনি স্টোনের ইতিহাস থাকলে ডাক্তারের পরামর্শ ছাড়া ক্যালসিয়াম খাবেন না।',
    brandPrice: 144,
    genericPrice: 28,
    packSize: '15 Tablets',
    rxRequired: false,
  },
];

// ============================================================================
// 6. EMERGENCY BLOOD, OXYGEN & AMBULANCE HUB DATA
// ============================================================================

export type BloodGroup = 'O+' | 'O-' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-';

export const ALL_BLOOD_GROUPS: BloodGroup[] = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

export interface BloodBankEntry {
  id: string;
  nameEn: string;
  nameBn: string;
  area: string;
  type: 'Govt. Blood Bank' | 'Charitable / Red Cross';
  phone: string;
  open24x7: boolean;
  lat: number;
  lng: number;
  stock: Record<BloodGroup, number>;
}

export const WEST_BENGAL_BLOOD_BANKS: BloodBankEntry[] = [
  {
    id: 'bb-central',
    nameEn: 'Central Blood Bank, Maniktala',
    nameBn: 'সেন্ট্রাল ব্লাড ব্যাংক, মানিকতলা',
    area: 'Maniktala, Kolkata 700054',
    type: 'Govt. Blood Bank',
    phone: '+91 33 2351 0619',
    open24x7: true,
    lat: 22.5861,
    lng: 88.3746,
    stock: { 'O+': 28, 'O-': 5, 'A+': 19, 'A-': 4, 'B+': 34, 'B-': 6, 'AB+': 14, 'AB-': 3 },
  },
  {
    id: 'bb-sskm',
    nameEn: 'SSKM (IPGMER) Blood Centre',
    nameBn: 'এসএসকেএম (পিজি) ব্লাড ব্যাংক',
    area: 'Bhowanipore, Kolkata 700020',
    type: 'Govt. Blood Bank',
    phone: '+91 33 2204 1101',
    open24x7: true,
    lat: 22.5393,
    lng: 88.3426,
    stock: { 'O+': 22, 'O-': 3, 'A+': 16, 'A-': 2, 'B+': 26, 'B-': 4, 'AB+': 11, 'AB-': 2 },
  },
  {
    id: 'bb-mck',
    nameEn: 'Medical College Kolkata Blood Bank',
    nameBn: 'কলকাতা মেডিকেল কলেজ ব্লাড ব্যাংক',
    area: 'College Street, Kolkata 700073',
    type: 'Govt. Blood Bank',
    phone: '+91 33 2212 3853',
    open24x7: true,
    lat: 22.5735,
    lng: 88.3627,
    stock: { 'O+': 31, 'O-': 4, 'A+': 21, 'A-': 3, 'B+': 29, 'B-': 5, 'AB+': 12, 'AB-': 2 },
  },
  {
    id: 'bb-howrah',
    nameEn: 'Howrah District Hospital Blood Bank',
    nameBn: 'হাওড়া জেলা হাসপাতাল ব্লাড ব্যাংক',
    area: 'Howrah Maidan, Howrah 711101',
    type: 'Govt. Blood Bank',
    phone: '+91 33 2638 4111',
    open24x7: true,
    lat: 22.5831,
    lng: 88.3292,
    stock: { 'O+': 15, 'O-': 2, 'A+': 12, 'A-': 1, 'B+': 18, 'B-': 3, 'AB+': 8, 'AB-': 1 },
  },
  {
    id: 'bb-lions',
    nameEn: 'Lions Blood Bank & Component Centre',
    nameBn: 'লায়ন্স ব্লাড ব্যাংক (সল্টলেক)',
    area: 'Salt Lake / Park Circus, Kolkata',
    type: 'Charitable / Red Cross',
    phone: '+91 33 2226 4208',
    open24x7: true,
    lat: 22.5512,
    lng: 88.3618,
    stock: { 'O+': 18, 'O-': 4, 'A+': 15, 'A-': 3, 'B+': 22, 'B-': 5, 'AB+': 10, 'AB-': 2 },
  },
];

export interface BloodDonorVolunteer {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  area: string;
  lastDonated: string;
  availableNow: boolean;
  phone: string;
}

export const VERIFIED_BLOOD_DONORS: BloodDonorVolunteer[] = [
  { id: 'dn-1', name: 'Arindam Sen', bloodGroup: 'O+', area: 'Ballygunge, Kolkata', lastDonated: '5 months ago', availableNow: true, phone: '+91 98301 11402' },
  { id: 'dn-2', name: 'Sujata Das', bloodGroup: 'O-', area: 'Salt Lake Sector 1', lastDonated: '6 months ago', availableNow: true, phone: '+91 98312 44219' },
  { id: 'dn-3', name: 'Soumen Ghosh', bloodGroup: 'B+', area: 'Shibpur, Howrah', lastDonated: '4 months ago', availableNow: true, phone: '+91 98304 88120' },
  { id: 'dn-4', name: 'Debjani Roy', bloodGroup: 'A+', area: 'Behala, Kolkata', lastDonated: '7 months ago', availableNow: true, phone: '+91 98309 33194' },
  { id: 'dn-5', name: 'Ritam Chakraborty', bloodGroup: 'AB+', area: 'Gariahat, Kolkata', lastDonated: '5 months ago', availableNow: true, phone: '+91 98315 62011' },
  { id: 'dn-6', name: 'Pradip Mondal', bloodGroup: 'B-', area: 'Barasat, North 24 Pgs', lastDonated: '8 months ago', availableNow: true, phone: '+91 98302 74518' },
  { id: 'dn-7', name: 'Aniruddha Paul', bloodGroup: 'A-', area: 'Tollygunge, Kolkata', lastDonated: '6 months ago', availableNow: true, phone: '+91 98311 90432' },
  { id: 'dn-8', name: 'Mitali Sarkar', bloodGroup: 'AB-', area: 'Dum Dum, Kolkata', lastDonated: '9 months ago', availableNow: true, phone: '+91 98306 51280' },
];

export interface OxygenSupplierEntry {
  id: string;
  nameEn: string;
  nameBn: string;
  area: string;
  services: string;
  phone: string;
  open24x7: boolean;
}

export const OXYGEN_SUPPLIERS: OxygenSupplierEntry[] = [
  {
    id: 'ox-1',
    nameEn: 'Kolkata 24×7 Medical Oxygen Seva',
    nameBn: 'কলকাতা ২৪×৭ মেডিকেল অক্সিজেন সেবা',
    area: 'Park Circus · Ballygunge · Behala',
    services: 'B-Type & Jumbo Cylinders · 5L Concentrator Home Delivery',
    phone: '+91 98300 54108',
    open24x7: true,
  },
  {
    id: 'ox-2',
    nameEn: 'Howrah & Hooghly Oxygen Bank',
    nameBn: 'হাওড়া ও হুগলি অক্সিজেন ব্যাংক',
    area: 'Howrah Maidan · Shibpur · Serampore',
    services: 'Free/Subsidized Emergency Cylinders + Flowmeter & Mask',
    phone: '+91 98310 28901',
    open24x7: true,
  },
  {
    id: 'ox-3',
    nameEn: 'Salt Lake & New Town RespiraCare',
    nameBn: 'সল্টলেক ও নিউটাউন অক্সিজেন সাপোর্ট',
    area: 'Salt Lake · New Town · Dum Dum',
    services: 'Portable Oxygen Concentrator · BiPAP · ICU Bed Setup',
    phone: '+91 98305 71200',
    open24x7: true,
  },
];
