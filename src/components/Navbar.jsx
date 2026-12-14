import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, LogOut, Moon, Sun, Sparkles, ChevronDown } from 'lucide-react';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSession } from '../context/SessionContext.jsx';

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('sondhan-theme', dark ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
  }, [dark]);
  return (
    <button className="btn-ghost !p-2" onClick={() => setDark((d) => !d)} aria-label="Toggle dark mode" title="Toggle dark mode">
      {dark ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
    </button>
  );
}

export function QuotaPill() {
  const { user } = useAuth();
  const { guest, deep } = useSession();
  if (user && deep) {
    return (
      <span className="chip border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-300">
        <Sparkles className="h-3 w-3" /> {deep.remaining} of {deep.limit} AI scans left today
      </span>
    );
  }
  if (!user && guest) {
    const low = guest.remaining <= 1;
    return (
      <span
        className={`chip ${low ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300' : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}
      >
        {guest.remaining} of {guest.limit} free guest searches left
      </span>
    );
  }
  return null;
}

function UserMenu() {
  const { user, signOut, demoAuth } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const initials = (user.displayName || user.email || 'U').slice(0, 1).toUpperCase();
  return (
    <div className="relative" ref={ref}>
      <button className="btn-ghost !px-2 !py-1.5" onClick={() => setOpen((o) => !o)}>
        {user.photoURL ? (
          <img src={user.photoURL} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-200">{initials}</span>
        )}
        <ChevronDown className="h-4 w-4" />
      </button>
      {open && (
        <div className="card absolute right-0 z-40 mt-2 w-60 p-2 animate-fade-up">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{user.displayName || 'Signed in'}</p>
            <p className="truncate text-xs text-slate-500">{user.email || (demoAuth ? 'Demo account (local)' : '')}</p>
          </div>
          <button
            className="btn-ghost w-full !justify-start"
            onClick={() => {
              setOpen(false);
              signOut();
            }}
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, ready } = useAuth();
  const { openAuth } = useSession();
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1.5 sm:gap-3">
          <div className="hidden md:block">
            <QuotaPill />
          </div>
          <Link to="/opt-out" className="btn-ghost hidden !px-3 text-xs sm:inline-flex">
            Remove my listing
          </Link>
          <ThemeToggle />
          {ready && (user ? <UserMenu /> : (
            <button className="btn-primary !py-2" onClick={() => openAuth('signin')}>
              <LogIn className="h-4 w-4" /> Sign in
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
