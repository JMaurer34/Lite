import { useEffect, useRef, useState } from 'react';
import { track } from '../lib/analytics';
import { smooth, still, TONES } from '../lib/pulse';
import { useCanvas } from '../lib/useCanvas';
import { PULSE, REDRAW } from './Strands';

/**
 * What Wake is for, in one picture: input signals on one side, people and technology on
 * the other, Wake between them. Everything is drawn between the boxes, never around them.
 *
 * Off: signals out of phase. Each thread is a clean wave, but no two agree in length,
 * height, speed or direction, and some give out before they arrive. They keep their full
 * height all the way across and roll past Wake as if it were not there.
 * On: the same threads fall into step, draw in and pass through Wake, and the calm spreads
 * out from it.
 *
 * The threads never double back, and only a few are bright. That is what keeps the
 * chaos from looking like a scribble: do not add loops, or make them all equally strong.
 *
 * It plays once by itself when it comes into view; the switch is then the visitor's.
 * All the drawing is worked out left to right, and turned on its side for a phone.
 *
 * The switch says Wake, not Wake Lite: this is what the licensed product does. Wake Lite
 * does not read an organization's data, so this must not be relabelled as Wake Lite.
 */
const OUTPUTS = ['People', 'Technology'];
const LINES = 24;
const STEPS = 240, CHUNK = 8;
/** The stretch of each thread that lies behind the switch */
const IN = 0.42, OUT = 0.56;

type Point = [number, number];
const PLAIN = [206, 200, 236], [PURPLE, BLUE] = TONES.night.map((c) => c.split(',').map(Number));
interface Box { l: number; t: number; r: number; b: number }

/** A steady random number between 0 and 1 for line i */
const own = (i: number, k: number) => {
  const v = Math.sin(i * 91.7 + k * 47.3 + 1.9) * 43758.5453;
  return v - Math.floor(v);
};
const bend = (a: Point, b: Point, c: Point, d: Point, u: number): Point => {
  const v = 1 - u, p = v * v * v, q = 3 * v * v * u, r = 3 * v * u * u, s = u * u * u;
  return [p * a[0] + q * b[0] + r * c[0] + s * d[0], p * a[1] + q * b[1] + r * c[1] + s * d[1]];
};

