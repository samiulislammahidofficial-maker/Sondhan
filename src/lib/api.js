import { getIdToken } from './firebase.js';

/**
 * Small fetch wrapper for the /api functions.
 * @returns {Promise<{ok:boolean,status:number,data:any}>}
 */
export async function api(path, { method = 'GET', body, turnstileToken, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await getIdToken().catch(() => null);
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  if (turnstileToken) headers['x-turnstile-token'] = turnstileToken;
  try {
    const r = await fetch(`/api/${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try {
      data = await r.json();
    } catch {
      data = { error: 'Unexpected server response.' };
    }
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: 'Network error. Check your connection and try again.' } };
  }
}
