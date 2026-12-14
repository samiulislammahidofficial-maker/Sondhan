/**
 * POST /api/optout — "Remove My Listing". Writes the request to `optout_requests`
 * and suppresses matching listings immediately via `optout_blocklist/{hash}`.
 */
import { allowMethods, body, getClientIp } from './_lib/http.js';
import { idHash } from './_lib/hash.js';
import { verifyTurnstile } from './_lib/turnstile.js';
import { addDoc, setDoc, deleteDoc } from './_lib/store.js';
import { urlHash, dossierQueryHash } from './_lib/policy.js';
import { phoneKey } from './_lib/intel.js';
import { isHttpUrl, normalizeUrl } from '../src/types/dossierSchema.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;
  const b = body(req);

  const ts = await verifyTurnstile(req.headers['x-turnstile-token'], getClientIp(req));
  if (!ts.ok) return res.status(403).json({ error: 'Bot check failed. Please refresh and try again.' });

  const fullName = String(b.fullName || '').trim().slice(0, 120);
  const urls = (Array.isArray(b.urls) ? b.urls : String(b.urls || '').split(/[\s,]+/))
    .map((u) => String(u).trim())
    .filter(isHttpUrl)
    .slice(0, 10);
  const email = String(b.email || '').trim().toLowerCase();
  const phone = String(b.phone || '').trim();
  const handle = String(b.handle || '').trim().replace(/^@/, '').slice(0, 60);
  const queryHash = /^[a-f0-9]{64}$/.test(String(b.queryHash || '')) ? b.queryHash : null;
  const contactEmail = String(b.contactEmail || '').trim().slice(0, 160);
  const reason = String(b.reason || '').trim().slice(0, 1000);

  if (!b.confirm) return res.status(400).json({ error: 'Please confirm that this listing is about you (or you are authorised to act for the person).' });
  if (!fullName) return res.status(400).json({ error: 'Please enter the name shown on the listing.' });
  if (contactEmail && !EMAIL_RE.test(contactEmail)) return res.status(400).json({ error: 'Contact email looks invalid.' });
  if (email && !EMAIL_RE.test(email)) return res.status(400).json({ error: 'Email to remove looks invalid.' });
  if (!urls.length && !email && !phone && !handle && !queryHash) {
    return res.status(400).json({ error: 'Add at least one profile URL, email, phone number or username to remove.' });
  }

  const hashes = new Set();
  if (queryHash) hashes.add(queryHash);
  for (const u of urls) {
    hashes.add(urlHash(u));
    hashes.add(dossierQueryHash({ name: fullName, url: u, mode: 'dossier' }));
    hashes.add(dossierQueryHash({ name: fullName, url: u, mode: 'self' }));
  }
  if (email) hashes.add(idHash('email', email));
  if (phone) hashes.add(idHash('phone', phoneKey(phone)));
  if (handle) hashes.add(idHash('username', handle));

  const now = Date.now();
  const requestId = await addDoc('optout_requests', {
    fullName,
    urls: urls.map(normalizeUrl),
    hasEmail: !!email,
    hasPhone: !!phone,
    hasHandle: !!handle,
    queryHash,
    contactEmail: contactEmail || null,
    reason: reason || null,
    blockedHashes: [...hashes],
    status: 'applied',
    createdAt: now,
  });

  await Promise.all(
    [...hashes].map(async (h) => {
      await setDoc('optout_blocklist', h, { requestId, createdAt: now }, { merge: false });
      await deleteDoc('dossier_cache', h).catch(() => {});
    }),
  );

  return res.status(200).json({ ok: true, requestId, suppressed: hashes.size });
}
