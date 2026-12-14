/**
 * Tiny persistence layer: Firestore (via Admin SDK) when credentials exist,
 * otherwise an in-memory store so the app works in local demo mode.
 */
import { serviceStatus } from './http.js';

let firestorePromise = null;
let adminAuthPromise = null;

async function initAdmin() {
  if (!serviceStatus().firebaseAdmin) return null;
  const { initializeApp, getApps, cert } = await import('firebase-admin/app');
  if (!getApps().length) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: String(process.env.FIREBASE_PRIVATE_KEY).replace(/\\n/g, '\n'),
      }),
    });
  }
  return true;
}

export async function getDb() {
  if (!firestorePromise) {
    firestorePromise = (async () => {
      if (!(await initAdmin())) return null;
      const { getFirestore } = await import('firebase-admin/firestore');
      return getFirestore();
    })().catch((e) => {
      console.error('Firestore init failed, using memory store:', e.message);
      return null;
    });
  }
  return firestorePromise;
}

export async function getAdminAuth() {
  if (!adminAuthPromise) {
    adminAuthPromise = (async () => {
      if (!(await initAdmin())) return null;
      const { getAuth } = await import('firebase-admin/auth');
      return getAuth();
    })().catch((e) => {
      console.error('Firebase Auth admin init failed:', e.message);
      return null;
    });
  }
  return adminAuthPromise;
}

// ───────────── memory fallback (survives hot reloads in dev) ─────────────
const mem = (globalThis.__sondhanMem ||= new Map());
const col = (name) => {
  if (!mem.has(name)) mem.set(name, new Map());
  return mem.get(name);
};
const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));

export async function getDoc(collection, id) {
  const db = await getDb();
  if (db) {
    const snap = await db.collection(collection).doc(id).get();
    return snap.exists ? snap.data() : null;
  }
  return clone(col(collection).get(id) ?? null);
}

export async function setDoc(collection, id, data, { merge = true } = {}) {
  const db = await getDb();
  if (db) {
    await db.collection(collection).doc(id).set(data, { merge });
    return;
  }
  const c = col(collection);
  c.set(id, merge ? { ...(c.get(id) || {}), ...clone(data) } : clone(data));
}

export async function deleteDoc(collection, id) {
  const db = await getDb();
  if (db) {
    await db.collection(collection).doc(id).delete();
    return;
  }
  col(collection).delete(id);
}

export async function addDoc(collection, data) {
  const db = await getDb();
  if (db) {
    const ref = await db.collection(collection).add(data);
    return ref.id;
  }
  const id = `m_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  col(collection).set(id, clone(data));
  return id;
}

export async function queryEq(collection, field, value, limit = 200) {
  const db = await getDb();
  if (db) {
    const snap = await db.collection(collection).where(field, '==', value).limit(limit).get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return [...col(collection).entries()]
    .filter(([, v]) => v?.[field] === value)
    .slice(0, limit)
    .map(([id, v]) => ({ id, ...clone(v) }));
}

/**
 * Atomic read-modify-write. `fn(current) => { next, result }`.
 * If `next` is undefined, nothing is written.
 */
export async function transact(collection, id, fn) {
  const db = await getDb();
  if (db) {
    const ref = db.collection(collection).doc(id);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const { next, result } = fn(snap.exists ? snap.data() : null);
      if (next !== undefined) tx.set(ref, next);
      return result;
    });
  }
  const c = col(collection);
  const { next, result } = fn(clone(c.get(id) ?? null));
  if (next !== undefined) c.set(id, clone(next));
  return result;
}
