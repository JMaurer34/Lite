/**
 * Anonymous usage summary in /lite/next?s=<base64url JSON>.
 * Matches ace-mvp src/wake-lite/funnel/usage-estimates.ts and docs/wake-lite/funnel.md (wire v1).
 * The connector only sends numbers and a tool code, never free text.
 */
const MAX_BYTES = 2048;
const MAX_NUMBER = 1_000_000;

export const COUNT_FIELDS = {
  it: 'Items triaged',
  if: 'Issues flagged',
  cr: 'Rows checked',
  lc: 'Locations compared',
  bp: 'Benchmarks pulled',
  c: 'Wake Lite uses',
} as const;

export type CountField = keyof typeof COUNT_FIELDS;

export interface NextStats {
  counts: Partial<Record<CountField, number>>;
  minutes_saved: number;
  pro_line?: string;
  keys: string[];
}

/* Same cadence as WAKE_LITE_USAGE_ESTIMATE_CONFIG in the connector */
const DAILY_TOOLS = ['cl', 'cc'];

const own = (o: Record<string, unknown>, k: string) =>
  Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;

/** Out-of-range values are dropped rather than changed, so the page only shows what was sent. */
function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX_NUMBER ? v : undefined;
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

    if (own(o, 'v') !== 1) return null;
    const t = own(o, 't');
    const c = num(own(o, 'c'));
    const m = num(own(o, 'm'));
    if (typeof t !== 'string' || t.length > 8 || c === undefined || m === undefined) return null;

    const out: NextStats = { counts: {}, minutes_saved: m, keys: ['m'] };
    for (const k of Object.keys(COUNT_FIELDS) as CountField[]) {
      const v = num(own(o, k));
      if (v !== undefined) { out.counts[k] = v; out.keys.push(k); }
    }

    const p = num(own(o, 'p'));
    const locs = out.counts.lc;
    const cadence = DAILY_TOOLS.includes(t) ? 'daily' : 'weekly';
    if (t === 'cl' && locs !== undefined && locs >= 2) {
      out.pro_line = 'this would run daily across all ' + formatStat(locs) + ' locations (estimated).';
      out.keys.push('pro_line');
    } else if (p !== undefined && p > 0) {
      out.pro_line = m > 0
        ? 'this would run ' + cadence + ', about ' + formatStat(m * p) + ' ' + minuteWord(m * p) + ' a month at this rate (estimated).'
        : 'this would run ' + cadence + ' on your live data.';
      out.keys.push('pro_line');
    }
    return out;
  } catch {
    return null;
  }
}

export function formatStat(n: number): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 });
}
export function minuteWord(n: number): string {
  return n === 1 ? 'minute' : 'minutes';
}
