import { getBearer, isProduction, withTimeout } from './http.js';
import { getAdminAuth } from './store.js';

/**
 * Resolves the signed-in user from the `Authorization: Bearer <Firebase ID token>` header.
 * In local demo mode (no Firebase Admin credentials, not production),
 * the client sends `demo:<uid>` tokens so the logged-in flow can be tested.
 * @returns {Promise<{uid:string,email:string|null,name:string|null,demo:boolean}|null>}
 */
export async function getUser(req) {
  const token = getBearer(req);
  if (!token) return null;

  const auth = await getAdminAuth();
  if (auth) {
    try {
      const d = await auth.verifyIdToken(token);
      return { uid: d.uid, email: d.email || null, name: d.name || null, demo: false };
    } catch {
      return null;
    }
  }

  // REST API fallback when Firebase Admin Auth is unavailable (e.g., Vercel jwks-rsa/jose ESM error)
  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (apiKey && !token.startsWith('demo:')) {
    try {
      const r = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: token }),
          signal: withTimeout(5000),
        },
      );
      if (r.ok) {
        const data = await r.json();
        const user = data?.users?.[0];
        if (user?.localId) {
          return {
            uid: user.localId,
            email: user.email || null,
            name: user.displayName || null,
            demo: false,
          };
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  if (!isProduction() && token.startsWith('demo:')) {
    const uid = token.slice(5).replace(/[^\w-]/g, '').slice(0, 64);
    if (!uid) return null;
    return { uid: `demo-${uid}`, email: null, name: 'Demo User', demo: true };
  }
  return null;
}
