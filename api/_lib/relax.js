/**
 * 3-Stage Progressive Query Relaxation + Clue Overlap Scoring.
 */
import { splitInterests } from '../../shared/inputs.js';
import { platformOf, domainOf } from '../../shared/platforms.js';
import { normalizeUrl } from '../../src/types/dossierSchema.js';
import { phoneSearchVariants } from './intel.js';

const GENERIC = new Set([
  'the', 'of', 'and', 'school', 'college', 'university', 'high', 'dept', 'department', 'club',
  'ltd', 'limited', 'inc', 'company', 'bd', 'bangladesh', 'institute', 'academy', 'model',
]);

const q = (s) => `"${String(s).replace(/"/g, '')}"`;

/** Converts sanitized clues into the list of scorable clue chips. */
export function buildClueList(clues) {
  const list = [];
  if (clues.name) list.push({ key: 'name', label: 'Name', value: clues.name });
  if (clues.phone) list.push({ key: 'phone', label: 'Phone', value: clues.phone, variants: phoneSearchVariants(clues.phone) });
  if (clues.emailOrHandle) list.push({ key: 'emailOrHandle', label: 'Email/Handle', value: clues.emailOrHandle.replace(/^@/, '') });
  if (clues.schoolOrCollege) list.push({ key: 'schoolOrCollege', label: 'School', value: clues.schoolOrCollege });
  if (clues.university) list.push({ key: 'university', label: 'University', value: clues.university.split(',')[0].trim() });
  if (clues.workplaceOrClub) list.push({ key: 'workplaceOrClub', label: 'Workplace', value: clues.workplaceOrClub });
  if (clues.cityOrArea) list.push({ key: 'cityOrArea', label: 'City', value: clues.cityOrArea });
  for (const i of splitInterests(clues.interestsOrKeywords)) list.push({ key: 'interest', label: i, value: i });
  return list;
}

function tokens(s, dropGeneric = true) {
  return String(s)
    .toLowerCase()
    .split(/[^\p{L}\p{N}@._-]+/u)
    .filter((t) => t.length >= 2 && (!dropGeneric || !GENERIC.has(t)));
}

export function clueMatches(clue, haystack) {
  const h = haystack.toLowerCase();
  const phrase = clue.value.toLowerCase();
  if (h.includes(phrase)) return true;
  if (clue.key === 'phone') {
    const variants = clue.variants || [clue.value];
    if (variants.some((v) => h.includes(v.toLowerCase()))) return true;
    const hDigits = h.replace(/\D/g, '');
    return variants.some((v) => {
      const d = v.replace(/\D/g, '');
      return d.length >= 9 && hDigits.includes(d.slice(-10));
    });
  }
  if (clue.key === 'emailOrHandle') return false;
  const t = tokens(clue.value, clue.key !== 'name');
  if (!t.length) return false;
  const hit = t.filter((x) => h.includes(x)).length;
  if (clue.key === 'name') return hit === t.length || (t.length >= 3 && hit >= t.length - 1);
  return hit >= Math.ceil(t.length * 0.6);
}

function formatClueQuery(c) {
  if (c.key === 'phone' && Array.isArray(c.variants) && c.variants.length > 1) {
    return `(${c.variants.map((v) => q(v)).join(' OR ')})`;
  }
  return q(c.value);
}

export function buildStrictQuery(clueList) {
  return clueList.slice(0, 6).map(formatClueQuery).join(' ');
}

