import type { DepartmentId, LocalizedText } from '../types/healthcare';

export type AgeGroupId = 'infant' | 'child' | 'adult' | 'senior';

export interface AgeGroupMeta {
  id: AgeGroupId;
  minAge: number;
  maxAge: number;
  sampleAge: number;
  label: LocalizedText;
  rangeText: LocalizedText;
  safetyBanner: LocalizedText;
}

export interface AgePowerGuidance {
  allowed: boolean;
  strengthLabel: string;
  formulation: LocalizedText;
  ageNote: LocalizedText;
}

export interface MedicineReferenceItem {
  id: string;
  genericName: string;
  commonExamples: string;
  rxOnly: boolean;
  purpose: LocalizedText;
  powerByAge: Record<AgeGroupId, AgePowerGuidance>;
}

export interface DiseaseMedicineEntry {
  id: string;
  departmentId: DepartmentId;
  name: LocalizedText;
  symptoms: LocalizedText;
  keywords: string[];
  medicines: MedicineReferenceItem[];
}

export const AGE_GROUPS: AgeGroupMeta[] = [
  {
    id: 'infant',
    minAge: 0,
    maxAge: 5,
    sampleAge: 3,
    label: { en: 'Infant / Toddler', bn: 'শিশু (০–৫ বছর)', hi: 'शिशु (0–5 वर्ष)' },
    rangeText: { en: '0 – 5 yrs', bn: '০ – ৫ বছর', hi: '0 – 5 वर्ष' },
    safetyBanner: {
      en: 'For children aged 0–5 years, dose depends strictly on body weight (kg). Never give adult tablets; consult a pediatrician first.',
      bn: '০–৫ বছর বয়সী শিশুদের ওষুধের ডোজ সম্পূর্ণভাবে শরীরের ওজন (কেজি) অনুযায়ী ঠিক হয়। কখনোই বড়দের ট্যাবলেট দেবেন না; আগে শিশুরোগ বিশেষজ্ঞের পরামর্শ নিন।',
      hi: '0–5 वर्ष के बच्चों की दवा की मात्रा पूरी तरह उनके वजन (किलो) पर निर्भर करती है। कभी भी बड़ों की गोली न दें; पहले शिशु रोग विशेषज्ञ से सलाह लें।',
    },
  },
  {
    id: 'child',
    minAge: 6,
    maxAge: 12,
    sampleAge: 9,
    label: { en: 'Child', bn: 'বাচ্চা (৬–১২ বছর)', hi: 'बच्चा (6–12 वर्ष)' },
    rangeText: { en: '6 – 12 yrs', bn: '৬ – ১২ বছর', hi: '6 – 12 वर्ष' },
    safetyBanner: {
      en: 'For children aged 6–12 years, junior syrups or low-strength formulations are used based on weight. Confirm exact ml/mg with a doctor.',
      bn: '৬–১২ বছর বয়সী বাচ্চাদের জন্য ওজন অনুযায়ী জুনিয়র সিরাপ বা কম পাওয়ারের ওষুধ দেওয়া হয়। সঠিক ml/mg ডাক্তারের থেকে নিশ্চিত করে নিন।',
      hi: '6–12 वर्ष के बच्चों के लिए वजन के अनुसार जूनियर सिरप या कम पावर की दवा दी जाती है। सही ml/mg डॉक्टर से ज़रूर पूछें।',
    },
  },
  {
    id: 'adult',
    minAge: 13,
    maxAge: 59,
    sampleAge: 28,
    label: { en: 'Teen & Adult', bn: 'প্রাপ্তবয়স্ক (১৩–৫৯ বছর)', hi: 'किशोर व वयस्क (13–59 वर्ष)' },
    rangeText: { en: '13 – 59 yrs', bn: '১৩ – ৫৯ বছর', hi: '13 – 59 वर्ष' },
    safetyBanner: {
      en: 'Showing standard and higher adult strength references. Confirm allergies, pregnancy status, and existing conditions with a doctor before taking.',
      bn: 'প্রাপ্তবয়স্কদের সাধারণ ও বেশি পাওয়ারের ওষুধের তালিকা দেখানো হচ্ছে। খাওয়ার আগে অ্যালার্জি, গর্ভাবস্থা বা অন্য রোগের কথা ডাক্তারকে জানান।',
      hi: 'वयस्कों के लिए सामान्य और अधिक पावर की दवाओं की जानकारी दिखाई जा रही है। लेने से पहले एलर्जी, गर्भावस्था या अन्य बीमारी के बारे में डॉक्टर को बताएं।',
    },
  },
  {
    id: 'senior',
    minAge: 60,
    maxAge: 120,
    sampleAge: 65,
    label: { en: 'Senior Citizen', bn: 'বয়স্ক (৬০+ বছর)', hi: 'वरिष्ठ नागरिक (60+ वर्ष)' },
    rangeText: { en: '60+ yrs', bn: '৬০+ বছর', hi: '60+ वर्ष' },
    safetyBanner: {
      en: 'For age 60+, gentle starting strengths are preferred to protect kidneys, liver, and stomach, and avoid interactions with BP/sugar medicines.',
      bn: '৬০+ বছর বয়সে কিডনি, লিভার ও পেটের সুরক্ষার জন্য তুলনামূলক কম ও নিরাপদ পাওয়ারের ওষুধ দেওয়া হয়। বিপি/সুগারের ওষুধের সাথে সমন্বয় করতে ডাক্তার দেখান।',
      hi: '60+ उम्र में किडनी, लिवर और पेट की सुरक्षा के लिए हल्की और सुरक्षित पावर की दवाएं दी जाती हैं। बीपी/शुगर की दवाओं के साथ तालमेल के लिए डॉक्टर से मिलें।',
    },
  },
];

export function getAgeGroup(age: number): AgeGroupId {
  if (age <= 5) return 'infant';
  if (age <= 12) return 'child';
  if (age <= 59) return 'adult';
  return 'senior';
}

