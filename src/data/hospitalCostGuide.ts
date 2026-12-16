import type {
  DepartmentId,
  DiseaseCostEstimate,
  HealthcareProvider,
  HospitalOwnership,
} from '../types/healthcare';

/**
 * Classifies Indian hospitals into Government (Sarkari) vs Private (Besarkari)
 * using explicit provider metadata or real-world naming indicators.
 */
export function inferHospitalOwnership(name: string, address = ''): HospitalOwnership {
  const hay = `${name} ${address}`.toLowerCase();
  const govtIndicators = [
    'government',
    'govt',
    'sarkari',
    'sadar hospital',
    'jela sadar',
    'district hospital',
    'sub-divisional',
    'sub divisional',
    'sdh',
    'rural hospital',
    'block primary',
    'primary health',
    'bphc',
    'phc',
    'chc',
    'community health',
    'state general',
    'super speciality hospital',
    'medical college',
    'aiims',
    'esic',
    'esi hospital',
    'railway hospital',
    'sskm',
    'ipgmer',
    'rg kar',
    'r.g. kar',
    'nil ratan',
    'nrs medical',
    'chittaranjan national',
    'cnci',
    'national medical',
    'bc roy',
    'b.c. roy',
    'civil hospital',
    'zilla hospital',
    'municipal hospital',
    'matri sadan',
    'cantonment hospital',
    'safdarjung',
    'lok nayak',
    'pgimer',
    'jipmer',
    'kem hospital',
    'jj hospital',
    'sambhunath pandit',
    'vidyasagar state',
    'bangur hospital',
    'm.r. bangur',
    'mr bangur',
    'howrah district',
    'uluberia',
  ];

  if (govtIndicators.some((token) => hay.includes(token))) {
    return 'government';
  }
  return 'private';
}

export function getHospitalOwnership(provider: HealthcareProvider): HospitalOwnership {
  if (provider.hospitalType) return provider.hospitalType;
  return inferHospitalOwnership(provider.name.en, provider.address.en);
}

/**
 * Realistic, indicative Indian hospital treatment cost estimates across all 18 medical
 * departments, separated by Government (Sarkari) vs Private (Besarkari) hospitals.
 */
export const DEPARTMENT_COST_GUIDE: Record<
  DepartmentId,
  Record<HospitalOwnership, DiseaseCostEstimate>
