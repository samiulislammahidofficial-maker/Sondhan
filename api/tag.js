/**
 * POST /api/tag — logged-in users add a community tag to a phone / email / username.
 * One tag per user per identifier (re-tagging replaces the previous tag).
 */
import { allowMethods, body } from './_lib/http.js';
import { idHash } from './_lib/hash.js';
import { getUser } from './_lib/auth.js';
import { setDoc } from './_lib/store.js';
import { phoneIntel, communityTagsFor, computeTrust } from './_lib/intel.js';
import { TAG_TYPES } from '../src/types/dossierSchema.js';

const TARGET_TYPES = new Set(['phone', 'email', 'username']);

export default async function handler(req, res) {
  if (!allowMethods(req, res, ['POST'])) return;
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: 'Sign in to add community tags.', code: 'AUTH_REQUIRED' });

  const b = body(req);
  const targetType = String(b.targetType || '');
  let value = String(b.value || '').trim().slice(0, 120);
  const type = String(b.type || '');
  const label = String(b.label || '').trim().replace(/\s+/g, ' ').slice(0, 40);

  if (!TARGET_TYPES.has(targetType) || !value) return res.status(400).json({ error: 'Invalid target.' });
  if (!TAG_TYPES.includes(type)) return res.status(400).json({ error: 'Invalid tag type.' });
  if (label.length < 2) return res.status(400).json({ error: 'Please add a short label (2–40 characters).' });
  if (/https?:\/\/|www\./i.test(label)) return res.status(400).json({ error: 'Links are not allowed in tags.' });

  if (targetType === 'phone') value = phoneIntel(value).e164 || value;
  if (targetType === 'email') value = value.toLowerCase();
  if (targetType === 'username') value = value.replace(/^@/, '');

  const targetHash = idHash(targetType, value);
  await setDoc(
    'community_tags',
    `${targetHash}_${user.uid}`,
    { targetHash, targetType, type, label, uid: user.uid, createdAt: Date.now() },
    { merge: false },
  );
  const tags = await communityTagsFor(targetType, value);
  return res.status(200).json({ ok: true, tags, trust: computeTrust({ tags }) });
}
