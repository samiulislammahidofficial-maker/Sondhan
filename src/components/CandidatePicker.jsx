import { Sparkles, Check, ExternalLink, Info, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function CandidatePicker({
  candidates = [],
  relaxed = false,
  demo = false,
  onSelect,
  loadingId = null,
}) {
  const { user } = useAuth();

  if (!candidates.length) {
    return (
      <div className="card mx-auto max-w-3xl p-8 text-center animate-fade-up">
        <p className="text-base font-bold text-slate-900 dark:text-white">No public web profiles matched</p>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Private or locked accounts are never accessed. Try fewer clues, check the spelling, or search with a name + city.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Select the right public profile ({candidates.length} matches)
          </h2>
          <p className="hint-bn">সঠিক প্রোফাইলটি নির্বাচন করুন এবং সম্পূর্ণ এআই সিভি ডসিয়ার দেখুন</p>
        </div>
        {demo && (
          <span className="chip border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            Demo data (add SERPER_API_KEY for live web search)
          </span>
        )}
      </div>

      {relaxed && (
        <div className="flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50/70 px-3.5 py-2.5 text-xs text-brand-900 dark:border-brand-900 dark:bg-brand-950/30 dark:text-brand-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <span>
            <strong>Progressive relaxation used:</strong> Strict matching returned few results, so we also cross-checked clue pairs and ranked candidates by clue overlap.
          </span>
        </div>
      )}

      <div className="space-y-3">
        {candidates.map((c) => (
          <div key={c.id} className="card flex flex-col justify-between gap-4 p-5 transition hover:border-brand-200 dark:hover:border-brand-800 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Globe className="h-3 w-3 text-brand-500" /> {c.platform}
                </span>
                <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                  {c.matchedCount}/{c.totalClues} clues matched
                </span>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 truncate text-xs text-slate-400 hover:text-brand-600"
                >
                  {c.domain} <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">{c.displayName}</h3>
              {c.snippet && <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{c.snippet}</p>}

              {c.matchedClues?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {c.matchedClues.map((m) => (
                    <span
                      key={`${m.key}-${m.label}`}
                      className={`chip ${
                        m.matched
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      {m.label} {m.matched && <Check className="h-3 w-3" />}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="shrink-0">
              <button
                className="btn-primary w-full sm:w-auto"
                disabled={!!loadingId}
                onClick={() => onSelect(c)}
              >
                <Sparkles className="h-4 w-4" />
                {loadingId === c.id ? 'Compiling…' : user ? 'View Full AI CV & PDF' : 'Unlock Full AI CV & PDF'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
