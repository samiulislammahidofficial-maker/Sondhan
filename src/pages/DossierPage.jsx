import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Printer, MapPin, Check, ExternalLink, GraduationCap, Briefcase, Award,
  Sparkles, Calendar, MessageSquare, Copy, ShieldAlert, ChevronDown, ChevronUp, Lock,
  Globe, Phone, Mail, CheckCircle2, XCircle,
} from 'lucide-react';
import { LogoMark } from '../components/Logo.jsx';
import TrustMeterCard from '../components/TrustMeterCard.jsx';

const FOOTPRINT_BADGE = {
  HIGH: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300',
  MODERATE: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300',
  MINIMAL_OR_PRIVATE: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function DossierPage() {
  const payload = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('sondhan-last-dossier') || 'null');
    } catch {
      return null;
    }
  }, []);

  const [dossier, setDossier] = useState(payload?.dossier || null);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [activeInterest, setActiveInterest] = useState(null);
  const [showPrivacy, setShowPrivacy] = useState(payload?.mode === 'self');
  const [showSources, setShowSources] = useState(false);

  if (!dossier) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">No dossier loaded</h1>
        <p className="mt-2 text-sm text-slate-500">Run a search from the home page and select a candidate to view a CV dossier.</p>
        <Link to="/" className="btn-primary mt-5 inline-flex">
          <ArrowLeft className="h-4 w-4" /> Back to Search
        </Link>
      </div>
    );
  }

  const { profile, contactIntel, trustMeter } = dossier;
  const isPrivate = dossier.footprintLevel === 'MINIMAL_OR_PRIVATE';
  const initials = (profile.fullName || 'S').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const optOutParams = new URLSearchParams();
  if (profile.fullName) optOutParams.set('name', profile.fullName);
  if (payload?.queryHash) optOutParams.set('hash', payload.queryHash);
  if (payload?.candidate?.url) optOutParams.set('url', payload.candidate.url);

  const tagTarget = payload?.clues?.phone
    ? { type: 'phone', value: payload.clues.phone }
    : payload?.clues?.emailOrHandle
      ? { type: payload.clues.emailOrHandle.includes('@') ? 'email' : 'username', value: payload.clues.emailOrHandle }
      : null;

  const copyIcebreaker = (text, idx) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top bar (no-print) */}
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link to="/" className="btn-ghost !px-3">
          <ArrowLeft className="h-4 w-4" /> Back to Search
        </Link>
        <div className="flex items-center gap-2">
          {payload?.demo?.search && (
            <span className="chip border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
              Demo Dossier
            </span>
          )}
          {payload?.cached && (
            <span className="chip border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              Cached (7-day)
            </span>
          )}
          <button className="btn-primary" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Download CV as PDF
          </button>
        </div>
      </div>

      {/* Top Banner */}
      <div className="card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.fullName || ''} className="h-16 w-16 rounded-2xl border border-slate-200 object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-xl font-bold text-white">
                {initials}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{profile.fullName || 'Unknown Subject'}</h1>
                <span className={`chip ${FOOTPRINT_BADGE[dossier.footprintLevel] || FOOTPRINT_BADGE.MINIMAL_OR_PRIVATE}`}>
                  {dossier.footprintLevel.replace(/_/g, ' ')}
                </span>
                <span className="chip border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300">
                  Confidence {dossier.confidenceScore}%
                </span>
              </div>
              {profile.headline && <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">{profile.headline}</p>}
              {profile.location && (
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> {profile.location}
                </p>
              )}
            </div>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <LogoMark className="h-8 w-8" />
            <span className="font-bangla text-lg font-bold text-slate-900 dark:text-white">সন্ধান</span>
          </div>
        </div>

        {dossier.matchedClues?.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
            <span className="font-semibold text-slate-400">Matched:</span>
            {dossier.matchedClues.map((c) => (
              <span key={c} className="chip border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                {c} <Check className="h-3 w-3" />
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Private / Minimal state */}
      {isPrivate && (
        <div className="card mt-6 border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-800 dark:bg-slate-900/60">
          <Lock className="mx-auto h-7 w-7 text-slate-400" />
          <h2 className="mt-2 text-base font-bold text-slate-900 dark:text-white">Private / Minimal Digital Footprint</h2>
          <p className="mx-auto mt-1 max-w-xl text-sm text-slate-500 dark:text-slate-400">
            No public web records were found. Private or locked social media profiles are never accessed.
          </p>
        </div>
      )}

      {/* Two-column CV body */}
      <div className="dossier-grid mt-6 grid gap-6 lg:grid-cols-[330px_1fr]">
        {/* Left Sidebar */}
        <aside className="space-y-5">
          <TrustMeterCard
            trust={trustMeter}
            tags={contactIntel.communityTags}
            tagTarget={tagTarget}
            onTagsUpdated={(newTags, newTrust) =>
              setDossier((d) => ({
                ...d,
                contactIntel: { ...d.contactIntel, communityTags: newTags },
                trustMeter: newTrust || d.trustMeter,
              }))
            }
          />

          {/* Contact & Telecom Intel */}
          {(contactIntel.carrier || contactIntel.emailValid !== null || contactIntel.isDisposableEmail !== null) && (
            <div className="card p-5">
              <h3 className="card-title"><Phone className="h-4 w-4 text-brand-600" /> Contact &amp; Telecom Intel</h3>
              <dl className="mt-3 space-y-2 text-xs">
                {contactIntel.carrier && (
                  <div className="flex justify-between"><dt className="text-slate-500">SIM Operator</dt><dd className="font-semibold">{contactIntel.carrier}</dd></div>
                )}
                {contactIntel.lineType && (
                  <div className="flex justify-between"><dt className="text-slate-500">Line Type</dt><dd className="font-semibold">{contactIntel.lineType}</dd></div>
                )}
                {contactIntel.emailValid !== null && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Email MX</dt>
                    <dd className="inline-flex items-center gap-1 font-semibold">
                      {contactIntel.emailValid ? <><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Active</> : <><XCircle className="h-3.5 w-3.5 text-rose-500" /> Invalid</>}
                    </dd>
                  </div>
                )}
                {contactIntel.isDisposableEmail !== null && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Disposable Email</dt>
                    <dd className="font-semibold">{contactIntel.isDisposableEmail ? 'Yes (Risk)' : 'No'}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          {/* Social Profiles */}
          {dossier.socialProfiles?.length > 0 && (
            <div className="card p-5">
              <h3 className="card-title"><Globe className="h-4 w-4 text-brand-600" /> Social Profiles</h3>
              <ul className="mt-3 space-y-2 text-xs">
                {dossier.socialProfiles.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer" className="print-url flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 transition hover:border-brand-300 dark:border-slate-700">
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {s.platform} {s.handle && <span className="font-normal text-slate-500">· {s.handle}</span>}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Points of Interest */}
          {dossier.pointsOfInterest?.length > 0 && (
            <div className="card p-5">
              <h3 className="card-title"><Sparkles className="h-4 w-4 text-brand-600" /> Points of Interest</h3>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {dossier.pointsOfInterest.map((p, i) => (
                  <button
                    key={`${p.topic}-${i}`}
                    type="button"
                    onClick={() => setActiveInterest(activeInterest === i ? null : i)}
                    className={`chip cursor-pointer transition ${
                      activeInterest === i
                        ? 'border-brand-500 bg-brand-600 text-white'
                        : 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300'
                    }`}
                  >
                    {p.topic}
                  </button>
                ))}
              </div>
              {activeInterest !== null && dossier.pointsOfInterest[activeInterest] && (
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  <p>{dossier.pointsOfInterest[activeInterest].evidence}</p>
                  <a href={dossier.pointsOfInterest[activeInterest].sourceUrl} target="_blank" rel="noreferrer" className="link mt-1 inline-flex items-center gap-1">
                    Source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Public Events & Appearances */}
          <div className="card p-5">
            <h3 className="card-title"><Calendar className="h-4 w-4 text-brand-600" /> Public Events &amp; Appearances</h3>
            {dossier.publicEventsAndAppearances?.length > 0 ? (
              <ul className="mt-3 space-y-3 border-l-2 border-brand-100 pl-3 text-xs dark:border-brand-900">
                {dossier.publicEventsAndAppearances.map((ev, i) => (
                  <li key={`${ev.eventOrPlace}-${i}`}>
                    <p className="font-semibold text-slate-900 dark:text-white">{ev.eventOrPlace}</p>
                    <p className="text-slate-600 dark:text-slate-300">{ev.context}</p>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                      {ev.date && <span>{ev.date}</span>}
                      <a href={ev.sourceUrl} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-0.5">
                        Source <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-slate-400">No public event mentions found.</p>
            )}
          </div>
        </aside>

        {/* Right Main CV Body */}
        <div className="space-y-5">
          {profile.summary && (
            <section className="card p-6">
              <h2 className="section-heading">Public Footprint Summary</h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{profile.summary}</p>
            </section>
          )}

          {dossier.experience?.length > 0 && (
            <section className="card p-6">
              <h2 className="section-heading"><Briefcase className="h-4.5 w-4.5 text-brand-600" /> Experience</h2>
              <ul className="space-y-4 border-l-2 border-slate-100 pl-4 dark:border-slate-800">
                {dossier.experience.map((e, i) => (
                  <li key={`${e.role}-${i}`} className="print-break-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{e.role}</h3>
                      {e.period && <span className="text-xs text-slate-400">{e.period}</span>}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{e.organization}</p>
                    <a href={e.sourceUrl} target="_blank" rel="noreferrer" className="link mt-0.5 inline-flex items-center gap-1 text-xs">
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {dossier.education?.length > 0 && (
            <section className="card p-6">
              <h2 className="section-heading"><GraduationCap className="h-4.5 w-4.5 text-brand-600" /> Education</h2>
              <ul className="space-y-4 border-l-2 border-slate-100 pl-4 dark:border-slate-800">
                {dossier.education.map((e, i) => (
                  <li key={`${e.institution}-${i}`} className="print-break-avoid">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{e.institution}</h3>
                      {e.period && <span className="text-xs text-slate-400">{e.period}</span>}
                    </div>
                    {e.degree && <p className="text-sm text-slate-600 dark:text-slate-300">{e.degree}</p>}
                    <a href={e.sourceUrl} target="_blank" rel="noreferrer" className="link mt-0.5 inline-flex items-center gap-1 text-xs">
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {dossier.achievements?.length > 0 && (
            <section className="card p-6">
              <h2 className="section-heading"><Award className="h-4.5 w-4.5 text-brand-600" /> Achievements &amp; Public Mentions</h2>
              <ul className="space-y-3">
                {dossier.achievements.map((a, i) => (
                  <li key={`${a.title}-${i}`} className="flex items-start justify-between gap-3 rounded-xl bg-slate-50/70 p-3 dark:bg-slate-800/40">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{a.title}</p>
                      {a.context && <p className="text-xs text-slate-500 dark:text-slate-400">{a.context}</p>}
                    </div>
                    <a href={a.sourceUrl} target="_blank" rel="noreferrer" className="link shrink-0 text-xs">
                      Source
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {dossier.icebreakers?.length > 0 && (
            <section className="no-print card p-6">
              <h2 className="section-heading"><MessageSquare className="h-4.5 w-4.5 text-brand-600" /> AI Icebreakers &amp; Outreach Openers</h2>
              <div className="space-y-3">
                {dossier.icebreakers.map((ib, i) => (
                  <div key={`${ib.angle}-${i}`} className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
                    <div className="flex items-center justify-between gap-2">
                      <span className="chip border-brand-200 bg-brand-50 text-brand-700 dark:border-brand-800 dark:bg-brand-950/60 dark:text-brand-300">{ib.angle}</span>
                      <button type="button" className="btn-ghost !px-2.5 !py-1 text-xs" onClick={() => copyIcebreaker(ib.message, i)}>
                        {copiedIdx === i ? <><Check className="h-3.5 w-3.5 text-emerald-500" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
                      </button>
                    </div>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">{ib.message}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Privacy Audit Panel */}
          {dossier.privacyAudit && (
            <section className="card p-6">
              <button
                type="button"
                className="flex w-full items-center justify-between text-left"
                onClick={() => setShowPrivacy((s) => !s)}
              >
                <span className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <ShieldAlert className="h-4.5 w-4.5 text-brand-600" />
                  Digital Footprint &amp; Privacy Audit
                  <span className="chip border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Exposure {dossier.privacyAudit.exposureScore}/100
                  </span>
                </span>
                {showPrivacy ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
              </button>

              {showPrivacy && (
                <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                  {dossier.privacyAudit.exposedItems?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Publicly visible items</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                        {dossier.privacyAudit.exposedItems.map((x) => <li key={x}>{x}</li>)}
                      </ul>
                    </div>
                  )}
                  {dossier.privacyAudit.hardeningTips?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Privacy-hardening tips</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                        {dossier.privacyAudit.hardeningTips.map((x) => <li key={x}>{x}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* All Verified Sources */}
          {dossier.sources?.length > 0 && (
            <section className="card p-6">
              <button type="button" className="flex w-full items-center justify-between text-left" onClick={() => setShowSources((s) => !s)}>
                <span className="text-sm font-bold text-slate-900 dark:text-white">All Verified Sources ({dossier.sources.length})</span>
                {showSources ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
              </button>
              {showSources && (
                <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                  {dossier.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1 break-all">
                        {s.title} <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Prominent Trust & Compliance Footer */}
      <div className="card mt-8 flex flex-col items-start justify-between gap-4 border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/70 sm:flex-row sm:items-center">
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Compiled strictly from publicly available web sources. Verify independently.
        </p>
        <Link to={`/opt-out?${optOutParams.toString()}`} className="no-print btn-secondary shrink-0 !py-2 text-xs">
          Is this you? Remove My Listing (Opt-Out)
        </Link>
      </div>
    </div>
  );
}