export const MEDICINE_CONDITIONS: DiseaseMedicineEntry[] = [
  {
    id: 'fever',
    departmentId: 'general_medicine',
    name: {
      en: 'Fever & Body Ache',
      bn: 'জ্বর ও গায়ে ব্যথা',
      hi: 'बुखार और बदन दर्द',
    },
    symptoms: {
      en: 'High temperature, viral fever, chills, mild body pain',
      bn: 'জ্বর, ভাইরাল ফিভার, শীত লাগা, গায়ে হাত-পায়ে ব্যথা',
      hi: 'तेज बुखार, वायरल फीवर, ठंड लगना, बदन दर्द',
    },
    keywords: ['fever', 'jor', 'jwar', 'bukhar', 'viral', 'body ache', 'temperature', 'paracetamol', 'dolo', 'calpol'],
    medicines: [
      {
        id: 'med-paracetamol',
        genericName: 'Paracetamol (Acetaminophen)',
        commonExamples: 'Calpol · Dolo · Crocin · P-500 / P-650',
        rxOnly: false,
        purpose: {
          en: 'Reduces fever and relieves mild-to-moderate body ache.',
          bn: 'জ্বর কমাতে এবং সাধারণ গায়ে ব্যথা উপশমে ব্যবহৃত হয়।',
          hi: 'बुखार कम करने और हल्के से मध्यम बदन दर्द में उपयोगी।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: '100 mg/ml Drops (0–1 yr) · 120–125 mg / 5 ml Syrup (1–5 yrs)',
            formulation: { en: 'Pediatric Drops / Syrup', bn: 'শিশুদের ড্রপ / সিরাপ', hi: 'पीडियाट्रिक ड्रॉप्स / सिरप' },
            ageNote: {
              en: 'Exact ml depends on child body weight (typically 10–15 mg/kg). Never exceed 4 doses in 24 hours.',
              bn: 'সঠিক ml শিশুর ওজন অনুযায়ী নির্ধারিত হয়। ২৪ ঘন্টায় ৪ বারের বেশি নয়।',
              hi: 'सही ml बच्चे के वजन पर निर्भर करता है। 24 घंटे में 4 बार से अधिक न दें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: '250 mg / 5 ml Suspension · 250 mg Junior Dispersible Tab',
            formulation: { en: 'Pediatric Suspension / Junior Tablet', bn: 'জুনিয়র সিরাপ / সাসপেনশন', hi: 'जूनियर सस्पेंशन / टैबलेट' },
            ageNote: {
              en: 'Weight-adjusted pediatric power. Confirm exact ml with pediatrician if fever lasts > 48 hours.',
              bn: 'ওজন অনুযায়ী পাওয়ার। ৪৮ ঘণ্টার বেশি জ্বর থাকলে অবশ্যই ডাক্তার দেখান।',
              hi: 'वजन के अनुसार पावर। 48 घंटे से ज्यादा बुखार रहने पर डॉक्टर से मिलें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: '500 mg (Standard Mild Fever) · 650 mg (High Fever / Adult > 50 kg)',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Usually 500 mg for mild fever or 650 mg for higher fever. Do not combine with other paracetamol cold pills.',
              bn: 'কম জ্বরে ৫০০ মিগ্রা বা বেশি জ্বরে ৬৫০ মিগ্রা। অন্য সর্দির ওষুধের সাথে ডবল ডোজ খাবেন না।',
              hi: 'हल्के बुखार में 500 mg और तेज बुखार में 650 mg। अन्य सर्दी की दवा के साथ डबल डोज न लें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: '500 mg (Preferred Gentle Strength)',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: '500 mg is generally safer for liver protection in seniors. Doctor check needed if liver disease is present.',
              bn: 'বয়স্কদের লিভারের সুরক্ষার জন্য ৫০০ মিগ্রা তুলনামূলক নিরাপদ। লিভারের সমস্যা থাকলে ডাক্তারকে জানান।',
              hi: 'वरिष्ठ नागरिकों में लिवर की सुरक्षा के लिए 500 mg अधिक सुरक्षित माना जाता है।',
            },
          },
        },
      },
      {
        id: 'med-ibuprofen-para',
        genericName: 'Ibuprofen + Paracetamol Combination',
        commonExamples: 'Combiflam · Ibugesic Plus',
        rxOnly: true,
        purpose: {
          en: 'Used when fever is accompanied by strong body or joint pain.',
          bn: 'জ্বরের সাথে তীব্র গায়ে বা গাঁটে ব্যথা থাকলে ডাক্তাররা দিয়ে থাকেন।',
          hi: 'बुखार के साथ तेज बदन या जोड़ों के दर्द होने पर डॉक्टर देते हैं।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Doctor Prescription Required (Avoid self-use under 5 yrs)',
            formulation: { en: 'Pediatric Specialist Evaluation', bn: 'শিশুরোগ বিশেষজ্ঞের পরামর্শ আবশ্যক', hi: 'शिशु रोग विशेषज्ञ की सलाह अनिवार्य' },
            ageNote: {
              en: 'Avoid NSAID combinations in toddlers without pediatric supervision, especially if dengue/dehydration is possible.',
              bn: 'ডেঙ্গু বা ডিহাইড্রেশনের ঝুঁকি থাকায় শিশুদের ডাক্তারের প্রেসক্রিপশন ছাড়া এই ওষুধ দেবেন না।',
              hi: 'डेंगू या डिहाइड्रेशन के खतरे में बच्चों को बिना डॉक्टर की पर्ची यह दवा न दें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Ibuprofen 100 mg + Paracetamol 162.5 mg / 5 ml Suspension',
            formulation: { en: 'Pediatric Suspension (Rx)', bn: 'জুনিয়র সিরাপ (ডাক্তারের পরামর্শে)', hi: 'जूनियर सिरप (डॉक्टर की सलाह से)' },
            ageNote: {
              en: 'Only if advised by a pediatrician after ruling out dengue or stomach upset. Give after food.',
              bn: 'ডেঙ্গু না থাকলে এবং ডাক্তার বললে তবেই ভরা পেটে দিতে হয়।',
              hi: 'डेंगू न होने की पुष्टि के बाद ही डॉक्टर की सलाह से खाने के बाद दें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Ibuprofen 400 mg + Paracetamol 325 mg',
            formulation: { en: 'Film-Coated Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Take only after food. Strictly avoid if dengue fever, ulcer, asthma, or kidney problem is suspected.',
              bn: 'ভরা পেটে খেতে হয়। ডেঙ্গু, গ্যাস্ট্রিক আলসার বা কিডনির সমস্যা থাকলে একদমই খাবেন না।',
              hi: 'खाने के बाद लें। डेंगू, अल्सर या किडनी की समस्या में बिल्कुल न लें।',
            },
          },
          senior: {
            allowed: false,
            strengthLabel: 'Avoid NSAIDs — Consult Doctor for Kidney/BP-Safe Option',
            formulation: { en: 'Doctor Review Required', bn: 'ডাক্তারের পরামর্শ আবশ্যক', hi: 'डॉक्टर की जांच आवश्यक' },
            ageNote: {
              en: 'Ibuprofen can raise BP and stress kidneys/stomach after age 60. Doctors usually prefer plain Paracetamol 500 mg.',
              bn: '৬০+ বয়সে আইবুপ্রোফেন কিডনি, পেট ও রক্তচাপের ক্ষতি করতে পারে। ডাক্তার সাধারণত শুধু প্যারাসিটামল ৫০০ মিগ্রা দেন।',
              hi: '60+ उम्र में इबुप्रोफेन किडनी, पेट और बीपी को प्रभावित कर सकता है। डॉक्टर से सुरक्षित विकल्प पूछें।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'cold_cough',
    departmentId: 'ent',
    name: {
      en: 'Cold, Cough & Runny Nose',
      bn: 'সর্দি, কাশি ও নাক দিয়ে জল',
      hi: 'सर्दी, खांसी और जुकाम',
    },
    symptoms: {
      en: 'Sneezing, blocked nose, dry or wet cough, seasonal allergy',
      bn: 'হাঁচি, নাক বন্ধ, শুকনো বা কফ যুক্ত কাশি, সিজনাল সর্দি',
      hi: 'छींक, बंद नाक, सूखी या बलगम वाली खांसी, जुकाम',
    },
    keywords: ['cold', 'cough', 'sordi', 'kashi', 'jukam', 'khansi', 'sneezing', 'runny nose', 'cetirizine', 'montair', 'syrup'],
    medicines: [
      {
        id: 'med-cetirizine',
        genericName: 'Cetirizine / Levocetirizine',
        commonExamples: 'Cetzine · Okacet · Xyzal · 1-AL',
        rxOnly: false,
        purpose: {
          en: 'Relieves sneezing, runny nose, and watery eyes from cold/allergy.',
          bn: 'হাঁচি, নাক দিয়ে জল পড়া ও অ্যালার্জির সর্দি কমাতে সাহায্য করে।',
          hi: 'छींक, बहती नाक और एलर्जी वाले जुकाम में राहत देता है।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Cetirizine 2.5 mg / 5 ml Syrup (Age 2–5 yrs only, Rx)',
            formulation: { en: 'Pediatric Syrup', bn: 'শিশুদের সিরাপ', hi: 'बच्चों का सिरप' },
            ageNote: {
              en: 'Under 2 years: do NOT give cold antihistamines without pediatrician prescription. Saline nasal drops are safer.',
              bn: '২ বছরের নিচে ডাক্তার ছাড়া সর্দির সিরাপ দেবেন না। স্যালাইন নেজাল ড্রপ নিরাপদ।',
              hi: '2 साल से कम उम्र में बिना डॉक्टर के सर्दी का सिरप न दें। सलाइन नेज़ल ड्रॉप सुरक्षित है।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Cetirizine 5 mg Syrup / Levocetirizine 2.5 mg Syrup',
            formulation: { en: 'Pediatric Syrup / Half-Strength Tab', bn: 'জুনিয়র সিরাপ / কম পাওয়ার', hi: 'जूनियर सिरप / कम पावर' },
            ageNote: {
              en: 'Usually given once at night as it may cause mild sleepiness.',
              bn: 'হালকা ঘুম আসতে পারে, তাই সাধারণত রাতে খাওয়ার পরামর্শ দেওয়া হয়।',
              hi: 'इससे हल्की नींद आ सकती है, इसलिए आमतौर पर रात में दी जाती है।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Levocetirizine 5 mg · Cetirizine 10 mg',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Levocetirizine 5 mg causes less drowsiness than Cetirizine 10 mg. Avoid driving if sleepy.',
              bn: 'সিট্রিজিন ১০ মিগ্রা-এর তুলনায় লিভোসিট্রিজিন ৫ মিগ্রা-তে ঘুম কম পায়।',
              hi: 'लेवोसेटिरिज़िन 5 mg में नींद कम आती है। नींद आने पर गाड़ी न चलाएं।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Levocetirizine 2.5 mg – 5 mg · Fexofenadine 120 mg (Non-Drowsy)',
            formulation: { en: 'Low-Sedation Tablet', bn: 'কম ঘুম-আনা ট্যাবলেট', hi: 'कम नींद लाने वाली टैबलेट' },
            ageNote: {
              en: 'Seniors with kidney or prostate problems should confirm dose with a doctor to avoid dizziness.',
              bn: 'বয়স্কদের কিডনি বা প্রস্টেটের সমস্যা থাকলে মাথা ঘোরানো এড়াতে ডাক্তারের পরামর্শ নিন।',
              hi: 'किडनी या प्रोस्टेट की समस्या वाले वरिष्ठ नागरिक डॉक्टर से सही पावर पूछें।',
            },
          },
        },
      },
      {
        id: 'med-cough-syrup',
        genericName: 'Ambroxol / Guaifenesin (Wet Cough) or Dextromethorphan (Dry Cough)',
        commonExamples: 'Ambrodil · Ascoril · Grilinctus · Benadryl DR',
        rxOnly: true,
        purpose: {
          en: 'Loosens thick phlegm (wet cough) or calms dry irritating cough.',
          bn: 'জমা কফ পাতলা করতে (ভেজা কাশি) বা শুকনো কাশি কমাতে ব্যবহৃত হয়।',
          hi: 'बलगम ढीला करने (गीली खांसी) या सूखी खांसी शांत करने के लिए।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Do NOT use multi-ingredient cough syrups under 5 yrs without Rx',
            formulation: { en: 'Pediatrician Evaluation + Steam / Saline', bn: 'শিশুরোগ বিশেষজ্ঞ + ভাপ / স্যালাইন ড্রপ', hi: 'शिशु रोग विशेषज्ञ + भाप / सलाइन ड्रॉप' },
            ageNote: {
              en: 'Over-the-counter cough suppressants can be unsafe for toddlers. Always consult a pediatrician.',
              bn: 'ছোট শিশুদের নিজে থেকে কাশির সিরাপ দেওয়া ঝুঁকিপূর্ণ হতে পারে। আগে শিশুরোগ বিশেষজ্ঞ দেখান।',
              hi: 'छोटे बच्चों को अपने आप खांसी का सिरप देना खतरनाक हो सकता है। पहले डॉक्टर को दिखाएं।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Ambroxol 15 mg / 5 ml Junior Syrup (Wet) · Pediatric Cough Formula (Rx)',
            formulation: { en: 'Junior Cough Syrup', bn: 'জুনিয়র কাশির সিরাপ', hi: 'जूनियर कफ सिरप' },
            ageNote: {
              en: 'Dry and wet coughs need DIFFERENT syrups — confirm cough type with a doctor.',
              bn: 'শুকনো কাশি ও কফযুক্ত কাশির সিরাপ আলাদা — তাই ডাক্তারকে দেখিয়ে নিন।',
              hi: 'सूखी और बलगम वाली खांसी के सिरप अलग होते हैं — डॉक्टर से जांच कराएं।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Ambroxol 30 mg + Guaifenesin 50 mg (Wet) · Dextromethorphan 10–15 mg (Dry)',
            formulation: { en: 'Syrup (5–10 ml) / Tablet', bn: 'সিরাপ / ট্যাবলেট', hi: 'सिरप / टैबलेट' },
            ageNote: {
              en: 'Choose sugar-free syrup if diabetic. If cough lasts > 7 days or has fever/breathlessness, see a doctor.',
              bn: 'ডায়াবেটিস থাকলে সুগার-ফ্রি সিরাপ নিন। ৭ দিনের বেশি কাশি থাকলে ডাক্তার দেখান।',
              hi: 'शुगर होने पर शुगर-फ्री सिरप लें। 7 दिन से ज्यादा खांसी होने पर डॉक्टर से मिलें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Sugar-Free Ambroxol 15–30 mg / 5 ml (Avoid BP-raising decongestants)',
            formulation: { en: 'Sugar-Free Syrup', bn: 'সুগার-ফ্রি সিরাপ', hi: 'शुगर-फ्री सिरप' },
            ageNote: {
              en: 'Avoid syrups containing Phenylephrine/Pseudoephedrine if you have High BP or heart disease.',
              bn: 'হাই বিপি বা হার্টের রোগ থাকলে ফেনাইলেফ্রিন যুক্ত সিরাপ এড়িয়ে চলুন এবং ডাক্তারের পরামর্শ নিন।',
              hi: 'हाई बीपी या दिल के रोग में डीकंजेस्टेंट युक्त सिरप से बचें और डॉक्टर से सलाह लें।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'acidity_gas',
    departmentId: 'gastroenterology',
    name: {
      en: 'Acidity, Gas & Heartburn',
      bn: 'অ্যাসিডিটি, গ্যাস ও বুক জ্বালা',
      hi: 'एसिडिटी, गैस और सीने में जलन',
    },
    symptoms: {
      en: 'Stomach burning, bloating, sour burps, gastric discomfort',
      bn: 'পেট ফাঁপা, বুক জ্বালা, টক ঢেকুর, গ্যাসের ব্যথা',
      hi: 'पेट में जलन, गैस, खट्टी डकार, अपच',
    },
    keywords: ['acidity', 'gas', 'gastric', 'heartburn', 'reflux', 'pet fapa', 'buk jala', 'pan 40', 'pantoprazole', 'gelusil', 'digene', 'omeprazole'],
    medicines: [
      {
        id: 'med-pantoprazole',
        genericName: 'Pantoprazole / Omeprazole',
        commonExamples: 'Pan-40 · Pantocid · Omez-20 · Razo-20',
        rxOnly: false,
        purpose: {
          en: 'Reduces excess stomach acid production for lasting relief.',
          bn: 'পেটে অতিরিক্ত অ্যাসিড তৈরি হওয়া কমিয়ে দীর্ঘস্থায়ী আরাম দেয়।',
          hi: 'पेट में अतिरिक्त एसिड बनना कम करके लंबे समय तक आराम देता है।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Pediatrician Evaluation Only (Do NOT give adult gas capsules)',
            formulation: { en: 'Pediatric Specialist Care', bn: 'শিশুরোগ বিশেষজ্ঞের পরামর্শ', hi: 'शिशु रोग विशेषज्ञ की सलाह' },
            ageNote: {
              en: 'Infant gas/reflux needs pediatric drops (like Simethicone) only if prescribed by a child specialist.',
              bn: 'ছোট শিশুদের পেট ফাঁপায় বড়দের গ্যাসের ওষুধ দেবেন না; শিশুরোগ বিশেষজ্ঞের পরামর্শ নিন।',
              hi: 'शिशुओं को बड़ों के गैस कैप्सूल न दें; केवल बाल रोग विशेषज्ञ की सलाह लें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Omeprazole 10 mg / Pantoprazole 20 mg (Rx Pediatric Strength)',
            formulation: { en: 'Low-Strength Tablet / Granules (Rx)', bn: 'কম পাওয়ারের ট্যাবলেট (ডাক্তারের পরামর্শে)', hi: 'कम पावर की टैबलेट (डॉक्टर की सलाह से)' },
            ageNote: {
              en: 'Children rarely need PPI tablets unless prescribed for gastritis or acid reflux.',
              bn: 'বাচ্চাদের সাধারণত ডাক্তারের প্রেসক্রিপশন ছাড়া অ্যাসিডিটির ট্যাবলেট দেওয়া হয় না।',
              hi: 'बच्चों को बिना डॉक्टर की सलाह एसिडिटी की टैबलेट न दें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Pantoprazole 20 mg (Mild) · 40 mg (Standard) · Omeprazole 20 mg',
            formulation: { en: 'Enteric-Coated Tablet / Capsule', bn: 'ট্যাবলেট / ক্যাপসুল', hi: 'टैबलेट / कैप्सूल' },
            ageNote: {
              en: 'Usually taken 30 minutes before breakfast. Do not take daily for months without a doctor checkup.',
              bn: 'সাধারণত সকালে খালি পেটে খাওয়ার ৩০ মিনিট আগে খেতে হয়। ডাক্তার ছাড়া দীর্ঘদিন খাবেন না।',
              hi: 'आमतौर पर नाश्ते से 30 मिनट पहले खाली पेट लिया जाता है। बिना डॉक्टर के लंबे समय तक न लें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Pantoprazole 20 mg – 40 mg (Short-Term Use Preferred)',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Long-term unsupervised PPI use after 60 can lower Vitamin B12/Calcium. Note: sudden chest burning can mimic heart trouble — check with a doctor.',
              bn: '৬০+ বয়সে হঠাৎ বুক জ্বালা হার্টের সমস্যাও হতে পারে — তাই দেরি না করে ডাক্তার দেখান।',
              hi: '60+ उम्र में अचानक सीने की जलन हार्ट की समस्या भी हो सकती है — तुरंत डॉक्टर को दिखाएं।',
            },
          },
        },
      },
      {
        id: 'med-antacid',
        genericName: 'Magaldrate + Simethicone Antacid',
        commonExamples: 'Gelusil MPS · Digene · Mucaine Gel',
        rxOnly: false,
        purpose: {
          en: 'Provides fast soothing relief from heartburn, sour burps, and gas.',
          bn: 'বুক জ্বালা ও গ্যাসের অস্বস্তিতে দ্রুত আরাম দেয়।',
          hi: 'सीने की जलन और गैस में तुरंत राहत देता है।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Use Pediatric Simethicone Drops Only If Prescribed',
            formulation: { en: 'Pediatric Drops (Rx)', bn: 'শিশুদের ড্রপ (ডাক্তারের পরামর্শে)', hi: 'शिशु ड्रॉप्स (डॉक्टर की सलाह से)' },
            ageNote: {
              en: 'Avoid adult aluminium/magnesium antacid gels in toddlers.',
              bn: 'ছোট শিশুদের বড়দের অ্যান্টাসিড সিরাপ দেবেন না।',
              hi: 'छोटे बच्चों को बड़ों का एंटासिड सिरप न दें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: '5 ml Antacid Liquid (Only if advised by doctor)',
            formulation: { en: 'Oral Suspension', bn: 'অ্যান্টাসিড সিরাপ', hi: 'एंटासिड सिरप' },
            ageNote: {
              en: 'Use only occasionally after meals with doctor guidance.',
              bn: 'ডাক্তারের পরামর্শে খাবারের পরে অল্প পরিমাণে ব্যবহার করা হয়।',
              hi: 'डॉक्टर की सलाह पर खाने के बाद सीमित मात्रा में दें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: '10 ml Liquid Suspension or 1–2 Chewable Tablets',
            formulation: { en: 'Oral Gel / Chewable Tablet', bn: 'সিরাপ / চিউয়েবল ট্যাবলেট', hi: 'सिरप / चबाने की गोली' },
            ageNote: {
              en: 'Keep a 2-hour gap from thyroid, iron, or antibiotic tablets.',
              bn: 'থাইরয়েড, আয়রন বা অ্যান্টিবায়োটিক ওষুধের সাথে ২ ঘণ্টার ব্যবধান রাখুন।',
              hi: 'थायराइड, आयरन या एंटीबायोटिक दवाओं से 2 घंटे का अंतर रखें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: '5 – 10 ml Sugar-Free Antacid Gel',
            formulation: { en: 'Sugar-Free Oral Gel', bn: 'সুগার-ফ্রি সিরাপ', hi: 'शुगर-फ्री सिरप' },
            ageNote: {
              en: 'Avoid high-magnesium/aluminium antacids if you have chronic kidney disease.',
              bn: 'কিডনির সমস্যা থাকলে অ্যান্টাসিড খাওয়ার আগে অবশ্যই ডাক্তারকে জিজ্ঞাসা করুন।',
              hi: 'किडनी की बीमारी होने पर एंटासिड लेने से पहले डॉक्टर से जरूर पूछें।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'headache',
    departmentId: 'neurology',
    name: {
      en: 'Headache & Migraine',
      bn: 'মাথা ব্যথা ও মাইগ্রেন',
      hi: 'सिरदर्द और माइग्रेन',
    },
    symptoms: {
      en: 'Tension headache, one-sided throbbing migraine, eye strain headache',
      bn: 'মাথা দপদপ করা, মাইগ্রেন, চাপজনিত মাথা ব্যথা',
      hi: 'तनाव का सिरदर्द, आधे सिर में दर्द (माइग्रेन)',
    },
    keywords: ['headache', 'migraine', 'matha batha', 'sirdard', 'sar dard', 'saridon', 'naproxen', 'pain'],
    medicines: [
      {
        id: 'med-headache-para',
        genericName: 'Paracetamol (Plain Analgesic)',
        commonExamples: 'Crocin · Dolo · Calpol',
        rxOnly: false,
        purpose: {
          en: 'First-line gentle relief for tension and mild migraine headaches.',
          bn: 'সাধারণ মাথা ব্যথা ও প্রাথমিক মাইগ্রেনের নিরাপদ ব্যথানাশক।',
          hi: 'सामान्य सिरदर्द और हल्के माइग्रेन के लिए सुरक्षित दर्द निवारक।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: '120–125 mg / 5 ml Syrup (Only after Pediatrician Check)',
            formulation: { en: 'Pediatric Syrup', bn: 'শিশুদের সিরাপ', hi: 'बच्चों का सिरप' },
            ageNote: {
              en: 'Headaches in children under 5 must be checked by a pediatrician right away.',
              bn: '৫ বছরের কম বয়সী শিশুর মাথা ব্যথা হলে অবহেলা না করে শিশুরোগ বিশেষজ্ঞ দেখান।',
              hi: '5 साल से छोटे बच्चे को सिरदर्द होने पर तुरंत बाल रोग विशेषज्ञ को दिखाएं।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: '250 mg / 5 ml Suspension (Weight-Based)',
            formulation: { en: 'Pediatric Suspension', bn: 'জুনিয়র সিরাপ', hi: 'जूनियर सिरप' },
            ageNote: {
              en: 'Check eyesight and hydration too if headaches happen often.',
              bn: 'ঘন ঘন মাথা ব্যথা হলে চোখ পরীক্ষা ও ডাক্তারের পরামর্শ জরুরি।',
              hi: 'बार-बार सिरदर्द होने पर आंखों की जांच और डॉक्टर से सलाह लें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: '500 mg (Mild) · 650 mg (Stronger Headache)',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Avoid taking painkillers more than 2–3 days a week (can trigger rebound headache).',
              bn: 'সপ্তাহে ২-৩ দিনের বেশি ব্যথার ওষুধ খাবেন না; নিয়মিত ব্যথায় নিউরোলজিস্ট দেখান।',
              hi: 'सप्ताह में 2-3 दिन से ज्यादा दर्द की गोली न लें; नियमित दर्द में डॉक्टर को दिखाएं।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: '500 mg (Safe First Choice)',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Sudden severe headache in seniors requires immediate BP & doctor checkup.',
              bn: 'বয়স্কদের হঠাৎ তীব্র মাথা ব্যথা হলে সাথে সাথে ব্লাড প্রেসার মাপুন ও ডাক্তার দেখান।',
              hi: 'वरिष्ठ नागरिकों में अचानक तेज सिरदर्द होने पर तुरंत बीपी जांचें और डॉक्टर को दिखाएं।',
            },
          },
        },
      },
      {
        id: 'med-naproxen',
        genericName: 'Naproxen / Naproxen + Domperidone',
        commonExamples: 'Naprosyn · Naxdom 250 / 500',
        rxOnly: true,
        purpose: {
          en: 'Prescribed for moderate-to-severe migraine attacks with nausea.',
          bn: 'মাইগ্রেনের তীব্র ব্যথা ও বমি ভাব কমাতে ডাক্তাররা প্রেসক্রাইব করেন।',
          hi: 'मतली के साथ तेज माइग्रेन के दर्द में डॉक्टर द्वारा दी जाती है।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Not Recommended Under 12 Years',
            formulation: { en: 'Pediatric Specialist Only', bn: 'শিশুদের জন্য নয়', hi: 'बच्चों के लिए नहीं' },
            ageNote: {
              en: 'Do not give migraine tablets to young children.',
              bn: 'ছোট শিশুদের মাইগ্রেনের ট্যাবলেট দেবেন না।',
              hi: 'छोटे बच्चों को माइग्रेन की गोलियां न दें।',
            },
          },
          child: {
            allowed: false,
            strengthLabel: 'Doctor Prescription Required (Pediatric Specialist)',
            formulation: { en: 'Specialist Evaluation', bn: 'বিশেষজ্ঞের পরামর্শ আবশ্যক', hi: 'विशेषज्ञ की सलाह आवश्यक' },
            ageNote: {
              en: 'Pediatric migraine must be diagnosed and dosed by a doctor.',
              bn: 'বাচ্চাদের মাইগ্রেনের চিকিৎসা অবশ্যই ডাক্তারের পরামর্শে হতে হবে।',
              hi: 'बच्चों में माइग्रेन का इलाज केवल डॉक्टर की निगरानी में होना चाहिए।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Naproxen 250 mg (Mild-Moderate) · 500 mg (Severe Migraine, Rx)',
            formulation: { en: 'Prescription Tablet (Rx)', bn: 'ট্যাবলেট (প্রেসক্রিপশন আবশ্যক)', hi: 'टैबलेट (पर्ची आवश्यक)' },
            ageNote: {
              en: 'Take strictly after food on doctor advice. Avoid if you have stomach ulcer or kidney issues.',
              bn: 'ডাক্তারের পরামর্শে ভরা পেটে খাবেন। গ্যাস্ট্রিক আলসার বা কিডনি সমস্যায় খাবেন না।',
              hi: 'डॉक्टर की सलाह पर खाने के बाद लें। अल्सर या किडनी की समस्या में न लें।',
            },
          },
          senior: {
            allowed: false,
            strengthLabel: 'High Risk in 60+ — Consult Neurologist / Physician First',
            formulation: { en: 'Doctor Consultation Required', bn: 'ডাক্তারের পরামর্শ আবশ্যক', hi: 'डॉक्टर से सलाह लें' },
            ageNote: {
              en: 'NSAIDs like Naproxen can cause gastric bleeding or raise BP in seniors.',
              bn: '৬০+ বয়সে ন্যাপ্রক্সেন পেটে রক্তপাত বা হাই বিপি ঘটাতে পারে।',
              hi: '60+ उम्र में नेप्रोक्सेन पेट में नुकसान या बीपी बढ़ा सकता है।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'skin_allergy',
    departmentId: 'dermatology',
    name: {
      en: 'Skin Allergy, Rash & Itching',
      bn: 'ত্বকের অ্যালার্জি, র‍্যাশ ও চুলকানি',
      hi: 'त्वचा की एलर्जी, दाने और खुजली',
    },
    symptoms: {
      en: 'Red hives, skin itching, insect bite rash, heat rash',
      bn: 'গায়ে চাকা চাকা লাল হওয়া, চুলকানি, অ্যালার্জি, ঘামাচি',
      hi: 'लाल चकत्ते, खुजली, एलर्जी के दाने, पित्ती',
    },
    keywords: ['allergy', 'itching', 'rash', 'chulkani', 'khujli', 'skin', 'hives', 'calamine', 'fexofenadine', 'allegra'],
    medicines: [
      {
        id: 'med-fexofenadine',
        genericName: 'Fexofenadine / Cetirizine',
        commonExamples: 'Allegra 120 / 180 · Cetzine',
        rxOnly: false,
        purpose: {
          en: 'Non-drowsy antihistamine to calm hives, rashes, and allergic itching.',
          bn: 'অ্যালার্জির চুলকানি ও লাল র‍্যাশ কমাতে সাহায্য করে (ঘুম কম পায়)।',
          hi: 'एलर्जी की खुजली और दानों को शांत करने की दवा।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Fexofenadine 30 mg / 5 ml Suspension (2–5 yrs, Rx Only)',
            formulation: { en: 'Pediatric Suspension', bn: 'শিশুদের সিরাপ', hi: 'बच्चों का सिरप' },
            ageNote: {
              en: 'Confirm with a pediatrician first. Seek emergency care if lip/face swelling or breathing difficulty occurs.',
              bn: 'ঠোঁট-মুখ ফুলে গেলে বা শ্বাসকষ্ট হলে দেরি না করে ইমার্জেন্সিতে যান।',
              hi: 'होंठ-चेहरा सूजने या सांस फूलने पर तुरंत इमरजेंसी में जाएं।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Fexofenadine 30 mg (6–11 yrs) · Cetirizine 5 mg',
            formulation: { en: 'Pediatric Suspension / Junior Tab', bn: 'জুনিয়র সিরাপ / ট্যাবলেট', hi: 'जूनियर सिरप / टैबलेट' },
            ageNote: {
              en: 'Do not give with fruit juices (orange/apple juice reduces Fexofenadine absorption).',
              bn: 'ফলের রসের সাথে নয়, সাধারণ জলের সাথে খাওয়ান।',
              hi: 'फलों के जूस के बजाय सादे पानी के साथ दें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Fexofenadine 120 mg (Mild) · 180 mg (Persistent Hives)',
            formulation: { en: 'Non-Drowsy Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: '120 mg for mild allergy; 180 mg for stronger hives as advised by a dermatologist.',
              bn: 'হালকা অ্যালার্জিতে ১২০ মিগ্রা, বেশি চুলকানিতে ডাক্তারের পরামর্শে ১৮০ মিগ্রা।',
              hi: 'हल्की एलर्जी में 120 mg और तेज पित्ती में डॉक्टर की सलाह पर 180 mg।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Fexofenadine 120 mg (Preferred Non-Drowsy Strength)',
            formulation: { en: 'Non-Drowsy Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Safer than sedating antihistamines in seniors (avoids falls/drowsiness).',
              bn: 'ঘুম না পাওয়ায় বয়স্কদের জন্য তুলনামূলক নিরাপদ; কিডনি রোগ থাকলে ডাক্তারকে জানান।',
              hi: 'नींद न आने के कारण वरिष्ठ नागरिकों के लिए सुरक्षित विकल्प।',
            },
          },
        },
      },
      {
        id: 'med-calamine',
        genericName: 'Calamine + Aloe Vera Soothing Lotion',
        commonExamples: 'Lacto Calamine · Caladryl · Calosoft',
        rxOnly: false,
        purpose: {
          en: 'Cools irritated skin and eases itching externally without steroids.',
          bn: 'স্টেরয়েড ছাড়াই বাইরে থেকে চুলকানি ও জ্বালাভাব ঠান্ডা করে।',
          hi: 'बिना स्टेरॉयड के त्वचा की खुजली और जलन को ठंडक देता है।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Calamine 8% Mild Lotion (External Use Only)',
            formulation: { en: 'Topical Lotion', bn: 'লোশন (বাইরে লাগানোর)', hi: 'लोशन (बाहरी उपयोग)' },
            ageNote: {
              en: 'Apply gently on intact skin only; keep away from eyes and mouth.',
              bn: 'ক্ষত স্থানে বা চোখ-মুখের কাছে লাগাবেন না।',
              hi: 'कटी त्वचा या आंख-मुंह के पास न लगाएं।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Calamine 8% Soothing Lotion',
            formulation: { en: 'Topical Lotion', bn: 'লোশন', hi: 'लोशन' },
            ageNote: {
              en: 'Safe soothing support while you arrange a dermatologist checkup if rash spreads.',
              bn: 'র‍্যাশ বাড়তে থাকলে চর্মরোগ বিশেষজ্ঞ দেখান।',
              hi: 'दाने बढ़ने पर त्वचा विशेषज्ञ को दिखाएं।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Calamine 8% – 15% Lotion',
            formulation: { en: 'Topical Lotion', bn: 'লোশন', hi: 'लोशन' },
            ageNote: {
              en: 'Avoid applying random steroid creams (like Betnovate/Fourderm) without dermatologist advice.',
              bn: 'ডাক্তার ছাড়া যেকোনো স্টেরয়েড ক্রিম লাগাবেন না — এতে ত্বকের ক্ষতি হয়।',
              hi: 'बिना डॉक्टर के स्टेरॉयड क्रीम न लगाएं — इससे त्वचा खराब हो सकती है।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Calamine 8% + Moisturizer Base',
            formulation: { en: 'Moisturizing Lotion', bn: 'ময়েশ্চারাইজিং লোশন', hi: 'मॉइस्चराइजिंग लोशन' },
            ageNote: {
              en: 'Dry aging skin also needs gentle fragrance-free moisturizer after bathing.',
              bn: 'বয়স্কদের শুষ্ক ত্বকে সুগন্ধি-মুক্ত ময়েশ্চারাইজারও উপকারী।',
              hi: 'बुजुर्गों की रूखी त्वचा में मॉइस्चराइजर भी उपयोगी होता है।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'diarrhea',
    departmentId: 'gastroenterology',
    name: {
      en: 'Loose Motion & Stomach Upset',
      bn: 'পাতলা পায়খানা ও পেট খারাপ',
      hi: 'दस्त और पेट खराब',
    },
    symptoms: {
      en: 'Watery stools, dehydration, weakness, mild stomach cramps',
      bn: 'পাতলা পায়খানা, জলশূন্যতা, দুর্বলতা, পেট মোচড়ানো',
      hi: 'पतले दस्त, पानी की कमी, कमजोरी, पेट में ऐंठन',
    },
    keywords: ['diarrhea', 'loose motion', 'pet kharap', 'dast', 'ors', 'electral', 'stomach', 'dehydration', 'probiotic'],
    medicines: [
      {
        id: 'med-ors',
        genericName: 'WHO Formula Oral Rehydration Salts (ORS)',
        commonExamples: 'Electral · ORS-L · Prolyte WHO ORS',
        rxOnly: false,
        purpose: {
          en: 'Replaces lost water and essential electrolytes to prevent dangerous dehydration.',
          bn: 'শরীরের জল ও লবণের ঘাটতি পূরণ করে ডিহাইড্রেশন প্রতিরোধ করে।',
          hi: 'शरीर में पानी और नमक की कमी को पूरा करके डिहाइड्रेशन रोकता है।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'WHO Low-Osmolarity ORS (21.8 g sachet in 1 L clean water)',
            formulation: { en: 'Oral Rehydration Solution', bn: 'ওআরএস সলিউশন', hi: 'ओआरएस घोल' },
            ageNote: {
              en: 'Give small frequent sips/spoons after every loose stool. Visit a pediatrician immediately if child stops urinating or vomits continuously.',
              bn: 'প্রতিবার পাতলা পায়খানার পর অল্প অল্প করে চামচে খাওয়ান। প্রস্রাব কমে গেলে বা বমি হলে দ্রুত ডাক্তার দেখান।',
              hi: 'हर दस्त के बाद चम्मच से थोड़ा-थोड़ा पिलाएं। उल्टी या पेशाब कम होने पर तुरंत डॉक्टर को दिखाएं।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'WHO ORS (100–200 ml after each loose stool) + Pediatric Zinc 20 mg (Rx)',
            formulation: { en: 'Oral Solution', bn: 'ওআরএস জল', hi: 'ओआरएस घोल' },
            ageNote: {
              en: 'Always mix full packet in exact 1 litre boiled/cooled water; discard after 24 hours.',
              bn: 'পুরো প্যাকেট ঠিক ১ লিটার ফোটানো ঠান্ডা জলে গুলে ২৪ ঘণ্টার মধ্যে ব্যবহার করুন।',
              hi: 'पूरा पैकेट ठीक 1 लीटर उबले ठंडे पानी में घोलें और 24 घंटे में उपयोग करें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'WHO ORS 21.8 g / 1 Litre (200–400 ml after each loose stool)',
            formulation: { en: 'Oral Rehydration Solution', bn: 'ওআরএস সলিউশন', hi: 'ओआरएस घोल' },
            ageNote: {
              en: 'Most essential first step. See a doctor if high fever, blood in stool, or loose motion lasts > 24 hours.',
              bn: 'জ্বর বা পায়খানার সাথে রক্ত গেলে অথবা ২৪ ঘণ্টার বেশি চললে অবশ্যই ডাক্তার দেখান।',
              hi: 'बुखार, मल में खून या 24 घंटे से अधिक दस्त होने पर तुरंत डॉक्टर से मिलें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'WHO ORS (Small Frequent Sips — Monitor BP / Sugar / Kidney)',
            formulation: { en: 'Oral Rehydration Solution', bn: 'ওআরএস সলিউশন', hi: 'ओआरएस घोल' },
            ageNote: {
              en: 'Dehydration hits seniors fast. If you have heart failure, kidney disease, or diabetes, consult a doctor promptly.',
              bn: 'বয়স্কদের ডিহাইড্রেশন দ্রুত মারাত্মক হতে পারে। হার্ট, কিডনি বা সুগার থাকলে দ্রুত ডাক্তারের পরামর্শ নিন।',
              hi: 'वरिष्ठ नागरिकों में पानी की कमी जल्दी गंभीर हो सकती है। दिल, किडनी या शुगर होने पर डॉक्टर से संपर्क करें।',
            },
          },
        },
      },
      {
        id: 'med-probiotic',
        genericName: 'Saccharomyces boulardii / Bacillus clausii (Probiotic)',
        commonExamples: 'Econorm · Enterogermina · Vizylac',
        rxOnly: false,
        purpose: {
          en: 'Restores healthy gut bacteria to shorten loose motion recovery.',
          bn: 'পেটের উপকারী ব্যাকটেরিয়া ফিরিয়ে এনে পেট খারাপ দ্রুত সারাতে সাহায্য করে।',
          hi: 'पेट के अच्छे बैक्टीरिया को वापस लाकर दस्त से जल्दी उबरने में मदद करता है।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Bacillus clausii 2 Billion Spores / 5 ml Mini-Bottle (Pediatrician Advised)',
            formulation: { en: 'Oral Liquid Vial / Sachet', bn: 'ওরাল ভায়াল / স্যাশে', hi: 'ओरल वायल / सैशे' },
            ageNote: {
              en: 'Confirm with pediatrician before giving to infants under 1 year.',
              bn: '১ বছরের কম বয়সী শিশুদের ক্ষেত্রে আগে শিশুরোগ বিশেষজ্ঞকে জিজ্ঞাসা করুন।',
              hi: '1 साल से छोटे शिशु को देने से पहले डॉक्टर से पूछें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: '250 mg Sachet or 2 Billion Spores / 5 ml Vial',
            formulation: { en: 'Oral Sachet / Vial', bn: 'স্যাশে / ভায়াল', hi: 'सैशे / वायल' },
            ageNote: {
              en: 'Mix sachet in room-temperature water (never boiling hot water).',
              bn: 'গরম জলে নয়, সাধারণ তাপমাত্রার জলে গুলে খাওয়ান।',
              hi: 'गर्म पानी के बजाय सामान्य पानी में मिलाकर दें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: '250 mg Capsule/Sachet · 4 Billion Spores Suspension',
            formulation: { en: 'Capsule / Oral Vial', bn: 'ক্যাপসুল / ভায়াল', hi: 'कैप्सूल / वायल' },
            ageNote: {
              en: 'Do NOT self-medicate with antibiotics (like Ofloxacin/Norfloxacin) without doctor diagnosis.',
              bn: 'ডাক্তারের পরামর্শ ছাড়া নিজে থেকে অ্যান্টিবায়োটিক খাবেন না।',
              hi: 'बिना डॉक्टर की सलाह एंटीबायोटिक दवा अपने आप न लें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: '250 mg Sachet / 2 Billion Spores Suspension',
            formulation: { en: 'Oral Sachet / Suspension', bn: 'স্যাশে / সাসপেনশন', hi: 'सैशे / सस्पेंशन' },
            ageNote: {
              en: 'Consult a physician first if immunocompromised or on hospital-prescribed medications.',
              bn: 'রোগ প্রতিরোধ ক্ষমতা কম থাকলে ডাক্তারের সাথে কথা বলে তবেই খাবেন।',
              hi: 'इम्युनिटी कम होने पर डॉक्टर से सलाह लेकर ही लें।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'toothache',
    departmentId: 'dental',
    name: {
      en: 'Toothache & Gum Swelling',
      bn: 'দাঁত ব্যথা ও মাড়ি ফোলা',
      hi: 'दांत दर्द और मसूड़ों में सूजन',
    },
    symptoms: {
      en: 'Cavity pain, wisdom tooth ache, bleeding or swollen gums',
      bn: 'দাঁতে পোকা বা গর্তের ব্যথা, আক্কেল দাঁত ব্যথা, মাড়ি ফোলা',
      hi: 'दांत में कीड़ा लगना, अक्ल दाढ़ का दर्द, मसूड़ों में सूजन',
    },
    keywords: ['toothache', 'tooth', 'dental', 'gum', 'dant batha', 'daant dard', 'cavity', 'ketorol', 'clove'],
    medicines: [
      {
        id: 'med-dental-pain',
        genericName: 'Paracetamol (Safe Temporary Relief) / Aceclofenac-Paracetamol (Rx)',
        commonExamples: 'Dolo 650 · Zerodol-P (Rx)',
        rxOnly: true,
        purpose: {
          en: 'Temporary pain relief until a dentist treats the cavity or gum infection.',
          bn: 'ডেন্টিস্ট দেখানোর আগে সাময়িক দাঁত ব্যথা কমানোর জন্য।',
          hi: 'डेंटिस्ट को दिखाने से पहले दांत दर्द में अस्थायी राहत के लिए।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Paracetamol 120–125 mg / 5 ml Syrup Only (Weight-Based)',
            formulation: { en: 'Pediatric Syrup', bn: 'শিশুদের সিরাপ', hi: 'बच्चों का सिरप' },
            ageNote: {
              en: 'Never apply adult clove oil or painkillers to baby teeth; visit a pediatric dentist.',
              bn: 'শিশুদের দাঁতে বড়দের ব্যথার ওষুধ দেবেন না; ডেন্টিস্ট দেখান।',
              hi: 'बच्चों के दांत पर बड़ों की दवा न लगाएं; डेंटिस्ट से मिलें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Paracetamol 250 mg / 5 ml Suspension',
            formulation: { en: 'Pediatric Suspension', bn: 'জুনিয়র সিরাপ', hi: 'जूनियर सिरप' },
            ageNote: {
              en: 'Warm saltwater rinse helps soothe gums until dental checkup.',
              bn: 'হালকা গরম নুন-জলে কুলকুচি আরাম দেয়; দ্রুত ডেন্টিস্ট দেখান।',
              hi: 'गुनगुने नमक के पानी से कुल्ला करें और डेंटिस्ट से मिलें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Paracetamol 650 mg (Safe OTC) · Aceclofenac 100 mg + Para 325 mg (Rx)',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Painkillers do NOT cure tooth infection or abscess. Visit a dentist if face/cheek swells.',
              bn: 'ব্যথার ওষুধে দাঁতের ইনফেকশন সারে না। গাল বা মাড়ি ফুলে গেলে দ্রুত ডেন্টিস্ট দেখান।',
              hi: 'दर्द की गोली से दांत का इन्फेक्शन ठीक नहीं होता। गाल सूजने पर तुरंत डेंटिस्ट को दिखाएं।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Paracetamol 500 mg (Safe Temporary Choice — Avoid Strong NSAIDs)',
            formulation: { en: 'Oral Tablet', bn: 'ট্যাবলেট', hi: 'टैबलेट' },
            ageNote: {
              en: 'Avoid Ketorolac/Aceclofenac without doctor clearance if you have BP, heart, or kidney disease.',
              bn: 'বিপি, হার্ট বা কিডনি রোগ থাকলে ডাক্তার ছাড়া কড়া ব্যথার ওষুধ (Ketorol/Zerodol) খাবেন না।',
              hi: 'बीपी, दिल या किडनी की समस्या में बिना डॉक्टर के तेज दर्द की गोलियां न लें।',
            },
          },
        },
      },
      {
        id: 'med-chlorhexidine',
        genericName: 'Chlorhexidine Gluconate Antiseptic Mouthwash',
        commonExamples: 'Hexidine · Clohex · Rexidin',
        rxOnly: false,
        purpose: {
          en: 'Reduces gum bacteria, plaque inflammation, and bad breath.',
          bn: 'মাড়ির জীবাণু ও ফোলাভাব কমাতে অ্যান্টিসেপটিক মাউথওয়াশ।',
          hi: 'मसूड़ों के बैक्टीरिया और सूजन को कम करने वाला माउथवॉश।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Not for Children Under 6 (Swallowing Risk)',
            formulation: { en: 'Not Applicable', bn: '৬ বছরের নিচে প্রযোজ্য নয়', hi: '6 वर्ष से कम के लिए नहीं' },
            ageNote: {
              en: 'Young children may swallow mouthwash. Consult a pediatric dentist.',
              bn: 'ছোট শিশুরা গিলে ফেলতে পারে, তাই ব্যবহার করবেন না।',
              hi: 'छोटे बच्चे इसे निगल सकते हैं, इसलिए उपयोग न करें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: '0.12% Mild Strength (Only if child can spit properly, Dentist Advised)',
            formulation: { en: 'Antiseptic Rinse (Do Not Swallow)', bn: 'মাউথওয়াশ (গিলবেন না)', hi: 'माउथवॉश (निगलें नहीं)' },
            ageNote: {
              en: 'Use diluted with equal water under parent supervision.',
              bn: 'অভিভাবকের উপস্থিতিতে সমপরিমাণ জল মিশিয়ে কুলকুচি করতে হয়।',
              hi: 'बड़ों की निगरानी में बराबर पानी मिलाकर कुल्ला करें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: '0.2% w/v Mouthwash (10 ml diluted rinse)',
            formulation: { en: 'Antiseptic Mouthwash', bn: 'মাউথওয়াশ', hi: 'माउथवॉश' },
            ageNote: {
              en: 'Swish for 30 seconds and spit out — do not swallow. Short-term use (7–14 days) to avoid tooth staining.',
              bn: '৩০ সেকেন্ড কুলকুচি করে ফেলে দিন (গিলবেন না)। ডেন্টিস্টের পরামর্শে ৭–১৪ দিন ব্যবহার করুন।',
              hi: '30 सेकंड कुल्ला करके थूक दें (निगलें नहीं)। दांतों पर दाग से बचने के लिए सीमित समय तक लें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: '0.2% Alcohol-Free Mouthwash (10 ml diluted)',
            formulation: { en: 'Alcohol-Free Rinse', bn: 'অ্যালকোহল-মুক্ত মাউথওয়াশ', hi: 'अल्कोहल-फ्री माउथवॉश' },
            ageNote: {
              en: 'Alcohol-free formulas are gentler on sensitive gums and dentures.',
              bn: 'সংবেদনশীল মাড়ির জন্য অ্যালকোহল-মুক্ত মাউথওয়াশ আরামদায়ক।',
              hi: 'संवेदनशील मसूड़ों के लिए अल्कोहल-फ्री माउथवॉश बेहतर होता है।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'sore_throat',
    departmentId: 'ent',
    name: {
      en: 'Sore Throat & Tonsil Pain',
      bn: 'গলা ব্যথা ও টনসিল',
      hi: 'गले में खराश और टॉन्सिल दर्द',
    },
    symptoms: {
      en: 'Scratchy throat, pain while swallowing, mild hoarseness',
      bn: 'গলা খুসখুস করা, ঢোক গিলতে ব্যথা, গলা বসে যাওয়া',
      hi: 'गले में खराश, निगलने में दर्द, आवाज बैठना',
    },
    keywords: ['sore throat', 'throat', 'tonsil', 'gola batha', 'gale me dard', 'gargle', 'betadine', 'strepsils'],
    medicines: [
      {
        id: 'med-povidone-gargle',
        genericName: 'Povidone-Iodine Antiseptic Gargle',
        commonExamples: 'Betadine Gargle 2% · Wokadine Gargle',
        rxOnly: false,
        purpose: {
          en: 'Kills throat surface germs and eases swallowing pain quickly.',
          bn: 'গলার জীবাণু ধ্বংস করে এবং গলা ব্যথা দ্রুত কমায়।',
          hi: 'गले के कीटाणुओं को खत्म करके दर्द में आराम देता है।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Not Safe Under 6 Years (Swallowing & Iodine Risk)',
            formulation: { en: 'Pediatrician Evaluation Only', bn: '৬ বছরের নিচে নয়', hi: '6 साल से कम के लिए नहीं' },
            ageNote: {
              en: 'Never use iodine gargles in toddlers; consult a pediatrician for throat infections.',
              bn: 'ছোট শিশুদের আয়োডিন গার্গল ব্যবহার করবেন না।',
              hi: 'छोटे बच्चों में आयोडीन गार्गल का उपयोग न करें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: '1% – 2% Diluted (5 ml gargle + 5 ml warm water, Age 6+ only)',
            formulation: { en: 'Antiseptic Gargle (Spit Out)', bn: 'গার্গল সলিউশন (গিলবেন না)', hi: 'गार्गल घोल (निगलें नहीं)' },
            ageNote: {
              en: 'Only if child knows how to gargle and spit completely. Avoid in thyroid conditions.',
              bn: 'সঠিকভাবে কুলকুচি করে ফেলতে পারলে তবেই ব্যবহার করুন।',
              hi: 'यदि बच्चा ठीक से कुल्ला करके थूक सके तभी उपयोग करें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: '2% w/v Gargle (10 ml + equal warm water)',
            formulation: { en: 'Antiseptic Gargle', bn: 'গার্গল সলিউশন', hi: 'गार्गल घोल' },
            ageNote: {
              en: 'Do not swallow. Avoid if you have thyroid disorder or iodine allergy.',
              bn: 'থাইরয়েডের সমস্যা বা আয়োডিন অ্যালার্জি থাকলে ডাক্তারকে জিজ্ঞাসা করুন।',
              hi: 'थायराइड या आयोडीन एलर्जी होने पर डॉक्टर से सलाह लें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: '2% Diluted Gargle or Warm Saline Gargle',
            formulation: { en: 'Gargle Solution', bn: 'গার্গল সলিউশন', hi: 'गार्गल घोल' },
            ageNote: {
              en: 'Plain warm salt-water gargle is completely safe if you have thyroid issues.',
              bn: 'থাইরয়েড থাকলে সাধারণ গরম নুন-জলের গার্গল সবচেয়ে নিরাপদ।',
              hi: 'थायराइड होने पर सादा गुनगुना नमक-पानी गार्गल सबसे सुरक्षित है।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'joint_muscle_pain',
    departmentId: 'orthopedics',
    name: {
      en: 'Joint, Back & Muscle Pain',
      bn: 'হাঁটু, কোমর ও মাংসপেশির ব্যথা',
      hi: 'जोड़ों, कमर और मांसपेशियों का दर्द',
    },
    symptoms: {
      en: 'Knee arthritis pain, lower back sprain, neck stiffness, shoulder ache',
      bn: 'হাঁটু ব্যথা, কোমর ব্যথা, ঘাড় শক্ত হয়ে যাওয়া, পেশির টান',
      hi: 'घुटनों का दर्द, कमर दर्द, गर्दन अकड़ना, मांसपेशियों में खिंचाव',
    },
    keywords: ['joint pain', 'back pain', 'knee', 'muscle', 'hatu batha', 'komor batha', 'kamar dard', 'ghutna', 'volini', 'diclofenac', 'arthritis'],
    medicines: [
      {
        id: 'med-diclofenac-gel',
        genericName: 'Diclofenac Diethylamine Topical Gel',
        commonExamples: 'Volini · Omnigel · Voveran Emulgel',
        rxOnly: false,
        purpose: {
          en: 'Targeted external pain & swelling relief directly on joints/muscles with minimal stomach side effects.',
          bn: 'পেটের ক্ষতি ছাড়াই সরাসরি ব্যথার জায়গায় লাগিয়ে ফোলা ও ব্যথা কমায়।',
          hi: 'पेट को नुकसान पहुंचाए बिना सीधे दर्द वाले हिस्से की सूजन और दर्द कम करता है।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Not Recommended Under 12 Years',
            formulation: { en: 'Pediatric Orthopedic Check', bn: 'শিশুদের জন্য নয়', hi: 'बच्चों के लिए नहीं' },
            ageNote: {
              en: 'Do not apply adult pain gels/sprays on young children.',
              bn: 'ছোট শিশুদের গায়ে বড়দের পেন-জেল লাগাবেন না।',
              hi: 'छोटे बच्चों पर बड़ों की दर्द निवारक जेल न लगाएं।',
            },
          },
          child: {
            allowed: false,
            strengthLabel: 'Consult Pediatrician / Orthopedic Doctor First',
            formulation: { en: 'Ice Pack + Doctor Check', bn: 'বরফ সেঁক + ডাক্তার দেখান', hi: 'बर्फ की सिकाई + डॉक्टर को दिखाएं' },
            ageNote: {
              en: 'Childhood sprains or joint swelling need medical check to rule out fracture.',
              bn: 'বাচ্চাদের মচকে যাওয়া বা গাঁট ফোলা হলে হাড়ের ডাক্তার দেখানো জরুরি।',
              hi: 'बच्चों में मोच या सूजन होने पर फ्रैक्चर की जांच के लिए डॉक्टर को दिखाएं।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: '1.16% w/w (Standard) · 2.32% w/w (Stronger Knee/Back Pain)',
            formulation: { en: 'Topical Pain Gel (External)', bn: 'মলম / জেল (বাইরে লাগানোর)', hi: 'दर्द निवारक जेल (बाहरी उपयोग)' },
            ageNote: {
              en: 'Apply gently on unbroken skin only; wash hands after use. Never apply on cuts or open wounds.',
              bn: 'কাটা বা ক্ষত স্থানে লাগাবেন না। লাগানোর পর হাত ভালো করে ধুয়ে নিন।',
              hi: 'कटी हुई त्वचा पर न लगाएं। लगाने के बाद हाथ अच्छी तरह धो लें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: '1.16% w/w Diclofenac Gel (Much Safer Than Oral Painkillers)',
            formulation: { en: 'Topical Gel', bn: 'টপিক্যাল জেল', hi: 'टॉपिकल जेल' },
            ageNote: {
              en: 'Orthopedic doctors prefer topical gels over oral painkiller pills for seniors to protect kidneys & stomach.',
              bn: 'কিডনি ও পেট বাঁচাতে বয়স্কদের জন্য ব্যথার ট্যাবলেটের চেয়ে মলম অনেক বেশি নিরাপদ।',
              hi: 'किडनी और पेट की सुरक्षा के लिए बुजुर्गों में गोली से ज्यादा जेल सुरक्षित मानी जाती है।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'fungal_infection',
    departmentId: 'dermatology',
    name: {
      en: 'Fungal Infection (Ringworm / Itch)',
      bn: 'দাদ, হাজা ও ফাঙ্গাল ইনফেকশন',
      hi: 'दाद, खाज और फंगल इन्फेक्शन',
    },
    symptoms: {
      en: 'Circular red scaly patch, groin/foot fungal itch, persistent skin ring',
      bn: 'গোল চাকা দাদ, আঙুলের ফাঁকে হাজা, ছত্রাকজনিত চুলকানি',
      hi: 'गोल लाल चकत्ते (दाद), उंगलियों के बीच फंगल खुजली',
    },
    keywords: ['fungal', 'ringworm', 'dad', 'daad', 'haja', 'khaj', 'clotrimazole', 'luliconazole', 'candid'],
    medicines: [
      {
        id: 'med-clotrimazole',
        genericName: 'Clotrimazole / Luliconazole Plain Antifungal Cream',
        commonExamples: 'Candid Cream · Canesten · Lulifin (Plain — No Steroid)',
        rxOnly: false,
        purpose: {
          en: 'Targets fungal skin infection cleanly without damaging skin steroids.',
          bn: 'স্টেরয়েড ছাড়াই দাদ ও ফাঙ্গাল ইনফেকশনের জীবাণু ধ্বংস করে।',
          hi: 'बिना स्टेरॉयड के दाद और फंगल इन्फेक्शन को जड़ से खत्म करता है।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Clotrimazole 1% Cream (Pediatrician / Dermatologist Advised)',
            formulation: { en: '1% Topical Cream', bn: '১% ক্রিম', hi: '1% क्रीम' },
            ageNote: {
              en: 'Often used for fungal diaper rash ONLY when confirmed by a pediatrician.',
              bn: 'ডায়াপার র‍্যাশ বা ফাঙ্গাল সমস্যায় ডাক্তারের পরামর্শে লাগাতে হয়।',
              hi: 'केवल डॉक्टर द्वारा पुष्टि होने पर ही लगाएं।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Clotrimazole 1% Plain Cream',
            formulation: { en: 'Topical Cream', bn: 'ক্রিম', hi: 'क्रीम' },
            ageNote: {
              en: 'Keep area clean and dry; complete the full duration advised by doctor.',
              bn: 'জায়গাটি পরিষ্কার ও শুকনো রাখুন এবং ডাক্তারের বলা পুরো সময় লাগান।',
              hi: 'जगह को साफ और सूखा रखें और डॉक्टर द्वारा बताया पूरा कोर्स करें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Clotrimazole 1% (Mild) · Luliconazole 1% (Stubborn Ringworm, Rx)',
            formulation: { en: 'Antifungal Cream / Powder', bn: 'অ্যান্টিফাঙ্গাল ক্রিম / পাউডার', hi: 'एंटीफंगल क्रीम / पाउडर' },
            ageNote: {
              en: 'STRICTLY AVOID mixed steroid creams (like Clobetasol/Betamethasone combos) — they make ringworm spread worse!',
              bn: 'সতর্কতা: মিক্সড স্টেরয়েড ক্রিম একদম লাগাবেন না — তাতে দাদ আরও বেড়ে যায়!',
              hi: 'चेतावनी: मिक्स्ड स्टेरॉयड क्रीम बिल्कुल न लगाएं — इससे दाद और फैल जाता है!',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Clotrimazole 1% Cream or Dusting Powder',
            formulation: { en: 'Topical Cream / Powder', bn: 'ক্রিম / পাউডার', hi: 'क्रीम / पाउडर' },
            ageNote: {
              en: 'Diabetic seniors should see a dermatologist early for foot/skin fungal infections.',
              bn: 'ডায়াবেটিস থাকলে পায়ের বা ত্বকের ফাঙ্গাল ইনফেকশনে দ্রুত চর্মরোগ বিশেষজ্ঞ দেখান।',
              hi: 'शुगर होने पर पैरों या त्वचा के फंगल इन्फेक्शन में तुरंत डॉक्टर को दिखाएं।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'weakness_vitamins',
    departmentId: 'general_medicine',
    name: {
      en: 'Weakness & Vitamin Deficiency',
      bn: 'দুর্বলতা ও ভিটামিনের অভাব',
      hi: 'कमजोरी और विटामिन की कमी',
    },
    symptoms: {
      en: 'Tiredness, mouth ulcers, low energy, tingling hands/feet',
      bn: 'অতিরিক্ত ক্লান্তি, মুখে ঘা, হাত-পা ঝিনঝিন করা, রক্তস্বল্পতা',
      hi: 'थकान, मुंह के छाले, हाथ-पैर में झुनझुनी, ऊर्जा की कमी',
    },
    keywords: ['weakness', 'vitamin', 'fatigue', 'durbolota', 'kamjori', 'becosules', 'b12', 'vitamin d', 'iron', 'mouth ulcer'],
    medicines: [
      {
        id: 'med-bcomplex',
        genericName: 'Vitamin B-Complex + Vitamin C / Methylcobalamin (B12)',
        commonExamples: 'Becosules · Neurobion Forte · Cobadex',
        rxOnly: false,
        purpose: {
          en: 'Supports nerve health, mouth ulcer healing, and daily energy recovery.',
          bn: 'স্নায়ুর শক্তি, মুখের ঘা সারাতে ও দুর্বলতা কাটাতে সহায়ক।',
          hi: 'नसों की ताकत, मुंह के छालों और कमजोरी से उबरने में सहायक।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Pediatric Multivitamin Drops (0.5 – 1 ml, Pediatrician Advised)',
            formulation: { en: 'Pediatric Drops', bn: 'শিশুদের মাল্টিভিটামিন ড্রপ', hi: 'शिशु मल्टीविटामिन ड्रॉप्स' },
            ageNote: {
              en: 'Give only pediatrician-recommended infant drops; avoid excess Vitamin A/D.',
              bn: 'শিশুদের ভিটামিন ড্রপ ডাক্তারের পরামর্শ অনুযায়ী দিন।',
              hi: 'बच्चों के विटामिन ड्रॉप्स केवल डॉक्टर की सलाह से दें।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Pediatric B-Complex Syrup (5 ml)',
            formulation: { en: 'Pediatric Syrup', bn: 'জুনিয়র ভিটামিন সিরাপ', hi: 'जूनियर विटामिन सिरप' },
            ageNote: {
              en: 'Balanced home diet + doctor-guided supplement works best for growing kids.',
              bn: 'সুষম খাবারের পাশাপাশি ডাক্তারের পরামর্শে ভিটামিন সিরাপ দিন।',
              hi: 'संतुलित आहार के साथ डॉक्टर की सलाह पर सिरप दें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'B-Complex Capsule (Standard) · Methylcobalamin 500–1500 mcg (B12 Deficiency)',
            formulation: { en: 'Oral Capsule / Tablet', bn: 'ক্যাপসুল / ট্যাবলেট', hi: 'कैप्सूल / टैबलेट' },
            ageNote: {
              en: 'If fatigue persists, get a blood test (Hemoglobin, Thyroid, B12, Vitamin D) with a doctor.',
              bn: 'ক্রমাগত দুর্বলতা থাকলে হিমোগ্লোবিন, থাইরয়েড ও ভিটামিন টেস্ট করে ডাক্তার দেখান।',
              hi: 'लगातार कमजोरी रहने पर खून की जांच (Hb, थायराइड, B12, Vit-D) कराकर डॉक्टर से मिलें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Methylcobalamin 1500 mcg + Vitamin D3 (As Per Blood Test)',
            formulation: { en: 'Tablet / Sugar-Free Oral Solution', bn: 'ট্যাবলেট / সলিউশন', hi: 'टैबलेट / सॉल्यूशन' },
            ageNote: {
              en: 'B12 and Vitamin D deficiencies are very common after 60 — confirm exact power after lab report.',
              bn: '৬০+ বয়সে B12 ও ভিটামিন-ডি ঘাটতি খুব সাধারণ — রিপোর্ট দেখিয়ে ডাক্তারের থেকে পাওয়ার জেনে নিন।',
              hi: '60+ उम्र में B12 और विटामिन-D की कमी आम है — जांच रिपोर्ट के बाद डॉक्टर से पावर पूछें।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'high_bp',
    departmentId: 'cardiology',
    name: {
      en: 'High Blood Pressure (Hypertension)',
      bn: 'উচ্চ রক্তচাপ (হাই বিপি)',
      hi: 'उच्च रक्तचाप (हाई बीपी)',
    },
    symptoms: {
      en: 'Elevated BP reading (>140/90), neck heaviness, heart protection',
      bn: 'প্রেসার বেশি (>১৪০/৯০), ঘাড় ভার লাগা, হৃদযন্ত্রের সুরক্ষা',
      hi: 'बढ़ा हुआ बीपी (>140/90), सिर भारी लगना, हृदय सुरक्षा',
    },
    keywords: ['bp', 'blood pressure', 'hypertension', 'high bp', 'pressure', 'amlodipine', 'telmisartan', 'heart'],
    medicines: [
      {
        id: 'med-amlodipine-telmi',
        genericName: 'Amlodipine / Telmisartan (Prescription BP Control)',
        commonExamples: 'Amlong 2.5 / 5 · Telma 20 / 40 (Rx Only)',
        rxOnly: true,
        purpose: {
          en: 'Relaxes blood vessels to maintain safe daily blood pressure and prevent stroke.',
          bn: 'রক্তনালী শিথিল করে রক্তচাপ নিয়ন্ত্রণে রাখে এবং স্ট্রোকের ঝুঁকি কমায়।',
          hi: 'रक्त वाहिकाओं को आराम देकर बीपी नियंत्रित रखता है और स्ट्रोक का खतरा कम करता है।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Specialist Pediatric Cardiologist Only — NEVER Self-Medicate',
            formulation: { en: 'Hospital Specialist Care', bn: 'হাসপাতাল বিশেষজ্ঞের তত্ত্বাবধান', hi: 'विशेषज्ञ डॉक्टर की देखरेख' },
            ageNote: {
              en: 'Adult BP pills are strictly dangerous for infants/toddlers.',
              bn: 'শিশুদের কখনোই বড়দের প্রেশারের ওষুধ দেওয়া যায় না।',
              hi: 'शिशुओं को बड़ों की बीपी की दवा देना बेहद खतरनाक है।',
            },
          },
          child: {
            allowed: false,
            strengthLabel: 'Pediatric Specialist Evaluation Only (Rx)',
            formulation: { en: 'Specialist Care Required', bn: 'বিশেষজ্ঞের পরামর্শ আবশ্যক', hi: 'विशेषज्ञ की सलाह अनिवार्य' },
            ageNote: {
              en: 'Childhood hypertension requires full kidney & heart evaluation by a specialist.',
              bn: 'বাচ্চাদের উচ্চ রক্তচাপের জন্য কিডনি ও হার্টের পূর্ণ পরীক্ষা প্রয়োজন।',
              hi: 'बच्चों में हाई बीपी के लिए किडनी और दिल की पूरी जांच जरूरी है।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Amlodipine 2.5 mg / 5 mg · Telmisartan 20 mg / 40 mg (Rx Only)',
            formulation: { en: 'Prescription Daily Tablet (Rx)', bn: 'দৈনিক ট্যাবলেট (প্রেসক্রিপশন আবশ্যক)', hi: 'दैनिक टैबलेट (डॉक्टर की पर्ची अनिवार्य)' },
            ageNote: {
              en: 'NEVER start, change power, or suddenly stop BP pills on your own. Sudden stoppage can spike BP dangerously.',
              bn: 'নিজে থেকে প্রেশারের ওষুধ শুরু, পাওয়ার বদলানো বা হঠাৎ বন্ধ করবেন না — এতে স্ট্রোকের ঝুঁকি বাড়ে।',
              hi: 'अपने आप बीपी की दवा शुरू न करें, पावर न बदलें और अचानक बंद न करें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Amlodipine 2.5 mg (Gentle Start) · Telmisartan 20–40 mg (Rx Only)',
            formulation: { en: 'Prescription Tablet (Rx)', bn: 'প্রেসক্রিপশন ট্যাবলেট', hi: 'प्रिस्क्रिप्शन टैबलेट' },
            ageNote: {
              en: 'Seniors often start at lower power (2.5 mg / 20 mg) to prevent sudden dizziness on standing.',
              bn: 'উঠে দাঁড়ালে মাথা ঘোরানো এড়াতে বয়স্কদের কম পাওয়ার দিয়ে শুরু করা হয়; কার্ডিওলজিস্টের পরামর্শ নিন।',
              hi: 'चक्कर आने से बचने के लिए बुजुर्गों में कम पावर से शुरुआत की जाती है; डॉक्टर से सलाह लें।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'diabetes',
    departmentId: 'endocrinology',
    name: {
      en: 'Diabetes (High Blood Sugar)',
      bn: 'ডায়াবেটিস (সুগার)',
      hi: 'मधुमेह (शुगर / डायबिटीज)',
    },
    symptoms: {
      en: 'High fasting/PP blood glucose, frequent thirst/urination, Type-2 sugar care',
      bn: 'রক্তে শর্করা বেশি, ঘন ঘন তৃষ্ণা ও প্রস্রাব, সুগার নিয়ন্ত্রণ',
      hi: 'बढ़ी हुई ब्लड शुगर, बार-बार प्यास और पेशाब लगना',
    },
    keywords: ['diabetes', 'sugar', 'blood sugar', 'madhumeh', 'metformin', 'glycomet', 'insulin'],
    medicines: [
      {
        id: 'med-metformin',
        genericName: 'Metformin Hydrochloride (First-Line Type-2 Sugar Control)',
        commonExamples: 'Glycomet 250 / 500 SR · Glucophage (Rx Only)',
        rxOnly: true,
        purpose: {
          en: 'Improves insulin sensitivity and lowers fasting & post-meal blood sugar.',
          bn: 'রক্তে সুগারের মাত্রা নিরাপদ রাখতে প্রথম সারির প্রেসক্রিপশন ওষুধ।',
          hi: 'ब्लड शुगर को नियंत्रित रखने की पहली पंक्ति की प्रिस्क्रिप्शन दवा।',
        },
        powerByAge: {
          infant: {
            allowed: false,
            strengthLabel: 'Pediatric Endocrinologist Care Only (Type-1 Needs Specialist)',
            formulation: { en: 'Specialist Hospital Care', bn: 'বিশেষজ্ঞের চিকিৎসা আবশ্যক', hi: 'विशेषज्ञ डॉक्टर की देखरेख' },
            ageNote: {
              en: 'Never give adult diabetes tablets to young children.',
              bn: 'ছোট শিশুদের কখনোই বড়দের সুগারের ট্যাবলেট দেবেন না।',
              hi: 'छोटे बच्चों को बड़ों की शुगर की गोली कभी न दें।',
            },
          },
          child: {
            allowed: false,
            strengthLabel: 'Pediatric Endocrinologist Prescription Only',
            formulation: { en: 'Specialist Evaluation (Rx)', bn: 'বিশেষজ্ঞের পরামর্শ আবশ্যক', hi: 'विशेषज्ञ की सलाह आवश्यक' },
            ageNote: {
              en: 'Childhood diabetes needs specialist diagnosis (Type 1 vs Type 2) and strict monitoring.',
              bn: 'বাচ্চাদের ডায়াবেটিস সম্পূর্ণভাবে বিশেষজ্ঞ ডাক্তারের তত্ত্বাবধানে চিকিৎসা করতে হয়।',
              hi: 'बच्चों में डायबिटीज का इलाज केवल विशेषज्ञ की देखरेख में होना चाहिए।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Metformin 500 mg SR (Starting) · 850 mg / 1000 mg SR (Rx Only)',
            formulation: { en: 'Sustained-Release Tablet (Rx)', bn: 'এসআর ট্যাবলেট (প্রেসক্রিপশন আবশ্যক)', hi: 'एसआर टैबलेट (डॉक्टर की पर्ची अनिवार्य)' },
            ageNote: {
              en: 'Exact power is chosen from your HbA1c & fasting/PP reports. Take with meals to prevent stomach upset.',
              bn: 'সঠিক পাওয়ার আপনার HbA1c ও সুগার রিপোর্ট দেখে ডাক্তার ঠিক করেন। খাবারের সাথে খেতে হয়।',
              hi: 'सही पावर आपकी HbA1c और शुगर रिपोर्ट के अनुसार डॉक्टर तय करते हैं। खाने के साथ लें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Metformin 250 mg – 500 mg SR (Requires Kidney eGFR Check, Rx)',
            formulation: { en: 'Low-Start SR Tablet (Rx)', bn: 'কম পাওয়ারের ট্যাবলেট (প্রেসক্রিপশন)', hi: 'कम पावर टैबलेट (प्रिस्क्रिप्शन)' },
            ageNote: {
              en: 'Kidney function (creatinine/eGFR) must be checked before setting Metformin power after age 60.',
              bn: '৬০+ বয়সে মেটফর্মিনের পাওয়ার ঠিক করার আগে কিডনি ফাংশন (Creatinine) পরীক্ষা করা জরুরি।',
              hi: '60+ उम्र में मेटफॉर्मिन की पावर तय करने से पहले किडनी जांच (Creatinine) जरूरी है।',
            },
          },
        },
      },
    ],
  },
  {
    id: 'asthma',
    departmentId: 'pulmonology',
    name: {
      en: 'Asthma & Breathing Difficulty',
      bn: 'হাঁপানি ও শ্বাসকষ্ট',
      hi: 'दमा और सांस फूलना',
    },
    symptoms: {
      en: 'Wheezing, chest tightness, dust/cold-triggered shortness of breath',
      bn: 'বুকে শাঁইশাঁই শব্দ, দম আটকে আসা, ধুলো বা ঠান্ডায় শ্বাসকষ্ট',
      hi: 'सीने में घरघराहट, सांस फूलना, धूल या ठंड से दमा',
    },
    keywords: ['asthma', 'breathing', 'hapani', 'shwaskosto', 'dama', 'saans', 'inhaler', 'asthalin', 'salbutamol', 'foracort'],
    medicines: [
      {
        id: 'med-salbutamol',
        genericName: 'Salbutamol (Levosalbutamol) Rescue Inhaler',
        commonExamples: 'Asthalin 100 mcg · Levolin 50 mcg (Rx Only)',
        rxOnly: true,
        purpose: {
          en: 'Opens tight airways quickly during wheezing or sudden asthma episodes.',
          bn: 'হাঁপানির টান বা শ্বাসকষ্টের সময় দ্রুত শ্বাসনালী খুলে দিতে সাহায্য করে।',
          hi: 'दमे के दौरे या सांस फूलने पर श्वास नली को तुरंत खोलता है।',
        },
        powerByAge: {
          infant: {
            allowed: true,
            strengthLabel: 'Salbutamol 100 mcg Inhaler via Baby Spacer + Mask (Pediatrician Rx Only)',
            formulation: { en: 'Inhaler + Baby Spacer / Nebulizer', bn: 'বেবি স্পেসার ইনহেলার / নেবুলাইজার', hi: 'बेबी स्पेसर इनहेलर / नेबुलाइज़र' },
            ageNote: {
              en: 'Breathing difficulty in toddlers is urgent — seek immediate pediatric/emergency care.',
              bn: 'ছোট শিশুদের শ্বাসকষ্ট জরুরি অবস্থা — দ্রুত শিশুরোগ বিশেষজ্ঞ বা ইমার্জেন্সিতে যান।',
              hi: 'छोटे बच्चों में सांस फूलना इमरजेंसी है — तुरंत डॉक्टर के पास जाएं।',
            },
          },
          child: {
            allowed: true,
            strengthLabel: 'Salbutamol 100 mcg / Levosalbutamol 50 mcg via Spacer (Rx)',
            formulation: { en: 'Metered-Dose Inhaler + Spacer', bn: 'ইনহেলার + স্পেসার', hi: 'इनहेलर + स्पेसर' },
            ageNote: {
              en: 'Using a spacer chamber ensures proper lung delivery in children. Confirm puff schedule with doctor.',
              bn: 'বাচ্চাদের ক্ষেত্রে স্পেসার ব্যবহার করলে ওষুধ সঠিকভাবে ফুসফুসে পৌঁছায়।',
              hi: 'बच्चों में स्पेसर के साथ इनहेलर अधिक प्रभावी होता है। डॉक्टर से सही तरीका सीखें।',
            },
          },
          adult: {
            allowed: true,
            strengthLabel: 'Salbutamol 100 mcg per puff · Budesonide/Formoterol 200 mcg (Controller, Rx)',
            formulation: { en: 'Prescription Inhaler (Rx)', bn: 'ইনহেলার (প্রেসক্রিপশন আবশ্যক)', hi: 'इनहेलर (डॉक्टर की पर्ची अनिवार्य)' },
            ageNote: {
              en: 'If you need rescue inhaler more than twice a week, consult a pulmonologist for daily controller care.',
              bn: 'সপ্তাহে ২ বারের বেশি রেসকিউ ইনহেলার লাগলে বক্ষব্যাধি বিশেষজ্ঞের সাথে পরামর্শ করুন।',
              hi: 'सप्ताह में 2 बार से ज्यादा रेस्क्यू इनहेलर लगे तो चेस्ट स्पेशलिस्ट से मिलें।',
            },
          },
          senior: {
            allowed: true,
            strengthLabel: 'Levosalbutamol 50 mcg (Gentler on Heart Rate) · Inhaler with Spacer (Rx)',
            formulation: { en: 'Inhaler + Spacer (Rx)', bn: 'ইনহেলার + স্পেসার', hi: 'इनहेलर + स्पेसर' },
            ageNote: {
              en: 'Seniors with heart disease should confirm inhaler choice with doctor as Salbutamol can speed up pulse.',
              bn: 'হার্টের রোগ থাকলে স্যালবিউটামলে বুক ধড়ফড় করতে পারে — তাই ডাক্তারের পরামর্শে সঠিক ইনহেলার নিন।',
              hi: 'दिल के मरीजों में सल्बुटामोल से धड़कन बढ़ सकती है — डॉक्टर से सुरक्षित इनहेलर पूछें।',
            },
          },
        },
      },
    ],
  },
];
