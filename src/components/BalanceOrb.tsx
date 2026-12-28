import { uiScale, isDesktopLayout } from '@/lib/scale';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LiquidMetal, liquidMetalPresets } from '@paper-design/shaders-react';

/**
 * Wake as the balance between the two forces.
 *
 * Left:   systems an organization already runs on (examples), shown as logo tiles
 *         in a loose, scattered cluster at the far left, each wired into the orb:
 *         disconnected systems that all fit into Wake. Every tile has its own
 *         height. Its wire leaves level, clears the cluster, then curves into the
 *         orb, landing in the same top-to-bottom order as the tiles, so no two
 *         wires cross and no wire runs through another tile.
 * Centre: the orb (Wake).
 * Right:  the human force and the artificial force. The gap between the two
 *         cards sits level with the orb's centre.
 *
 * Systems fire in no particular order ("popcorn"): at random moments a random
 * system's wire is traced in purple into the orb, then fades. Sometimes one is
 * firing, sometimes two or three overlap.
 * Context flows out to both forces at random: each wire releases balls at
 * random moments and speeds, independently of the other.
 *
 * Logos: each system shows public/logos/<slug>.png when that file exists
 * (official brand files, transparent background), else a neutral monogram.
 * The tools under "Artificial force" use public/logos/ai/<slug>.png, else
 * their name in small type.
 */

export const SYSTEMS = [
  { name: 'Salesforce', slug: 'salesforce' },
  { name: 'HubSpot', slug: 'hubspot' },
  { name: 'Google Workspace', slug: 'google-workspace' },
  { name: 'Slack', slug: 'slack' },
  { name: 'Microsoft Copilot', slug: 'microsoft-copilot' },
  { name: 'Snowflake', slug: 'snowflake' },
  { name: 'QuickBooks', slug: 'quickbooks' },
  { name: 'Notion', slug: 'notion' },
  { name: 'Databricks', slug: 'databricks' },
  { name: 'Gong', slug: 'gong' },
  { name: 'Workday', slug: 'workday' },
];

const OUTPUTS = [
  {
    key: 'human',
    force: 'Human force',
    who: 'Your people',
    desc: 'Priorities and direction, delivered to people in the tools they already use.',
  },
  {
    key: 'machine',
    force: 'Artificial force',
    who: 'Your technology',
    desc: 'Grounded context for the LLMs, agents, automations and software at work.',
  },
];

// Examples of the technology side of a workforce (logos go in public/logos/ai/)
export const AI_TOOLS = [
  { name: 'OpenAI', slug: 'openai' },
  { name: 'Anthropic', slug: 'anthropic' },
  { name: 'Google Gemini', slug: 'gemini' },
  { name: 'Grok', slug: 'grok' },
  { name: 'Muse', slug: 'muse' },
];

// Output flows: balls are released at random moments and each crosses at its own
// random speed, but a ball is never released, or sped up, so that it would come
// within MIN_GAP (a share of the wire's length) of the ball ahead of it.
const POOL = 6; // most balls one wire can show at once
const GAP_MS: [number, number] = [250, 1600];
const CROSS_MS: [number, number] = [1300, 2700];
const MIN_GAP = 0.16;
const rand = ([a, b]: [number, number]) => a + Math.random() * (b - a);
// The cluster: each tile's left edge (px from the column's left) and its centre
// height (px from the orb's centre). Uneven on purpose; every tile has its own
// height band, so wires leaving level never run into a neighbour.
// The last spot is the "many more" pill, which is wider than a tile.
const CLUSTER: [number, number][] = [
  [60, -242], [130, -198], [28, -154], [100, -110], [150, -66], [48, -22],
  [118, 22], [20, 66], [88, 110], [146, 154], [64, 198], [104, 270],
];
const MORE = SYSTEMS.length; // index of the "many more" pill
const MORE_W = 112;          // its width in design px
const TILE = 44; // tile size in px
const LANDING_SPREAD = 1.05; // radians of the orb's left side the wires land across

// Popcorn firing: a new system fires after a random pause; each trace lasts TRACE_MS
const FIRE_GAP_MS: [number, number] = [350, 1400];
const TRACE_MS = 2000;

type Wire = { d: string; key: string };

function SystemLogo({ name, slug }: { name: string; slug: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="sys-logo" aria-hidden>
      {!failed && (
        <img src={`logos/${slug}.png`} alt="" decoding="async" onError={() => setFailed(true)} />
      )}
      {failed && <span className="sys-mono">{name.charAt(0)}</span>}
    </span>
  );
}

