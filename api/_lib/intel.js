/**
 * Tier 1 — Instant 0-cost intelligence (no search/AI credits).
 */
import dns from 'node:dns/promises';
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { md5, idHash } from './hash.js';
import { withTimeout } from './http.js';
import { queryEq } from './store.js';
import { DISPOSABLE_DOMAINS } from './disposableDomains.js';

const BD_OPERATORS = {
  '017': 'Grameenphone',
  '013': 'Grameenphone',
  '018': 'Robi',
  '016': 'Airtel (Robi)',
  '019': 'Banglalink',
  '014': 'Banglalink',
  '015': 'Teletalk',
};

const LINE_TYPES = {
  MOBILE: 'Mobile',
  FIXED_LINE: 'Fixed line',
  FIXED_LINE_OR_MOBILE: 'Fixed line or mobile',
  VOIP: 'VoIP',
  TOLL_FREE: 'Toll-free',
  PREMIUM_RATE: 'Premium rate',
  SHARED_COST: 'Shared cost',
  PERSONAL_NUMBER: 'Personal number',
  PAGER: 'Pager',
  UAN: 'UAN',
  VOICEMAIL: 'Voicemail',
};

export function phoneIntel(raw) {
  const pn = parsePhoneNumberFromString(String(raw || ''), 'BD');
  if (!pn) {
    return { input: raw, valid: false, e164: null, country: null, carrier: null, lineType: null, note: 'Could not parse this number.' };
  }
  const valid = pn.isValid();
  const country = pn.country || null;
  let carrier = null;
  let note = null;
  if (country === 'BD') {
    const national = `0${pn.nationalNumber}`;
    carrier = BD_OPERATORS[national.slice(0, 3)] || null;
    if (carrier) note = 'Original operator by prefix. The number may have been ported (MNP) to another operator.';
  }
  const type = pn.getType();
  return {
    input: raw,
    valid,
    e164: pn.number,
    formatted: pn.formatInternational(),
    country,
    carrier,
    lineType: type ? LINE_TYPES[type] || type : null,
    note,
  };
}

/** Canonical phone value for hashing (E.164 when parseable). */
export const phoneKey = (raw) => phoneIntel(raw).e164 || String(raw || '').trim();

/** Generates public web search variants for a phone number (e.g. BD local, dashed, E.164). */
export function phoneSearchVariants(raw) {
  const info = phoneIntel(raw);
  const out = new Set();
  const cleaned = String(raw || '').trim();
  if (info.e164) out.add(info.e164);
  if (info.country === 'BD' && info.e164) {
    const local = '0' + info.e164.replace(/^\+880/, '');
    if (/^01\d{9}$/.test(local)) {
      out.add(local);
      out.add(`${local.slice(0, 5)}-${local.slice(5)}`);
    }
  } else if (info.formatted) {
    out.add(info.formatted);
  }
  if (!out.size && cleaned) out.add(cleaned);
  return [...out].slice(0, 3);
}


async function gravatar(email) {
  const hash = md5(email.trim().toLowerCase());
  const url = `https://www.gravatar.com/avatar/${hash}?s=200&d=404`;
  try {
    const r = await fetch(url, { method: 'HEAD', signal: withTimeout(3500) });
    return r.ok ? `https://www.gravatar.com/avatar/${hash}?s=200` : null;
  } catch {
    return null;
  }
}

async function githubByEmail(email) {
  try {
    const r = await fetch(`https://api.github.com/search/users?q=${encodeURIComponent(email)}+in:email`, {
      headers: { 'User-Agent': 'sondhan-app', Accept: 'application/vnd.github+json' },
      signal: withTimeout(4000),
    });
    if (!r.ok) return null;
    const data = await r.json();
    const u = data.items?.[0];
    return u ? { platform: 'GitHub', handle: u.login, url: u.html_url, avatarUrl: u.avatar_url } : null;
  } catch {
    return null;
  }
}

export async function emailIntel(raw) {
  const email = String(raw || '').trim().toLowerCase();
  const domain = email.split('@')[1] || '';
  const isDisposable = DISPOSABLE_DOMAINS.has(domain);
  let mxValid = null;
  try {
    const mx = await Promise.race([
      dns.resolveMx(domain),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000)),
    ]);
    mxValid = Array.isArray(mx) && mx.length > 0;
  } catch (e) {
    // Only "domain/record does not exist" means invalid; resolver errors mean "unknown".
    mxValid = ['ENOTFOUND', 'ENODATA', 'NXDOMAIN'].includes(e.code) ? false : null;
  }
  const [avatarUrl, github] = await Promise.all([gravatar(email), githubByEmail(email)]);
  return {
    input: email,
    domain,
    mxValid,
    isDisposable,
    avatarUrl,
    profiles: github ? [github] : [],
  };
}