export function buildRelaxedQueries(clueList) {
  const phone = clueList.find((c) => c.key === 'phone');
  const name = clueList.find((c) => c.key === 'name') || clueList.find((c) => c.key === 'emailOrHandle');
  if (!name && phone) {
    const pq = formatClueQuery(phone);
    return [
      `${pq} (site:facebook.com OR site:linkedin.com OR site:github.com OR site:bikroy.com)`,
      `${pq} ("contact" OR "phone" OR "call" OR "whatsapp" OR "bd")`,
    ];
  }
  if (!name) return clueList.slice(0, 3).map(formatClueQuery);
  const order = ['phone', 'schoolOrCollege', 'university', 'workplaceOrClub', 'interest', 'cityOrArea'];
  const others = order.flatMap((k) => clueList.filter((c) => c.key === k && c !== name));
  const pairs = others.slice(0, 2).map((c) => `${formatClueQuery(name)} ${formatClueQuery(c)}`);
  const social = `${formatClueQuery(name)} (site:linkedin.com/in OR site:github.com OR site:behance.net OR site:medium.com)`;
  return [...pairs, social].slice(0, 3);
}

function displayNameFromTitle(title) {
  const first = String(title).split(/\s[-|–—·:]\s|\s\|\s/)[0].trim();
  return (first || title).slice(0, 90);
}

/**
 * Runs the cascade.
 * @param {Array} clueList
 * @param {(queries:string[]) => Promise<Array<Array>>} searchMany
 */
export async function progressiveSearch(clueList, searchMany) {
  const strictQuery = buildStrictQuery(clueList);
  const [stage1] = await searchMany([strictQuery]);
  const tagged = (stage1 || []).map((r) => ({ ...r, stage: 1 }));
  let relaxed = false;
  let relaxedQueries = [];

  if (tagged.length < 3 && clueList.length > 1) {
    relaxed = true;
    relaxedQueries = buildRelaxedQueries(clueList);
    const stage2 = await searchMany(relaxedQueries);
    stage2.forEach((list) => list.forEach((r) => tagged.push({ ...r, stage: 2 })));
  } else if (tagged.length < 3 && clueList.length === 1) {
    // single clue (e.g. name only) — add the social-focused query as a light relaxation
    relaxed = true;
    relaxedQueries = buildRelaxedQueries(clueList).slice(-1);
    const stage2 = await searchMany(relaxedQueries);
    stage2.forEach((list) => list.forEach((r) => tagged.push({ ...r, stage: 2 })));
  }

  // Stage 3: dedupe + clue overlap scoring
  const byUrl = new Map();
  for (const r of tagged) {
    const k = normalizeUrl(r.link);
    if (!k) continue;
    const prev = byUrl.get(k);
    if (!prev || r.stage < prev.stage || (r.stage === prev.stage && r.position < prev.position)) byUrl.set(k, r);
  }

  const scored = [...byUrl.values()].map((r) => {
    const hay = `${r.title} ${r.snippet} ${decodeURIComponent(r.link)}`;
    const matched = clueList.map((c) => ({ key: c.key, label: c.label, matched: clueMatches(c, hay) }));
    const matchedCount = matched.filter((m) => m.matched).length;
    return {
      id: normalizeUrl(r.link),
      displayName: displayNameFromTitle(r.title),
      title: r.title,
      snippet: r.snippet,
      url: r.link,
      domain: domainOf(r.link),
      platform: r.platformHint || platformOf(r.link),
      matchedClues: matched,
      matchedCount,
      totalClues: clueList.length,
      overlapScore: clueList.length ? Math.round((matchedCount / clueList.length) * 100) : 0,
      stage: r.stage,
      position: r.position,
    };
  });

  const nameClue = clueList.find((c) => c.key === 'name');
  scored.sort((a, b) => {
    // Results that match the name always rank first when a name was given.
    if (nameClue) {
      const an = a.matchedClues[0]?.matched ? 1 : 0;
      const bn = b.matchedClues[0]?.matched ? 1 : 0;
      if (an !== bn) return bn - an;
    }
    return b.matchedCount - a.matchedCount || a.stage - b.stage || a.position - b.position;
  });

  return {
    candidates: scored.slice(0, 5),
    totalResults: scored.length,
    relaxed,
    queries: { strict: strictQuery, relaxed: relaxedQueries },
    raw: [...byUrl.values()],
  };
}
