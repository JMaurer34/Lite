/**
 * Where a visitor came from, kept for this browser tab only (sessionStorage)
 * and saved only if they leave an email. First touch wins within the visit.
 *
 * Links use standard utm_ tags plus:
 *   a = which hero message to show (see HERO in lite.config.ts)
 */
import { HERO } from '../lite.config';

const KEY = 'wake-lite-attribution';
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

export interface Attribution {
  angle: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  referrer: string | null;
}

let cached: Attribution | null = null;

function save(a: Attribution) {
  try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch { /* storage can be blocked */ }
}

export function getAttribution(): Attribution {
  if (cached) return cached;
  try {
    const stored = sessionStorage.getItem(KEY);
    if (stored) cached = JSON.parse(stored) as Attribution;
  } catch { /* fall through to reading the address */ }

  const q = new URLSearchParams(window.location.search);
  const clip = (v: string | null) => (v ? v.slice(0, 120) : null);

  if (!cached) {
    let referrer: string | null = null;
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : '';
      if (host && host !== window.location.hostname) referrer = host;
    } catch { /* unreadable referrer */ }
    const a = q.get('a') ?? '';
    const utm = Object.fromEntries(UTM.map((k) => [k, clip(q.get(k))]));
    cached = {
      ...utm,
      angle: Object.prototype.hasOwnProperty.call(HERO, a) ? a : 'test',
      referrer,
    } as Attribution;
  }
  save(cached);
  return cached;
}
