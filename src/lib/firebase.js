/**
 * Firebase client wrapper. When VITE_FIREBASE_* keys are missing, a local
 * "demo auth" is used so the logged-in flow can be tested without setup.
 */
const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseEnabled = !!(cfg.apiKey && cfg.authDomain && cfg.projectId);

let authPromise = null;
async function fb() {
  if (!firebaseEnabled) return null;
  if (!authPromise) {
    authPromise = (async () => {
      const [{ initializeApp }, authMod] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
      const app = initializeApp(cfg);
      return { auth: authMod.getAuth(app), m: authMod };
    })();
  }
  return authPromise;
}

const DEMO_KEY = 'sondhan-demo-user';
const demoListeners = new Set();
const readDemo = () => {
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY) || 'null');
  } catch {
    return null;
  }
};
const emitDemo = () => demoListeners.forEach((fn) => fn(readDemo()));

function toUser(u) {
  return u ? { uid: u.uid, email: u.email, displayName: u.displayName, photoURL: u.photoURL, demo: false } : null;
}

export function onAuthChange(cb) {
  if (!firebaseEnabled) {
    demoListeners.add(cb);
    cb(readDemo());
    return () => demoListeners.delete(cb);
  }
  let unsub = () => {};
  let cancelled = false;
  fb().then(({ auth, m }) => {
    if (cancelled) return;
    unsub = m.onAuthStateChanged(auth, (u) => cb(toUser(u)));
  });
  return () => {
    cancelled = true;
    unsub();
  };
}

function demoSignIn(email, displayName) {
  const uid = (email || 'guest').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24) || 'guest';
  const user = { uid: `demo-${uid}`, email: email || null, displayName: displayName || (email ? email.split('@')[0] : 'Demo User'), photoURL: null, demo: true };
  localStorage.setItem(DEMO_KEY, JSON.stringify(user));
  emitDemo();
  return user;
}

export async function signInWithGoogle() {
  if (!firebaseEnabled) return demoSignIn('demo.google@example.com', 'Demo Google User');
  const { auth, m } = await fb();
  const res = await m.signInWithPopup(auth, new m.GoogleAuthProvider());
  return toUser(res.user);
}

export async function signInWithEmail(email, password) {
  if (!firebaseEnabled) return demoSignIn(email);
  const { auth, m } = await fb();
  const res = await m.signInWithEmailAndPassword(auth, email, password);
  return toUser(res.user);
}

export async function signUpWithEmail(email, password, name) {
  if (!firebaseEnabled) return demoSignIn(email, name);
  const { auth, m } = await fb();
  const res = await m.createUserWithEmailAndPassword(auth, email, password);
  if (name) await m.updateProfile(res.user, { displayName: name });
  return toUser({ ...res.user, displayName: name || res.user.displayName });
}

export async function resetPassword(email) {
  if (!firebaseEnabled) return;
  const { auth, m } = await fb();
  await m.sendPasswordResetEmail(auth, email);
}

export async function signOut() {
  if (!firebaseEnabled) {
    localStorage.removeItem(DEMO_KEY);
    emitDemo();
    return;
  }
  const { auth, m } = await fb();
  await m.signOut(auth);
}

/** Token for `Authorization: Bearer ...` */
export async function getIdToken() {
  if (!firebaseEnabled) {
    const u = readDemo();
    return u ? `demo:${u.uid.replace(/^demo-/, '')}` : null;
  }
  const { auth } = await fb();
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}

export function friendlyAuthError(err) {
  const code = err?.code || '';
  const map = {
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/wrong-password': 'Email or password is incorrect.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/email-already-in-use': 'An account already exists with this email. Try signing in.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/unauthorized-domain': 'This domain is not authorised in Firebase Auth settings.',
  };
  return map[code] || err?.message || 'Something went wrong. Please try again.';
}