function ToolLogo({ name, slug }: { name: string; slug: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <li className="tool-logo" title={name}>
      {!failed
        ? <img src={`logos/ai/${slug}.png`} alt={name} decoding="async" onError={() => setFailed(true)} />
        : <span>{name}</span>}
    </li>
  );
}

export default function BalanceOrb() {
  const stageRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);
  const inRefs = useRef<(HTMLLIElement | null)[]>([]);
  const moreRef = useRef<HTMLLIElement>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const outRefs = useRef<(HTMLDivElement | null)[]>([]);
  const inPaths = useRef<(SVGPathElement | null)[]>([]);
  const outPaths = useRef<(SVGPathElement | null)[]>([]);
  const ballsOut = useRef<(SVGCircleElement | null)[][]>([[], []]);
  const [wiresIn, setWiresIn] = useState<Wire[]>([]);
  const [wiresOut, setWiresOut] = useState<Wire[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [traces, setTraces] = useState<{ id: number; i: number }[]>([]);
  const [tiles, setTiles] = useState<{ left: number; top: number }[] | null>(null);
  const [wide, setWide] = useState(true);
  const [scale, setScale] = useState(1);

  // Measure and draw the wires
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const orb = orbRef.current;
    if (!stage || !orb) return;

    const measure = () => {
      const s = stage.getBoundingClientRect();
      const o = orb.getBoundingClientRect();
      const cx = o.left - s.left + o.width / 2;
      const cy = o.top - s.top + o.height / 2;
      const r = orb.offsetWidth / 2; // offsetWidth ignores the orb's pulse
      const S = uiScale();
      setSize({ w: s.width, h: s.height });
      setScale(S);
      setWide(isDesktopLayout());

      const ins: Wire[] = [];
      const col = colRef.current?.getBoundingClientRect();
      if (isDesktopLayout() && col) {
        const T = TILE * S;
        const colLeft = col.left - s.left;
        const colTop = col.top - s.top;
        const n = CLUSTER.length;
        // fit the cluster's height to the stage if it is short
        const span = Math.min(1, (s.height / 2 - T) / (270 * S));
        const pos: { left: number; top: number }[] = [];
        // past this x every wire has cleared the cluster and may start to bend
        const widthOf = (i: number) => (i === MORE ? MORE_W * S : T);
        const clear = colLeft + Math.max(...CLUSTER.map(([x], i) => x * S + widthOf(i))) + 28 * S;
        // landing order follows the tiles' heights
        const rank = CLUSTER.map(([, y]) => CLUSTER.filter(([, v]) => v < y).length);
        CLUSTER.forEach(([x, y], i) => {
          const ty = cy + y * S * span;
          pos.push({ left: x * S, top: ty - colTop - T / 2 });
          const x1 = colLeft + x * S + widthOf(i) + 6 * S;
          const ang = Math.PI - ((rank[i] - (n - 1) / 2) / (n - 1)) * LANDING_SPREAD;
          const ex = Math.cos(ang), ey = Math.sin(ang);
          const x2 = cx + ex * r * 0.98, y2 = cy + ey * r * 0.98;
          // level out of the tile, then a smooth curve that arrives head-on into the orb
          const reach = Math.max((x2 - clear) * 0.55, 30 * S);
          ins.push({
            key: SYSTEMS[i]?.slug ?? 'more',
            d: `M${x1.toFixed(1)},${ty.toFixed(1)} L${clear.toFixed(1)},${ty.toFixed(1)}`
              + ` C${(clear + reach).toFixed(1)},${ty.toFixed(1)} ${(x2 + ex * reach).toFixed(1)},${(y2 + ey * reach).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
          });
        });
        setTiles(pos);
      } else {
        setTiles(null);
        // Phone and tablet: each logo drops a thread straight down (behind the
        // logos beneath it), and below the last row the threads fan into the
        // top of the orb, landing left to right in the order they started.
        const els = [...inRefs.current.slice(0, SYSTEMS.length), moreRef.current];
        const rects = els.map((el) => el?.getBoundingClientRect());
        if (rects.every(Boolean)) {
          const rs = rects as DOMRect[];
          const fanY = Math.max(...rs.map((b) => b.bottom)) - s.top + 10 * S;
          const xs = rs.map((b) => Math.round(b.left - s.left + b.width / 2));
          const lanes = [...new Set(xs)].sort((a, b) => a - b);
          const n = lanes.length;
          const spread = 1.15; // radians of the orb's top the threads land across
          rs.forEach((b, i) => {
            const x = xs[i];
            const k = lanes.indexOf(x);
            const ang = -Math.PI / 2 + (n > 1 ? (k / (n - 1) - 0.5) : 0) * spread;
            const ex = Math.cos(ang), ey = Math.sin(ang);
            const x2 = cx + ex * r * 0.98, y2 = cy + ey * r * 0.98;
            const reach = Math.max((y2 - fanY) * 0.5, 12 * S);
            const y0 = b.bottom - s.top - 2 * S;
            ins[i] = {
              key: SYSTEMS[i]?.slug ?? 'more',
              d: `M${x},${y0.toFixed(1)} L${x},${fanY.toFixed(1)}`
                + ` C${x},${(fanY + reach).toFixed(1)} ${(x2 + ex * reach).toFixed(1)},${(y2 + ey * reach).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
            };
          });
        }
      }

      const outs: Wire[] = [];
      outRefs.current.forEach((el, i) => {
        if (!el || !isDesktopLayout()) return; // phones and tablets: one line runs down to the cards
        const b = el.getBoundingClientRect();
        const x2 = b.left - s.left - 8 * S;
        const y2 = b.top - s.top + b.height / 2;
        const ang = i === 0 ? -0.42 : 0.42;
        const x1 = cx + Math.cos(ang) * r * 0.97;
        const y1 = cy + Math.sin(ang) * r * 0.97;
        const k = (x2 - x1) * 0.5;
        outs.push({ key: OUTPUTS[i].key, d: `M${x1},${y1} C${x1 + k},${y1} ${x2 - k},${y2} ${x2},${y2}` });
      });

      setWiresIn(ins);
      setWiresOut(outs);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  // Popcorn firing: random systems, random pauses, sometimes overlapping
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const stage = stageRef.current;
    if (!stage) return;
    let timer = 0;
    let seq = 0;
    let visible = false;
    const fire = () => {
      if (!visible) return;
      setTraces((cur) => {
        const busy = new Set(cur.map((t) => t.i));
        const free = CLUSTER.map((_, i) => i).filter((i) => !busy.has(i));
        if (!free.length) return cur;
        const i = free[Math.floor(Math.random() * free.length)];
        const id = ++seq;
        window.setTimeout(() => setTraces((c) => c.filter((t) => t.id !== id)), TRACE_MS);
        return [...cur, { id, i }];
      });
      timer = window.setTimeout(fire, FIRE_GAP_MS[0] + Math.random() * (FIRE_GAP_MS[1] - FIRE_GAP_MS[0]));
    };
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was) fire();
      if (!visible) window.clearTimeout(timer);
    }, { threshold: 0.2 });
    io.observe(stage);
    return () => { io.disconnect(); window.clearTimeout(timer); };
  }, []);

  // Context flowing out to both forces: each wire releases balls at random
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !wide || !wiresOut.length) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const outs = outPaths.current.map((p) => (p ? { p, len: p.getTotalLength() } : null));
    type Ball = { start: number; dur: number } | null;
    const lanes = outs.map(() => ({ balls: Array<Ball>(POOL).fill(null), next: 0 }));
    let raf = 0;
    let visible = false;

    const frame = (now: number) => {
      raf = 0;
      lanes.forEach((lane, i) => {
        const o = outs[i];
        if (!o) return;
        if (!lane.next) lane.next = now + rand(GAP_MS);
        if (now >= lane.next) {
          const free = lane.balls.findIndex((b) => !b);
          // the most recently released ball still on the wire is the one ahead
          const ahead = lane.balls.reduce<Ball>((a, b) => (b && (!a || b.start > a.start) ? b : a), null);
          let dur = rand(CROSS_MS);
          let ok = free >= 0;
          if (ok && ahead) {
            const leadNow = (now - ahead.start) / ahead.dur;
            if (leadNow < MIN_GAP) ok = false; // too close behind: wait
            else {
              // never close to within MIN_GAP before the ball ahead arrives
              const minDur = (ahead.start + ahead.dur - now) / (1 - MIN_GAP);
              dur = Math.max(dur, minDur);
            }
          }
          if (ok) lane.balls[free] = { start: now, dur };
          lane.next = now + (ok ? rand(GAP_MS) : 120);
        }
        lane.balls.forEach((ball, j) => {
          const el = ballsOut.current[i]?.[j];
          if (!el) return;
          if (!ball) { el.setAttribute('opacity', '0'); return; }
          const u = (now - ball.start) / ball.dur;
          if (u >= 1) { lane.balls[j] = null; el.setAttribute('opacity', '0'); return; }
          const pt = o.p.getPointAtLength(u * o.len);
          el.setAttribute('cx', String(pt.x));
          el.setAttribute('cy', String(pt.y));
          el.setAttribute('opacity', String(Math.max(Math.min(u / 0.1, 1, (1 - u) / 0.12), 0)));
        });
      });
      if (visible) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    });
    io.observe(stage);
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [wide, wiresOut]);

  return (
    <div className="balance-stage" ref={stageRef}>
      <svg
        className="balance-wires"
        width={size.w}
        height={size.h}
        viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bw-human" x1="0" x2="1">
            <stop offset="0" stopColor="#5b2bd6" stopOpacity=".3" />
            <stop offset="1" stopColor="#5b2bd6" stopOpacity=".85" />
          </linearGradient>
          <linearGradient id="bw-machine" x1="0" x2="1">
            <stop offset="0" stopColor="#2f5bde" stopOpacity=".3" />
            <stop offset="1" stopColor="#2f5bde" stopOpacity=".85" />
          </linearGradient>
        </defs>

        {wiresIn.map((w, i) => (
          <path
            key={w.key}
            ref={(el) => { inPaths.current[i] = el; }}
            d={w.d}
            className="bw-in"
          />
        ))}
        {/* the live system's wire, traced in purple from the system to the orb */}
        {traces.map((t) => wiresIn[t.i] && (
          <path key={`trace-${t.id}`} d={wiresIn[t.i].d} pathLength={1} className="bw-trace" />
        ))}
        {wiresOut.map((w, i) => (
          <path
            key={w.key}
            ref={(el) => { outPaths.current[i] = el; }}
            d={w.d}
            className={`bw-out bw-out--${w.key}`}
            stroke={`url(#bw-${w.key})`}
          />
        ))}

        {OUTPUTS.map((o, i) =>
          Array.from({ length: POOL }, (_, j) => (
            <circle
              key={`${o.key}-${j}`}
              ref={(el) => { ballsOut.current[i][j] = el; }}
              r={2.8 * scale}
              className={`bw-ball-out bw-ball-out--${o.key}`}
              opacity="0"
            />
          )),
        )}
      </svg>

      <div className="balance-col balance-col--in" ref={colRef}>
        <ul className="balance-systems">
          {SYSTEMS.map((s, i) => (
            <li
              key={s.slug}
              ref={(el) => { inRefs.current[i] = el; }}
              className={traces.some((t) => t.i === i) ? 'is-live' : undefined}
              style={tiles ? { left: tiles[i].left, top: tiles[i].top } : undefined}
              title={s.name}
              aria-label={s.name}
            >
              <SystemLogo name={s.name} slug={s.slug} />
            </li>
          ))}
          <li
            ref={moreRef}
            className={`sys-more${traces.some((t) => t.i === MORE) ? ' is-live' : ''}`}
            style={tiles ? { left: tiles[MORE].left, top: tiles[MORE].top } : undefined}
            title="Wake connects to many more systems"
          >
            <span className="sys-more-plus" aria-hidden>+</span> Many more
          </li>
        </ul>
        <p className="balance-note balance-note--left">Examples. Wake connects to the systems your organization runs on.</p>
      </div>

      <div className="balance-core">
        <div className="balance-orb" ref={orbRef}>
          <div className="balance-orb-clip">
            <LiquidMetal
              {...liquidMetalPresets[0]}
              shape="circle"
              scale={1}
              colorBack="#ffffff"
              speed={0.55}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        </div>
        <div className="balance-orb-caption">
          <img className="balance-orb-logo" src={`${import.meta.env.BASE_URL}wake-logo.png`} alt="Wake" />
        </div>
      </div>

      <div className="balance-col balance-col--out">
        <div className="balance-forces">
          {OUTPUTS.map((o, i) => (
            <div
              key={o.key}
              ref={(el) => { outRefs.current[i] = el; }}
              className={`balance-force balance-force--${o.key}`}
            >
              <span className="balance-force-who">{o.who}</span>
              <h3 className="balance-force-name">{o.force}</h3>
              <p className="balance-force-desc">{o.desc}</p>
            </div>
          ))}
        </div>
        {/* sits outside the flow, so the cards stay centred on the orb */}
        <div className="tool-under">
          <ul className="tool-logos" aria-label="Examples of AI tools and agents">
            {AI_TOOLS.map((t) => <ToolLogo key={t.slug} name={t.name} slug={t.slug} />)}
          </ul>
          {/* desktop: the examples note sits under the tool icons */}
          <p className="balance-note balance-note--right">Examples. Wake connects to the systems your organization runs on.</p>
        </div>
      </div>
    </div>
  );
}
