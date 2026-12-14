import { useRef, useState } from 'react';
import { Search, SlidersHorizontal, ImagePlus, X, ExternalLink, Fingerprint, Sparkles } from 'lucide-react';
import { CLUE_FIELDS, detectInputType, INPUT_TYPE_LABELS } from '../../shared/inputs.js';

export default function SearchBar({ onSearch, onSelfAudit, busy = false }) {
  const [mode, setMode] = useState('quick'); // 'quick' | 'multi'
  const [query, setQuery] = useState('');
  const [clues, setClues] = useState({});
  const [photo, setPhoto] = useState(null); // { url, name }
  const fileRef = useRef(null);

  const detected = detectInputType(query);
  const typeLabel = INPUT_TYPE_LABELS[detected];

  const activeClues = CLUE_FIELDS.filter((f) => (clues[f.key] || '').trim());

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photo?.url) URL.revokeObjectURL(photo.url);
    setPhoto({ url: URL.createObjectURL(file), name: file.name });
  };

  const clearPhoto = () => {
    if (photo?.url) URL.revokeObjectURL(photo.url);
    setPhoto(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const submitQuick = (e) => {
    e.preventDefault();
    if (!query.trim() || busy) return;
    onSearch({ mode: 'quick', query: query.trim() });
  };

  const submitMulti = (e) => {
    e.preventDefault();
    if (!activeClues.length || busy) return;
    onSearch({ mode: 'multi', clues });
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Mode toggle pills */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setMode('quick')}
          className={`chip cursor-pointer px-3.5 py-1.5 text-xs font-semibold transition ${
            mode === 'quick'
              ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <Search className="h-3.5 w-3.5" /> দ্রুত খুঁজুন (Quick Search)
        </button>
        <button
          type="button"
          onClick={() => setMode('multi')}
          className={`chip cursor-pointer px-3.5 py-1.5 text-xs font-semibold transition ${
            mode === 'multi'
              ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> ক্লু দিয়ে খুঁজুন (Multi-Clue Search)
        </button>
      </div>

      {/* Quick Search */}
      {mode === 'quick' && (
        <form onSubmit={submitQuick} className="card p-2.5 sm:p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                className="w-full rounded-xl bg-transparent py-3 pl-10 pr-28 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white"
                placeholder="Name, phone (017…), email, or @username — নাম, ফোন বা ইমেইল লিখুন"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                disabled={busy}
              />
              {detected !== 'empty' && (
                <span className="chip pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 border-brand-200 bg-brand-50 text-[11px] text-brand-700 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300">
                  {typeLabel.en}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              <button
                type="button"
                className="btn-secondary !px-3 !py-3"
                title="Reverse image lookup (stays on your device)"
                onClick={() => fileRef.current?.click()}
              >
                <ImagePlus className="h-4.5 w-4.5" />
                <span className="sm:hidden">Photo</span>
              </button>
              <button type="submit" className="btn-primary flex-1 !px-5 !py-3 sm:flex-none" disabled={busy || !query.trim()}>
                {busy ? 'Scanning…' : 'Search'}
              </button>
            </div>
          </div>

          {/* Local photo reverse-image helper */}
          {photo && (
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50 sm:flex-row sm:items-center">
              <img src={photo.url} alt="Selected preview" className="h-16 w-16 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{photo.name}</p>
                  <button type="button" className="btn-ghost !p-1" onClick={clearPhoto} aria-label="Remove photo">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Your photo never leaves your device. Open a reverse-image engine below and upload it there:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { name: 'Google Lens', url: 'https://lens.google.com/' },
                    { name: 'Yandex Images', url: 'https://yandex.com/images/' },
                    { name: 'TinEye', url: 'https://tineye.com/' },
                    { name: 'Bing Visual Search', url: 'https://www.bing.com/visualsearch' },
                  ].map((eng) => (
                    <a
                      key={eng.name}
                      href={eng.url}
                      target="_blank"
                      rel="noreferrer"
                      className="chip border-slate-200 bg-white text-slate-700 hover:border-brand-300 hover:text-brand-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {eng.name} <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Multi-Clue Builder */}
      {mode === 'multi' && (
        <form onSubmit={submitMulti} className="card p-5 text-left animate-fade-up">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Multi-Clue Cross-Check Builder</h2>
              <p className="hint-bn">যতটুকু জানেন ততটুকু লিখুন — সব ঘর পূরণ করা বাধ্যতামূলক নয়</p>
            </div>
            {activeClues.length > 0 && (
              <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => setClues({})}>
                Clear all
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {CLUE_FIELDS.map((f) => (
              <div key={f.key}>
                <label className="label" htmlFor={`clue-${f.key}`}>
                  {f.en} <span className="hint-bn ml-1">· {f.bn}</span>
                </label>
                <input
                  id={`clue-${f.key}`}
                  className="input"
                  placeholder={f.placeholder}
                  value={clues[f.key] || ''}
                  onChange={(e) => setClues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  disabled={busy}
                />
              </div>
            ))}
          </div>

          {/* Active Clues pill bar */}
          {activeClues.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Active clues:</span>
              {activeClues.map((f) => (
                <span key={f.key} className="chip border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300">
                  {f.label}: {clues[f.key].trim()}
                  <button
                    type="button"
                    onClick={() => setClues((prev) => ({ ...prev, [f.key]: '' }))}
                    aria-label={`Remove ${f.label}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy || !activeClues.length}>
              <Sparkles className="h-4 w-4" />
              {busy ? 'Cross-checking…' : `Cross-check ${activeClues.length || ''} clue${activeClues.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </form>
      )}

      {/* Self-Audit CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
        <button
          type="button"
          className="btn-secondary !rounded-full !px-4 !py-2 text-xs"
          onClick={() => onSelfAudit?.(query.trim() || clues.name || '')}
          disabled={busy}
        >
          <Fingerprint className="h-4 w-4 text-brand-600" />
          নিজের ডিজিটাল ফুটপ্রিন্ট দেখুন / Audit My Own Footprint
        </button>
      </div>
    </div>
  );
}
