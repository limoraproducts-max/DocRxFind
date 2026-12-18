import { showCrossPlatformNotification } from './medicineAlarm';

export type DetectedCareLanguage = 'bn' | 'banglish' | 'hi' | 'hinglish' | 'en' | string;

export interface CareReminderSlot {
  id: string;
  hhmm: string;
  timeLabel: string;
  title: string;
  body: string;
  sentDateKey?: string;
}

export interface SearchCarePlan {
  id: string;
  enabled: boolean;
  promptDismissed: boolean;
  lastQuery: string;
  detectedLanguage: DetectedCareLanguage;
  languageLabel: string;
  updatedAt: number;
  slots: CareReminderSlot[];
}

export const CARE_REMINDERS_STORAGE_KEY = 'docrxfind_care_reminders_v1';

const DAILY_SLOT_SCHEDULE: Array<{ hhmm: string; timeLabel: string }> = [
  { hhmm: '09:00', timeLabel: '09:00 AM' },
  { hhmm: '11:30', timeLabel: '11:30 AM' },
  { hhmm: '14:30', timeLabel: '02:30 PM' },
  { hhmm: '17:30', timeLabel: '05:30 PM' },
  { hhmm: '20:00', timeLabel: '08:00 PM' },
  { hhmm: '22:00', timeLabel: '10:00 PM' },
];

const BANGLISH_MARKERS = [
  'jorer',
  'jor ',
  ' jor',
  'osudh',
  'oshudh',
  'oushodh',
  'daktar',
  'doctor babu',
  'byatha',
  'betha',
  'matha',
  'pet',
  'kashi',
  'sordi',
  'bomi',
  'chokh',
  'dat',
  'kan',
  'hapani',
  'chulkuni',
  'kharap',
  'amasha',
  'gas',
  'ombol',
  'khawa',
  'shorir',
];

const HINGLISH_MARKERS = [
  'bukhar',
  'dawa',
  'dawai',
  'dawaiya',
  'dard',
  'khansi',
  'zukam',
  'sardi',
  'ulti',
  'dast',
  'sir dard',
  'pet dard',
  'kamar',
  'khujli',
  'elaj',
  'ilaaj',
];

export function detectQueryLanguage(query: string): {
  code: DetectedCareLanguage;
  label: string;
} {
  const trimmed = query.trim();
  if (/[\u0980-\u09FF]/.test(trimmed)) {
    return { code: 'bn', label: 'Bengali (বাংলা)' };
  }
  if (/[\u0900-\u097F]/.test(trimmed)) {
    return { code: 'hi', label: 'Hindi (हिन्दी)' };
  }

  const lower = ` ${trimmed.toLowerCase()} `;
  if (BANGLISH_MARKERS.some((kw) => lower.includes(kw))) {
    return { code: 'banglish', label: 'Bengali / Banglish (বাংলা)' };
  }
  if (HINGLISH_MARKERS.some((kw) => lower.includes(kw))) {
    return { code: 'hinglish', label: 'Hindi / Hinglish (हिन्दी)' };
  }
  return { code: 'en', label: 'English' };
}

function classifySearchTopic(query: string):
  | 'fever'
  | 'stomach'
  | 'cold'
  | 'heart'
  | 'pain'
  | 'diabetes'
  | 'skin'
  | 'general' {
  const q = query.toLowerCase();
  if (/fever|jorer|\bjor\b|bukhar|জ্বর|बुखार|paracetamol|dolo|calpol/.test(q)) {
    return 'fever';
  }
  if (/stomach|gas|acid|acidity|pet|ombal|ombol|amasha|ulcer|gastro|গ্যাস|পেট|অম্বল|पेट|गैस/.test(q)) {
    return 'stomach';
  }
  if (/cold|cough|sordi|kashi|zukam|sardi|khansi|asthma|breath|সর্দি|কাশি|सर्दी|खांसी/.test(q)) {
    return 'cold';
  }
  if (/heart|cardio|chest|bp|pressure|হৃদরোগ|হার্ট|বুক|दिल|हृदय/.test(q)) {
    return 'heart';
  }
  if (/pain|headache|migraine|joint|byatha|betha|dard|ব্যথা|মাথা|दर्द/.test(q)) {
    return 'pain';
  }
  if (/diabet|sugar|insulin|thyroid|ডায়াবেটিস|সুগার|मधुमेह/.test(q)) {
    return 'diabetes';
  }
  if (/skin|fungal|rash|itch|allergy|chulkuni|dad|khujli|চর্ম|অ্যালার্জি|त्वचा/.test(q)) {
    return 'skin';
  }
  return 'general';
}

