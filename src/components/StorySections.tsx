import { uiScale } from '@/lib/scale';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Users, Cpu, Check } from 'lucide-react';
import { useReveal } from '@/hooks/useReveal';
import TideTransition from '@/components/TideTransition';
import Ribbons from '@/components/Ribbons';
import BalanceOrb from '@/components/BalanceOrb';
import './story.css';

// ── How the workforce got here ──
const eras = [
  {
    name: 'In person',
    desc: 'Work happened in one place. Context moved by conversation, and everyone shared the same picture.',
  },
  {
    name: 'Hybrid',
    desc: 'Teams spread across locations and schedules. The shared picture began to split.',
  },
  {
    name: 'New tools',
    desc: 'Every function adopted its own software. Data multiplied, and context scattered across systems.',
  },
  {
    name: 'Two forces',
    desc: 'Agents, models and automations joined the work. People and technology now share the load.',
  },
];

const forces = [
  {
    key: 'human',
    Icon: Users,
    name: 'Human force',
    who: 'Your people',
    desc: 'The people, teams and divisions shaping the direction of an organization through experience, expertise and informed decision making.',
  },
  {
    key: 'machine',
    Icon: Cpu,
    name: 'Artificial force',
    who: 'Your technology',
    desc: 'The technology working across your organization adds speed, scale and consistency to everything your people do, but it can only act as well as the context it is given.',
  },
];

// ── What Wake delivers ──
const pillars = [
  {
    name: 'Context',
    means: 'One current picture of the organization, shared by everyone and everything that works in it.',
    delivers: [
      'A live operating picture of the organization',
      'Signals explained in operational terms',
      'One understanding for people and tools',
    ],
  },
  {
    name: 'Unity',
    means: 'People and technology moving in the same direction, on the same priorities.',
    delivers: [
      'Shared priorities across teams and tools',
      'Clear ownership between people and technology',
      'Hand-offs without lost context',
    ],
  },
  {
    name: 'Productivity',
    means: 'More output from the workforce you already have.',
    delivers: [
      'Less time searching and re-explaining',
      'Effort focused on work that moves results',
      'Direction delivered where teams already work',
    ],
  },
  {
    name: 'Efficiency',
    means: 'Productivity, measured in what it saves.',
    delivers: [
      'Less rework and duplicated effort',
      'Faster decisions on what matters',
      'Technology and compute spend put to better use',
    ],
  },
];

/**
 * The ribbon in a force card, drawn like the alignment gap ribbons (seven
 * strands that twist along the ribbon), narrower, muted to a grey with a purple
 * (human) or blue (artificial) hint, and kept in its own lane under the
 * description so it never crosses text. Human force: low in the lane, sweeping
 * gently up and out to the right. Artificial force: high in the lane, just under
 * the text, easing down into the bottom-right and fading out.
 * Measured from the card's real layout, so it follows the text at every width.
 */
const RIBBON_STRANDS = 7;
function ForceStrands({ kind }: { kind: 'human' | 'machine' }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const card = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !card || !ctx) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const rgb = kind === 'human' ? '118,92,196' : '84,112,200'; // muted purple / muted blue
    let W = 0, H = 0, S = 1, raf = 0, visible = false;
    let centre: (x: number) => number = () => 0;
    let fadeFrom = Infinity; // x after which the ribbon fades away (artificial force)
    const t0 = performance.now();

    const measure = () => {
      const c = card.getBoundingClientRect();
      const desc = card.querySelector<HTMLElement>('.force-desc');
      if (!desc) return;
      W = c.width; H = c.height; S = uiScale();
      const top = desc.getBoundingClientRect().bottom - c.top + 14 * S; // lane under the text
      const bottom = H - 10 * S;
      const midLane = (top + bottom) / 2;
      const rise = (bottom - top) * 0.28;
      // an even, gentle drift across the lane: human rises a little, artificial falls a little
      const pts: [number, number][] = kind === 'human'
        ? [[-20 * S, midLane + rise], [W * 0.35, midLane + rise * 0.6], [W * 0.7, midLane - rise * 0.3], [W + 30 * S, midLane - rise]]
        : [[-20 * S, midLane - rise], [W * 0.35, midLane - rise * 0.6], [W * 0.7, midLane + rise * 0.3], [W + 30 * S, midLane + rise]];
      centre = monotoneCurve(pts.map((p) => p[0]), pts.map((p) => p[1]));
      fadeFrom = W + 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw((performance.now() - t0) / 1000);
    };

    const draw = (t: number) => {
      if (!W || !H) return;
      ctx.clearRect(0, 0, W, H);
      const width = 11 * S; // half-width of the ribbon: it has to fit its lane
      const step = 3 * S;
      const x0 = -10 * S, x1 = W + 10 * S;
      const fadeLen = Math.max(W - fadeFrom, 1);
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, '#000');
      grad.addColorStop(Math.min(Math.max(fadeFrom / W, 0), 1), '#000');
      grad.addColorStop(1, fadeLen > 1 && fadeFrom < W ? 'rgba(0,0,0,0.05)' : '#000');
      for (let k = 0; k < RIBBON_STRANDS; k++) {
        const off = (k / (RIBBON_STRANDS - 1) - 0.5) * 2;
        const phase = (kind === 'human' ? 0 : 1.3) + off * 0.55;
        ctx.beginPath();
        for (let x = x0; x <= x1; x += step) {
          const u = x / W;
          // slower than the alignment gap ribbons, so the motion stays quiet
          const y = centre(x) + off * width * Math.cos(2 * Math.PI * (1.6 * u - 0.055 * t) + phase);
          if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        const edge = 1 - Math.abs(off);
        // opacity drifts along the ribbon: some stretches darker, some lighter
        const a = (0.2 + 0.5 * edge) * 0.85;
        const g = ctx.createLinearGradient(0, 0, W, 0);
        for (let i = 0; i <= 8; i++) {
          const f = 0.55 + 0.45 * Math.sin(2 * Math.PI * (i / 8 * 1.3 - 0.04 * t) + k * 0.7);
          g.addColorStop(i / 8, `rgba(${rgb},${(a * f).toFixed(3)})`);
        }
        ctx.strokeStyle = g;
        ctx.lineWidth = (1 + edge * 0.5) * S;
        ctx.stroke();
      }
      // fade the strands out toward the right edge (artificial force only)
      if (fadeFrom < W) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      }
    };

    const frame = (now: number) => {
      raf = 0;
      draw((now - t0) / 1000);
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduce && !raf) raf = requestAnimationFrame(frame);
    });
    const ro = new ResizeObserver(measure);
    ro.observe(card);
    io.observe(card);
    measure();
    document.fonts?.ready.then(measure);
    return () => { if (raf) cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, [kind]);

  return <canvas ref={ref} className="force-strands" aria-hidden="true" />;
}

