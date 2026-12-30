/**
 * Reads the funnel link: /lite/next?tool=…&signal=…&stage=…&utm_…&ref=…&cta=…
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

/* cta values sent by the connector (ace-mvp, src/wake-lite/funnel/cta.ts) */
const CTA_VALUES = ['qualify-free-wake-pro', 'go-wake-pro', 'upgrade'] as const;
export type NextCta = typeof CTA_VALUES[number] | 'default';

export interface NextParams {
  cta: NextCta;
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
  const ctaRaw = (clip(q.get('cta')) ?? '').toLowerCase();
  const cta: NextCta = (CTA_VALUES as readonly string[]).includes(ctaRaw) ? ctaRaw as NextCta : 'default';
  return {
    cta,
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
    body: 'See what needs attention and what to do next with Wake Pro.',
  },
  multi_location: {
    headline: 'See every location in one place',
    body: 'Wake Pro brings your operation into one current picture.',
  },
  benchmarks: {
    headline: 'Benchmark your real numbers',
    body: 'Read your numbers in the context of how your organization works.',
  },
  flags: {
    headline: 'Turn these examples into live alerts',
    body: 'Ready to see what Wake finds in your own business?',
  },
  repeat: {
    headline: 'Stop pasting the same notes',
    body: 'You come back to Wake Lite often. See what Wake Pro adds.',
  },
  near_limit: {
    headline: 'Keep going with full Wake',
    body: 'You are close to the free daily limit in Wake Lite. See what Wake Pro can do next.',
  },
  walkthrough: {
    headline: 'Request a Wake walkthrough',
    body: 'Tell us a little about your business and the Wake team can walk you through it.',
  },
  default: {
    headline: 'See what full Wake can do',
    body: 'You have tried Wake Lite. Take the next step with Wake Pro.',
  },
};

/* Source: wakepe.com home page (StorySections.tsx, GhostOrbSection.tsx) */
export const PRO_FEATURES = [
  'Connects to the systems you already run',
  'A live operating picture of the organization',
  'Signals explained in operational terms',
  'Direction delivered where teams already work',
];

/* Source: the existing /lite hero and FAQ */
export const TRUST_LINE = 'Organizations license Wake’s intelligence.';

export const NEXT_FAQ = [
  {
    q: 'Can I keep using Wake Lite?',
    a: 'Yes. Wake Lite stays free to use, and you can remove it any time, the way you would any other connection in your platform.',
  },
  {
    q: 'Do I need to replace my current systems?',
    a: 'No. Wake connects to the systems you already run.',
  },
  {
    q: 'How much does Wake Pro cost?',
    a: 'Wake is offered under a licensing model. Book a time with the Wake team to talk about your options.',
  },
  {
    q: 'How do I check if I qualify for a free upgrade?',
    a: 'Select “See if I qualify for a free Wake Pro upgrade”. In this preview, that form does not send or save anything.',
  },
];
