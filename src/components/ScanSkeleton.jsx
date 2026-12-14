import { useEffect, useState } from 'react';
import { CheckCircle2, LoaderCircle } from 'lucide-react';

const STEPS = [
  { en: 'Checking public metadata…', bn: 'প্রকাশ্য মেটাডেটা যাচাই করা হচ্ছে…' },
  { en: 'Cross-checking clues…', bn: 'ক্লুগুলো মিলিয়ে দেখা হচ্ছে…' },
  { en: 'Compiling CV Dossier…', bn: 'সিভি ডসিয়ার তৈরি করা হচ্ছে…' },
];

export default function ScanSkeleton({ stage = 'candidates' }) {
  const [step, setStep] = useState(stage === 'dossier' ? 2 : 0);

  useEffect(() => {
    if (stage === 'dossier') {
      setStep(2);
      return;
    }
    setStep(0);
    const t1 = setTimeout(() => setStep(1), 650);
    return () => clearTimeout(t1);
  }, [stage]);

  const visibleSteps = stage === 'dossier' ? STEPS : STEPS.slice(0, 2);

  return (
    <div className="card mx-auto max-w-3xl p-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {visibleSteps.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <div key={s.en} className="flex items-center gap-2.5">
              {done ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
              ) : active ? (
                <LoaderCircle className="h-5 w-5 shrink-0 animate-spin text-brand-600" />
              ) : (
                <span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-200 dark:border-slate-700" />
              )}
              <div>
                <p className={`text-sm font-semibold ${active || done ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>{s.en}</p>
                <p className="hint-bn text-xs">{s.bn}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 space-y-3">
        <div className="skeleton h-5 w-2/5" />
        <div className="skeleton h-20 w-full" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-24 w-full" />
        </div>
      </div>
    </div>
  );
}
