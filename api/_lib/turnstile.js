import { withTimeout } from './http.js';

/**
 * Verifies a Cloudflare Turnstile token server-side.
 * When TURNSTILE_SECRET_KEY is empty (local dev), verification is skipped.
 */
export async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, skipped: true };
  if (!token) return { ok: false, reason: 'missing-token' };
  try {
    const form = new URLSearchParams({ secret, response: token });
    if (ip && ip !== 'unknown') form.set('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: withTimeout(5000),
    });
    const data = await r.json();
    return { ok: !!data.success, reason: (data['error-codes'] || []).join(',') };
  } catch (e) {
    return { ok: false, reason: 'verify-failed' };
  }
}
