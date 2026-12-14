export default function Terms() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Terms of Service</h1>
      <p className="mt-1 text-xs text-slate-400">Last updated: {new Date().toISOString().slice(0, 10)}</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>By using <strong>সন্ধান (Sondhan)</strong>, you agree to use this service strictly for lawful, ethical purposes: professional/recruiter research, anti-scam verification, or auditing your own digital footprint.</p>
        <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">Strictly prohibited uses</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Stalking, harassment, intimidation, blackmail, or doxxing of any individual.</li>
          <li>Unlawful background checks, discriminatory screening, or credit/housing/employment decisions regulated by law without consent.</li>
          <li>Automated scraping, bot abuse, or bypassing guest/account rate limits.</li>
          <li>Submitting false or defamatory community scam tags.</li>
        </ul>
        <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">No warranty of accuracy</h2>
        <p>Dossiers are synthesized from third-party public web snippets and may refer to different individuals sharing a common name. Always verify information independently before acting on it.</p>
      </div>
    </article>
  );
}