/** The four outcomes on a spine. The node of the row being read lights up and
 *  stays lit until the next row takes over; the last one stays lit until it
 *  leaves the screen. */
function Outcomes() {
  const ref = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(-1);
  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rows = Array.from(list.querySelectorAll<HTMLElement>('.outcome'));
      const line = window.innerHeight * 0.55;
      let idx = -1;
      rows.forEach((r, i) => { if (r.getBoundingClientRect().top <= line) idx = i; });
      const last = rows[rows.length - 1];
      if (idx === rows.length - 1 && last && last.getBoundingClientRect().bottom < 0) idx = -1;
      setCurrent(idx);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <ol className="outcomes" ref={ref}>
      <li className="outcomes-spine" aria-hidden />
      {pillars.map((p, i) => (
        // data attribute, not a class: the reveal observer owns this element's classes
        <li key={p.name} className="outcome reveal" data-current={i === current || undefined}>
          <span className="outcome-node" aria-hidden />
          <div className="outcome-head">
            <h3 className="outcome-name">{p.name}</h3>
            <p className="outcome-means">{p.means}</p>
          </div>
          <ul className="outcome-list" aria-label={`What ${p.name.toLowerCase()} delivers`}>
            {p.delivers.map((d) => (
              <li key={d}><Check size={14} strokeWidth={2.2} aria-hidden />{d}</li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/**
 * The cardstock sheet. It belongs to the page and scrolls with it (it is not
 * pinned to the screen), over the pinned wave video. Its opacity down the page
 * passes through set levels at set places (60% at the timeline and force cards,
 * 75% at the alignment gap) along one smooth curve and is fully solid by the
 * time the orb section begins, so the wave never sits behind the orb. The curve is written into the sheet's mask as many small
 * steps, measured from the real section positions.
 */
const SHEET = { atBody: 0.6, atGap: 0.75 };

/** Smooth, never-overshooting curve through the points (monotone cubic). */
function monotoneCurve(xs: number[], ys: number[]) {
  const n = xs.length;
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = xs.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  return (x: number) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i]
      + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

function useSheetStops(storyRef: React.RefObject<HTMLDivElement>) {
  useLayoutEffect(() => {
    const story = storyRef.current;
    if (!story) return;
    const measure = () => {
      const top = story.getBoundingClientRect().top;
      const at = (sel: string, mid = false) => {
        const el = story.querySelector(sel);
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return (mid ? r.top + r.height / 2 : r.top) - top;
      };
      const body = Math.max(at('.mw-body'), 1);             // timeline and force cards
      const gap = Math.max(at('.gap', true), body + 1);      // middle of the alignment gap
      // fully solid by the top of the orb section
      const solid = Math.max(at('#balance') + 40, gap + 1);
      const alpha = monotoneCurve(
        [0, body, gap, solid],
        [0, SHEET.atBody, SHEET.atGap, 1],
      );
      const stops: string[] = [];
      for (let y = 0; y < solid; y += 50) stops.push(`rgba(0,0,0,${alpha(y).toFixed(3)}) ${Math.round(y)}px`);
      stops.push(`#000 ${Math.round(solid)}px`);
      story.style.setProperty('--sheet-mask', `linear-gradient(to bottom, ${stops.join(', ')})`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(story);
    return () => ro.disconnect();
  }, [storyRef]);
}

export default function StorySections() {
  const ref = useReveal<HTMLDivElement>();
  useSheetStops(ref);

  return (
    <div ref={ref} className="story">
      <div className="paper-sheet" aria-hidden />
      {/* ── The modern workforce, defined ── */}
      <section className="mw" id="workforce">
        <div className="mw-intro">
          <h2 className="story-heading reveal">
            The modern workforce, <em className="heading-accent">defined.</em>
          </h2>
          <p className="mw-lede reveal">
            The modern workforce is people and technology working side by side. Every
            organization now runs on these two forces, and its results depend on how well
            they are balanced.
          </p>
        </div>

        <div className="mw-body">
          <div className="era-col" id="workforce-timeline">
            <p className="col-label reveal">The evolution</p>
            <ol className="era-track reveal">
              <li className="era-rail" aria-hidden><span className="era-rail-fill" /></li>
              {eras.map((e, i) => {
                const now = i === eras.length - 1;
                return (
                  <li key={e.name} className={`era${now ? ' era--now' : ''}`} style={{ '--i': i } as React.CSSProperties}>
                    <span className="era-node" aria-hidden>{now ? '' : i + 1}</span>
                    <span className="era-step">{now ? 'Today' : `Stage ${i + 1}`}</span>
                    <h3 className="era-name">{e.name}</h3>
                    <p className="era-desc">{e.desc}</p>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="force-col">
            <p className="col-label reveal">The two forces</p>
            {forces.map(({ key, Icon, name, who, desc }) => (
              <div key={key} className={`force force--${key} reveal`}>
                <ForceStrands kind={key as 'human' | 'machine'} />
                <div className="force-head">
                  <span className="force-icon"><Icon size={20} strokeWidth={1.8} /></span>
                  <div>
                    <span className="force-who">{who}</span>
                    <h3 className="force-name">{name}</h3>
                  </div>
                </div>
                <p className="force-desc">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="gap">
          <div className="gap-visual reveal">
            <Ribbons mode="gap" />
            <div className="gap-key">
              <span className="gap-key-item gap-key-item--human">Human force</span>
              <span className="gap-key-item gap-key-item--machine">Artificial force</span>
              <span className="gap-key-item gap-key-item--gap">Alignment gap</span>
            </div>
          </div>
          <div className="gap-copy reveal">
            <h3 className="gap-title">The alignment gap</h3>
            <p>
              The two forces rarely work from the same context. People piece together a
              partial picture from a dozen systems. Technology acts on whatever slice of
              data it is handed.
            </p>
            <p>
              The result: decisions made late, work done twice, and tools that move fast
              in the wrong direction.
            </p>
          </div>
        </div>
      </section>

      {/* ── Wake is the balance ── */}
      <section className="balance" id="balance">
        <div className="balance-intro">
          <h2 className="story-heading reveal">
            Wake is the balance to this <em className="heading-accent">relationship of forces.</em>
          </h2>
          <p className="mw-lede reveal">
            Wake connects to the systems you already run, builds one understanding of your
            operation, and delivers that context to your people and your technology at the
            same time. Both forces build from the same picture, working as one.
          </p>
        </div>
        <div className="reveal balance-reveal">
          <BalanceOrb />
        </div>
      </section>

      {/* ── What Wake delivers ── */}
      <section className="value" id="value">
        <div className="value-intro">
          <h2 className="story-heading reveal">
            Aligning teams and technology{' '}
            <em>
              with{' '}
              <span className="marker">
                native intelligence
                <svg className="marker-stroke" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="marker-ink" x1="0" x2="1">
                      <stop offset="0" stopColor="#7b52ff" />
                      <stop offset="1" stopColor="#4f7dff" />
                    </linearGradient>
                  </defs>
                  <path d="M3 11.5 C 40 7.5, 110 5.2, 175 5.6 C 225 5.9, 268 7.4, 297 9.2 C 298.6 9.4, 298.4 11, 296.6 11.1 C 262 10.6, 220 10.4, 172 11.3 C 112 12.4, 52 14.6, 6 15.6 C 1.8 15.7, 0.6 12.1, 3 11.5 Z" />
                </svg>
              </span>.
            </em>
          </h2>
          <p className="mw-lede reveal">
            Shared alignment creates value in four distinct ways.
          </p>
        </div>

        <div className="merge reveal">
          <Ribbons mode="merge" />
        </div>

        {/* The merged rope turns down into a spine; each outcome hangs from it */}
        <Outcomes />

        <div className="together reveal">
          <p className="together-label">How it works together</p>
          <p className="together-copy">
            Context is the foundation. It creates unity, with people and technology working
            from the same picture. Unity drives productivity which in turn shapes efficiency,
            deepening the context, bringing the cycle full circle.
          </p>
        </div>
      </section>

      {/* Transition into the dark Ghost OS section */}
      <TideTransition />
    </div>
  );
}
