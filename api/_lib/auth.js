import { getBearer, isProduction } from './http.js';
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

  if (!isProduction() && token.startsWith('demo:')) {
    const uid = token.slice(5).replace(/[^\w-]/g, '').slice(0, 64);
    if (!uid) return null;
    return { uid: `demo-${uid}`, email: null, name: 'Demo User', demo: true };
  }
  return null;
}
