/**
 * সন্ধান (Sondhan) — CV Dossier schema.
 * Shared by the frontend (rendering) and the backend (/api/search.js validation).
 * Plain JS (no TypeScript) so it runs unchanged in Vite and in Vercel functions.
 */

export const FOOTPRINT_LEVELS = ['HIGH', 'MODERATE', 'MINIMAL_OR_PRIVATE'];
export const TRUST_STATUSES = ['TRUSTED', 'NEUTRAL', 'CAUTION', 'HIGH_RISK'];
export const TAG_TYPES = ['spam', 'scam', 'business', 'verified', 'neutral'];

/** Human-readable description of the JSON contract (also sent to Gemini). */
export const DOSSIER_JSON_SCHEMA_TEXT = `{
  "querySummary": "string",
  "matchedClues": ["string"],
  "footprintLevel": "HIGH | MODERATE | MINIMAL_OR_PRIVATE",
  "confidenceScore": 0-100,
  "trustMeter": { "status": "TRUSTED | NEUTRAL | CAUTION | HIGH_RISK", "score": 0-100, "flags": ["string"] },
  "profile": { "fullName": "string | null", "headline": "string | null", "location": "string | null", "avatarUrl": "string | null", "summary": "string (2-3 sentence objective public footprint summary)" },
  "contactIntel": { "carrier": "string | null", "lineType": "string | null", "emailValid": "boolean | null", "isDisposableEmail": "boolean | null", "communityTags": [{ "label": "string", "type": "spam | scam | business | verified | neutral", "count": 1 }] },
  "education": [{ "institution": "string", "degree": "string | null", "period": "string | null", "sourceUrl": "string" }],
  "experience": [{ "role": "string", "organization": "string", "period": "string | null", "sourceUrl": "string" }],
  "achievements": [{ "title": "string", "context": "string | null", "sourceUrl": "string" }],
  "pointsOfInterest": [{ "topic": "string", "evidence": "string", "sourceUrl": "string" }],
  "publicEventsAndAppearances": [{ "eventOrPlace": "string", "context": "string", "date": "string | null", "sourceUrl": "string" }],
  "icebreakers": [{ "angle": "string", "message": "string" }],
  "socialProfiles": [{ "platform": "string", "url": "string", "handle": "string | null" }],
  "privacyAudit": { "exposureScore": 0-100, "exposedItems": ["string"], "hardeningTips": ["string"] },
  "sources": [{ "title": "string", "url": "string" }]
}`;

export function createEmptyDossier() {
  return {
    querySummary: '',
    matchedClues: [],
    footprintLevel: 'MINIMAL_OR_PRIVATE',
    confidenceScore: 0,
    trustMeter: { status: 'NEUTRAL', score: 50, flags: [] },
    profile: { fullName: null, headline: null, location: null, avatarUrl: null, summary: '' },
    contactIntel: {
      carrier: null,
      lineType: null,
      emailValid: null,
      isDisposableEmail: null,
      communityTags: [],
    },
    education: [],
    experience: [],
    achievements: [],
    pointsOfInterest: [],
    publicEventsAndAppearances: [],
    icebreakers: [],
    socialProfiles: [],
    privacyAudit: { exposureScore: 0, exposedItems: [], hardeningTips: [] },
    sources: [],
  };
}

// ───────────────────────── helpers ─────────────────────────

const str = (v, max = 600) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const reqStr = (v, max = 600) => str(v, max) || '';
const bool = (v) => (typeof v === 'boolean' ? v : null);
const clamp = (n, lo = 0, hi = 100) => {
  const x = Number(n);
  return Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : lo;
};
const arr = (v, max = 20) => (Array.isArray(v) ? v.slice(0, max) : []);
const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);

