import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, LoaderCircle, ShieldOff } from 'lucide-react';
import { api } from '../lib/api.js';
import { getTurnstileToken } from '../lib/turnstile.js';

export default function OptOut() {
  const [params] = useSearchParams();
  const [fullName, setFullName] = useState(params.get('name') || '');
  const [urls, setUrls] = useState(params.get('url') || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [handle, setHandle] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const queryHash = params.get('hash') || '';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    let turnstileToken = null;
    try {
      turnstileToken = await getTurnstileToken();
    } catch (err) {
      setBusy(false);
      setError(err.message || 'Bot check failed.');
      return;
    }

    const r = await api('optout', {
      method: 'POST',
      auth: false,
      turnstileToken,
      body: { fullName, urls, email, phone, handle, queryHash, contactEmail, reason, confirm },
    });
    setBusy(false);
    if (!r.ok) return setError(r.data?.error || 'Could not submit opt-out request.');
    setDone(r.data);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-2.5 text-brand-600">
        <ShieldOff className="h-6 w-6" />
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Remove My Listing (Opt-Out)</h1>
      </div>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Submit your name and the profile URL, email, phone number, or username you want suppressed. Matching listings are immediately added to our blocklist and purged from cache.
      </p>
      <p className="hint-bn mt-1">আপনার তথ্য সন্ধান থেকে তাৎক্ষণিকভাবে সরিয়ে ফেলতে নিচের ফর্মটি পূরণ করুন।</p>

      {done ? (
        <div className="card mt-6 border-emerald-200 bg-emerald-50/70 p-6 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Listing suppressed</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Your opt-out request (ID: <code className="font-mono text-xs">{done.requestId}</code>) has been applied immediately ({done.suppressed} identifier{done.suppressed === 1 ? '' : 's'} blocked).
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
          <div>
            <label className="label" htmlFor="opt-name">Full Name shown on listing *</label>
            <input id="opt-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>

          <div>
            <label className="label" htmlFor="opt-urls">Profile URL(s) to suppress</label>
            <input id="opt-urls" className="input" placeholder="https://linkedin.com/in/…" value={urls} onChange={(e) => setUrls(e.target.value)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="opt-email">Email</label>
              <input id="opt-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="opt-phone">Phone</label>
              <input id="opt-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="opt-handle">Username</label>
              <input id="opt-handle" className="input" placeholder="@handle" value={handle} onChange={(e) => setHandle(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="opt-contact">Your contact email (optional, for confirmation)</label>
            <input id="opt-contact" type="email" className="input" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>

          <div>
            <label className="label" htmlFor="opt-reason">Reason (optional)</label>
            <textarea id="opt-reason" rows={2} className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>

          <label className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} required />
            <span>I confirm that this listing is about me or that I am authorised to request removal on behalf of the person.</span>
          </label>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>
            {busy && <LoaderCircle className="h-4 w-4 animate-spin" />}
            Remove My Listing
          </button>
        </form>
      )}
    </div>
  );
}
