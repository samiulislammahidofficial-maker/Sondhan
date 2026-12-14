/**
 * Shared input helpers (used by both the browser and the /api functions).
 */

export const CLUE_FIELDS = [
  { key: 'name', label: 'Name', en: 'Full Name or Nickname', bn: 'পূর্ণ নাম বা ডাকনাম', placeholder: 'যেমন: Rahim Ahmed' },
  { key: 'phone', label: 'Phone', en: 'Phone Number (optional)', bn: 'ফোন নম্বর', placeholder: '01XXXXXXXXX' },
  { key: 'emailOrHandle', label: 'Email/Handle', en: 'Email or Username', bn: 'ইমেইল বা ইউজারনেম', placeholder: 'name@mail.com বা @handle' },
  { key: 'schoolOrCollege', label: 'School', en: 'School / College', bn: 'স্কুল / কলেজ', placeholder: 'যেমন: Notre Dame College' },
  { key: 'university', label: 'University', en: 'University / Department', bn: 'বিশ্ববিদ্যালয় / বিভাগ', placeholder: 'যেমন: BUET, CSE' },
  { key: 'workplaceOrClub', label: 'Workplace', en: 'Company / Organization / Club', bn: 'প্রতিষ্ঠান / ক্লাব', placeholder: 'যেমন: BRAC, Robotics Club' },
  { key: 'cityOrArea', label: 'City', en: 'City / District / Area', bn: 'শহর / জেলা / এলাকা', placeholder: 'যেমন: Dhaka, Chattogram' },
  { key: 'interestsOrKeywords', label: 'Interests', en: 'Hobbies / Interests / Keywords', bn: 'শখ / আগ্রহ / কীওয়ার্ড', placeholder: 'যেমন: Cricket, Robotics' },
];

export const PURPOSES = [
  { key: 'professional', label: 'Professional / recruiter research', bn: 'পেশাগত গবেষণা' },
  { key: 'verify', label: 'Verify an unknown contact (anti-scam)', bn: 'অচেনা যোগাযোগ যাচাই' },
  { key: 'self', label: 'Audit my own digital footprint', bn: 'নিজের ডিজিটাল ফুটপ্রিন্ট' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s\-().]{7,20}$/;
const HANDLE_RE = /^@?[A-Za-z0-9_.-]{2,39}$/;

/**
 * Detects what kind of identifier a free-text query is.
 * @returns {'phone'|'email'|'username'|'name'|'empty'}
 */
export function detectInputType(raw) {
  const q = String(raw || '').trim();
  if (!q) return 'empty';
  if (EMAIL_RE.test(q)) return 'email';
  const digits = q.replace(/\D/g, '');
  if (PHONE_RE.test(q) && digits.length >= 7 && digits.length <= 15) return 'phone';
  if (q.startsWith('@') && HANDLE_RE.test(q)) return 'username';
  // single token with digits/underscores/dots looks like a handle (e.g. rahim_dev, john.doe92)
  if (!/\s/.test(q) && HANDLE_RE.test(q) && /[\d_.]/.test(q)) return 'username';
  return 'name';
}

export const INPUT_TYPE_LABELS = {
  phone: { en: 'Phone number', bn: 'ফোন নম্বর' },
  email: { en: 'Email', bn: 'ইমেইল' },
  username: { en: 'Username', bn: 'ইউজারনেম' },
  name: { en: 'Name', bn: 'নাম' },
  photo: { en: 'Photo', bn: 'ছবি' },
  empty: { en: '', bn: '' },
};

/** Trims, caps length and drops empty clue values. */
export function sanitizeClues(input = {}) {
  const out = {};
  for (const f of CLUE_FIELDS) {
    const v = input[f.key];
    if (typeof v === 'string' && v.trim()) out[f.key] = v.trim().replace(/\s+/g, ' ').slice(0, 120);
  }
  return out;
}

export function splitInterests(v) {
  return String(v || '')
    .split(/[,;/|]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
}
