import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthChange, signOut as fbSignOut, firebaseEnabled } from '../lib/firebase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(
    () =>
      onAuthChange((u) => {
        setUser(u);
        setReady(true);
      }),
    [],
  );

  return (
    <AuthContext.Provider value={{ user, ready, signOut: fbSignOut, demoAuth: !firebaseEnabled }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
