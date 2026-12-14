/**
 * POST /api/candidates — Tier 1 instant intel + Candidate Picker
 * (3-stage progressive query relaxation). Open to guests (3 / 24h per hashed IP).
 * GET  /api/candidates — current quota + which services are configured.
 */
import { allowMethods, body, getClientIp, serviceStatus } from './_lib/http.js';
import { hashIp, idHash } from './_lib/hash.js';
import { getUser } from './_lib/auth.js';
import { verifyTurnstile } from './_lib/turnstile.js';
import { runTier1, phoneKey } from './_lib/intel.js';
import { serperMulti } from './_lib/serper.js';
import { mockSearchMany } from './_lib/mock.js';
import { buildClueList, progressiveSearch } from './_lib/relax.js';
import {
  anyBlocked,
  consumeGuest,
  refundGuest,
  getGuestUsage,
  getDeepUsage,
  filterBlockedCandidates,
} from './_lib/policy.js';
import { detectInputType, sanitizeClues, PURPOSES } from '../shared/inputs.js';

const PURPOSE_KEYS = new Set(PURPOSES.map((p) => p.key));

function cluesFromQuick(query) {
  const q = String(query || '').trim().slice(0, 120);
  const type = detectInputType(q);
  if (type === 'phone') return { type, clues: { phone: q } };
  if (type === 'email') return { type, clues: { emailOrHandle: q.toLowerCase() } };
  if (type === 'username') return { type, clues: { emailOrHandle: q.replace(/^@/, '') } };
  if (type === 'name') return { type, clues: { name: q } };
  return { type, clues: {} };
}

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;
  const ip = getClientIp(req);
  const ipHash = hashIp(ip);
  const user = await getUser(req);
  const services = serviceStatus();

  if (req.method === 'GET') {
    return res.status(200).json({
      guest: user ? null : await getGuestUsage(ipHash),
      deep: user ? await getDeepUsage(user.uid) : null,
      services,
    });
  }

  const b = body(req);
  const mode = ['quick', 'multi', 'self'].includes(b.mode) ? b.mode : 'quick';
  if (!PURPOSE_KEYS.has(b.purpose)) {
    return res.status(400).json({ error: 'Please confirm the purpose of your search.', code: 'PURPOSE_REQUIRED' });
  }

  // Build clues
  let inputType;
  let clues;
  if (mode === 'multi') {
    clues = sanitizeClues(b.clues || {});
    inputType = 'multi';
  } else {
    ({ type: inputType, clues } = cluesFromQuick(b.query));
  }
  if (!Object.keys(clues).length) return res.status(400).json({ error: 'Please enter something to search.', code: 'EMPTY' });

  const handleType = clues.emailOrHandle ? (detectInputType(clues.emailOrHandle) === 'email' ? 'email' : 'username') : null;
  const ids = {
    phone: clues.phone || null,
    email: handleType === 'email' ? clues.emailOrHandle : null,
    username: handleType === 'username' ? clues.emailOrHandle.replace(/^@/, '') : null,
  };

  // Guest gate: Turnstile + server-side quota
  let guest = null;
  if (!user) {
    const ts = await verifyTurnstile(req.headers['x-turnstile-token'], ip);
    if (!ts.ok) return res.status(403).json({ error: 'Bot check failed. Please refresh and try again.', code: 'TURNSTILE' });
    guest = await consumeGuest(ipHash);
    if (!guest.ok) {
      return res.status(429).json({
        error: 'You have used all free guest searches. Create a free account to continue.',
        code: 'GUEST_LIMIT',
        guest,
      });
    }
  }

  try {
    // Owner opt-out on exact identifiers
    const removed = await anyBlocked([
      ids.phone && idHash('phone', phoneKey(ids.phone)),
      ids.email && idHash('email', ids.email),
      ids.username && idHash('username', ids.username),
    ]);
    if (removed) {
      return res.status(200).json({ removed: true, inputType, clues, guest: guest && { remaining: guest.remaining, limit: guest.limit } });
    }

    const tier1Promise = runTier1(ids);

    // Phone numbers are NEVER used for web search (no number → identity resolution).
    const webClues = { ...clues };
    delete webClues.phone;
    const clueList = buildClueList(webClues);

    let search = null;
    if (clueList.length) {
      const searchMany = services.serper ? serperMulti : mockSearchMany;
      search = await progressiveSearch(clueList, searchMany);
      search.candidates = await filterBlockedCandidates(search.candidates);
    }
    const tier1 = await tier1Promise;

    return res.status(200).json({
      inputType,
      mode,
      clues,
      tier1,
      candidates: search?.candidates || [],
      totalResults: search?.totalResults || 0,
      relaxed: search?.relaxed || false,
      queries: search?.queries || null,
      phoneOnly: !clueList.length && !!ids.phone,
      demo: { search: !services.serper },
      guest: guest && { remaining: guest.remaining, limit: guest.limit },
    });
  } catch (err) {
    console.error('candidates error', err);
    if (guest?.ok) await refundGuest(ipHash).catch(() => {});
    return res.status(502).json({ error: 'Search failed. Please try again in a moment.', code: 'UPSTREAM' });
  }
}
