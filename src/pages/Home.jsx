import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Briefcase, Fingerprint, AlertCircle, Lock } from 'lucide-react';
import SearchBar from '../components/SearchBar.jsx';
import ScanSkeleton from '../components/ScanSkeleton.jsx';
import Tier1Card from '../components/Tier1Card.jsx';
import CandidatePicker from '../components/CandidatePicker.jsx';
import { QuotaPill } from '../components/Navbar.jsx';
import { api } from '../lib/api.js';
import { getTurnstileToken } from '../lib/turnstile.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSession } from '../context/SessionContext.jsx';

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { setGuest, setDeep, openAuth, ensurePurpose } = useSession();

  const [scanning, setScanning] = useState(false);
  const [scanStage, setScanStage] = useState('candidates');
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [lastPayload, setLastPayload] = useState(null);
  const [loadingCand, setLoadingCand] = useState(null);

  const runSearch = async (payload, forcedPurpose = null) => {
    setError('');
    const chosenPurpose = await ensurePurpose(forcedPurpose);
    if (!chosenPurpose) return;

    setScanning(true);
    setScanStage('candidates');
    setResult(null);
    setLastPayload({ ...payload, purpose: chosenPurpose });

    let turnstileToken = null;
    if (!user) {
      try {
        turnstileToken = await getTurnstileToken();
      } catch (e) {
        setScanning(false);
        setError(e.message || 'Bot verification failed.');
        return;
      }
    }

    const r = await api('candidates', {
      method: 'POST',
      body: { ...payload, purpose: chosenPurpose },
      turnstileToken,
    });
    setScanning(false);

    if (!r.ok) {
      if (r.data?.code === 'GUEST_LIMIT') {
        if (r.data.guest) setGuest(r.data.guest);
        openAuth('limit', () => runSearch(payload, chosenPurpose));
        return;
      }
      setError(r.data?.error || 'Search failed. Please try again.');
      return;
    }

    if (r.data.guest) setGuest(r.data.guest);
    setResult(r.data);
  };

  const handleSelfAudit = (prefill) => {
    const target = prefill || user?.displayName || user?.email || '';
    if (!target) {
      const entered = window.prompt('Enter your full name or email to audit your public digital footprint:');
      if (!entered?.trim()) return;
      runSearch({ mode: 'self', query: entered.trim() }, 'self');
      return;
    }
    runSearch({ mode: 'self', query: target }, 'self');
  };

  const unlockDossier = async (candidate, { skipAuthCheck = false } = {}) => {
    if (!user && !skipAuthCheck) {
      openAuth('unlock', () => unlockDossier(candidate, { skipAuthCheck: true }));
      return;
    }
    setLoadingCand(candidate.id);
    setError('');
    setScanStage('dossier');

    const r = await api('search', {
      method: 'POST',
      body: {
        candidate,
        clues: result?.clues || {},
        purpose: lastPayload?.purpose || 'professional',
        mode: result?.mode === 'self' ? 'self' : 'dossier',
      },
    });
    setLoadingCand(null);

    if (!r.ok) {
      if (r.data?.code === 'AUTH_REQUIRED') return openAuth('unlock', () => unlockDossier(candidate));
      setError(r.data?.error || 'Could not compile dossier.');
      return;
    }

    if (r.data.usage) setDeep(r.data.usage);
    if (r.data.removed) {
      setResult((prev) => ({ ...(prev || {}), removed: true }));
      return;
    }

    sessionStorage.setItem('sondhan-last-dossier', JSON.stringify({
      ...r.data,
      mode: result?.mode === 'self' ? 'self' : 'dossier',
      clues: result?.clues || {},
      candidate,
    }));
    navigate('/dossier');
  };

  return (
    <div>
      {/* Hero */}
      <section className="hero-grid border-b border-slate-200/70 bg-gradient-to-b from-white via-slate-50/60 to-slate-50 py-12 dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
            <span className="chip border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300">
              100% Public Web Data Only
            </span>
            <div className="md:hidden">
              <QuotaPill />
            </div>
          </div>

          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            <span className="font-bangla text-brand-600 dark:text-brand-400">সন্ধান</span> — Verify contacts &amp; research public profiles
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-300 sm:text-base">
            Verify unknown contacts, research public professional profiles, or audit your own digital footprint — compiled into a clean, source-cited CV dossier.
          </p>
          <p className="hint-bn mt-1">
            অচেনা নম্বর যাচাই করুন, পাবলিক প্রোফাইল রিসার্চ করুন অথবা নিজের ডিজিটাল ফুটপ্রিন্ট দেখুন।
          </p>

          <div className="mt-7">
            <SearchBar onSearch={(p) => runSearch(p)} onSelfAudit={handleSelfAudit} busy={scanning || !!loadingCand} />
          </div>

          {/* Trust badges */}
          <div className="mx-auto mt-8 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            {[
              { Icon: Briefcase, title: 'Professional Research', desc: 'Cross-check public LinkedIn, GitHub, news & event appearances.' },
              { Icon: ShieldCheck, title: 'Anti-Scam Verification', desc: 'Check BD carrier prefixes, email validity & community scam tags.' },
              { Icon: Fingerprint, title: 'Digital Self-Audit', desc: 'See what is publicly indexed about you and how to harden privacy.' },
            ].map(({ Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <Icon className="h-4.5 w-4.5 text-brand-600 dark:text-brand-400" />
                <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white">{title}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Results Area */}
      <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {error && (
          <div className="mx-auto flex max-w-3xl items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {(scanning || loadingCand) && <ScanSkeleton stage={loadingCand ? 'dossier' : scanStage} />}

        {!scanning && result?.removed && (
          <div className="card mx-auto max-w-2xl p-8 text-center animate-fade-up">
            <Lock className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">Listing removed by owner request</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              This identifier or profile has been opted out of সন্ধান and is suppressed from display and caching.
            </p>
          </div>
        )}

        {!scanning && result && !result.removed && (
          <>
            {result.tier1 && (
              <Tier1Card
                tier1={result.tier1}
                phoneOnly={result.phoneOnly}
                hasCandidates={(result.candidates || []).length > 0}
              />
            )}
            <CandidatePicker
              candidates={result.candidates}
              relaxed={result.relaxed}
              demo={result.demo?.search}
              onSelect={unlockDossier}
              loadingId={loadingCand}
            />
          </>
        )}
      </section>
    </div>
  );
}
