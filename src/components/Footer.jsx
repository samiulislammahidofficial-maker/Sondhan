import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="no-print mt-16 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo subtitle={false} />
          <p className="mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Public profile research, anti-scam verification and digital footprint self-audit — compiled strictly from publicly available web sources.
          </p>
          <p className="hint-bn mt-1">শুধুমাত্র প্রকাশ্য তথ্য। প্রাইভেট অ্যাকাউন্ট কখনো অ্যাক্সেস করা হয় না।</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Legal</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="link" to="/privacy">Privacy Policy</Link></li>
            <li><Link className="link" to="/terms">Terms of Service</Link></li>
            <li><Link className="link" to="/opt-out">Remove My Listing (Opt-Out)</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Responsible use</p>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Stalking, harassment, doxxing and any unlawful use are strictly prohibited. Always verify information independently.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400 dark:border-slate-800">
        © {new Date().getFullYear()} সন্ধান (Sondhan). Built on free & open web data.
      </div>
    </footer>
  );
}
