import type { DepartmentSlug } from '../data/doctorsKhojData';

/**
 * Maps natural spoken Bengali & transliterated search phrases
 * (e.g., "শিশু বিশেষজ্ঞ", "চোখের ডাক্তার", "হার্টের ডাক্তার") to exact medical departments.
 */
const BENGALI_SPOKEN_KEYWORDS: Record<DepartmentSlug, string[]> = {
  cardiology: ['হৃদরোগ', 'হার্ট', 'হার্টের', 'বুকে ব্যথা', 'ব্লাড প্রেসার', 'প্রেসার', 'heart', 'bp', 'cardio'],
  pediatrics: ['শিশু', 'বাচ্চা', 'বাচ্চার', 'শিশু বিশেষজ্ঞ', 'শিশুরোগ', 'child', 'baby', 'kid', 'pediatric'],
  gynecology: ['স্ত্রী', 'স্ত্রীরোগ', 'প্রসূতি', 'গর্ভাবস্থা', 'মেয়েদের', 'মহিলা', 'pregnancy', 'gyne', 'lady doctor'],
  general_physician: ['সাধারণ', 'জ্বর', 'জ্বরের', 'সর্দি', 'কাশি', 'মাথা ব্যথা', 'মেডিসিন', 'fever', 'cold', 'medicine'],
  orthopedics: ['হাড়', 'জয়েন্ট', 'কোমর', 'হাঁটু', 'বাত', 'অর্থো', 'bone', 'joint', 'ortho', 'back pain'],
  dermatology: ['চর্ম', 'চর্মরোগ', 'ত্বক', 'ত্বকের', 'চুল', 'অ্যালার্জি', 'ব্রণ', 'skin', 'hair', 'derma'],
  ent: ['নাক', 'কান', 'গলা', 'সাইনাস', 'নাক কান গলা', 'কানের', 'গলার', 'ear', 'nose', 'throat', 'ent'],
  neurology: ['স্নায়ু', 'মস্তিষ্ক', 'মাইগ্রেন', 'স্ট্রোক', 'নার্ভ', 'নিউরো', 'brain', 'nerve', 'migraine', 'neuro'],
  gastroenterology: ['পেট', 'পেটের', 'লিভার', 'গ্যাস', 'অম্বল', 'জন্ডিস', 'গ্যাস্ট্রো', 'stomach', 'liver', 'gas', 'gastro'],
  ophthalmology: ['চোখ', 'চোখের', 'চক্ষু', 'চোখের ডাক্তার', 'ছানি', 'চশমা', 'eye', 'cataract', 'vision'],
  dental: ['দাঁত', 'দাঁতের', 'দন্ত', 'দাঁত ব্যথা', 'দাঁতের ডাক্তার', 'tooth', 'teeth', 'dental', 'dentist'],
  psychiatry: ['মানসিক', 'মন', 'দুশ্চিন্তা', 'অবসাদ', 'ঘুম', 'ডিপ্রেশন', 'mental', 'anxiety', 'sleep', 'psych'],
  diabetology: ['ডায়াবেটিস', 'সুগার', 'থাইরয়েড', 'হরমোন', 'মধুমেহ', 'sugar', 'diabetes', 'thyroid'],
  urology: ['কিডনি', 'মূত্র', 'প্রস্রাব', 'পাথর', 'ডায়ালাইসিস', 'kidney', 'stone', 'urine', 'urology'],
  pulmonology: ['শ্বাসকষ্ট', 'হাঁপানি', 'বক্ষ', 'ফুসফুস', 'অ্যাজমা', 'asthma', 'lung', 'breathing', 'chest'],
  oncology: ['ক্যান্সার', 'টিউমার', 'কেমো', 'cancer', 'tumor', 'oncology'],
};

export function matchDepartmentsByQuery(rawQuery: string): DepartmentSlug[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];

  const matched = new Set<DepartmentSlug>();
  for (const [deptId, keywords] of Object.entries(BENGALI_SPOKEN_KEYWORDS) as Array<
    [DepartmentSlug, string[]]
  >) {
    if (keywords.some((kw) => q.includes(kw) || kw.includes(q))) {
      matched.add(deptId);
    }
  }
  return Array.from(matched);
}