export async function usernameIntel(raw) {
  const handle = String(raw || '').trim().replace(/^@/, '');
  const ua = { 'User-Agent': 'sondhan-app/1.0 (public profile lookup)' };
  const tasks = [
    fetch(`https://api.github.com/users/${encodeURIComponent(handle)}`, { headers: { ...ua, Accept: 'application/vnd.github+json' }, signal: withTimeout(4000) })
      .then(async (r) => {
        if (!r.ok) return null;
        const u = await r.json();
        return {
          platform: 'GitHub',
          handle: u.login,
          url: u.html_url,
          avatarUrl: u.avatar_url,
          name: u.name || null,
          bio: u.bio || null,
          location: u.location || null,
          detail: `${u.public_repos ?? 0} public repos · ${u.followers ?? 0} followers`,
        };
      })
      .catch(() => null),
    fetch(`https://www.reddit.com/user/${encodeURIComponent(handle)}/about.json`, { headers: ua, signal: withTimeout(4000) })
      .then(async (r) => {
        if (!r.ok) return null;
        const j = await r.json();
        const d = j?.data;
        if (!d || d.is_suspended) return null;
        return {
          platform: 'Reddit',
          handle: d.name,
          url: `https://www.reddit.com/user/${d.name}`,
          avatarUrl: d.icon_img ? String(d.icon_img).split('?')[0] : null,
          detail: `${d.total_karma ?? 0} karma · since ${new Date((d.created_utc || 0) * 1000).getFullYear()}`,
        };
      })
      .catch(() => null),
    fetch(`https://dev.to/api/users/by_username?url=${encodeURIComponent(handle)}`, { headers: ua, signal: withTimeout(4000) })
      .then(async (r) => {
        if (!r.ok) return null;
        const u = await r.json();
        return {
          platform: 'DEV',
          handle: u.username,
          url: `https://dev.to/${u.username}`,
          avatarUrl: u.profile_image || null,
          name: u.name || null,
          bio: u.summary || null,
          location: u.location || null,
        };
      })
      .catch(() => null),
  ];
  const profiles = (await Promise.all(tasks)).filter(Boolean);
  return { input: handle, profiles };
}

/** Aggregates community tags (server-written) for an identifier. */
export async function communityTagsFor(type, value) {
  if (!value) return [];
  const targetHash = idHash(type, value);
  const docs = await queryEq('community_tags', 'targetHash', targetHash);
  const agg = new Map();
  for (const d of docs) {
    const k = `${d.type}|${d.label}`;
    agg.set(k, { label: d.label, type: d.type, count: (agg.get(k)?.count || 0) + 1 });
  }
  return [...agg.values()].sort((a, b) => b.count - a.count);
}

/** Preliminary BD Scam & Trust Meter from Tier 1 signals. */
export function computeTrust({ email, phone, profiles = [], tags = [] }) {
  let score = 60;
  const flags = [];
  if (email) {
    if (email.isDisposable) {
      score -= 30;
      flags.push('Disposable / temporary email domain');
    }
    if (email.mxValid === false) {
      score -= 20;
      flags.push('Email domain cannot receive mail (no MX records)');
    }
    if (email.avatarUrl) score += 5;
  }
  if (phone && phone.valid === false) {
    score -= 10;
    flags.push('Phone number format is invalid');
  }
  if (profiles.length) score += Math.min(15, profiles.length * 7);
  for (const t of tags) {
    if (t.type === 'scam') score -= Math.min(45, 20 * t.count);
    if (t.type === 'spam') score -= Math.min(25, 8 * t.count);
    if (t.type === 'verified') score += Math.min(20, 8 * t.count);
    if (t.type === 'business') score += Math.min(8, 3 * t.count);
  }
  const scamCount = tags.filter((t) => t.type === 'scam').reduce((a, t) => a + t.count, 0);
  const spamCount = tags.filter((t) => t.type === 'spam').reduce((a, t) => a + t.count, 0);
  if (scamCount) flags.push(`Reported as scam by ${scamCount} community member${scamCount > 1 ? 's' : ''}`);
  if (spamCount) flags.push(`Reported as spam by ${spamCount} community member${spamCount > 1 ? 's' : ''}`);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const status = score >= 75 ? 'TRUSTED' : score >= 50 ? 'NEUTRAL' : score >= 30 ? 'CAUTION' : 'HIGH_RISK';
  return { status, score, flags };
}

/** Runs all applicable Tier 1 checks for a set of identifiers. */
export async function runTier1({ phone, email, username }) {
  const [p, e, u] = await Promise.all([
    phone ? phoneIntel(phone) : null,
    email ? emailIntel(email) : null,
    username ? usernameIntel(username) : null,
  ]);
  const tagSets = await Promise.all([
    p ? communityTagsFor('phone', p.e164 || phone) : [],
    e ? communityTagsFor('email', e.input) : [],
    u ? communityTagsFor('username', u.input) : [],
  ]);
  const tags = tagSets.flat();
  const profiles = [...(e?.profiles || []), ...(u?.profiles || [])];
  const trust = computeTrust({ email: e, phone: p, profiles, tags });
  if (!p && !e && !u) return null;
  return { phone: p, email: e, username: u, profiles, communityTags: tags, trust };
}
