import { useState } from 'react';
import { Phone, Mail, AtSign, ExternalLink, CheckCircle2, XCircle, Info } from 'lucide-react';
import TrustMeterCard from './TrustMeterCard.jsx';

export default function Tier1Card({ tier1, phoneOnly = false, hasCandidates = false }) {
  const [tags, setTags] = useState(tier1?.communityTags || []);
  const [trust, setTrust] = useState(tier1?.trust || null);

  if (!tier1) return null;
  const { phone, email, username, profiles = [] } = tier1;

  const tagTarget = phone
    ? { type: 'phone', value: phone.e164 || phone.input }
    : email
      ? { type: 'email', value: email.input }
      : username
        ? { type: 'username', value: username.input }
        : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4 animate-fade-up">
      <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <div className="card p-5">
          <h3 className="card-title">Instant Tier-1 Intelligence</h3>
          <p className="hint-bn mt-0.5">তাৎক্ষণিক মেটাডেটা যাচাই (বিনামূল্যে)</p>

          <div className="mt-4 space-y-3 text-sm">
            {phone && (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <Phone className="h-4 w-4 text-brand-600" />
                  <span>{phone.formatted || phone.input}</span>
                  {phone.valid ? (
                    <span className="chip border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">Valid</span>
                  ) : (
                    <span className="chip border-rose-200 bg-rose-50 text-rose-700">Invalid format</span>
                  )}
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-3">
                  <div><dt className="text-slate-400">Country</dt><dd className="font-semibold">{phone.country || 'Unknown'}</dd></div>
                  <div><dt className="text-slate-400">Carrier</dt><dd className="font-semibold">{phone.carrier || '—'}</dd></div>
                  <div><dt className="text-slate-400">Line type</dt><dd className="font-semibold">{phone.lineType || '—'}</dd></div>
                </dl>
                {phone.note && <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">{phone.note}</p>}
              </div>
            )}

            {email && (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center gap-3">
                  {email.avatarUrl && (
                    <img src={email.avatarUrl} alt="" className="h-10 w-10 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                      <Mail className="h-4 w-4 shrink-0 text-brand-600" />
                      <span className="truncate">{email.input}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        {email.mxValid === true ? (
                          <><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Mail server active (MX)</>
                        ) : email.mxValid === false ? (
                          <><XCircle className="h-3.5 w-3.5 text-rose-500" /> No MX records</>
                        ) : (
                          <>MX check unavailable</>
                        )}
                      </span>
                      {email.isDisposable && (
                        <span className="chip border-rose-200 bg-rose-50 text-rose-700">Disposable email</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {username && (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <AtSign className="h-4 w-4 text-brand-600" />
                  <span>@{username.input}</span>
                </div>
                {profiles.length === 0 && (
                  <p className="mt-1 text-xs text-slate-500">No public GitHub, Reddit or DEV profile matched this exact handle.</p>
                )}
              </div>
            )}

            {profiles.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-500">Matched public developer/community profiles</p>
                <div className="space-y-1.5">
                  {profiles.map((p) => (
                    <a
                      key={p.url}
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs transition hover:border-brand-300 hover:bg-brand-50/40 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2 truncate">
                        {p.avatarUrl && <img src={p.avatarUrl} alt="" className="h-6 w-6 rounded-full" referrerPolicy="no-referrer" />}
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{p.platform}</span>
                        <span className="truncate text-slate-500">@{p.handle}{p.detail ? ` · ${p.detail}` : ''}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {phoneOnly && !hasCandidates && (
              <div className="flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50/60 p-3 text-xs text-brand-900 dark:border-brand-900 dark:bg-brand-950/30 dark:text-brand-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                <span>
                  No publicly indexed web pages matched this phone number yet. Private personal numbers that were never posted online won't appear on Google — you can still check/add a Community Tag or combine clues in Multi-Clue Search.
                </span>
              </div>
            )}
          </div>
        </div>

        <TrustMeterCard
          trust={trust}
          tags={tags}
          tagTarget={tagTarget}
          onTagsUpdated={(newTags, newTrust) => {
            setTags(newTags);
            if (newTrust) setTrust(newTrust);
          }}
        />
      </div>
    </div>
  );
}
