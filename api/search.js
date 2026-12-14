/**
 * POST /api/search — Tier 2 Deep Public Web AI Dossier (logged-in users only).
 */
import { allowMethods, body, serviceStatus } from './_lib/http.js';
import { idHash } from './_lib/hash.js';
import { getUser } from './_lib/auth.js';
import { runTier1, computeTrust, phoneKey, phoneSearchVariants } from './_lib/intel.js';
import { serperMulti } from './_lib/serper.js';
import { mockDossier } from './_lib/mock.js';
import { synthesizeDossier, heuristicDossier } from './_lib/gemini.js';
import { getDoc, setDoc } from './_lib/store.js';
import {
  anyBlocked,
  isBlocked,
  urlHash,
  dossierQueryHash,
  consumeDeep,
  refundDeep,
  getDeepUsage,
} from './_lib/policy.js';
import { normalizeDossier, normalizeUrl, isHttpUrl } from '../src/types/dossierSchema.js';
import { detectInputType, sanitizeClues, PURPOSES } from '../shared/inputs.js';

const CACHE_MS = 7 * 24 * 60 * 60 * 1000;
const PURPOSE_KEYS = new Set(PURPOSES.map((p) => p.key));
const q = (s) => `"${String(s).replace(/"/g, '')}"`;

async function stripBlocked(dossier) {
  const keep = async (list, key) => {
    const flags = await Promise.all(list.map((x) => isBlocked(urlHash(x[key]))));
    return list.filter((_, i) => !flags[i]);
  };
  dossier.socialProfiles = await keep(dossier.socialProfiles, 'url');
  dossier.sources = await keep(dossier.sources, 'url');
  return dossier;
}

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in to unlock full AI CV dossiers.', code: 'AUTH_REQUIRED' });

  const b = body(req);
  if (!PURPOSE_KEYS.has(b.purpose)) return res.status(400).json({ error: 'Purpose required.', code: 'PURPOSE_REQUIRED' });
  const mode = b.mode === 'self' ? 'self' : 'dossier';
  const clues = sanitizeClues(b.clues || {});
  const c = b.candidate || {};
  const candidate = {
    displayName: String(c.displayName || clues.name || '').trim().slice(0, 120),
    title: String(c.title || '').slice(0, 300),
    snippet: String(c.snippet || '').slice(0, 600),
    url: isHttpUrl(c.url) ? c.url : null,
    platform: String(c.platform || '').slice(0, 40),
  };
  if (!candidate.displayName && !candidate.url) return res.status(400).json({ error: 'Pick a candidate first.', code: 'NO_CANDIDATE' });

  const handleType = clues.emailOrHandle ? (detectInputType(clues.emailOrHandle) === 'email' ? 'email' : 'username') : null;
  const ids = {
    phone: clues.phone || null,
    email: handleType === 'email' ? clues.emailOrHandle.toLowerCase() : null,
    username: handleType === 'username' ? clues.emailOrHandle.replace(/^@/, '') : null,
  };

  const queryHash = dossierQueryHash({ name: candidate.displayName, url: candidate.url, mode });
  const removed = await anyBlocked([
    queryHash,
    dossierQueryHash({ name: candidate.displayName, url: candidate.url, mode: mode === 'self' ? 'dossier' : 'self' }),
    candidate.url && urlHash(candidate.url),
    ids.phone && idHash('phone', phoneKey(ids.phone)),
    ids.email && idHash('email', ids.email),
    ids.username && idHash('username', ids.username),
  ]);
  if (removed) return res.status(200).json({ removed: true, queryHash });

  // 7-day cache (does not count against the daily limit)
  const cached = await getDoc('dossier_cache', queryHash);
  if (cached?.dossier && Date.now() - (cached.createdAt || 0) < CACHE_MS) {
    const dossier = await stripBlocked(normalizeDossier(cached.dossier));
    return res.status(200).json({ dossier, queryHash, cached: true, cachedAt: cached.createdAt, demo: cached.demo || null, usage: await getDeepUsage(user.uid) });
  }

  const usage = await consumeDeep(user.uid);
  if (!usage.ok) {
    return res.status(429).json({ error: `Daily limit reached (${usage.limit} deep AI scans per day). Try again tomorrow.`, code: 'DAILY_LIMIT', usage });
  }

  const services = serviceStatus();
  try {
    const tier1 = await runTier1(ids);
    let raw;
    let allowedUrls;
    const demo = { search: !services.serper, ai: !services.gemini };

    if (!services.serper) {
      raw = mockDossier({ candidate, clues, mode });
      allowedUrls = new Set((raw.sources || []).map((s) => normalizeUrl(s.url)));
      demo.ai = true;
    } else {
      const name = candidate.displayName.replace(/\s*[-|·].*$/, '').trim() || clues.name;
      const context = clues.workplaceOrClub || clues.university || clues.schoolOrCollege || clues.cityOrArea || '';
      const phoneVariants = ids.phone ? phoneSearchVariants(ids.phone) : [];
      const queries = [
        `${q(name)}${context ? ` ${q(context)}` : ''}`,
        `${q(name)} (site:linkedin.com/in OR site:github.com OR site:medium.com OR site:behance.net OR site:researchgate.net)`,
        phoneVariants.length
          ? `(${phoneVariants.map(q).join(' OR ')})`
          : `${q(name)} (conference OR speaker OR competition OR award OR winner OR article OR olympiad)`,
      ];
      const lists = await serperMulti(queries);
      const seen = new Set();
      const results = [];
      const push = (r) => {
        const k = normalizeUrl(r.link);
        if (!k || seen.has(k)) return;
        seen.add(k);
        results.push(r);
      };
      if (candidate.url) push({ title: candidate.title || candidate.displayName, link: candidate.url, snippet: candidate.snippet });
      lists.flat().forEach(push);
      const blockedFlags = await Promise.all(results.map((r) => isBlocked(urlHash(r.link))));
      const clean = results.filter((_, i) => !blockedFlags[i]).slice(0, 25);
      allowedUrls = new Set(clean.map((r) => normalizeUrl(r.link)));

      if (services.gemini) {
        raw = await synthesizeDossier({
          subject: candidate,
          clues,
          tier1: tier1 && {
            phone: tier1.phone && { country: tier1.phone.country, carrier: tier1.phone.carrier, lineType: tier1.phone.lineType, valid: tier1.phone.valid },
            email: tier1.email && { domain: tier1.email.domain, mxValid: tier1.email.mxValid, isDisposable: tier1.email.isDisposable },
            publicProfiles: tier1.profiles,
          },
          results: clean,
          mode,
        });
      } else {
        raw = heuristicDossier({ subject: candidate, results: clean });
      }
    }

    const dossier = normalizeDossier(raw, { allowedUrls });

    // Tier 1 data is authoritative; the AI never sets contact intel or the trust meter.
    const tags = tier1?.communityTags || [];
    dossier.contactIntel = {
      carrier: tier1?.phone?.carrier || null,
      lineType: tier1?.phone?.lineType || null,
      emailValid: tier1?.email ? tier1.email.mxValid : null,
      isDisposableEmail: tier1?.email ? tier1.email.isDisposable : null,
      communityTags: tags,
    };
    dossier.trustMeter = computeTrust({
      email: tier1?.email,
      phone: tier1?.phone,
      profiles: [...(tier1?.profiles || []), ...dossier.socialProfiles],
      tags,
    });
    if (!dossier.profile.avatarUrl) dossier.profile.avatarUrl = tier1?.email?.avatarUrl || tier1?.profiles?.find((p) => p.avatarUrl)?.avatarUrl || null;
    if (!dossier.profile.fullName) dossier.profile.fullName = candidate.displayName || null;

    await setDoc('dossier_cache', queryHash, { dossier, createdAt: Date.now(), demo, mode }, { merge: false });
    return res.status(200).json({ dossier, queryHash, cached: false, demo, usage });
  } catch (err) {
    console.error('search error', err);
    await refundDeep(user.uid).catch(() => {});
    return res.status(502).json({ error: 'Could not compile the dossier right now. Your scan was not counted — please try again.', code: 'UPSTREAM' });
  }
}
