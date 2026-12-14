import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Briefcase, ShieldAlert, Fingerprint } from 'lucide-react';
import { useSession } from '../context/SessionContext.jsx';
import { PURPOSES } from '../../shared/inputs.js';

const ICONS = { professional: Briefcase, verify: ShieldAlert, self: Fingerprint };

export default function PurposeModal() {
  const { purposeModal, resolvePurpose } = useSession();
  const [choice, setChoice] = useState(null);
  const [agree, setAgree] = useState(false);
  if (!purposeModal) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={() => resolvePurpose(null)}>
      <div className="card w-full max-w-md rounded-b-none p-6 animate-fade-up sm:rounded-2xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-center gap-2 text-brand-600">
          <ShieldCheck className="h-5 w-5" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Why are you searching today?</h2>
        </div>
        <p className="hint-bn mt-1">আপনার খোঁজার উদ্দেশ্য নির্বাচন করুন</p>
        <div className="mt-4 space-y-2">
          {PURPOSES.map((p) => {
            const Icon = ICONS[p.key];
            const active = choice === p.key;
            return (
              <button
                key={p.key}
                onClick={() => setChoice(p.key)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${active ? 'border-brand-400 bg-brand-50 ring-4 ring-brand-100 dark:border-brand-600 dark:bg-brand-950/40 dark:ring-brand-900/40' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'}`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                <span>
                  <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{p.label}</span>
                  <span className="hint-bn">{p.bn}</span>
                </span>
              </button>
            );
          })}
        </div>
        <label className="mt-4 flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I will not use সন্ধান to stalk, harass, or harm anyone, and I agree to the{' '}
            <Link to="/terms" className="link" onClick={() => resolvePurpose(null)}>Terms of Service</Link>.
          </span>
        </label>
        <div className="mt-5 flex gap-2">
          <button className="btn-secondary flex-1" onClick={() => resolvePurpose(null)}>Cancel</button>
          <button className="btn-primary flex-1" disabled={!choice || !agree} onClick={() => resolvePurpose(choice)}>
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