> = {
  general_medicine: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 1500,
      packageNote: {
        en: 'Free OPD & general ward in Govt hospital; minimal cost for outside medicines',
        bn: 'সরকারি হাসপাতালে ওপিডি ও সাধারণ বেড ফ্রি; বাইরের ওষুধ লাগলে সামান্য খরচ',
        hi: 'सरकारी अस्पताल में ओपीडी व जनरल वार्ड निशुल्क; बाहरी दवाइयों पर मामूली खर्च',
      },
    },
    private: {
      opdMin: 500,
      opdMax: 1000,
      wardPerDayMin: 1800,
      wardPerDayMax: 4500,
      treatmentMin: 8000,
      treatmentMax: 30000,
      packageNote: {
        en: '2–4 day inpatient admission, basic blood panel, IV fluids & doctor rounds',
        bn: '২–৪ দিন ভর্তি, রক্ত পরীক্ষা, স্যালাইন ও ডাক্তারের ভিজিট সহ আনুমানিক খরচ',
        hi: '2–4 दिन भर्ती, रक्त जांच, आईवी फ्लूइड व डॉक्टर विजिट का अनुमानित खर्च',
      },
    },
  },
  cardiology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 250,
      treatmentMin: 0,
      treatmentMax: 20000,
      packageNote: {
        en: 'ECG/Echo free or subsidized; Angioplasty/Stent covered under Swasthya Sathi / Ayushman Bharat',
        bn: 'ইসিজি/ইকো ফ্রি বা স্বল্পমূল্যে; স্বাস্থ্যসাথী / আয়ুষ্মান ভারতে অ্যাঞ্জিওপ্লাস্টি বিনামূল্যে',
        hi: 'ईसीजी/इको निशुल्क या कम शुल्क; आयुष्मान भारत / सरकारी योजना में एंजियोप्लास्टी निशुल्क',
      },
    },
    private: {
      opdMin: 800,
      opdMax: 1500,
      wardPerDayMin: 3500,
      wardPerDayMax: 12000,
      treatmentMin: 35000,
      treatmentMax: 220000,
      packageNote: {
        en: 'Covers CCU observation, angiography (₹18k–₹35k) up to stent angioplasty',
        bn: 'সিসিইউ ভর্তি, অ্যাঞ্জিওগ্রাফি (₹১৮–৩৫ হাজার) থেকে স্টেন্ট অ্যাঞ্জিওপ্লাস্টি পর্যন্ত',
        hi: 'सीसीयू भर्ती, एंजियोग्राफी (₹18–35 हजार) से स्टेंट एंजियोप्लास्टी तक का अनुमान',
      },
    },
  },
  oncology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 200,
      treatmentMin: 0,
      treatmentMax: 15000,
      packageNote: {
        en: 'Subsidized chemotherapy, biopsy & radiation; major packages cashless under Govt schemes',
        bn: 'সরকারি ক্যান্সার কেন্দ্রে কেমোথেরাপি, বায়োপসি ও রেডিয়েশন স্বল্পমূল্যে বা ফ্রি',
        hi: 'सरकारी कैंसर केंद्र में कीमोथेरेपी, बायोप्सी व रेडिएशन निशुल्क या रियायती दर पर',
      },
    },
    private: {
      opdMin: 1000,
      opdMax: 1800,
      wardPerDayMin: 3500,
      wardPerDayMax: 9000,
      treatmentMin: 45000,
      treatmentMax: 280000,
      packageNote: {
        en: 'Per-cycle chemotherapy (₹15k–₹55k), biopsy, radiation or oncology surgery',
        bn: 'প্রতি সাইকেল কেমোথেরাপি (₹১৫–৫৫ হাজার), বায়োপসি, রেডিয়েশন বা সার্জারি',
        hi: 'प्रति साइकिल कीमोथेरेपी (₹15–55 हजार), बायोप्सी, रेडिएशन या कैंसर सर्जरी',
      },
    },
  },
  dental: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 100,
      treatmentMin: 0,
      treatmentMax: 1200,
      packageNote: {
        en: 'Extraction, scaling & basic filling free/nominal; RCT consumables minimal',
        bn: 'দাঁত তোলা, স্কেলিং ও ফিলিং প্রায় বিনামূল্যে; রুট ক্যানেলে সামান্য খরচ',
        hi: 'दांत निकालना, स्केलिंग व फिलिंग लगभग निशुल्क; रूट कैनाल में मामूली शुल्क',
      },
    },
    private: {
      opdMin: 300,
      opdMax: 700,
      wardPerDayMin: 1500,
      wardPerDayMax: 3500,
      treatmentMin: 2000,
      treatmentMax: 18000,
      packageNote: {
        en: 'Root canal + cap (₹4.5k–₹12k), wisdom tooth surgery or dental implants',
        bn: 'রুট ক্যানেল ও ক্যাপ (₹৪.৫–১২ হাজার), আক্কেল দাঁতের অপারেশন ও চিকিৎসা',
        hi: 'रूट कैनाल व कैप (₹4.5–12 हजार), अक्ल दाढ़ सर्जरी और दंत उपचार',
      },
    },
  },
  neurology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 200,
      treatmentMin: 0,
      treatmentMax: 18000,
      packageNote: {
        en: 'Free stroke ward, CT/MRI subsidized; neurosurgery covered under Govt schemes',
        bn: 'স্ট্রোক ওয়ার্ড ফ্রি, সিটি/এমআরআই স্বল্পমূল্যে; সরকারি প্রকল্পে নিউরোসার্জারি',
        hi: 'स्ट्रोक वार्ड निशुल्क, सीटी/एमआरआई रियायती; सरकारी योजना में न्यूरोसर्जरी',
      },
    },
    private: {
      opdMin: 900,
      opdMax: 1600,
      wardPerDayMin: 3500,
      wardPerDayMax: 11000,
      treatmentMin: 35000,
      treatmentMax: 240000,
      packageNote: {
        en: 'Stroke ICU stabilization, MRI/EEG workup, thrombolysis or neuro procedure',
        bn: 'স্ট্রোক আইসিইউ, এমআরআই/ইইজি, নার্ভ চিকিৎসা বা ব্রেন সার্জারি আনুমানিক খরচ',
        hi: 'स्ट्रोक आईसीयू, एमआरआई/ईईजी जांच, नस उपचार या न्यूरो सर्जरी का अनुमान',
      },
    },
  },
  orthopedics: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 15000,
      packageNote: {
        en: 'Plaster & X-ray free; fracture implants/joint surgery cashless under Swasthya Sathi',
        bn: 'প্লাস্টার ও এক্স-রে ফ্রি; হাড়ের প্লেট/জয়েন্ট অপারেশন সরকারি প্রকল্পে স্বল্পমূল্যে',
        hi: 'प्लास्टर व एक्स-रे निशुल्क; फ्रैक्चर इम्प्लांट/सर्जरी सरकारी योजना में कवर',
      },
    },
    private: {
      opdMin: 600,
      opdMax: 1200,
      wardPerDayMin: 2200,
      wardPerDayMax: 6000,
      treatmentMin: 25000,
      treatmentMax: 190000,
      packageNote: {
        en: 'Fracture fixation (₹25k–₹75k) up to knee/hip replacement packages',
        bn: 'হাড় ভাঙা অপারেশন (₹২৫–৭৫ হাজার) থেকে হাঁটু বা কোমর প্রতিস্থাপন পর্যন্ত',
        hi: 'फ्रैक्चर ऑपरेशन (₹25–75 हजार) से घुटना या कूल्हा प्रत्यारोपण पैकेज तक',
      },
    },
  },
  pediatrics: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 100,
      treatmentMin: 0,
      treatmentMax: 1200,
      packageNote: {
        en: 'Free child ward, SNCU/NICU care & routine immunization in Govt hospitals',
        bn: 'সরকারি হাসপাতালে শিশু ওয়ার্ড, এসএনসিইউ/এনআইসিইউ ও টিকাকরণ বিনামূল্যে',
        hi: 'सरकारी अस्पताल में बाल वार्ड, एनआईसीयू और टीकाकरण निशुल्क उपलब्ध',
      },
    },
    private: {
      opdMin: 500,
      opdMax: 1000,
      wardPerDayMin: 2000,
      wardPerDayMax: 6500,
      treatmentMin: 10000,
      treatmentMax: 55000,
      packageNote: {
        en: 'Pediatric ward admission, nebulization/phototherapy or NICU stay',
        bn: 'শিশু ওয়ার্ড ভর্তি, নেবুলাইজেশন/ফটোথেরাপি বা এনআইসিইউ চিকিৎসা',
        hi: 'बाल वार्ड भर्ती, नेबुलाइजेशन/फोटोथेरेपी या एनआईसीयू देखभाल का अनुमान',
      },
    },
  },
  gynecology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 100,
      treatmentMin: 0,
      treatmentMax: 2500,
      packageNote: {
        en: 'Free antenatal checkups, normal delivery & C-section under Janani Suraksha / Govt scheme',
        bn: 'সরকারি হাসপাতালে নরমাল ডেলিভারি ও সিজারিয়ান অপারেশন বিনামূল্যে (জননী সুরক্ষা)',
        hi: 'सरकारी अस्पताल में नॉर्मल डिलीवरी व सीजेरियन ऑपरेशन निशुल्क (जननी सुरक्षा)',
      },
    },
    private: {
      opdMin: 600,
      opdMax: 1200,
      wardPerDayMin: 2200,
      wardPerDayMax: 6000,
      treatmentMin: 28000,
      treatmentMax: 85000,
      packageNote: {
        en: 'Normal delivery (₹28k–₹48k) to C-section package (₹45k–₹85k) with room',
        bn: 'নরমাল ডেলিভারি (₹২৮–৪৮ হাজার) থেকে সিজারিয়ান প্যাকেজ (₹৪৫–৮৫ হাজার)',
        hi: 'नॉर्मल डिलीवरी (₹28–48 हजार) से सीजेरियन पैकेज (₹45–85 हजार) तक',
      },
    },
  },
  ophthalmology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 100,
      treatmentMin: 0,
      treatmentMax: 3500,
      packageNote: {
        en: 'Free eye checkup & cataract surgery (NPCB); nominal charge for premium lens',
        bn: 'চোখ পরীক্ষা ও ছানি অপারেশন বিনামূল্যে; উন্নত লেন্স নিলে সামান্য খরচ',
        hi: 'आंख जांच व मोतियाबिंद ऑपरेशन निशुल्क; विशेष लेंस पर मामूली शुल्क',
      },
    },
    private: {
      opdMin: 400,
      opdMax: 900,
      wardPerDayMin: 1500,
      wardPerDayMax: 3500,
      treatmentMin: 15000,
      treatmentMax: 55000,
      packageNote: {
        en: 'Day-care phaco cataract surgery with IOL lens or retina laser treatment',
        bn: 'ফ্যাকো ছানি অপারেশন ও লেন্স (₹১৫–৪৫ হাজার) বা রেটিনা লেজার চিকিৎসা',
        hi: 'फैको मोतियाबिंद सर्जरी व लेंस (₹15–45 हजार) या रेटिना लेजर उपचार',
      },
    },
  },
  ent: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 4000,
      packageNote: {
        en: 'Free ENT OPD, audiometry & subsidized tonsil/sinus procedures',
        bn: 'ইএনটি ওপিডি ও পরীক্ষা ফ্রি; টনসিল বা সাইনাস অপারেশন স্বল্পমূল্যে',
        hi: 'ईएनटी ओपीडी व जांच निशुल्क; टॉन्सिल या साइनस ऑपरेशन रियायती दर पर',
      },
    },
    private: {
      opdMin: 500,
      opdMax: 1000,
      wardPerDayMin: 2000,
      wardPerDayMax: 4500,
      treatmentMin: 18000,
      treatmentMax: 65000,
      packageNote: {
        en: 'Tonsillectomy, sinus endoscopy (FESS) or ear drum repair package',
        bn: 'টনসিল, সাইনাস এন্ডোস্কোপি বা কানের পর্দার অপারেশন প্যাকেজ',
        hi: 'टॉन्सिल, साइनस एंडोस्कोपी या कान के पर्दे के ऑपरेशन का पैकेज',
      },
    },
  },
  dermatology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 100,
      treatmentMin: 0,
      treatmentMax: 800,
      packageNote: {
        en: 'Free skin OPD & basic ointments/antifungals at Govt pharmacy',
        bn: 'সরকারি হাসপাতালে চর্মরোগ ওপিডি ও সাধারণ ওষুধ বিনামূল্যে',
        hi: 'सरकारी अस्पताल में त्वचा ओपीडी व सामान्य दवाएं निशुल्क उपलब्ध',
      },
    },
    private: {
      opdMin: 500,
      opdMax: 1000,
      wardPerDayMin: 1800,
      wardPerDayMax: 4000,
      treatmentMin: 1500,
      treatmentMax: 15000,
      packageNote: {
        en: 'Allergy/skin diagnostics, dermatology procedures & medication course',
        bn: 'অ্যালার্জি ও চর্ম পরীক্ষা, চিকিৎসা ও ওষুধ সহ আনুমানিক খরচ',
        hi: 'एलर्जी व त्वचा जांच, प्रोसीजर और दवाइयों का अनुमानित खर्च',
      },
    },
  },
  gastroenterology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 6000,
      packageNote: {
        en: 'Subsidized endoscopy, liver function tests & inpatient jaundice/GI care',
        bn: 'সরকারি হাসপাতালে এন্ডোস্কোপি, লিভার টেস্ট ও জন্ডিস চিকিৎসা স্বল্পমূল্যে',
        hi: 'सरकारी अस्पताल में एंडोस्कोपी, लिवर जांच व पीलिया उपचार रियायती दर पर',
      },
    },
    private: {
      opdMin: 700,
      opdMax: 1300,
      wardPerDayMin: 2200,
      wardPerDayMax: 6000,
      treatmentMin: 12000,
      treatmentMax: 75000,
      packageNote: {
        en: 'Endoscopy/Colonoscopy (₹4k–₹12k), jaundice/pancreatitis ward admission',
        bn: 'এন্ডোস্কোপি/কোলোনোস্কোপি (₹৪–১২ হাজার), লিভার বা পেটের ভর্তি চিকিৎসা',
        hi: 'एंडोस्कोपी/कोलोनोस्कोपी (₹4–12 हजार), लिवर या पेट रोग भर्ती उपचार',
      },
    },
  },
  pulmonology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 3000,
      packageNote: {
        en: 'Free TB medicines (NTEP), oxygen/nebulization & chest ward admission',
        bn: 'টিবি ওষুধ (NTEP), অক্সিজেন, নেবুলাইজেশন ও চেস্ট ওয়ার্ড বিনামূল্যে',
        hi: 'टीबी की दवाएं (NTEP), ऑक्सीजन, नेबुलाइजेशन व चेस्ट वार्ड निशुल्क',
      },
    },
    private: {
      opdMin: 600,
      opdMax: 1200,
      wardPerDayMin: 2500,
      wardPerDayMax: 8500,
      treatmentMin: 15000,
      treatmentMax: 80000,
      packageNote: {
        en: 'Asthma/COPD stabilization, pneumonia admission, oxygen or BiPAP/ICU care',
        bn: 'হাঁপানি/নিউমোনিয়া ভর্তি, অক্সিজেন, নেবুলাইজেশন বা আইসিইউ চিকিৎসা',
        hi: 'दमा/निमोनिया भर्ती, ऑक्सीजन, नेबुलाइजेशन या आईसीयू देखभाल',
      },
    },
  },
  nephrology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 200,
      treatmentMin: 0,
      treatmentMax: 5000,
      packageNote: {
        en: 'Free/subsidized dialysis sessions under National Dialysis Programme & Swasthya Sathi',
        bn: 'সরকারি হাসপাতালে ডায়ালিসিস বিনামূল্যে বা স্বল্পমূল্যে (স্বাস্থ্যসাথী)',
        hi: 'सरकारी अस्पताल में डायलिसिस निशुल्क या रियायती दर पर उपलब्ध',
      },
    },
    private: {
      opdMin: 800,
      opdMax: 1400,
      wardPerDayMin: 2500,
      wardPerDayMax: 7500,
      treatmentMin: 2500,
      treatmentMax: 65000,
      packageNote: {
        en: 'Hemodialysis (₹2k–₹4.5k/session) to inpatient renal care & fistula surgery',
        bn: 'প্রতি ডায়ালিসিস (₹২–৪.৫ হাজার) থেকে কিডনি ভর্তি ও ফিস্টুলা অপারেশন',
        hi: 'प्रति डायलिसिस (₹2–4.5 हजार) से किडनी भर्ती व फिस्टुला सर्जरी तक',
      },
    },
  },
  endocrinology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 2000,
      packageNote: {
        en: 'Free diabetes/thyroid clinic, basic insulin & blood sugar tests in Govt hospital',
        bn: 'ডায়াবেটিস ও থাইরয়েড ওপিডি, ব্লাড সুগার টেস্ট ও ইনসুলিন স্বল্পমূল্যে',
        hi: 'शुगर व थायराइड ओपीडी, रक्त जांच और इंसुलिन सरकारी दर पर उपलब्ध',
      },
    },
    private: {
      opdMin: 700,
      opdMax: 1300,
      wardPerDayMin: 2000,
      wardPerDayMax: 5500,
      treatmentMin: 4000,
      treatmentMax: 35000,
      packageNote: {
        en: 'HbA1c/thyroid hormone workup up to DKA/uncontrolled sugar admission',
        bn: 'হরমোন ও সুগার পরীক্ষা থেকে অনিয়ন্ত্রিত ডায়াবেটিস ভর্তি চিকিৎসা',
        hi: 'हार्मोन/शुगर जांच से अनियंत्रित मधुमेह भर्ती उपचार का अनुमानित खर्च',
      },
    },
  },
  psychiatry: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 1500,
      packageNote: {
        en: 'Free psychiatric OPD, counseling & essential mental health medicines',
        bn: 'সরকারি হাসপাতালে মানসিক স্বাস্থ্য ওপিডি, কাউন্সেলিং ও ওষুধ বিনামূল্যে',
        hi: 'सरकारी अस्पताल में मानसिक स्वास्थ्य ओपीडी, काउंसलिंग व दवाएं निशुल्क',
      },
    },
    private: {
      opdMin: 700,
      opdMax: 1500,
      wardPerDayMin: 2000,
      wardPerDayMax: 5000,
      treatmentMin: 3000,
      treatmentMax: 30000,
      packageNote: {
        en: 'Psychiatric evaluation, therapy sessions & short-term inpatient care if needed',
        bn: 'মানসিক চিকিৎসা, থেরাপি ও প্রয়োজনে স্বল্পমেয়াদী ভর্তি খরচ',
        hi: 'मनोचिकित्सा परामर्श, थेरेपी और आवश्यकतानुसार भर्ती उपचार का अनुमान',
      },
    },
  },
  urology: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 10000,
      packageNote: {
        en: 'Subsidized kidney stone & prostate surgery; cashless under Govt health schemes',
        bn: 'কিডনি স্টোন ও প্রস্টেট অপারেশন সরকারি হাসপাতালে বিনামূল্যে বা স্বল্পমূল্যে',
        hi: 'पथरी व प्रोस्टेट सर्जरी सरकारी अस्पताल व योजनाओं में रियायती दर पर',
      },
    },
    private: {
      opdMin: 700,
      opdMax: 1300,
      wardPerDayMin: 2200,
      wardPerDayMax: 6000,
      treatmentMin: 30000,
      treatmentMax: 110000,
      packageNote: {
        en: 'Laser kidney stone removal (RIRS/URSL) or prostate (TURP) surgery package',
        bn: 'লেজার কিডনি স্টোন অপারেশন বা প্রস্টেট সার্জারি প্যাকেজ',
        hi: 'लेजर पथरी ऑपरेशन (URSL/RIRS) या प्रोस्टेट (TURP) सर्जरी पैकेज',
      },
    },
  },
  general_surgery: {
    government: {
      opdMin: 0,
      opdMax: 10,
      wardPerDayMin: 0,
      wardPerDayMax: 150,
      treatmentMin: 0,
      treatmentMax: 6000,
      packageNote: {
        en: 'Gallbladder, hernia, appendix & piles surgery free/subsidized in Govt hospitals',
        bn: 'গলব্লাডার, হার্নিয়া, অ্যাপেন্ডিক্স ও পাইলস অপারেশন সরকারি হাসপাতালে বিনামূল্যে',
        hi: 'गॉलब्लैडर, हर्निया, अपेंडिक्स व बवासीर सर्जरी सरकारी अस्पताल में निशुल्क/कम शुल्क',
      },
    },
    private: {
      opdMin: 600,
      opdMax: 1200,
      wardPerDayMin: 2200,
      wardPerDayMax: 5500,
      treatmentMin: 28000,
      treatmentMax: 85000,
      packageNote: {
        en: 'Laparoscopic gallbladder, hernia repair, appendectomy or piles surgery package',
        bn: 'ল্যাপারোস্কোপিক গলব্লাডার, হার্নিয়া, অ্যাপেন্ডিক্স বা পাইলস অপারেশন প্যাকেজ',
        hi: 'लैप्रोस्कोपिक गॉलब्लैडर, हर्निया, अपेंडिक्स या बवासीर ऑपरेशन पैकेज',
      },
    },
  },
};

export function getEstimatedCostForHospital(
  provider: HealthcareProvider,
  deptId: DepartmentId
): DiseaseCostEstimate {
  const custom = provider.departmentCosts?.[deptId];
  if (custom) return custom;
  const ownership = getHospitalOwnership(provider);
  return DEPARTMENT_COST_GUIDE[deptId][ownership];
}

export function formatRupeeRange(min: number, max: number, freeLabel = 'Free'): string {
  if (min === 0 && max === 0) return freeLabel;
  if (min === 0) return `${freeLabel} – ₹${max.toLocaleString('en-IN')}`;
  if (min === max) return `₹${min.toLocaleString('en-IN')}`;
  return `₹${min.toLocaleString('en-IN')} – ₹${max.toLocaleString('en-IN')}`;
}
