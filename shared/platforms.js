/** Maps a URL to a friendly platform name (used by both API and UI). */
const RULES = [
  [/linkedin\.com/, 'LinkedIn'],
  [/github\.com/, 'GitHub'],
  [/facebook\.com|fb\.com/, 'Facebook'],
  [/instagram\.com/, 'Instagram'],
  [/(^|\.)x\.com|twitter\.com/, 'X / Twitter'],
  [/youtube\.com|youtu\.be/, 'YouTube'],
  [/behance\.net/, 'Behance'],
  [/dribbble\.com/, 'Dribbble'],
  [/medium\.com/, 'Medium'],
  [/dev\.to/, 'DEV'],
  [/reddit\.com/, 'Reddit'],
  [/researchgate\.net/, 'ResearchGate'],
  [/scholar\.google/, 'Google Scholar'],
  [/kaggle\.com/, 'Kaggle'],
  [/stackoverflow\.com/, 'Stack Overflow'],
  [/codeforces\.com/, 'Codeforces'],
  [/leetcode\.com/, 'LeetCode'],
  [/tiktok\.com/, 'TikTok'],
  [/prothomalo|thedailystar|bdnews24|dhakatribune|tbsnews|jugantor|kalerkantho|samakal|newagebd|bbc\.|aljazeera/, 'News'],
  [/\.edu(\.|$)|\.ac\.bd/, 'Academic'],
];

export function platformOf(url) {
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return 'Web';
  }
  for (const [re, name] of RULES) if (re.test(host)) return name;
  return 'Web';
}

export function domainOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export const SOCIAL_PLATFORMS = new Set([
  'LinkedIn', 'GitHub', 'Facebook', 'Instagram', 'X / Twitter', 'YouTube', 'Behance', 'Dribbble',
  'Medium', 'DEV', 'Reddit', 'ResearchGate', 'Google Scholar', 'Kaggle', 'Stack Overflow',
  'Codeforces', 'LeetCode', 'TikTok',
]);