export function isHttpUrl(u) {
  if (typeof u !== 'string') return false;
  try {
    const p = new URL(u);
    return p.protocol === 'http:' || p.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Canonical URL key used for de-duplication / grounding checks. */
export function normalizeUrl(u) {
  if (!isHttpUrl(u)) return '';
  const p = new URL(u);
  const host = p.hostname.replace(/^www\./, '').replace(/^m\./, '').toLowerCase();
  const pathName = p.pathname.replace(/\/+$/, '');
  return `${host}${pathName}`.toLowerCase();
}

/**
 * Validates & normalizes any (possibly AI-generated) object into the exact
 * dossier shape. If `allowedUrls` (Set of normalized URLs) is given, every
 * item with a sourceUrl that was NOT among the retrieved sources is dropped —
 * a hard grounding guard against hallucinated citations.
 */
export function normalizeDossier(raw, { allowedUrls } = {}) {
  const d = createEmptyDossier();
  if (!raw || typeof raw !== 'object') return d;

  const grounded = (url) => {
    if (!isHttpUrl(url)) return false;
    if (!allowedUrls) return true;
    return allowedUrls.has(normalizeUrl(url));
  };

  d.querySummary = reqStr(raw.querySummary, 400);
  d.matchedClues = arr(raw.matchedClues, 12).map((x) => str(x, 80)).filter(Boolean);
  d.footprintLevel = oneOf(raw.footprintLevel, FOOTPRINT_LEVELS, 'MINIMAL_OR_PRIVATE');
  d.confidenceScore = clamp(raw.confidenceScore);

  const tm = raw.trustMeter || {};
  d.trustMeter = {
    status: oneOf(tm.status, TRUST_STATUSES, 'NEUTRAL'),
    score: clamp(tm.score ?? 50),
    flags: arr(tm.flags, 10).map((x) => str(x, 160)).filter(Boolean),
  };

  const p = raw.profile || {};
  d.profile = {
    fullName: str(p.fullName, 120),
    headline: str(p.headline, 200),
    location: str(p.location, 120),
    avatarUrl: isHttpUrl(p.avatarUrl) ? p.avatarUrl : null,
    summary: reqStr(p.summary, 900),
  };

  const c = raw.contactIntel || {};
  d.contactIntel = {
    carrier: str(c.carrier, 80),
    lineType: str(c.lineType, 60),
    emailValid: bool(c.emailValid),
    isDisposableEmail: bool(c.isDisposableEmail),
    communityTags: arr(c.communityTags, 12)
      .map((t) => ({
        label: str(t?.label, 60),
        type: oneOf(t?.type, TAG_TYPES, 'neutral'),
        count: clamp(t?.count ?? 1, 1, 100000),
      }))
      .filter((t) => t.label),
  };

  d.education = arr(raw.education)
    .map((e) => ({
      institution: str(e?.institution, 160),
      degree: str(e?.degree, 160),
      period: str(e?.period, 60),
      sourceUrl: e?.sourceUrl,
    }))
    .filter((e) => e.institution && grounded(e.sourceUrl));

  d.experience = arr(raw.experience)
    .map((e) => ({
      role: str(e?.role, 160),
      organization: str(e?.organization, 160),
      period: str(e?.period, 60),
      sourceUrl: e?.sourceUrl,
    }))
    .filter((e) => e.role && e.organization && grounded(e.sourceUrl));

  d.achievements = arr(raw.achievements)
    .map((a) => ({ title: str(a?.title, 200), context: str(a?.context, 300), sourceUrl: a?.sourceUrl }))
    .filter((a) => a.title && grounded(a.sourceUrl));

  d.pointsOfInterest = arr(raw.pointsOfInterest)
    .map((a) => ({ topic: str(a?.topic, 60), evidence: reqStr(a?.evidence, 300), sourceUrl: a?.sourceUrl }))
    .filter((a) => a.topic && grounded(a.sourceUrl));

  d.publicEventsAndAppearances = arr(raw.publicEventsAndAppearances)
    .map((a) => ({
      eventOrPlace: str(a?.eventOrPlace, 160),
      context: reqStr(a?.context, 300),
      date: str(a?.date, 60),
      sourceUrl: a?.sourceUrl,
    }))
    .filter((a) => a.eventOrPlace && grounded(a.sourceUrl));

  d.icebreakers = arr(raw.icebreakers, 3)
    .map((i) => ({ angle: str(i?.angle, 80), message: str(i?.message, 500) }))
    .filter((i) => i.angle && i.message);

  const seenSocial = new Set();
  d.socialProfiles = arr(raw.socialProfiles)
    .map((s) => ({ platform: str(s?.platform, 40) || 'Web', url: s?.url, handle: str(s?.handle, 80) }))
    .filter((s) => {
      if (!grounded(s.url)) return false;
      const k = normalizeUrl(s.url);
      if (seenSocial.has(k)) return false;
      seenSocial.add(k);
      return true;
    });

  const pa = raw.privacyAudit || {};
  d.privacyAudit = {
    exposureScore: clamp(pa.exposureScore),
    exposedItems: arr(pa.exposedItems, 15).map((x) => str(x, 200)).filter(Boolean),
    hardeningTips: arr(pa.hardeningTips, 12).map((x) => str(x, 260)).filter(Boolean),
  };

  const seenSrc = new Set();
  d.sources = arr(raw.sources, 30)
    .map((s) => ({ title: str(s?.title, 200) || s?.url, url: s?.url }))
    .filter((s) => {
      if (!grounded(s.url)) return false;
      const k = normalizeUrl(s.url);
      if (seenSrc.has(k)) return false;
      seenSrc.add(k);
      return true;
    });

  // Consistency: no grounded content at all => minimal/private footprint.
  const contentCount =
    d.education.length + d.experience.length + d.achievements.length + d.socialProfiles.length +
    d.publicEventsAndAppearances.length + d.pointsOfInterest.length;
  if (contentCount === 0 && d.sources.length === 0) d.footprintLevel = 'MINIMAL_OR_PRIVATE';

  return d;
}
