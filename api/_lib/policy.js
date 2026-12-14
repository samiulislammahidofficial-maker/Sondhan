import { getDoc, transact } from './store.js';
import { idHash, sha256 } from './hash.js';
import { normalizeUrl } from '../../src/types/dossierSchema.js';
import { todayKey } from './http.js';

// ───────────── Opt-out blocklist ─────────────

export const urlHash = (url) => idHash('url', normalizeUrl(url));

/** Subject key for a dossier: candidate name + canonical URL. */
export function dossierQueryHash({ name, url, mode }) {
  return sha256(`dossier:${mode || 'dossier'}:${String(name || '').trim().toLowerCase()}|${normalizeUrl(url || '')}`);
}

export async function isBlocked(hash) {
  if (!hash) return false;
  const d = await getDoc('optout_blocklist', hash);
  return !!d;
}

export async function anyBlocked(hashes) {
  const list = [...new Set(hashes.filter(Boolean))];
  const flags = await Promise.all(list.map(isBlocked));
  return flags.some(Boolean);
}

/** Removes candidates whose URL has been opted out. */
export async function filterBlockedCandidates(cands) {
  const flags = await Promise.all(cands.map((c) => isBlocked(urlHash(c.url))));
  return cands.filter((_, i) => !flags[i]);
}

// ───────────── Quotas ─────────────

const DAY = 24 * 60 * 60 * 1000;
export const guestLimit = () => Math.max(1, parseInt(process.env.GUEST_SEARCH_LIMIT || '3', 10));
export const deepLimit = () => Math.max(1, parseInt(process.env.DAILY_DEEP_SCAN_LIMIT || '5', 10));

export async function getGuestUsage(ipHash) {
  const d = await getDoc('guest_usage', ipHash);
  const limit = guestLimit();
  if (!d || Date.now() - (d.windowStart || 0) > DAY) return { used: 0, limit, remaining: limit };
  return { used: d.count, limit, remaining: Math.max(0, limit - d.count) };
}

/** Atomically consumes one guest search. Returns {ok, used, remaining, limit}. */
export async function consumeGuest(ipHash) {
  const limit = guestLimit();
  return transact('guest_usage', ipHash, (cur) => {
    const now = Date.now();
    const fresh = !cur || now - (cur.windowStart || 0) > DAY;
    const count = fresh ? 0 : cur.count || 0;
    if (count >= limit) return { next: undefined, result: { ok: false, used: count, remaining: 0, limit } };
    const next = { count: count + 1, windowStart: fresh ? now : cur.windowStart, updatedAt: now };
    return { next, result: { ok: true, used: count + 1, remaining: limit - count - 1, limit } };
  });
}

/** Gives back a guest search (e.g. when the upstream search failed). */
export async function refundGuest(ipHash) {
  return transact('guest_usage', ipHash, (cur) => {
    if (!cur || !cur.count) return { next: undefined, result: null };
    return { next: { ...cur, count: cur.count - 1 }, result: null };
  });
}

export async function getDeepUsage(uid) {
  const d = await getDoc('users', uid);
  const limit = deepLimit();
  const used = d?.deepDate === todayKey() ? d.deepCount || 0 : 0;
  return { used, limit, remaining: Math.max(0, limit - used) };
}

export async function consumeDeep(uid) {
  const limit = deepLimit();
  const today = todayKey();
  return transact('users', uid, (cur) => {
    const used = cur?.deepDate === today ? cur.deepCount || 0 : 0;
    if (used >= limit) return { next: undefined, result: { ok: false, used, remaining: 0, limit } };
    return {
      next: { ...(cur || {}), deepDate: today, deepCount: used + 1, updatedAt: Date.now() },
      result: { ok: true, used: used + 1, remaining: limit - used - 1, limit },
    };
  });
}

export async function refundDeep(uid) {
  const today = todayKey();
  return transact('users', uid, (cur) => {
    if (!cur || cur.deepDate !== today || !cur.deepCount) return { next: undefined, result: null };
    return { next: { ...cur, deepCount: cur.deepCount - 1 }, result: null };
  });
}
