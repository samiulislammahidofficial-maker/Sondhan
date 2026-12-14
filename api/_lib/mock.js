/**
 * Demo data used when SERPER_API_KEY / GEMINI_API_KEY are not configured.
 * All URLs point to the reserved `example.com` domain so nothing links to a real person.
 */
import { splitInterests } from '../../shared/inputs.js';

const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'person';

const titleCase = (s) => String(s).replace(/\b\w/g, (c) => c.toUpperCase());

export function isPrivateDemoName(name) {
  return /private|minimal|nobody/i.test(String(name || ''));
}

function termsOf(query) {
  return [...String(query).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

function demoResultsFor(query) {
  const terms = termsOf(query);
  const name = terms[0] || 'Demo Person';
  if (isPrivateDemoName(name)) return [];
  const extras = terms.slice(1);
  const s = slug(name);
  const N = titleCase(name);
  const ctx = extras.join(' · ');
  const base = 'https://example.com/demo';
  const all = [
    {
      title: `${N} - Software Engineer${extras[0] ? ` | ${extras[0]}` : ''} | LinkedIn`,
      link: `${base}/linkedin/${s}`,
      platformHint: 'LinkedIn',
      snippet: `${N}. Software Engineer at Pathao. ${ctx ? `${ctx}. ` : ''}Dhaka, Bangladesh. 500+ connections. Experience: Pathao, BJIT. Education: BUET.`,
    },
    {
      title: `${s.replace(/-/g, '')} (${N}) · GitHub`,
      link: `${base}/github/${s}`,
      platformHint: 'GitHub',
      snippet: `${N} — ${extras.find((e) => /robot|code|ai|web|dev/i.test(e)) || 'open-source'} enthusiast. 42 repositories. Dhaka, Bangladesh.`,
    },
    {
      title: `${N} wins runner-up at National Robotics Olympiad 2024 - The Daily Demo`,
      link: `${base}/news/robotics-olympiad-${s}`,
      platformHint: 'News',
      snippet: `A team led by ${N}${extras[0] ? ` from ${extras[0]}` : ''} secured runner-up position at the National Robotics Olympiad 2024 held in Dhaka.`,
    },
    {
      title: `Alumni Spotlight: ${N}${extras[0] ? ` — ${extras[0]}` : ''}`,
      link: `${base}/alumni/${s}`,
      platformHint: 'Academic',
      snippet: `${N} (Batch 2016) shares memories of the school cricket team and debating club. ${ctx}`,
    },
    {
      title: `${N} – Medium`,
      link: `${base}/medium/@${s}`,
      platformHint: 'Medium',
      snippet: `Read writing from ${N} on Medium. Writes about cricket analytics, photography and building products in Bangladesh.`,
    },
    {
      title: `Speakers — Dhaka Tech Summit 2025`,
      link: `${base}/events/dhaka-tech-summit-2025`,
      platformHint: 'Web',
      snippet: `${N}, Software Engineer, will speak on "Scaling ride-sharing APIs" at Dhaka Tech Summit 2025, 14 March 2025.`,
    },
  ];
  // Make strict multi-clue queries sparse, so the relaxation cascade is visible in demo mode.
  if (terms.length >= 4) return all.slice(0, 1).map((r, i) => ({ ...r, position: i + 1, date: null }));
  if (/site:/.test(query)) return [all[0], all[1], all[4]].map((r, i) => ({ ...r, position: i + 1, date: null }));
  return all.map((r, i) => ({ ...r, position: i + 1, date: null }));
}

export async function mockSearchMany(queries) {
  await new Promise((r) => setTimeout(r, 450));
  return queries.map(demoResultsFor);
}

export function mockDossier({ candidate, clues, mode }) {
  const name = titleCase(candidate?.displayName?.replace(/\s*[-|].*$/, '') || clues?.name || 'Demo Person');
  const s = slug(name);
  const base = 'https://example.com/demo';
  if (isPrivateDemoName(name)) {
    return {
      querySummary: `Public footprint research for "${name}"`,
      matchedClues: [],
      footprintLevel: 'MINIMAL_OR_PRIVATE',
      confidenceScore: 10,
      trustMeter: { status: 'NEUTRAL', score: 55, flags: [] },
      profile: { fullName: name, headline: null, location: null, avatarUrl: null, summary: 'No public web records were found for this person.' },
      contactIntel: {},
      privacyAudit: {
        exposureScore: 5,
        exposedItems: [],
        hardeningTips: ['Your public footprint is minimal. Keep social profiles set to private and review tagged photos periodically.'],
      },
      sources: [],
    };
  }
  const school = clues?.schoolOrCollege || 'Notre Dame College';
  const uni = clues?.university || 'BUET, CSE';
  const work = clues?.workplaceOrClub || 'Pathao';
  const city = clues?.cityOrArea || 'Dhaka';
  const interests = splitInterests(clues?.interestsOrKeywords || 'Cricket, Robotics, Photography');
  const src = {
    li: `${base}/linkedin/${s}`,
    gh: `${base}/github/${s}`,
    news: `${base}/news/robotics-olympiad-${s}`,
    alumni: `${base}/alumni/${s}`,
    medium: `${base}/medium/@${s}`,
    summit: `${base}/events/dhaka-tech-summit-2025`,
  };
  return {
    querySummary: `Public footprint research for "${name}"${clues?.schoolOrCollege ? ` (${clues.schoolOrCollege})` : ''}`,
    matchedClues: ['Name', ...(clues?.schoolOrCollege ? ['School'] : []), ...interests.slice(0, 2)],
    footprintLevel: 'HIGH',
    confidenceScore: 82,
    trustMeter: { status: 'TRUSTED', score: 78, flags: [] },
    profile: {
      fullName: name,
      headline: `Software Engineer at ${work}`,
      location: `${city}, Bangladesh`,
      avatarUrl: null,
      summary: `${name} is a software engineer based in ${city} with a public professional profile, open-source activity and published articles. Public mentions include a robotics competition result and a conference talk.`,
    },
    contactIntel: { communityTags: [] },
    education: [
      { institution: uni.split(',')[0].trim(), degree: uni.includes(',') ? `BSc, ${uni.split(',')[1].trim()}` : 'BSc', period: '2017 – 2021', sourceUrl: src.li },
      { institution: school, degree: 'HSC', period: '2014 – 2016', sourceUrl: src.alumni },
    ],
    experience: [
      { role: 'Software Engineer', organization: work, period: '2022 – Present', sourceUrl: src.li },
      { role: 'Junior Developer', organization: 'BJIT', period: '2021 – 2022', sourceUrl: src.li },
    ],
    achievements: [
      { title: 'Runner-up, National Robotics Olympiad 2024', context: 'Team lead', sourceUrl: src.news },
      { title: '42 public open-source repositories', context: 'GitHub', sourceUrl: src.gh },
    ],
    pointsOfInterest: interests.map((t, i) => ({
      topic: t,
      evidence: i === 0 ? 'Mentions the school team in an alumni spotlight.' : `Writes or posts publicly about ${t.toLowerCase()}.`,
      sourceUrl: i === 0 ? src.alumni : src.medium,
    })),
    publicEventsAndAppearances: [
      { eventOrPlace: 'Dhaka Tech Summit 2025', context: 'Listed speaker: "Scaling ride-sharing APIs"', date: '14 Mar 2025', sourceUrl: src.summit },
      { eventOrPlace: 'National Robotics Olympiad 2024', context: 'Competition finalist (runner-up)', date: '2024', sourceUrl: src.news },
    ],
    icebreakers: [
      { angle: 'Conference talk', message: `Hi ${name.split(' ')[0]}, I came across your Dhaka Tech Summit talk on scaling ride-sharing APIs — would love to hear how you approached rate limiting.` },
      { angle: 'Shared interest', message: `Saw your Medium post on ${interests[0]?.toLowerCase() || 'cricket'} analytics — really enjoyed it! Are you working on anything similar right now?` },
      { angle: 'Robotics', message: `Congrats on the Robotics Olympiad result! I'm mentoring a student team and would value a quick tip or two.` },
    ],
    socialProfiles: [
      { platform: 'LinkedIn', url: src.li, handle: s },
      { platform: 'GitHub', url: src.gh, handle: s.replace(/-/g, '') },
      { platform: 'Medium', url: src.medium, handle: `@${s}` },
    ],
    privacyAudit: {
      exposureScore: mode === 'self' ? 64 : 58,
      exposedItems: ['Current employer and job title', 'School and graduation batch', 'City of residence', 'Event appearances with dates'],
      hardeningTips: [
        'Hide your school batch / graduation year on LinkedIn to reduce security-question guessing.',
        'Remove your city from your GitHub profile if you do not need it publicly.',
        'Ask event organizers to omit personal contact details from speaker pages.',
        'Enable 2-step verification on all accounts that are discoverable by name.',
      ],
    },
    sources: [
      { title: `${name} | LinkedIn (demo)`, url: src.li },
      { title: `${name} · GitHub (demo)`, url: src.gh },
      { title: 'National Robotics Olympiad 2024 (demo)', url: src.news },
      { title: 'Alumni Spotlight (demo)', url: src.alumni },
      { title: `${name} – Medium (demo)`, url: src.medium },
      { title: 'Dhaka Tech Summit 2025 Speakers (demo)', url: src.summit },
    ],
  };
}
