export default function Privacy() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Privacy Policy</h1>
      <p className="mt-1 text-xs text-slate-400">Last updated: {new Date().toISOString().slice(0, 10)}</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p><strong>সন্ধান (Sondhan)</strong> only aggregates publicly accessible web snippets, telecom prefix metadata, and opt-in community trust reports. We never access private, locked, or password-protected accounts, and we never track SIM/GPS locations.</p>
        <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">What we store</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Hashed IPs for guest quota:</strong> Guest IP addresses are hashed with SHA-256 and a server salt solely to enforce the 3-search/24h free quota. Raw IPs are never stored.</li>
          <li><strong>Account info:</strong> If you sign in with Google or Email, Firebase Authentication manages your credentials and Firestore stores your daily scan count.</li>
          <li><strong>7-day dossier cache:</strong> Compiled dossiers are cached for up to 7 days to reduce duplicate API calls, and are immediately purged if an opt-out request is submitted.</li>
          <li><strong>Photos:</strong> Any image selected for reverse-image lookup stays strictly in your browser and is never uploaded to our servers.</li>
        </ul>
        <h2 className="pt-2 text-base font-bold text-slate-900 dark:text-white">Your right to opt out</h2>
        <p>Anyone can suppress their listing at any time via the <a className="link" href="/opt-out">Remove My Listing (Opt-Out)</a> page. Opted-out identifiers and URLs are hashed into our blocklist and immediately suppressed.</p>
      </div>
    </article>
  );
}
