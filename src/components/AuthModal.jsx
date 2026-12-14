import { useEffect, useState } from 'react';
import { X, Mail, Sparkles, FileText, Search, LoaderCircle } from 'lucide-react';
import { useSession } from '../context/SessionContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, friendlyAuthError } from '../lib/firebase.js';
import { LogoMark } from './Logo.jsx';

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-4.5 w-4.5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

const REASONS = {
  unlock: { title: 'Unlock the full AI CV Dossier', sub: 'Create a free সন্ধান account in 1 click to unlock full AI CV Dossiers, PDF downloads, and daily searches.' },
  limit: { title: "You've used your 3 free guest searches", sub: 'Create a free সন্ধান account in 1 click to unlock full AI CV Dossiers, PDF downloads, and daily searches.' },
  tag: { title: 'Sign in to add community tags', sub: 'Community tags help others spot scams. A free account keeps tagging fair and accountable.' },
  signin: { title: 'Welcome to সন্ধান', sub: 'Create a free সন্ধান account in 1 click to unlock full AI CV Dossiers, PDF downloads, and daily searches.' },
};

export default function AuthModal() {
  const { authModal, closeAuth } = useSession();
  const { demoAuth } = useAuth();
  const [tab, setTab] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (authModal.open) {
      setError('');
      setInfo('');
      setBusy(false);
    }
  }, [authModal.open]);

  useEffect(() => {
    if (!authModal.open) return;
    const h = (e) => e.key === 'Escape' && closeAuth();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [authModal.open, closeAuth]);

  if (!authModal.open) return null;
  const r = REASONS[authModal.reason] || REASONS.signin;

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(friendlyAuthError(e));
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    if (!email || (!demoAuth && password.length < 6)) {
      setError(demoAuth ? 'Enter any email to continue in demo mode.' : 'Enter your email and a password (min. 6 characters).');
      return;
    }
    run(() => (tab === 'signup' ? signUpWithEmail(email, password, name) : signInWithEmail(email, password)));
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={closeAuth}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="card relative w-full max-w-md rounded-b-none p-6 animate-fade-up sm:rounded-2xl sm:p-7"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button className="btn-ghost absolute right-3 top-3 !p-2" onClick={closeAuth} aria-label="Close">
          <X className="h-4 w-4" />
        </button>
        <div className="flex flex-col items-center text-center">
          <LogoMark className="h-11 w-11" />
          <h2 id="auth-title" className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{r.title}</h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{r.sub}</p>
        </div>

        <ul className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <li className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60"><Sparkles className="mx-auto mb-1 h-4 w-4 text-brand-500" />AI CV Dossiers</li>
          <li className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60"><FileText className="mx-auto mb-1 h-4 w-4 text-brand-500" />PDF download</li>
          <li className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60"><Search className="mx-auto mb-1 h-4 w-4 text-brand-500" />Daily searches</li>
        </ul>

        {demoAuth && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            Demo mode: Firebase is not configured yet, so sign-in is simulated locally. Any email works.
          </p>
        )}

        <button className="btn-secondary mt-5 w-full !py-3" disabled={busy} onClick={() => run(signInWithGoogle)}>
          <GoogleG /> Continue with Google
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" /> or use email <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        </div>

        <div className="mb-3 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold dark:bg-slate-800">
          {['signup', 'signin'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg py-1.5 transition ${tab === t ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500'}`}
            >
              {t === 'signup' ? 'Create account' : 'Sign in'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3">
          {tab === 'signup' && (
            <input className="input" placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          )}
          <input className="input" type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          <input
            className="input"
            type="password"
            placeholder={demoAuth ? 'Password (any, demo mode)' : 'Password (min. 6 characters)'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
          />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          {info && <p className="text-sm text-emerald-600">{info}</p>}
          <button className="btn-primary w-full !py-3" disabled={busy}>
            {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            {tab === 'signup' ? 'Create free account' : 'Sign in'}
          </button>
          {tab === 'signin' && !demoAuth && (
            <button
              type="button"
              className="w-full text-center text-xs text-slate-500 hover:underline"
              onClick={() =>
                email
                  ? resetPassword(email).then(() => setInfo('Password reset email sent.')).catch((e) => setError(friendlyAuthError(e)))
                  : setError('Enter your email first.')
              }
            >
              Forgot password?
            </button>
          )}
        </form>
        <p className="mt-4 text-center text-[11px] text-slate-400">
          By continuing you agree to our <a className="link" href="/terms">Terms</a> and <a className="link" href="/privacy">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}
