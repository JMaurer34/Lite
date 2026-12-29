/**
 * Reads the funnel link: /lite/next?tool=…&signal=…&stage=…&utm_…&ref=…
 * Signal names come from the Wake Lite funnel (ace-mvp, src/wake-lite/funnel/signals.ts).
 * The short names from the build brief (cash, benchmarks, flags, repeat, weekly) are accepted too.
 */
export type NextSignal = 'cash' | 'multi_location' | 'benchmarks' | 'flags' | 'repeat' | 'near_limit' | 'walkthrough' | 'default';

const ALIASES: Record<string, NextSignal> = {
  cash: 'cash', cash_flow_risk: 'cash', triage_cash: 'cash',
  multi_location: 'multi_location', location_outlier: 'multi_location',
  benchmarks: 'benchmarks', benchmark: 'benchmarks', benchmark_gap: 'benchmarks',
  flags: 'flags', wake_examples: 'flags',
  repeat: 'repeat', weekly: 'repeat', triage_repeat: 'repeat',
  near_limit: 'near_limit', limit_reached: 'near_limit',
  walkthrough: 'walkthrough',
};

export interface NextParams {
  signal: NextSignal;
  /** The signal exactly as it arrived, or null */
  signalRaw: string | null;
  tool: string | null;
  toolLabel: string | null;
  stage: string | null;
  ref: string | null;
  utm: Record<string, string | null>;
}

const TOOLS: Record<string, string> = {
  search: 'Search',
  fetch: 'Fetch',
  triage_pasted_notes: 'Triage pasted notes',
  get_kpi_benchmarks: 'KPI benchmarks',
  check_cash_flow_csv: 'Cash flow check',
  compare_locations: 'Compare locations',
  what_wake_would_flag: 'What Wake would flag',
  request_wake_walkthrough: 'Walkthrough request',
};

const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const clip = (v: string | null) => (v && v.trim() ? v.trim().slice(0, 120) : null);

export function readNextParams(search: string): NextParams {
  const q = new URLSearchParams(search);
  const signalRaw = clip(q.get('signal'));
  const key = (signalRaw ?? '').toLowerCase();
  const tool = clip(q.get('tool'));
  return {
    signal: Object.prototype.hasOwnProperty.call(ALIASES, key) ? ALIASES[key] : 'default',
    signalRaw,
    tool,
    toolLabel: tool ? TOOLS[tool.toLowerCase()] ?? null : null,
    stage: clip(q.get('stage')),
    ref: clip(q.get('ref')),
    utm: Object.fromEntries(UTM.map((k) => [k, clip(q.get(k))])),
  };
}

export interface SignalCopy { headline: string; body: string }

export const SIGNAL_COPY: Record<NextSignal, SignalCopy> = {
  cash: {
    headline: 'Keep an eye on cash every day',
    body: 'Wake Lite looked at the cash you shared. Full Wake connects to your QuickBooks or bank and watches cash and runway on your real books.',
  },
  multi_location: {
    headline: 'See every location in one place',
    body: 'Wake Lite compared the locations you shared. Full Wake gives you one live dashboard across all of your sites.',
  },
  benchmarks: {
    headline: 'Benchmark your real numbers',
    body: 'Wake Lite compared against sample ranges. Full Wake benchmarks the KPIs from your own data.',
  },
  flags: {
    headline: 'Turn these examples into live alerts',
    body: 'Wake Lite showed examples of what Wake would flag. Full Wake can flag issues in your own transactions.',
  },
  repeat: {
    headline: 'Stop pasting the same notes',
    body: 'You have run this triage more than once. Full Wake works from your connected data, so you do not have to paste notes each time.',
  },
  near_limit: {
    headline: 'Keep going with full Wake',
    body: 'You are close to the free daily limit in Wake Lite. Full Wake keeps working with your data past that limit.',
  },
  walkthrough: {
    headline: 'Request a Wake walkthrough',
    body: 'Tell us a little about your business and the Wake team can walk you through it.',
  },
  default: {
    headline: 'See what full Wake can do',
    body: 'Wake Lite is a free first look at Wake. Full Wake runs on your own data and keeps watch for you.',
  },
};
