import { useState } from 'react';
import { ShieldCheck, ShieldAlert, AlertTriangle, Shield, Plus, LoaderCircle, Tag } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSession } from '../context/SessionContext.jsx';

const STATUS_META = {
  TRUSTED: {
    label: 'Trusted',
    bn: 'বিশ্বস্ত',
    color: 'text-emerald-700 dark:text-emerald-300',
    bg: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900',
    bar: 'bg-emerald-500',
    Icon: ShieldCheck,
  },
  NEUTRAL: {
    label: 'Neutral',
    bn: 'সাধারণ',
    color: 'text-slate-700 dark:text-slate-300',
    bg: 'bg-slate-50 border-slate-200 dark:bg-slate-800/60 dark:border-slate-700',
    bar: 'bg-slate-400',
    Icon: Shield,
  },
  CAUTION: {
    label: 'Caution',
    bn: 'সতর্কতা',
    color: 'text-amber-700 dark:text-amber-300',
    bg: 'bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-900',
    bar: 'bg-amber-500',
    Icon: AlertTriangle,
  },
  HIGH_RISK: {
    label: 'High Risk',
    bn: 'উচ্চ ঝুঁকি',
    color: 'text-rose-700 dark:text-rose-300',
    bg: 'bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-900',
    bar: 'bg-rose-500',
    Icon: ShieldAlert,
  },
};

const TAG_STYLE = {
  scam: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300',
  spam: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300',
  verified: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
  business: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300',
  neutral: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function TrustMeterCard({ trust, tags = [], tagTarget = null, onTagsUpdated }) {
  const { user } = useAuth();
  const { openAuth } = useSession();
  const [openForm, setOpenForm] = useState(false);
  const [type, setType] = useState('business');
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const m = STATUS_META[trust?.status] || STATUS_META.NEUTRAL;
  const Icon = m.Icon;
  const score = trust?.score ?? 50;

  const submitTag = async (e) => {
    e.preventDefault();
    if (!user) return openAuth('tag');
    if (!tagTarget) return;
    setBusy(true);
    setErr('');
    const r = await api('tag', {
      method: 'POST',
      body: { targetType: tagTarget.type, value: tagTarget.value, type, label },
    });
    setBusy(false);
    if (!r.ok) return setErr(r.data?.error || 'Could not save tag.');
    setLabel('');
    setOpenForm(false);
    onTagsUpdated?.(r.data.tags, r.data.trust);
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="card-title">
          <Icon className={`h-4.5 w-4.5 ${m.color}`} />
          BD Scam &amp; Trust Meter
        </h3>
        <span className={`chip ${m.bg} ${m.color}`}>
          {m.label} · {score}/100
        </span>
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className={`h-full rounded-full transition-all ${m.bar}`} style={{ width: `${Math.max(4, score)}%` }} />
      </div>

      {trust?.flags?.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
          {trust.flags.map((f) => (
            <li key={f} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Community tags</span>
          {tagTarget && (
            <button
              type="button"
              className="no-print inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
              onClick={() => (user ? setOpenForm((o) => !o) : openAuth('tag'))}
            >
              <Plus className="h-3.5 w-3.5" /> Add tag
            </button>
          )}
        </div>

        {tags.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span key={`${t.type}-${t.label}`} className={`chip ${TAG_STYLE[t.type] || TAG_STYLE.neutral}`}>
                <Tag className="h-3 w-3" /> {t.label}
                {t.count > 1 && <span className="opacity-70">×{t.count}</span>}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-1.5 text-xs text-slate-400">No community reports yet.</p>
        )}

        {openForm && (
          <form onSubmit={submitTag} className="no-print mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="grid grid-cols-2 gap-2">
              <select className="input !py-1.5 text-xs" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="scam">Scam</option>
                <option value="spam">Spam / Telemarketer</option>
                <option value="business">Business / Delivery</option>
                <option value="verified">Verified / Safe</option>
                <option value="neutral">Neutral note</option>
              </select>
              <input
                className="input !py-1.5 text-xs"
                placeholder="e.g. Fake bKash agent"
                maxLength={40}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>
            {err && <p className="text-xs text-rose-600">{err}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => setOpenForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary !px-3 !py-1 text-xs" disabled={busy}>
                {busy && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />} Save tag
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