export function buildLocalCareReminderSlots(
  query: string,
  langCode: DetectedCareLanguage
): CareReminderSlot[] {
  const topic = classifySearchTopic(query);
  const cleanQuery = query.trim();

  let messages: Array<{ title: string; body: string }> = [];

  if (langCode === 'bn' || langCode === 'banglish') {
    if (topic === 'fever') {
      messages = [
        {
          title: 'DocRxFind · সকালের খোঁজখবর',
          body: 'আপনার জ্বর কি এখন ভালো হয়েছে? (Is your fever better now?) হালকা গরম জল খান।',
        },
        {
          title: 'DocRxFind · ওষুধ ও জল পান',
          body: 'সময়মতো জ্বরের ওষুধ ও প্রচুর জল পান করছেন তো? বিস্তারিত জানতে অ্যাপটি খুলুন।',
        },
        {
          title: 'DocRxFind · দুপুরের বিশ্রাম',
          body: 'শরীরের তাপমাত্রা একবার মেপে নিন। হালকা সহজপাচ্য খাবার খান ও বিশ্রাম নিন।',
        },
        {
          title: 'DocRxFind · বিকেলের যত্ন',
          body: 'জ্বর ও শরীর ব্যথা কি কমেছে? দরকার হলে কাছাকাছি ডাক্তারের পরামর্শ নিন।',
        },
        {
          title: 'DocRxFind · রাতের ওষুধের সময়',
          body: 'রাতের খাবার খেয়ে সময়মতো ওষুধ নিন। জ্বর ৩ দিনের বেশি থাকলে রক্ত পরীক্ষা করান।',
        },
        {
          title: 'DocRxFind · শুভরাত্রি চেক-ইন',
          body: 'এখন কেমন অনুভব করছেন? প্রচুর জল ও বিশ্রামের মাধ্যমে দ্রুত সুস্থ হয়ে উঠুন।',
        },
      ];
    } else if (topic === 'stomach') {
      messages = [
        {
          title: 'DocRxFind · সকালের গ্যাস-অম্বল যত্ন',
          body: 'খালি পেটে গ্যাস বা পেটের সমস্যা কি এখন কম? পর্যাপ্ত জল পান করুন।',
        },
        {
          title: 'DocRxFind · দুপুরের আগে টিপস',
          body: 'তেল-ঝাল খাবার এড়িয়ে হালকা খাবার খান এবং সময়মতো ওষুধ নিচ্ছেন তো?',
        },
        {
          title: 'DocRxFind · দুপুরের খাবার পর',
          body: 'খাওয়ার পর কিছুক্ষণ সোজা হয়ে বসুন। পেট ব্যথা বা জ্বালাভাব কি কমেছে?',
        },
        {
          title: 'DocRxFind · বিকেলের হালকা পানীয়',
          body: 'শরীর হাইড্রেটেড রাখুন — জল বা ডাবের জল পান করতে পারেন।',
        },
        {
          title: 'DocRxFind · রাতের খাবার ও ওষুধ',
          body: 'রাতের খাবার ঘুমানোর অন্তত ২ ঘণ্টা আগে সেরে ফেলুন ও ডাক্তারের ওষুধ নিন।',
        },
        {
          title: 'DocRxFind · আজকের সুস্থতা আপডেট',
          body: 'আপনার পেটের অস্বস্তি কি এখন ভালো? সমস্যা চললে গ্যাস্ট্রো ডাক্তার দেখান।',
        },
      ];
    } else if (topic === 'cold') {
      messages = [
        {
          title: 'DocRxFind · সর্দি-কাশির খোঁজখবর',
          body: 'আজ আপনার সর্দি-কাশি বা গলা ব্যথা কি একটু কমেছে? কুসুম গরম জল পান করুন।',
        },
        {
          title: 'DocRxFind · ভাপ ও আরাম',
          body: 'নাক বন্ধ থাকলে গরম জলের ভাপ (steam) নিন — শ্বাস নিতে আরাম পাবেন।',
        },
        {
          title: 'DocRxFind · দুপুরের ওষুধ চেক',
          body: 'ডাক্তারের দেওয়া ওষুধ বা সিরাপ সময়মতো নিয়েছেন তো? ঠান্ডা পানীয় এড়িয়ে চলুন।',
        },
        {
          title: 'DocRxFind · বিকেলের যত্ন',
          body: 'শ্বাসকষ্ট বা বুকে চাপ অনুভব করছেন না তো? প্রয়োজনে নিকটবর্তী ক্লিনিকে যান।',
        },
        {
          title: 'DocRxFind · রাতের আরামের টিপস',
          body: 'ঘুমানোর আগে উষ্ণ জল দিয়ে গার্গল করুন ও রাতের ওষুধ সময়মতো নিন।',
        },
        {
          title: 'DocRxFind · রাতের চেক-ইন',
          body: 'আশা করি এখন কিছুটা স্বস্তি পাচ্ছেন। ভালোভাবে বিশ্রাম নিন।',
        },
      ];
    } else {
      messages = [
        {
          title: 'DocRxFind · সকালের স্বাস্থ্য খোঁজ',
          body: `আপনি "${cleanQuery}" নিয়ে খুঁজেছিলেন — আজ কি আগের থেকে ভালো লাগছে?`,
        },
        {
          title: 'DocRxFind · সময়মতো ওষুধ ও জল',
          body: `"${cleanQuery}" সংক্রান্ত ওষুধ সময়মতো খাচ্ছেন তো? পর্যাপ্ত জল পান করুন।`,
        },
        {
          title: 'DocRxFind · দুপুরের বিশ্রাম বার্তা',
          body: 'আজকের স্বাস্থ্য রুটিন মেনে চলুন। প্রয়োজনে আপনার এলাকার কাছাকাছি ডাক্তার দেখুন।',
        },
        {
          title: 'DocRxFind · বিকেলের যত্ন',
          body: `"${cleanQuery}" বিষয়ে কোনো নতুন লক্ষণ দেখা দিলে অ্যাপে AI ডাক্তার বাবুর সাহায্য নিন।`,
        },
        {
          title: 'DocRxFind · সন্ধ্যার চেক-ইন',
          body: 'সন্ধ্যার ওষুধ বা খাবারের পরের ডোজ নিতে ভুলবেন না। বিস্তারিত দেখতে অ্যাপ খুলুন।',
        },
        {
          title: 'DocRxFind · শুভরাত্রি ও সুস্থতা',
          body: 'নিয়মিত যত্ন ও পর্যাপ্ত ঘুম দ্রুত সুস্থ হতে সাহায্য করে। ভালো থাকুন — DocRxFind।',
        },
      ];
    }
  } else if (langCode === 'hi' || langCode === 'hinglish') {
    if (topic === 'fever') {
      messages = [
        {
          title: 'DocRxFind · सुबह की देखभाल',
          body: 'क्या आपका बुखार अब कम हुआ है? हल्का गर्म पानी पिएं और आराम करें।',
        },
        {
          title: 'DocRxFind · दवा और पानी रिमाइंडर',
          body: 'समय पर बुखार की दवा ली और पर्याप्त पानी पी रहे हैं न? ऐप खोलकर जानकारी देखें।',
        },
        {
          title: 'DocRxFind · दोपहर का चेक-इन',
          body: 'अपना तापमान दोबारा जांच लें और हल्का, सुपाच्य भोजन करें।',
        },
        {
          title: 'DocRxFind · शाम की सलाह',
          body: 'क्या शरीर दर्द और कमजोरी में आराम है? जरूरत हो तो नजदीकी डॉक्टर से मिलें।',
        },
        {
          title: 'DocRxFind · रात की दवा का समय',
          body: 'रात के भोजन के बाद अपनी दवा समय पर लें। 3 दिन से अधिक बुखार हो तो जांच कराएं।',
        },
        {
          title: 'DocRxFind · शुभ रात्रि चेक-इन',
          body: 'अभी आप कैसा महसूस कर रहे हैं? अच्छी नींद और आराम से जल्दी ठीक होंगे।',
        },
      ];
    } else {
      messages = [
        {
          title: 'DocRxFind · सुबह की सेहत जांच',
          body: `आपने "${cleanQuery}" खोजा था — क्या आज आप पहले से बेहतर महसूस कर रहे हैं?`,
        },
        {
          title: 'DocRxFind · दवा और हाइड्रेशन',
          body: `"${cleanQuery}" के लिए अपनी निर्धारित दवा समय पर लें और पर्याप्त पानी पिएं।`,
        },
        {
          title: 'DocRxFind · दोपहर की देखभाल',
          body: 'हल्का भोजन और थोड़ा आराम जरूर करें। नजदीकी डॉक्टर या फार्मेसी ऐप में देखें।',
        },
        {
          title: 'DocRxFind · शाम का फॉलो-अप',
          body: `क्या "${cleanQuery}" की समस्या में राहत मिली? अधिक जानकारी के लिए DocRxFind खोलें।`,
        },
        {
          title: 'DocRxFind · रात की दवा रिमाइंडर',
          body: 'रात के खाने के बाद अपनी दवा लेना न भूलें। लक्षण बढ़ें तो डॉक्टर की सलाह लें।',
        },
        {
          title: 'DocRxFind · शुभ रात्रि देखभाल',
          body: 'आपके शीघ्र स्वस्थ होने की कामना! आज के चेक-इन पूरे करें।',
        },
      ];
    }
  } else {
    if (topic === 'fever') {
      messages = [
        {
          title: 'DocRxFind · Morning Fever Check-in',
          body: 'Is your fever better this morning? Stay hydrated and rest well today.',
        },
        {
          title: 'DocRxFind · Medicine & Fluids Reminder',
          body: 'Have you taken your fever medicine on time and had enough water? Tap to check.',
        },
        {
          title: 'DocRxFind · Midday Temperature Check',
          body: 'Take a quick temperature reading and keep meals light and nourishing.',
        },
        {
          title: 'DocRxFind · Afternoon Recovery Check',
          body: 'Are your fever and body ache easing up? Browse nearby doctors if symptoms persist.',
        },
        {
          title: 'DocRxFind · Evening Dose Reminder',
          body: 'Remember your evening meal and prescribed medicine. Consult a doctor if fever lasts 3+ days.',
        },
        {
          title: 'DocRxFind · Bedtime Care Check-in',
          body: 'How are you feeling tonight? Get good rest so your body can recover smoothly.',
        },
      ];
    } else {
      messages = [
        {
          title: 'DocRxFind · Morning Health Check-in',
          body: `Following up on "${cleanQuery}" — are you feeling any better today?`,
        },
        {
          title: 'DocRxFind · Timely Care & Hydration',
          body: `Keep up with your prescribed care for "${cleanQuery}" and drink plenty of water.`,
        },
        {
          title: 'DocRxFind · Midday Wellness Check',
          body: 'Take a short break to check how you feel. Need a clinic or pharmacy nearby? Open DocRxFind.',
        },
        {
          title: 'DocRxFind · Afternoon Symptom Check',
          body: `Notice any change with "${cleanQuery}"? Tap to explore verified specialists or medicines.`,
        },
        {
          title: 'DocRxFind · Evening Care Reminder',
          body: 'Do not forget your evening dose or doctor follow-up plan if advised.',
        },
        {
          title: 'DocRxFind · Goodnight Wellness Wish',
          body: 'Wishing you comfort and steady recovery tonight. Review your reminders anytime.',
        },
      ];
    }
  }

  return DAILY_SLOT_SCHEDULE.map((slot, idx) => ({
    id: `care-${idx + 1}`,
    hhmm: slot.hhmm,
    timeLabel: slot.timeLabel,
    title: messages[idx]?.title || 'DocRxFind Care Check-in',
    body: messages[idx]?.body || `Checking in on "${cleanQuery}" — take care!`,
  }));
}