export default function Weave({ onSwitch }: { onSwitch: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const mix = useRef(0);
  const last = useRef(0);

  useEffect(() => {
    onSwitch(on);
    window.dispatchEvent(new Event(REDRAW));
    // turning on sends one wave of light out across the page, from the switch
    const button = stage.current?.querySelector('.wv-switch');
    if (on && button) window.dispatchEvent(new CustomEvent(PULSE, { detail: button.getBoundingClientRect() }));
  }, [on, onSwitch]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer);
      if (!e.isIntersecting || touched.current) return;
      timer = window.setTimeout(() => {
        if (touched.current) return;
        touched.current = true;
        setOn(true);
        track('lite_switch', { on: true, by: 'page' });
      }, still() ? 0 : 2400);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { clearTimeout(timer); io.disconnect(); };
  }, []);

  const canvas = useCanvas(({ ctx, w, S, t }) => {
    const root = stage.current;
    const run = root?.querySelector<HTMLElement>('.wv-run');
    const input = root?.querySelector<HTMLElement>('.wv-in');
    const button = root?.querySelector<HTMLElement>('.wv-switch');
    const outs = root ? Array.from(root.querySelectorAll<HTMLElement>('.wv-out li')) : [];
    if (!run || !input || !button || outs.length < 2) return;
    const tall = input.offsetTop + input.offsetHeight < button.offsetTop; // a phone

    const dt = Math.min(0.05, Math.max(0, t - last.current));
    last.current = t;
    const goal = on ? 1 : 0;
    mix.current = still() ? goal : Math.min(1, Math.max(0, mix.current + Math.sign(goal - mix.current) * dt / 2.8));
    if (Math.abs(goal - mix.current) < 0.02) mix.current = goal;

    /** A box on the page, turned on its side for a phone */
    const box = (e: HTMLElement): Box => {
      const l = e.offsetLeft, tp = e.offsetTop, r = l + e.offsetWidth, b = tp + e.offsetHeight;
      return tall ? { l: tp, t: l, r: b, b: r } : { l, t: tp, r, b };
    };
    const ends = outs.map(box);
    const from = box(input), wake = box(button);
    // threads start and finish tucked behind the boxes, so even the outermost ones, which
    // meet a rounded corner, run right up to the edge
    const tuck = 24 * S;
    from.r -= tuck;
    ends.forEach((e) => { e.l += tuck; });
    const cy = (wake.t + wake.b) / 2;
const room = tall ? w * 0.27 : run.offsetHeight * 0.33; // how high the waves reach
    const light = TONES.night[2];

    const high = from.b - from.t, lead = wake.l - from.r;

    const lines = Array.from({ length: LINES }, (_, i) => {
      const v = (i / (LINES - 1)) * 2 - 1;
      const p: Point = [from.r, cy + v * high * 0.4];
      const to = i % 2, v2 = (Math.floor(i / 2) / (LINES / 2 - 1)) * 2 - 1;
      const seat = cy + v * (wake.b - wake.t) * 0.27;
      const x0 = wake.l + 8 * S, x1 = wake.r - 8 * S, y1 = cy + (to ? 7 : -7) * S + v2 * 6 * S;
      const goalY = (ends[to].t + ends[to].b) / 2 + v2 * (ends[to].b - ends[to].t) * 0.24;

      // without Wake: every thread on a wave of its own
      const lost = i % 5 === 1 || i % 5 === 4; // gives out before it arrives
      const bright = 0.26 + 0.74 * own(i, 21) ** 2;
      const f = (tall ? 1.7 : 2.5) + (tall ? 1.7 : 3) * own(i, 2); // waves from box to box
      const pace = (0.35 + 0.5 * own(i, 4)) * (own(i, 5) > 0.5 ? 1 : -1);
      const size = 0.34 + 0.66 * own(i, 6), whole = ends[to].l - p[0];
      const loose = (u: number): Point => {
        // the same steps along as with Wake, so the change is only ever up and down
        const x = u < IN ? p[0] + (x0 - p[0]) * (u / IN) : u < OUT ? x0 + (x1 - x0) * ((u - IN) / (OUT - IN)) : x1 + (ends[to].l - x1) * ((u - OUT) / (1 - OUT));
        const s = (x - p[0]) / whole;
        const body = smooth(0, 0.2, s) * (1 - smooth(0.8, 1, s)); // full height between the boxes
        const straight = p[1] + (goalY - p[1]) * smooth(0, 1, s);
        const wave = Math.sin(Math.PI * 2 * f * s + own(i, 7) * 6.3 + t * pace)
          + 0.28 * Math.sin(Math.PI * 2 * f * 1.9 * s + own(i, 8) * 6.3 - t * pace * 0.8);
        return [x, straight + body * ((cy - straight) * 0.75 + room * size * 0.86 * wave)];
      };

      // with Wake: gathered, read, delivered
      const caught = (u: number): Point => {
        if (u < IN) {
          const s = u / IN;
          const q = bend(p, [p[0] + lead * 0.5, p[1]], [wake.l - lead * 0.42, seat], [x0, seat], s);
          q[1] += Math.sin(Math.PI * s) * (v * 11 * Math.cos(s * 4 - t * 0.4) + 4 * Math.sin(s * 6 - t * 0.55)) * S;
          return q;
        }
        if (u < OUT) { const s = (u - IN) / (OUT - IN); return [x0 + (x1 - x0) * s, seat + (y1 - seat) * s]; }
        const s = (u - OUT) / (1 - OUT), swell = Math.sin(Math.PI * s) ** 1.35;
        const turn = Math.cos(Math.PI * 1.6 * s + to * 1.4 + t * 0.32);
        const wave = Math.sin(Math.PI * 2 * s - t * 0.32 + to * 1.2) * 5 * S;
        return [x1 + (ends[to].l - x1) * s,
          y1 + (goalY - y1) * smooth(0, 0.92, s) + swell * (v2 * (tall ? 18 : 25) * S * (0.35 + 0.65 * turn) + wave)];
      };

      const calm = (u: number) => { const d = Math.min(1, Math.abs(u - 0.49) * 2); return smooth(d * 0.4, d * 0.4 + 0.6, mix.current); };
      const at = (u: number): Point => {
        const k = calm(u);
        if (k <= 0) return loose(u);
        if (k >= 1) return caught(u);
        const q = loose(u), r = caught(u);
        return [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k];
      };
      // plain on the way in; Wake gives it its full colour, without it there is only a hint
      const tone = (u: number) => {
        const k = (0.45 + 0.55 * calm(u)) * smooth(0.5, 0.64, u), c = to ? BLUE : PURPLE;
        return PLAIN.map((n, j) => Math.round(n + (c[j] - n) * k)).join();
      };
      const strength = (u: number) => {
        const k = calm(u);
        const off = 0.62 * bright * (lost ? 1 - smooth(0.66, 0.92, u) : 1);
        return off * (1 - k) + (u < 0.5 ? 0.46 : 0.58) * k;
      };
      return { at, tone, strength };
    });

    const show = (q: Point): Point => (tall ? [q[1], q[0]] : q);
    const trace = (at: (u: number) => Point, tone: (u: number) => string, strength: (u: number) => number) => {
      for (let j = 0; j < STEPS; j += CHUNK) {
        const mid = (j + CHUNK / 2) / STEPS, a = strength(mid);
        if (a < 0.006) continue;
        ctx.strokeStyle = `rgba(${tone(mid)},${a.toFixed(3)})`;
        ctx.beginPath();
        for (let k = j; k <= j + CHUNK; k++) { const [x, y] = show(at(k / STEPS)); if (k > j) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      }
    };
    const dot = (q: Point, tone: string, a: number) => {
      const [x, y] = show(q);
      ctx.fillStyle = `rgba(${tone},${a})`;
      ctx.beginPath(); ctx.arc(x, y, 1.15 * S, 0, Math.PI * 2); ctx.fill();
    };

    ctx.lineWidth = S;
    ctx.lineJoin = 'round';

    lines.forEach((l) => trace(l.at, l.tone, l.strength));

    // once it is calm, light runs from the card, through Wake, to both boxes
    const shown = smooth(0.8, 1, mix.current);
    if (shown > 0) lines.forEach((l, i) => {
      if (i % 4 !== 1) return; // a few are enough
      const u = (t * 0.085 + own(i, 16)) % 1;
      dot(l.at(u), light, 0.85 * shown * Math.sin(Math.PI * u));
    });
  });

  return (
    <div className="wv" ref={stage} data-on={on || undefined} data-flow="veil" data-clear>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="wv-run" data-flow="part" data-clear>
        <p className="wv-in">Input signals</p>
        <button type="button" role="switch" aria-checked={on} className="wv-switch" onClick={() => {
          touched.current = true;
          setOn(!on);
          track('lite_switch', { on: !on, by: 'visitor' });
        }}>
          Wake
          <span className="wv-track" aria-hidden><span /></span>
        </button>
        <ul className="wv-out" aria-label="What they reach">{OUTPUTS.map((o) => <li key={o}>{o}</li>)}</ul>
      </div>
    </div>
  );
}
