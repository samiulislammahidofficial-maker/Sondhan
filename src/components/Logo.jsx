import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-600/30 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-[55%] w-[55%]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="M15 15l5 5" />
      </svg>
    </span>
  );
}

export default function Logo({ to = '/', subtitle = true }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-tight">
        <span className="block font-bangla text-xl font-bold tracking-tight text-slate-900 dark:text-white">সন্ধান</span>
        {subtitle && <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Sondhan</span>}
      </span>
    </Link>
  );
}
