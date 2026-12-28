import { useEffect, useRef, useState, useCallback } from 'react';
import { scenarios as defaultScenarios, type Scenario } from './scenarios';
import GhostOrb from './GhostOrb';
import BorderTrace from '@/components/BorderTrace';
import './ghost-intelligence.css';

/*
 * Ghost OS product demo: stacked layout.
 *
 *   INPUT   (top)     signal + source systems, one wire per source
 *   GHOST OS (centre) wires enter the orb's left side; it pulses while interpreting
 *   OUTPUT  (bottom)  wires leave the orb's right side and drop into three
 *                     columns that read left to right: Impact → Diagnosis → Action
 *
 * (The earlier side-by-side layout is kept in the "wake-demo-side-by-side" snapshot.)
 */

const T = {
  introHold: 1100,     // empty Input / Output panels are shown on their own first
  sourceStagger: 130,
  valueDelay: 380,
  signalAt: 1000,
  flowAt: 1500,
  inWireStagger: 160,
  inWireTravel: 1500,  // the one continuous input line, first source → orb
  stemTravel: 420,     // each other source's short drop onto that line
  processDur: 2600,
  outWireTravel: 900,
  stageGap: 700,       // gap between output columns
  itemGap: 220,        // gap between items inside one column
  hold: 9500,
  exit: 650,
};

const TRUNK: number = -1; // id of the consolidated input line in the live-wire set

type Phase = 'idle' | 'input' | 'flow' | 'process' | 'output' | 'hold' | 'exit';

// Output columns, in reveal order. Each gets its own wire from the orb.
const OUT_COLS = ['impact', 'diagnosis', 'action'] as const;
type OutCol = (typeof OUT_COLS)[number];

interface Wire { d: string; frac?: number }  // frac: where a branch joins the main line (0–1)
interface Geometry { w: number; h: number; inWires: Wire[]; trunk: Wire | null; outWires: Partial<Record<OutCol, Wire>> }

