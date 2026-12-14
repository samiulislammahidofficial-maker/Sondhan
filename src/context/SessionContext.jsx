import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from './AuthContext.jsx';

/**
 * App-wide session state: guest quota, deep-scan quota, configured services,
 * the sign-in modal and the "purpose of search" confirmation.
 */
const SessionContext = createContext(null);
const PURPOSE_KEY = 'sondhan-purpose';

export function SessionProvider({ children }) {
  const { user, ready } = useAuth();
  const [guest, setGuest] = useState(null); // {remaining, limit}
  const [deep, setDeep] = useState(null); // {remaining, limit, used}
  const [services, setServices] = useState(null);
  const [authModal, setAuthModal] = useState({ open: false, reason: null });
  const [purposeModal, setPurposeModal] = useState(false);
  const [purpose, setPurposeState] = useState(() => {
    try {
      return sessionStorage.getItem(PURPOSE_KEY) || null;
    } catch {
      return null;
    }
  });
  const pendingAfterAuth = useRef(null);
  const purposeResolver = useRef(null);

  const refreshQuota = useCallback(async () => {
    const r = await api('candidates');
    if (r.ok) {
      setGuest(r.data.guest);
      setDeep(r.data.deep);
      setServices(r.data.services);
    }
  }, []);

  useEffect(() => {
    if (ready) refreshQuota();
  }, [ready, user?.uid, refreshQuota]);

  // Close auth modal on sign-in and run any pending post-auth action.
  useEffect(() => {
    if (user) {
      setAuthModal({ open: false, reason: null });
      if (pendingAfterAuth.current) {
        const fn = pendingAfterAuth.current;
        pendingAfterAuth.current = null;
        setTimeout(fn, 50);
      }
    }
  }, [user]);

  const openAuth = useCallback((reason = 'unlock', afterAuth = null) => {
    pendingAfterAuth.current = afterAuth;
    setAuthModal({ open: true, reason });
  }, []);
  const closeAuth = useCallback(() => {
    pendingAfterAuth.current = null;
    setAuthModal({ open: false, reason: null });
  }, []);

  const setPurpose = useCallback((p) => {
    setPurposeState(p);
    try {
      sessionStorage.setItem(PURPOSE_KEY, p);
    } catch {
      /* ignore */
    }
  }, []);

  /** Resolves with the purpose key; asks the user once per session. */
  const ensurePurpose = useCallback(
    (forced) => {
      if (forced) {
        setPurpose(forced);
        return Promise.resolve(forced);
      }
      if (purpose) return Promise.resolve(purpose);
      return new Promise((resolve) => {
        purposeResolver.current = resolve;
        setPurposeModal(true);
      });
    },
    [purpose, setPurpose],
  );

  const resolvePurpose = useCallback(
    (p) => {
      setPurposeModal(false);
      if (p) setPurpose(p);
      purposeResolver.current?.(p || null);
      purposeResolver.current = null;
    },
    [setPurpose],
  );

  return (
    <SessionContext.Provider
      value={{
        guest,
        setGuest,
        deep,
        setDeep,
        services,
        refreshQuota,
        authModal,
        openAuth,
        closeAuth,
        purpose,
        ensurePurpose,
        purposeModal,
        resolvePurpose,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
