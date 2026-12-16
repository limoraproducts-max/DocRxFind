import type { DepartmentId, LocalizedText } from '../types/healthcare';

export interface MedicalDepartmentMeta {
  id: DepartmentId;
  name: LocalizedText;
  conditions: LocalizedText;
  keywords: string[];
}

export const MEDICAL_DEPARTMENTS: MedicalDepartmentMeta[] = [
  {
    id: 'general_medicine',
    name: {
      en: 'General Medicine & Fever',
      bn: 'জেনারেল মেডিসিন ও জ্বর',
      hi: 'जनरल मेडिसिन व बुखार',
    },
    conditions: {
      en: 'Fever, Infection, BP, Weakness',
      bn: 'জ্বর, সংক্রমণ, রক্তচাপ, দুর্বলতা',
      hi: 'बुखार, संक्रमण, बीपी, कमजोरी',
    },
    keywords: ['fever', 'cold', 'cough', 'medicine', 'physician', 'bp', 'general', 'জ্বর', 'বুখার'],
  },
  {
    id: 'cardiology',
    name: {
      en: 'Heart & Cardiology',
      bn: 'হৃদরোগ ও হার্ট',
      hi: 'हृदय रोग (कार्डियोलॉजी)',
    },
    conditions: {
      en: 'Chest Pain, Heart Attack, ECG',
      bn: 'বুকে ব্যথা, হার্ট ব্লক, উচ্চ রক্তচাপ',
      hi: 'सीने में दर्द, हार्ट अटैक, हाई बीपी',
    },
    keywords: ['heart', 'cardiology', 'chest', 'angioplasty', 'bypass', 'ecg', 'হার্ট', 'হৃদরোগ'],
  },
  {
    id: 'oncology',
    name: {
      en: 'Cancer & Oncology',
      bn: 'ক্যান্সার ও অনকোলজি',
      hi: 'कैंसर एवं ऑन्कोलॉजी',
    },
    conditions: {
      en: 'Tumor, Chemo, Radiation, Biopsy',
      bn: 'টিউমার, কেমোথেরাপি, রেডিয়েশন',
      hi: 'ट्यूमर, कीमोथेरेपी, रेडिएशन',
    },
    keywords: ['cancer', 'oncology', 'tumor', 'chemo', 'radiation', 'leukemia', 'ক্যান্সার', 'कैंसर'],
  },
  {
    id: 'dental',
    name: {
      en: 'Dental & Oral Care',
      bn: 'দাঁত ও মুখের রোগ (ডেন্টাল)',
      hi: 'दंत रोग (डेंटल)',
    },
    conditions: {
      en: 'Toothache, Root Canal, Gums',
      bn: 'দাঁতে ব্যথা, রুট ক্যানেল, মাড়ি',
      hi: 'दांत दर्द, रूट कैनाल, मसूड़े',
    },
    keywords: ['dental', 'tooth', 'teeth', 'dentist', 'root canal', 'gum', 'দাঁত', 'ডেন্টাল', 'दांत'],
  },
  {
    id: 'neurology',
    name: {
      en: 'Brain, Nerves & Stroke',
      bn: 'স্নায়ু, ব্রেন ও স্ট্রোক',
      hi: 'मस्तिष्क, नस व स्ट्रोक',
    },
    conditions: {
      en: 'Migraine, Stroke, Seizures, Nerve',
      bn: 'মাইগ্রেন, স্ট্রোক, মাথা ঘোরা, নার্ভ',
      hi: 'माइग्रेन, स्ट्रोक, मिर्गी, नस दर्द',
    },
    keywords: ['brain', 'neurology', 'stroke', 'migraine', 'nerve', 'epilepsy', 'paralysis', 'স্নায়ু', 'মাইগ্রেন'],
  },
  {
    id: 'orthopedics',
    name: {
      en: 'Bones, Joints & Spine',
      bn: 'হাড়, গাঁট ও কোমর ব্যথা',
      hi: 'हड्डी, जोड़ और रीढ़',
    },
    conditions: {
      en: 'Arthritis, Fracture, Knee, Back',
      bn: 'বাত, হাড় ভাঙা, হাঁটু ও কোমর ব্যথা',
      hi: 'गठिया, फ्रैक्चर, घुटना व कमर दर्द',
    },
    keywords: ['bone', 'ortho', 'orthopedics', 'joint', 'knee', 'spine', 'fracture', 'arthritis', 'হাড়', 'হাঁটু'],
  },
  {
    id: 'pediatrics',
    name: {
      en: 'Child & Pediatrics',
      bn: 'শিশুরোগ বিশেষজ্ঞ',
      hi: 'बाल रोग विशेषज्ञ',
    },
    conditions: {
      en: 'Baby Care, Child Fever, Vaccines',
      bn: 'শিশুর জ্বর, টিকা, পুষ্টি ও বিকাশ',
      hi: 'शिशु देखभाल, टीकाकरण, बाल बुखार',
    },
    keywords: ['child', 'baby', 'pediatrics', 'vaccine', 'kid', 'শিশু', 'বাচ্চা', 'बच्चा'],
  },
  {
    id: 'gynecology',
    name: {
      en: "Women's Health & Gynecology",
      bn: 'স্ত্রীরোগ ও প্রসূতি বিভাগ',
      hi: 'स्त्री रोग एवं प्रसूति',
    },
    conditions: {
      en: 'Pregnancy, Maternity, PCOS',
      bn: 'গর্ভাবস্থা, প্রসূতি, পিসিওএস',
      hi: 'गर्भावस्था, प्रसूति, पीसीओएस',
    },
    keywords: ['gynecology', 'women', 'pregnancy', 'maternity', 'pcos', 'period', 'স্ত্রীরোগ', 'প্রসূতি'],
  },
  {
    id: 'ophthalmology',
    name: {
      en: 'Eye Care & Ophthalmology',
      bn: 'চক্ষু ও চোখের রোগ',
      hi: 'नेत्र रोग (आंख)',
    },
    conditions: {
      en: 'Cataract, Retina, Glaucoma, Vision',
      bn: 'ছানি, রেটিনা, ঝাপসা দেখা, চশমা',
      hi: 'मोतियाबिंद, रेटिना, ग्लूकोमा, दृष्टि',
    },
    keywords: ['eye', 'ophthalmology', 'cataract', 'retina', 'glaucoma', 'vision', 'চোখ', 'চক্ষু', 'आंख'],
  },
  {
    id: 'ent',
    name: {
      en: 'ENT (Ear, Nose & Throat)',
      bn: 'নাক, কান ও গলা (ইএনটি)',
      hi: 'कान, नाक और गला (ENT)',
    },
    conditions: {
      en: 'Sinus, Hearing Loss, Tonsils',
      bn: 'সাইনাস, কানে কম শোনা, টনসিল',
      hi: 'साइनस, सुनने में दिक्कत, टॉन्सिल',
    },
    keywords: ['ent', 'ear', 'nose', 'throat', 'sinus', 'tonsil', 'hearing', 'কান', 'নাক', 'গলা'],
  },
  {
    id: 'dermatology',
    name: {
      en: 'Skin, Hair & Allergy',
      bn: 'চর্ম, চুল ও অ্যালার্জি',
      hi: 'त्वचा, बाल और एलर्जी',
    },
    conditions: {
      en: 'Eczema, Rash, Fungal, Hair Fall',
      bn: 'চুলকানি, অ্যালার্জি, ফাঙ্গাল, চুল পড়া',
      hi: 'दाद, खुजली, एलर्जी, बाल झड़ना',
    },
    keywords: ['skin', 'dermatology', 'hair', 'allergy', 'rash', 'eczema', 'acne', 'চর্ম', 'ত্বক', 'त्वचा'],
  },
  {
    id: 'gastroenterology',
    name: {
      en: 'Stomach, Liver & Gastro',
      bn: 'পেট, লিভার ও গ্যাস্ট্রো',
      hi: 'पेट, लिवर और पाचन',
    },
    conditions: {
      en: 'Acidity, Fatty Liver, Ulcer, Jaundice',
      bn: 'অ্যাসিডিটি, লিভার, আলসার, জন্ডিস',
      hi: 'एसिडिटी, फैटी लिवर, अल्सर, पीलिया',
    },
    keywords: ['stomach', 'liver', 'gastro', 'acidity', 'ulcer', 'jaundice', 'hepatitis', 'পেট', 'লিভার'],
  },
  {
    id: 'pulmonology',
    name: {
      en: 'Lungs, Chest & Asthma',
      bn: 'ফুসফুস, শ্বাসকষ্ট ও হাঁপানি',
      hi: 'फेफड़े, दमा और श्वसन',
    },
    conditions: {
      en: 'Asthma, COPD, Chronic Cough, TB',
      bn: 'হাঁপানি, শ্বাসকষ্ট, দীর্ঘ কাশি, টিবি',
      hi: 'दमा, सांस फूलना, पुरानी खांसी, टीबी',
    },
    keywords: ['lung', 'chest', 'asthma', 'copd', 'tb', 'breathing', 'pulmonology', 'ফুসফুস', 'হাঁপানি'],
  },
  {
    id: 'nephrology',
    name: {
      en: 'Kidney & Nephrology',
      bn: 'কিডনি ও নেফ্রোলজি',
      hi: 'किडनी रोग (नेफ्रोलॉजी)',
    },
    conditions: {
      en: 'Creatinine, Dialysis, Kidney Failure',
      bn: 'ক্রিয়েটিনিন, ডায়ালিসিস, কিডনি রোগ',
      hi: 'क्रिएटिनिन, डायलिसिस, किडनी रोग',
    },
    keywords: ['kidney', 'nephrology', 'dialysis', 'creatinine', 'renal', 'কিডনি', 'किडनी'],
  },
  {
    id: 'endocrinology',
    name: {
      en: 'Diabetes & Thyroid',
      bn: 'ডায়াবেটিস ও থাইরয়েড',
      hi: 'मधुमेह एवं थायराइड',
    },
    conditions: {
      en: 'Blood Sugar, Thyroid, Hormones',
      bn: 'সুগার, থাইরয়েড, হরমোন চিকিৎসা',
      hi: 'शुगर, थायराइड, हार्मोन असंतुलन',
    },
    keywords: ['diabetes', 'sugar', 'thyroid', 'hormone', 'endocrinology', 'insulin', 'ডায়াবেটিস', 'থাইরয়েড'],
  },
  {
    id: 'psychiatry',
    name: {
      en: 'Mental Health & Psychiatry',
      bn: 'মানসিক স্বাস্থ্য ও ঘুম',
      hi: 'मानसिक स्वास्थ्य और नींद',
    },
    conditions: {
      en: 'Anxiety, Depression, Insomnia',
      bn: 'উদ্বেগ, অবসাদ, ঘুম না আসা',
      hi: 'तनाव, अवसाद, अनिद्रा, चिंता',
    },
    keywords: ['mental', 'psychiatry', 'depression', 'anxiety', 'sleep', 'stress', 'মানসিক', 'অবসাদ'],
  },
  {
    id: 'urology',
    name: {
      en: 'Urology & Prostate',
      bn: 'ইউরোলজি ও প্রস্টেট',
      hi: 'यूरोलॉजी और प्रोस्टेट',
    },
    conditions: {
      en: 'Kidney Stone, Prostate, UTI',
      bn: 'কিডনি স্টোন, প্রস্টেট, প্রস্রাবের সমস্যা',
      hi: 'पथरी, प्रोस्टेट, मूत्र संक्रमण',
    },
    keywords: ['urology', 'prostate', 'stone', 'urine', 'uti', 'bladder', 'প্রস্টেট', 'পাথর'],
  },
  {
    id: 'general_surgery',
    name: {
      en: 'General & Laparoscopic Surgery',
      bn: 'জেনারেল ও ল্যাপারোস্কোপিক সার্জারি',
      hi: 'जनरल एवं लैप्रोस्कोपिक सर्जरी',
    },
    conditions: {
      en: 'Gallbladder, Hernia, Appendix, Piles',
      bn: 'গলব্লাডার, হার্নিয়া, অ্যাপেন্ডিক্স, পাইলস',
      hi: 'गॉलब्लैडर, हर्निया, अपेंडिक्स, बवासीर',
    },
    keywords: ['surgery', 'hernia', 'gallbladder', 'appendix', 'piles', 'laparoscopic', 'সার্জারি', 'অপারেশন'],
  },
];
