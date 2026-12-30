/**
 * Anonymous usage summary in /lite/next?s=<base64url JSON>.
 * These field names are provisional: ace-mvp docs/wake-lite/funnel.md and its link builder
 * did not define this summary when the page was written.
 */
const MAX_BYTES = 2048;
const MAX_NUMBER = 1_000_000;

export const COUNT_FIELDS = {
  items_triaged: 'Items triaged',
  issues_flagged: 'Issues flagged',
  rows_checked: 'Rows checked',
  locations_compared: 'Locations compared',
} as const;

export type CountField = keyof typeof COUNT_FIELDS;
export type NumericStat = CountField | 'minutes_saved' | 'pro_minutes_saved';

export interface NextStats {
  counts: Partial<Record<CountField, number>>;
  minutes_saved?: number;
  /** Estimated minutes Wake Pro could have saved on the same work */
  pro_minutes_saved?: number;
  pro_line?: string;
  keys: string[];
}

const own = (o: Record<string, unknown>, k: string) =>
  Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;

/** Out-of-range values are dropped rather than changed, so the page only shows what was sent. */
function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_NUMBER ? v : undefined;
}

function plain(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ') // eslint-disable-line no-control-regex
    .replace(/\s*[\u2013\u2014]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^with pro\s*[:,]?\s*/i, '')
    .slice(0, 160)
    .trim();
  if (!s || /quickbooks|bank/i.test(s)) return undefined;
  return s;
}

export function readStats(search: string): NextStats | null {
  try {
    const raw = new URLSearchParams(search).get('s');
    if (!raw || raw.length > MAX_BYTES) return null;
    if (!/^[A-Za-z0-9_-]+={0,2}$/.test(raw)) return null;
    const body = raw.replace(/=+$/, '');
    if (body.length % 4 === 1) return null;
    const b64 = body.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const data: unknown = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const o = data as Record<string, unknown>;

    const out: NextStats = { counts: {}, keys: [] };
    const saved = num(own(o, 'minutes_saved'));
    if (saved !== undefined) { out.minutes_saved = saved; out.keys.push('minutes_saved'); }
    for (const k of Object.keys(COUNT_FIELDS) as CountField[]) {
      const v = num(own(o, k));
      if (v !== undefined) { out.counts[k] = v; out.keys.push(k); }
    }
    const proNum = num(own(o, 'pro_minutes_saved'));
    if (proNum !== undefined) { out.pro_minutes_saved = proNum; out.keys.push('pro_minutes_saved'); }
    const proLine = plain(own(o, 'pro_line'));
    if (proLine !== undefined) { out.pro_line = proLine; out.keys.push('pro_line'); }
    return out.keys.length ? out : null;
  } catch {
    return null;
  }
}

export const formatStat = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
export const minuteWord = (n: number) => (n === 1 ? 'minute' : 'minutes');