function rich(text: string): { __html: string } {
  const esc = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return { __html: esc.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') };
}

// Keys revealed inside each output column, in order.
function colKeys(s: Scenario): { col: OutCol; keys: string[] }[] {
  const impact = ['col-impact', 'headline'];
  (s.derivedMetrics || []).forEach((_, i) => impact.push(`derived-${i}`));
  if (s.validation) impact.push('check');

  const diagnosis = ['col-diagnosis', 'interp'];
  if (s.priority) diagnosis.push('priority');

  const action = ['col-action'];
  (s.actions || []).forEach((_, i) => action.push(`action-${i}`));
  if (s.owner) action.push('owner');
  if (s.deliveryChannels && s.deliveryChannels.length) {
    action.push('delivery', ...s.deliveryChannels.map((_, i) => `delivery-${i}`));
  }
  return [
    { col: 'impact', keys: impact },
    { col: 'diagnosis', keys: diagnosis },
    { col: 'action', keys: action },
  ];
}

export default function GhostIntelligence({ scenarios = defaultScenarios }: { scenarios?: Scenario[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);
  const sourcesRef = useRef<HTMLUListElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const inWireRefs = useRef<(SVGGElement | null)[]>([]);
  const trunkRef = useRef<SVGGElement | null>(null);
  const geomRef = useRef<Geometry | null>(null);
  const outWireRefs = useRef<Partial<Record<OutCol, SVGGElement | null>>>({});
  const firePulses = (g: SVGGElement | null | undefined) =>
    g?.querySelectorAll<SVGAnimateMotionElement>('animateMotion').forEach((m) => m.beginElement());

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const [orbSpeed, setOrbSpeed] = useState(1);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const [inLive, setInLive] = useState<Set<number>>(new Set());
  const [outLive, setOutLive] = useState<Set<OutCol>>(new Set());
  // Wires that have delivered and are fading away
  const [inDoneAll, setInDoneAll] = useState(false);
  const [outDone, setOutDone] = useState<Set<OutCol>>(new Set());
  const [geom, setGeom] = useState<Geometry | null>(null);
  const [inPanel, setInPanel] = useState(true);
  const [outPanel, setOutPanel] = useState(true);
  const [inView, setInView] = useState(false);

  const stageMinRef = useRef(0);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const visibleRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const startedRef = useRef(false);

  const scenario = scenarios[index];
  const has = (k: string) => revealed.has(k);
  const r = (k: string) => `gi-r${revealed.has(k) ? ' is-in' : ''}`;

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);
  const at = useCallback((ms: number, fn: () => void) => {
    timersRef.current.push(setTimeout(fn, ms));
  }, []);
  const addTo = <V,>(setter: React.Dispatch<React.SetStateAction<Set<V>>>, v: V) =>
    setter((prev) => {
      if (prev.has(v)) return prev;
      const next = new Set(prev);
      next.add(v);
      return next;
    });
  const reveal = useCallback((key: string) => addTo(setRevealed, key), []);

  const play = useCallback((i: number) => {
    clearTimers();
    setIndex(i);
    setPhase('input');
    setOrbSpeed(1.24);
    setRevealed(new Set());
    setInLive(new Set());
    setOutLive(new Set());
    setInDoneAll(false);
    setOutDone(new Set());
    setInPanel(true);
    setOutPanel(true);

    const s = scenarios[i];
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      const all = new Set<string>(['signal', 'figure']);
      s.sources.forEach((_, k) => { all.add(`src-${k}`); all.add(`val-${k}`); });
      colKeys(s).forEach((c) => c.keys.forEach((k) => all.add(k)));
      setRevealed(all);
      setInLive(new Set(s.sources.map((_, k) => k)));
      setOutLive(new Set(OUT_COLS));
      setInPanel(false);
      setOutPanel(false);
      setPhase('hold');
      return;
    }

    const base = T.introHold;
    const atB = (ms: number, fn: () => void) => at(base + ms, fn);
    at(base - 150, () => setInPanel(false));

    // Input
    s.sources.forEach((_, k) => {
      atB(k * T.sourceStagger, () => reveal(`src-${k}`));
      atB(T.valueDelay + k * T.sourceStagger, () => reveal(`val-${k}`));
    });
    atB(T.signalAt - 700, () => reveal('signal'));
    atB(T.signalAt - 500, () => reveal('figure'));

    // Flow: every source sends its own wire into the orb
    atB(T.flowAt, () => { setPhase('flow'); setOrbSpeed(2.0); });
    // One continuous line starts under the right-most source and runs along
    // beneath the others into the orb. Each other source drops a short
    // branch onto it, timed to join just as the line's light passes by.
    const trunkAt = T.flowAt;
    atB(trunkAt, () => {
      addTo(setInLive, TRUNK);
      firePulses(trunkRef.current);
    });
    s.sources.forEach((_, k) => {
      const frac = geomRef.current?.inWires[k]?.frac;
      if (frac === undefined) return;
      atB(trunkAt + Math.max(0, frac * T.inWireTravel - T.stemTravel * 0.9), () => {
        addTo(setInLive, k);
        firePulses(inWireRefs.current[k]);
      });
    });
    const inDone = trunkAt + T.inWireTravel;

    // Interpret
    atB(inDone, () => { setPhase('process'); setOrbSpeed(3.4); });
    // Once everything has reached the orb, the input wires dissolve
    atB(inDone + 250, () => setInDoneAll(true));

    // Output: one wire per column; each column fills as its wire lands
    const outStart = inDone + T.processDur;
    atB(outStart, () => { setPhase('output'); setOrbSpeed(2.4); });
    let t = outStart;
    colKeys(s).forEach(({ col, keys }, ci) => {
      if (ci > 0) t += T.stageGap;
      const fireAt = t;
      if (ci === 0) atB(fireAt + T.outWireTravel * 0.55, () => setOutPanel(false));
      atB(fireAt, () => {
        addTo(setOutLive, col);
        firePulses(outWireRefs.current[col]);
      });
      keys.forEach((key, ki) => {
        atB(fireAt + T.outWireTravel * 0.85 + ki * T.itemGap, () => reveal(key));
      });
      // The column's wire dissolves shortly after it has landed
      atB(fireAt + T.outWireTravel + 500, () => addTo(setOutDone, col));
      t += (keys.length - 1) * T.itemGap;
    });

    atB(t + T.outWireTravel + 600, () => { setOrbSpeed(1.24); setPhase('hold'); });
  }, [scenarios, clearTimers, at, reveal]);

  // Next scenario after the hold
  useEffect(() => {
    if (phase !== 'hold' || scenarios.length < 2 || !visible) return;
    const id = setTimeout(() => {
      setPhase('exit');
      setInPanel(true);
      setOutPanel(true);
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => play((index + 1) % scenarios.length), reduce ? 250 : T.exit);
    }, T.hold);
    timersRef.current.push(id);
    return () => clearTimeout(id);
  }, [phase, index, scenarios.length, play, visible]);

  // Start when the demo scrolls into view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    // Desktop: start as the demo comes into view. Phones: the demo is tall,
    // so wait until the orb itself is on screen, so visitors are there to
    // see the insights arrive.
    const phone = window.matchMedia('(max-width: 900px)').matches;
    const target = phone ? coreRef.current ?? el : el;
    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0].isIntersecting;
        setVisible(entries[0].isIntersecting);
        if (entries[0].isIntersecting && !startedRef.current) {
          startedRef.current = true;
          play(0);
        }
      },
      phone ? { threshold: 0.9 } : { threshold: 0.2 },
    );
    io.observe(target);
    // The demo's own fade-in follows the section itself
    const rise = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setInView(true); },
      { threshold: 0.05 },
    );
    rise.observe(el);
    return () => { io.disconnect(); rise.disconnect(); };
  }, [play]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  // Measure every wire
  useEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const core = coreRef.current;
      const out = outputRef.current;
      const src = sourcesRef.current;
      if (!stage || !core || !out || !src) return;

      // Size the input and output blocks to the tallest scenario (measured
      // from the hidden probes), so the orb and everything below it stay put.
      const probe = probeRef.current;
      const inEl = src.closest<HTMLElement>('.gi-in');
      if (probe && inEl) {
        const tallest = (sel: string) =>
          Math.max(0, ...Array.from(probe.querySelectorAll<HTMLElement>(sel)).map((n) => Math.ceil(n.getBoundingClientRect().height)));
        const hIn = tallest('[data-probe="in"]');
        const hOut = tallest('[data-probe="out"]');
        if (hIn) inEl.style.minHeight = `${hIn}px`;
        if (hOut) out.style.minHeight = `${hOut}px`;
      }

      // The demo never shrinks between scenarios, so nothing below it jumps
      const tallest = Math.max(stageMinRef.current, stage.scrollHeight);
      if (window.innerWidth > 900 && tallest !== stageMinRef.current) {
        stageMinRef.current = tallest;
        stage.style.minHeight = `${tallest}px`;
      }

      const orbEl = core.querySelector<HTMLElement>('.gi-orb');
      if (!orbEl) return;
      const sr = stage.getBoundingClientRect();
      if (sr.width < 100 || sr.height < 10) return;
      const orb = orbEl.getBoundingClientRect();
      const cx = orb.left - sr.left + orb.width / 2;
      const cy = orb.top - sr.top + orb.height / 2;
      const rad = orb.width / 2;
      const inX = cx - rad * 0.985;
      const outX = cx + rad * 0.985;

      // Wires run as a branching "bus" with soft, rounded bends and never
      // cross each other or the orb. Tight bends (r) where space is short,
      // wide ones (R) where the wire sweeps round the orb.
      const R = 40;
      const orbTop = cy - rad;
      const coreBottom = core.getBoundingClientRect().bottom - sr.top;

      // Input: one continuous line. It starts under the right-most source,
      // runs left along a collector line just beneath the sources, then
      // sweeps down round the orb's upper-left into its left side. Every
      // other source drops a short vertical branch straight onto it, so no
      // two strokes ever overlap and the line stays one even weight.
      const ports = Array.from(src.querySelectorAll<HTMLElement>('.gi-port'));
      const inWires: Wire[] = [];
      let trunk: Wire | null = null;
      if (ports.length) {
        const pts = ports.map((p) => {
          const pr = p.getBoundingClientRect();
          return { x: pr.left - sr.left + pr.width / 2, y: pr.top - sr.top + pr.height / 2 };
        });
        const y0 = pts[0].y;
        const room = orbTop - y0;
        const r = Math.max(10, Math.min(20, room / 3.2));             // the leftward curl
        const yc = y0 + Math.max(r + 6, Math.min(30, room / 2.4));    // the shared line
        const xR = Math.max(...pts.map((p) => p.x));
        const xl = inX - 44;
        const rl = Math.max(10, Math.min(R, (cy - yc) / 2));
        trunk = { d: [
          `M ${xR} ${y0}`, `L ${xR} ${yc - r}`, `Q ${xR} ${yc} ${xR - r} ${yc}`,
          `L ${xl + rl} ${yc}`, `Q ${xl} ${yc} ${xl} ${yc + rl}`,
          `L ${xl} ${cy - R}`, `Q ${xl} ${cy} ${xl + R} ${cy}`, `L ${inX} ${cy}`,
        ].join(' ') };
        const total = (yc - y0) + (xR - xl) + (cy - yc) + (inX - xl);
        pts.forEach(({ x }) => {
          if (x === xR) { inWires.push({ d: '' }); return; }            // it's the line's start
          // Each branch curls to the left, exactly like the main line's own
          // start, and ends at the point where it lies along the line: the
          // strands fold into one another instead of meeting at a corner.
          const frac = ((yc - y0) + (xR - x)) / total;
          inWires.push({ d: `M ${x} ${y0} L ${x} ${yc - r} Q ${x} ${yc} ${x - r} ${yc}`, frac });
        });
      }

      // Outputs: leave the orb's right side together. Columns to the right
      // branch straight off; the others sweep down round the orb's lower
      // right onto their own lane just under it, then drop into their column.
      const outWires: Partial<Record<OutCol, Wire>> = {};
      const targets = OUT_COLS.map((c) => {
        const el = out.querySelector<HTMLElement>(`[data-wire="${c}"] .gi-col-port`);
        if (!el) return null;
        const er = el.getBoundingClientRect();
        return { c, x1: er.left - sr.left + er.width / 2, y1: er.top - sr.top + er.height / 2 };
      }).filter(Boolean) as { c: OutCol; x1: number; y1: number }[];
      const wrapped = targets.filter((t) => t.x1 < outX + 44 + R * 2).sort((a, b) => a.x1 - b.x1);
      const below = targets.length ? Math.min(...targets.map((t) => t.y1)) - coreBottom : 60;
      const ro = Math.max(10, Math.min(24, (below - 8 * wrapped.length) / 2 - 4));
      targets.forEach((t) => {
        const m = wrapped.indexOf(t);
        if (m === -1) {
          outWires[t.c] = { d: `M ${outX} ${cy} L ${t.x1 - R} ${cy} Q ${t.x1} ${cy} ${t.x1} ${cy + R} L ${t.x1} ${t.y1}` };
          return;
        }
        const xr = outX + 44 + m * 8;
        const lane = coreBottom + 6 + m * 8;
        outWires[t.c] = { d: [
          `M ${outX} ${cy}`, `L ${xr - R} ${cy}`, `Q ${xr} ${cy} ${xr} ${cy + R}`,
          `L ${xr} ${lane - ro}`, `Q ${xr} ${lane} ${xr - ro} ${lane}`,
          `L ${t.x1 + ro} ${lane}`, `Q ${t.x1} ${lane} ${t.x1} ${lane + ro}`, `L ${t.x1} ${t.y1}`,
        ].join(' ') };
      });

      // Phones: everything is stacked in one column, so the wiring becomes a
      // single short line down into the orb and one down out of it.
      if (window.innerWidth <= 900) {
        const inBand = src.closest('.gi-in') as HTMLElement | null;
        const firstCol = out.querySelector<HTMLElement>('[data-wire="impact"]');
        const inBottom = inBand ? inBand.getBoundingClientRect().bottom - sr.top + 6 : orbTop - 40;
        const outTop = firstCol ? firstCol.getBoundingClientRect().top - sr.top - 6 : coreBottom + 40;
        const g = {
          w: sr.width, h: sr.height,
          inWires: inWires.map(() => ({ d: '' })),
          trunk: { d: `M ${cx} ${inBottom} L ${cx} ${orbTop - 4}` },
          outWires: { impact: { d: `M ${cx} ${coreBottom + 4} L ${cx} ${outTop}` } },
        };
        geomRef.current = g;
        setGeom(g);
        return;
      }
      const g = { w: sr.width, h: sr.height, inWires, trunk, outWires };
      geomRef.current = g;
      setGeom(g);
    };

    measure();
    const tm = setTimeout(measure, 250);
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('resize', measure);
    return () => {
      clearTimeout(tm);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [index]);

  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const interpreting = phase === 'process';
  const stageClasses = [
    'gi-stage',
    phase === 'exit' ? 'is-exiting' : '',
    interpreting ? 'is-processing' : '',
    phase === 'hold' ? 'is-settled' : '',
  ].filter(Boolean).join(' ');

  const wire = (id: string, d: string, cls: string, on: boolean, travel: number, spline: string) => (
    <>
      <path id={id} className={`gi-wire ${cls}${on ? ' is-on' : ''}`} pathLength={1} d={d} />
      <circle className="gi-glow" r="7" filter="url(#gi-glow-filter)">
        <animateMotion dur={`${travel}ms`} begin="indefinite" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines={spline}>
          <mpath href={`#${id}`} />
        </animateMotion>
      </circle>
      <circle className="gi-pulse" r="2.4">
        <animateMotion dur={`${travel}ms`} begin="indefinite" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines={spline}>
          <mpath href={`#${id}`} />
        </animateMotion>
      </circle>
    </>
  );

  const pulse = (id: string, travel: number) => (
    <>
      <circle className="gi-glow" r="7" filter="url(#gi-glow-filter)">
        <animateMotion dur={`${travel}ms`} begin="indefinite" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.45 0 0.2 1">
          <mpath href={`#${id}`} />
        </animateMotion>
      </circle>
      <circle className="gi-pulse" r="2.4">
        <animateMotion dur={`${travel}ms`} begin="indefinite" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.45 0 0.2 1">
          <mpath href={`#${id}`} />
        </animateMotion>
      </circle>
    </>
  );

  // The same markup renders the live demo and the hidden sizing probes.
  const inputBody = (sc: Scenario, live: boolean) => {
    const rr = live ? r : () => 'gi-r is-in';
    return (
      <>
          <div className="gi-in-signal">
            <span className={`gi-cap ${rr('signal')}`}>Signal detected</span>
            <p className={`gi-signal ${rr('signal')}`}>{sc.signal.text}</p>
            {sc.signal.figure && (
              <p className={`gi-fig-val ${rr('figure')}`}>
                <b>{sc.signal.figure.value}</b> {sc.signal.figure.label.toLowerCase()} / {sc.signal.figure.compare}
              </p>
            )}
          </div>

          <ul ref={live ? sourcesRef : undefined} className="gi-sources">
            {sc.sources.map((src, k) => (
              <li key={k} className={`gi-src${live && has(`val-${k}`) ? ' is-live' : ''}${live && inLive.has(k) ? ' is-sending' : ''}`}>
                <span className={`gi-cap ${rr(`src-${k}`)}`}>{src.system}</span>
                <span className={`gi-src-metric ${rr(`val-${k}`)}`}>{src.metric}</span>
                <span className={`gi-src-val ${rr(`val-${k}`)}`}>{src.value}</span>
                <i className="gi-port" />
              </li>
            ))}
          </ul>
      </>
    );
  };

  const outputBody = (sc: Scenario, live: boolean) => {
    const rr = live ? r : () => 'gi-r is-in';
    return (
      <>
          {/* 01 Impact */}
          <div className="gi-col" data-wire="impact">
            <i className="gi-col-port" />
            <span className={`gi-col-head ${rr('col-impact')}`}><em>01</em> Impact</span>
            <p className={`gi-head ${rr('headline')}`}>
              <span className="gi-head-val">{sc.headlineMetric.value}</span>
              <span className="gi-head-label">{sc.headlineMetric.label}</span>
            </p>
            {sc.derivedMetrics && (
              <ul className="gi-derived">
                {sc.derivedMetrics.map((m, i) => (
                  <li key={i} className={rr(`derived-${i}`)}>
                    <span className="gi-d-val">{m.value}</span>
                    <span className="gi-d-text" dangerouslySetInnerHTML={rich(m.text)} />
                  </li>
                ))}
              </ul>
            )}
            {sc.validation && (
              <p className={`gi-check ${rr('check')}`}>
                <span className="gi-cap">{sc.validation.label}</span>
                {sc.validation.items.map((v, i) => (
                  <span key={i}>{v.label} <b>{v.value}</b></span>
                ))}
              </p>
            )}
          </div>

          {/* 02 Diagnosis */}
          <div className="gi-col" data-wire="diagnosis">
            <i className="gi-col-port" />
            <span className={`gi-col-head ${rr('col-diagnosis')}`}><em>02</em> Diagnosis</span>
            <div className={`gi-interp ${rr('interp')}`}>
              <p className="gi-interp-head">
                {sc.interpretation.headline.map((line, i) => <span key={i}>{line}</span>)}
              </p>
              {sc.interpretation.support && (
                <p className="gi-interp-sup" dangerouslySetInnerHTML={rich(sc.interpretation.support)} />
              )}
            </div>
            {sc.priority && (
              <div className={`gi-priority ${rr('priority')}`}>
                <span className="gi-cap">{sc.priority.label || 'Priority'}</span>
                <p dangerouslySetInnerHTML={rich(sc.priority.text)} />
              </div>
            )}
          </div>

          {/* 03 Action */}
          <div className="gi-col" data-wire="action">
            <i className="gi-col-port" />
            <span className={`gi-col-head ${rr('col-action')}`}><em>03</em> Action</span>
            {sc.actions && sc.actions.length > 0 && (
              <div className="gi-actions">
                {sc.actions.map((a, i) => (
                  <div key={i} className={`gi-act ${rr(`action-${i}`)}`}>
                    <p className="gi-act-line">
                      <span className="gi-act-name">{a.account}</span>
                      <span className="gi-act-amt">{a.amount} {a.amountLabel && <small>{a.amountLabel}</small>}</span>
                    </p>
                    <p className="gi-act-meta">{a.detail}</p>
                    <p className="gi-act-step">{a.steps[0]}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="gi-foot">
              {sc.owner && (
                <div className={`gi-owner ${rr('owner')}`}>
                  <span className="gi-cap">{sc.owner.label || 'Owner'}</span>
                  <p className="gi-person">
                    {sc.owner.name}<span>{sc.owner.role}</span>
                  </p>
                </div>
              )}
              {sc.deliveryChannels && sc.deliveryChannels.length > 0 && (
                <div className="gi-delivery">
                  <span className={`gi-cap ${rr('delivery')}`}>{sc.deliveryLabel || 'Delivered'}</span>
                  <ul>
                    {sc.deliveryChannels.map((c, i) => (
                      <li key={i} className={rr(`delivery-${i}`)}>
                        <i className="gi-sent" />
                        <span className="gi-sys">{c.system}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
      </>
    );
  };

  return (
    <section
      ref={sectionRef}
      className={`gi gi--stacked${reduce ? ' gi--still' : ''}${inView ? ' is-in' : ''}`}
      aria-label="Ghost OS turns reported data into prioritized action"
    >
      <div ref={stageRef} className={stageClasses}>
        {/* Wires */}
        <svg className="gi-flow" aria-hidden="true" preserveAspectRatio="none" viewBox={`0 0 ${geom?.w ?? 100} ${geom?.h ?? 100}`}>
          <defs>
            <filter id="gi-glow-filter" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {/* Input strands are drawn inside one group that carries the
              opacity and glow, so where strands meet and fold together they
              blend into a single even line instead of stacking brighter. */}
          <g key={`ib${index}`} className={`gi-in-bundle${inDoneAll ? ' is-done' : ''}`}>
            {geom?.trunk && (
              <path id="gi-in-trunk" className={`gi-wire gi-wire--in gi-wire--trunk${inLive.has(TRUNK) ? ' is-on' : ''}`} pathLength={1} d={geom.trunk.d} />
            )}
            {geom?.inWires.map((w, k) => w.d && (
              <path key={k} id={`gi-in-${k}`} className={`gi-wire gi-wire--in${inLive.has(k) ? ' is-on' : ''}`} pathLength={1} d={w.d} />
            ))}
          </g>
          {/* ...and their travelling lights sit on top, at full strength */}
          {geom?.trunk && (
            <g key={`tp${index}`} ref={trunkRef} className={`gi-in-pulses${inLive.has(TRUNK) ? ' is-on' : ''}`} style={{ ['--dur' as string]: `${T.inWireTravel}ms` }}>
              {pulse('gi-in-trunk', T.inWireTravel)}
            </g>
          )}
          {geom?.inWires.map((w, k) => w.d && (
            <g key={`ip${index}-${k}`} ref={(el) => { inWireRefs.current[k] = el; }} className={`gi-in-pulses${inLive.has(k) ? ' is-on' : ''}`} style={{ ['--dur' as string]: `${T.stemTravel}ms` }}>
              {pulse(`gi-in-${k}`, T.stemTravel)}
            </g>
          ))}
          {geom && OUT_COLS.map((c) => geom.outWires[c] && (
            <g key={`o${index}-${c}`} ref={(el) => { outWireRefs.current[c] = el; }}>
              {wire(`gi-out-${c}`, geom.outWires[c]!.d, `gi-wire--out${outDone.has(c) ? ' is-done' : ''}`, outLive.has(c), T.outWireTravel, '0.45 0 0.2 1')}
            </g>
          ))}
        </svg>

        {/* ── INPUT ── */}
        <div className="gi-in">
          <div className={`gi-panel gi-panel--wide${inPanel ? ' is-shown' : ''}`} aria-hidden="true">
            <span className="gi-panel-label">Raw Data</span>
            <BorderTrace radius={14} duration={14} />
          </div>

          {inputBody(scenario, true)}
        </div>

        {/* ── GHOST OS ── */}
        <div ref={coreRef} className={`gi-core${interpreting ? ' is-interpreting' : ''}`}>
          <div className="gi-orb-wrap">
            <span className="gi-orb-halo" aria-hidden="true" />
            <span className="gi-orb-ring" aria-hidden="true" />
            <GhostOrb speed={orbSpeed} />
          </div>
          <div className={`gi-orb-label${interpreting ? ' is-busy' : ''}`}>
            <span className="gi-l-idle">Ghost OS</span>
            <span className="gi-l-busy">Interpreting<i className="gi-dots"><b>.</b><b>.</b><b>.</b></i></span>
          </div>
        </div>

        {/* ── OUTPUT ── */}
        <div ref={outputRef} className="gi-out">
          <div className={`gi-panel gi-panel--wide${outPanel ? ' is-shown' : ''}`} aria-hidden="true">
            <span className="gi-panel-label">Actionable Insights</span>
            <BorderTrace radius={14} duration={14} delay={-7} />
          </div>

          {outputBody(scenario, true)}
        </div>
        {/* Hidden probes: every scenario laid out at full size, so the demo
            is sized to the tallest one and nothing moves between scenarios. */}
        <div ref={probeRef} className="gi-probe" aria-hidden="true">
          {scenarios.map((sc) => (
            <div key={sc.id} className="gi-probe-set">
              <div className="gi-in" data-probe="in">{inputBody(sc, false)}</div>
              <div className="gi-out" data-probe="out">{outputBody(sc, false)}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