export function loadCareReminderPlan(): SearchCarePlan {
  try {
    const raw = window.localStorage.getItem(CARE_REMINDERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SearchCarePlan;
      if (parsed && Array.isArray(parsed.slots)) {
        return parsed;
      }
    }
  } catch {
    // fallback below
  }
  return {
    id: 'care-default',
    enabled: true,
    promptDismissed: false,
    lastQuery: '',
    detectedLanguage: 'en',
    languageLabel: 'Auto-Detect (Bengali / Banglish / Hindi / English)',
    updatedAt: 0,
    slots: [],
  };
}

export function saveCareReminderPlan(plan: SearchCarePlan): void {
  try {
    window.localStorage.setItem(CARE_REMINDERS_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchAiCareReminderSlots(
  query: string,
  detectedLanguage: string
): Promise<{
  detectedLanguage: string;
  languageLabel: string;
  slots: CareReminderSlot[];
} | null> {
  try {
    const res = await fetch('/api/ai/care-reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, detectedLanguage }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      detectedLanguage?: string;
      languageLabel?: string;
      reminders?: Array<{ title: string; body: string }>;
    };
    if (!Array.isArray(data.reminders) || data.reminders.length === 0) {
      return null;
    }

    const slots: CareReminderSlot[] = DAILY_SLOT_SCHEDULE.map((slot, idx) => {
      const item = data.reminders![idx % data.reminders!.length];
      return {
        id: `care-${idx + 1}`,
        hhmm: slot.hhmm,
        timeLabel: slot.timeLabel,
        title: item.title,
        body: item.body,
      };
    });

    return {
      detectedLanguage: data.detectedLanguage || detectedLanguage,
      languageLabel: data.languageLabel || 'Local Language',
      slots,
    };
  } catch {
    return null;
  }
}

export async function dispatchCareReminderNotification(
  slot: CareReminderSlot
): Promise<boolean> {
  return showCrossPlatformNotification(slot.title, slot.body, `dk-care-${slot.id}`);
}
