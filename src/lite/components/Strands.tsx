import { useEffect, useRef } from 'react';
import { uiScale } from '@/lib/scale';
import { now, smooth, still } from '../lib/pulse';
import { balls, MOST, type Point } from '../lib/sphere';

/**
 * The strands that hold the page together, and the sky behind it.
 *
 * Each strand is one unbroken curve. It unwinds from a loop of the first ball,
 * runs the length of the page, and winds onto a loop of the last one. Every strand
 * has a route, a pace and a sway of its own: some keep to one side, some cross.
 *
 *  data-flow="part"   text: the strands keep clear of it, or cross as a trace
 *  data-clear         with "part": a picture with lines of its own, so almost nothing shows
 *  data-flow="veil"   text they may cross, but only as a trace
 *  data-flow="hold"   things to press: a different few strands each time are drawn
 *                     in, and pass through the [data-catch] elements inside
 *  data-lit="1"       on a catch: its strands brighten around it
 *
 * They arrive a little out of place at the foot of the screen and settle as they
 * rise. Small balls of data travel along them. Here and there strands fork and leave
 * by the side of the page, all bound for the same unseen ball (an outpost), and
 * others come back from it.
 *
 * They are fine and faint, and their strength rises and falls along their length,
 * but never to nothing, so there is no break to see.
 *
 * The canvas travels with the page rather than being pinned to the screen, so the
 * strands cannot slip against the content or the balls while scrolling.
 *
 * <Sky> marks set the colour of the background, and of the strands over it, at a
 * height in the page. Everything between two marks is a blend, so no section has
 * an edge.
 */
interface Row { y: number; half: number; mid: number; catches: { x: number; w: number; el: HTMLElement }[] | null; group: number }
interface Path {
  x: Float32Array;
  free: Float32Array; // 1 where it may sway, 0 where it is held by something
  from: Float32Array | null; // where it was before the layout changed
  held: { y: number; x: number; el: HTMLElement }[];
}
interface Fork { i: number; y: number; away: boolean; to: Point; seed: number }
interface Mark { y: number; ink: number[]; ground: number[] }

export const REDRAW = 'lite-redraw'; // sent when something is lit
/** Sent once with a box on the screen: a single wave of light leaves it and crosses the page */
export const PULSE = 'lite-pulse';
const CROSSING = 3.4; // seconds

const STEP = 12; // spacing of the points a settled path is kept at
const BEADS = 1150; // distance between balls of data on a strand
/** Unseen balls beside the page: how far down (0 to 1), and which side */
const OUTPOSTS: [number, -1 | 1][] = [[0.07, 1], [0.27, -1], [0.45, 1], [0.63, -1], [0.83, 1]];
const BLEED = 0.5; // how far the canvas reaches beyond the screen, in screens

export default function Strands() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const root = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !root || !ctx) return;
    const quiet = still();
    let w = 0, h = 0, S = 1, N = MOST, raf = 0;
    let rows: Row[] = [];
    let marks: Mark[] = [];
    let veils: { x: number; y: number; w: number; h: number; clear: boolean }[] = [];
    let nearby: typeof veils = []; // the ones on or near the screen
    let y0s = 0; // where the settled part of every path begins
    let paths: Path[] = [];
    let forks: Fork[] = [];
    let moved = 0; // 1 just after the layout changes, easing to 0
    let wave: { x: number; y: number; at: number } | null = null; // the one crossing now
    let front = 0, power = 0, girth = 1; // where it has got to, how strong it still is, how deep
    let sway = 0, lastTop = window.scrollY; // follows the speed of the scroll, softly
    const glow = new Map<HTMLElement, number>();

    const measure = () => {
      const top = window.scrollY;
      const cw = document.documentElement.clientWidth, ch = window.innerHeight;
      S = uiScale();
      if (cw !== w || Math.abs(ch - h) > 120 || !h) { // small height changes are only a phone's address bar
        w = cw; h = ch;
        const dpr = Math.min(window.devicePixelRatio || 1, w > 1000 ? 1.5 : 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * (1 + 2 * BLEED) * dpr);
        canvas.style.height = `${h * (1 + 2 * BLEED)}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      N = w < 600 ? 8 : w < 1100 ? 12 : MOST;

      // positions from layout, so reveal and hover effects never nudge a strand
      const box = (n: HTMLElement) => {
        let x = 0, y = 0, e: HTMLElement | null = n;
        while (e) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent as HTMLElement | null; }
        return { x, y, w: n.offsetWidth, h: n.offsetHeight };
      };
      rows = [];
      veils = Array.from(root.querySelectorAll<HTMLElement>('[data-flow="part"], [data-flow="veil"]')).map((el) => ({ ...box(el), clear: 'clear' in el.dataset }));
      root.querySelectorAll<HTMLElement>('[data-flow]').forEach((el, group) => {
        if (el.dataset.flow === 'veil') return;
        const b = box(el);
        const mid = b.x + b.w / 2;
        if (el.dataset.flow === 'part') {
          const inset = Math.min(b.h * 0.2, 40 * S);
          rows.push({ y: b.y + inset, half: b.w / 2, mid, catches: null, group: -1 }, { y: b.y + b.h - inset, half: b.w / 2, mid, catches: null, group: -1 });
          return;
        }
        const lines: { y: number; h: number; items: { x: number; w: number; el: HTMLElement }[] }[] = [];
        const catches = el.matches('[data-catch]') ? [el] : Array.from(el.querySelectorAll<HTMLElement>('[data-catch]'));
        catches.forEach((c) => {
          const q = box(c);
          const line = lines.find((l) => Math.abs(l.y - q.y) < 12);
          const item = { x: q.x + q.w / 2, w: q.w, el: c };
          if (line) line.items.push(item); else lines.push({ y: q.y, h: q.h, items: [item] });
        });
        lines.forEach((l) => {
          const items = l.items.sort((p, q) => p.x - q.x);
          rows.push({ y: l.y + 6, half: b.w / 2, mid, catches: items, group }, { y: l.y + l.h - 6, half: b.w / 2, mid, catches: items, group });
        });
      });
      rows.sort((a, b) => a.y - b.y);

      const sky = Array.from(root.querySelectorAll<HTMLElement>('[data-sky]')).map((el) => ({
        y: el.getBoundingClientRect().top + top, bg: el.dataset.sky!, ground: [1, 3, 5].map((k) => parseInt(el.dataset.sky!.slice(k, k + 2), 16)), ink: el.dataset.ink!.split(',').map(Number),
      })).sort((a, b) => a.y - b.y);
      marks = sky;
      const stops = sky.map((q) => `${q.bg} ${Math.round(q.y)}px`).join(', ');
      root.querySelector<HTMLElement>('.sky')!.style.backgroundImage = `linear-gradient(to bottom, ${stops})`;

      route();
      if (quiet) { moved = 0; draw(1.6); }
    };

    /**
     * Settle the course of every strand, once per layout. Each wanders between the two
     * edges of the page on slow waves of its own length, so no two match and neither
     * side mirrors the other. The room beside the content is smoothed first, and
     * whichever strands happen to be nearest are drawn in to what can be pressed.
     */
    const route = () => {
      if (!rows.length) return;
      y0s = rows[0].y + 190 * S; // the long sweep out of the first ball ends here
      const end = rows[rows.length - 1].y;
      const n = Math.max(2, Math.ceil((end - y0s) / STEP) + 1);
      const blur = (v: Float32Array, sigma: number) => { // three box passes, close to a gaussian
        const rad = Math.max(1, Math.round(sigma / STEP));
        for (let pass = 0; pass < 3; pass++) {
          const src = v.slice();
          let sum = 0;
          const get = (j: number) => src[Math.max(0, Math.min(n - 1, j))];
          for (let j = -rad; j <= rad; j++) sum += get(j);
          for (let j = 0; j < n; j++) { v[j] = sum / (2 * rad + 1); sum += get(j + rad + 1) - get(j - rad); }
        }
        return v;
      };
      const mid = rows[0].mid;
      const wide = new Float32Array(n);
      for (let j = 0; j < n; j++) {
        const y = y0s + j * STEP;
        for (let k = 1; k < rows.length; k++) {
          if (y > rows[k - 1].y - 120 * S && y < rows[k].y + 120 * S) wide[j] = Math.max(wide[j], rows[k - 1].half, rows[k].half);
        }
      }
      blur(wide, 85 * S);

      // on a phone there is no room beside the words, so strands may run behind them
      const give = w < 600 ? 0.55 : 1;
      const courses = Array.from({ length: N }, (_, i) => {
        const home = N > 1 ? -1 + (2 * i) / (N - 1) : 0;
        const long = (900 + 900 * own(i, 1)) * S, short = (380 + 330 * own(i, 2)) * S;
        const x = new Float32Array(n);
        for (let j = 0; j < n; j++) {
          const y = y0s + j * STEP;
          const s = Math.max(-1.02, Math.min(1.02, home * 0.8
            + (0.42 + 0.3 * own(i, 3)) * Math.sin((y / long) * 2.4 + own(i, 4) * 6.3)
            + 0.17 * Math.sin((y / short) * 2.4 + own(i, 5) * 6.3)));
          const inner = wide[j] * give;
          const room = Math.max(w / 2 - inner, 0), gap = Math.min(22 * S, room * 0.2);
          const over = smooth(0, 0.26, Math.abs(s)); // passing from one side to the other
          x[j] = mid + Math.sign(s) * (over * (inner + gap) + Math.max(room - gap, 0) * Math.abs(s));
        }
        return x;
      });

      // who is drawn in to what: the nearest strands, a different few each time
      const held: Path['held'][] = courses.map(() => []);
      const groups = new Map<number, Row[]>();
      rows.forEach((q) => { if (q.catches) groups.set(q.group, [...(groups.get(q.group) ?? []), q]); });
      groups.forEach((lines, g) => {
        const at = Math.max(0, Math.min(n - 1, Math.round((lines[0].y - y0s) / STEP)));
        const taken = new Set<number>();
        const columns = lines[0].catches!;
        const each = columns.length === 1 ? Math.round(N * 0.36) : N < 10 ? 2 : 0;
        columns.forEach((c, k) => {
          const count = each || (own(g, k) > 0.5 ? 3 : 2);
          const near = courses.map((x, i) => ({ i, d: Math.abs(x[at] - c.x) })).filter((q) => !taken.has(q.i)).sort((p, q) => p.d - q.d).slice(0, count);
          near.sort((p, q) => courses[p.i][at] - courses[q.i][at]).forEach(({ i }, m) => {
            taken.add(i);
            const place = ((m + 0.5) / count - 0.5) * 0.74 + (own(i, 20 + g) - 0.5) * (0.4 / count);
            lines.forEach((line, l) => {
              const x = c.x + (place + (own(i, 40 + g + Math.floor(l / 2)) - 0.5) * 0.12) * c.w;
              const el = line.catches!.reduce((p, q) => (Math.abs(q.x - x) < Math.abs(p.x - x) ? q : p)).el;
              held[i].push({ y: line.y, x, el });
            });
          });
        });
      });

      const before = paths;
      paths = courses.map((x, i) => {
        const free = new Float32Array(n).fill(1);
        const D = (170 + 200 * own(i, 6)) * S; // some turn in early, some late
        const pins = held[i];
        let h1 = 0;
        for (let j = 0; j < n && pins.length; j++) {
          const y = y0s + j * STEP;
          while (h1 < pins.length && pins[h1].y < y) h1++;
          const p = pins[h1 - 1], q = pins[h1];
          const wp = p ? 1 - smooth(0, D, y - p.y) : 0, wq = q ? 1 - smooth(0, D, q.y - y) : 0;
          if (p && q && q.y - p.y < 170 * S) { x[j] = p.x + (q.x - p.x) * smooth(p.y, q.y, y); free[j] = 0; }
          else if (wp + wq > 0) {
            x[j] += ((p ? (p.x - x[j]) * wp * wp : 0) + (q ? (q.x - x[j]) * wq * wq : 0)) / (wp + wq);
            free[j] = 1 - Math.max(wp, wq);
          }
        }
        blur(x, 42 * S);
        blur(free, 30 * S);
        const old = before.length === N ? before[i].x : null;
        return { x, free, held: pins, from: old };
      });
      if (before.length === N) moved = 1;

      // strands that leave by the side, and strands that come back
      forks = [];
      OUTPOSTS.forEach(([down, side], o) => {
        const y = y0s + (end - y0s) * down;
        const to: Point = [side < 0 ? -190 * S : w + 190 * S, y];
        [-300, -190, -105, 150, 270].forEach((d, k) => {
          const fy = y + d * S * (w < 600 ? 0.8 : 1);
          const j = Math.round((fy - y0s) / STEP);
          if (j < 2 || j > n - 3) return;
          const order = paths.map((p, i) => ({ i, d: Math.abs(p.x[j] - (side < 0 ? 0 : w)), free: p.free[j] }))
            .filter((q) => q.free > 0.75 && q.d < w * 0.42 && !forks.some((f) => f.i === q.i && Math.abs(f.y - fy) < 500 * S))
            .sort((p, q) => p.d - q.d);
          const pick = order[Math.min(order.length - 1, k % 2)];
          if (pick) forks.push({ i: pick.i, y: fy, away: d < 0, to, seed: o * 7 + k });
        });
      });
    };

    /** 1 in the open, softening to a trace behind text */
    const behind = (x: number, y: number) => {
      let most = 0;
      for (const v of nearby) {
        const dx = Math.max(v.x - x, x - v.x - v.w, 0), dy = Math.max(v.y - y, y - v.y - v.h, 0);
        if (dx > 40 * S || dy > 40 * S) continue;
        most = Math.max(most, (v.clear ? 0.95 : 0.72) * (1 - smooth(8 * S, 40 * S, Math.hypot(dx, dy))));
      }
      return 1 - most;
    };

    const offset = (which: 'night' | 'brand'): Point => {
      const r = balls[which].section!.getBoundingClientRect();
      return [r.left, r.top + window.scrollY];
    };

    /** One span of curve between two points, leaving and arriving at the given slopes. */
    const span = (ya: number, xa: number, ma: number, yb: number, xb: number, mb: number) => (y: number) => {
      const H = Math.max(yb - ya, 1), u = (y - ya) / H, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * xa + (u3 - 2 * u2 + u) * H * ma + (-2 * u3 + 3 * u2) * xb + (u3 - u2) * H * mb;
    };

    /** The whole of strand i: out of a loop of one ball, down the page, into a loop of the other. */
    const curve = (i: number, from: Point, to: Point) => {
      const p = paths[i], n = p.x.length;
      const order = Math.round((i * (MOST - 1)) / (N - 1));
      const ja = balls.night.joins[order], jb = balls.brand.joins[order];
      const start = ja.arc[ja.arc.length - 1], finish = jb.arc[0];
      const first = start[1] + from[1], last = finish[1] + to[1];
      const end = y0s + (n - 1) * STEP;
      const out = span(first, start[0] + from[0], ja.slope, y0s, p.x[0], (p.x[1] - p.x[0]) / STEP);
      const into = span(end, p.x[n - 1], (p.x[n - 1] - p.x[n - 2]) / STEP, last, finish[0] + to[0], jb.slope);
      const at = (y: number) => {
        if (y <= y0s) return out(y);
        if (y >= end) return into(y);
        const f = (y - y0s) / STEP, j = Math.min(n - 2, Math.floor(f));
        const x = p.x[j] + (p.x[j + 1] - p.x[j]) * (f - j);
        if (!p.from || moved < 0.002) return x;
        const a = p.from[Math.min(p.from.length - 1, j)], b = p.from[Math.min(p.from.length - 1, j + 1)];
        return x + (a + (b - a) * (f - j) - x) * moved; // ease over from the old course
      };
      const free = (y: number) => p.free[Math.max(0, Math.min(n - 1, Math.round((y - y0s) / STEP)))];
      return { at, free, first, last, ja, jb, from, to };
    };

    const inkAt = (y: number, of: 'ink' | 'ground' = 'ink') => {
      if (y <= marks[0].y) return marks[0][of];
      for (let j = 1; j < marks.length; j++) {
        if (y > marks[j].y) continue;
        const u = (y - marks[j - 1].y) / (marks[j].y - marks[j - 1].y || 1);
        return marks[j - 1][of].map((v, c) => v + (marks[j][of][c] - v) * u);
      }
      return marks[marks.length - 1][of];
    };

    /** Alternate strands lean blue, as the balls' do */
    const tint = (y: number, i: number) => {
      const k = inkAt(y);
      return i % 2 && k[0] < 200 ? [k[0] - 42, k[1] + 38, k[2] + 6] : k;
    };

    // Where strand and sky are close in colour, more strength, so it never seems to break
    const lift = (y: number, k: number[]) => {
      const g = inkAt(y, 'ground');
      const apart = Math.hypot(k[0] - g[0], k[1] - g[1], k[2] - g[2]);
      return Math.min(3, Math.max(1, 165 / Math.max(apart, 1)));
    };

    /** How much of the passing wave falls on a point: it swells in, then trails off slowly */
    const swept = (x: number, y: number) => {
      if (!wave || power < 0.01) return 0;
      const d = (front - Math.hypot(x - wave.x, y - wave.y)) / girth; // above 0 once it has passed
      return power * (d > 0 ? Math.exp(-((d / 0.8) ** 2)) : Math.exp(-((d / 0.42) ** 2)));
    };

    const draw = (t: number) => {
      if (!marks.length || !paths.length || !balls.night.joins.length || !balls.brand.joins.length) return;
      const tall = h * (1 + 2 * BLEED);
      // never past either end of the page, or it would add empty space below the footer
      const top = Math.max(0, Math.min(root.offsetHeight - tall, Math.round(window.scrollY - h * BLEED)));
      nearby = veils.filter((v) => v.y < top + tall + h && v.y + v.h > top - h);
      canvas.style.transform = `translate3d(0, ${top}px, 0)`;
      ctx.clearRect(0, 0, w, tall);

      if (wave) {
        const p = (t - wave.at) / CROSSING;
        if (p >= 1) wave = null;
        else {
          const reach = Math.hypot(w, h) * 1.12;
          front = reach * (1 - (1 - p) ** 1.7);
          girth = reach * (0.13 + 0.17 * p);
          power = smooth(0, 0.12, p) * (1 - p) ** 1.1;
          // the wave itself, seen only as the sky lifting: it has no outline
          const cy = wave.y - top, out = front + girth * 1.1;
          const g = ctx.createRadialGradient(wave.x, cy, 0, wave.x, cy, Math.max(out, 1));
          for (let k = 0; k <= 24; k++) { // blue where it is arriving, violet where it has been
            const d = (out * k) / 24, ahead = smooth(front - girth * 0.7, front + girth * 0.5, d);
            g.addColorStop(k / 24, `rgba(${Math.round(122 - 28 * ahead)},${Math.round(78 + 40 * ahead)},255,${(0.27 * swept(wave.x + d, wave.y)).toFixed(4)})`);
          }
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, tall);
        }
      }

      // soft light, drifting slower than the page
      const view = window.scrollY - top;
      [[0.84, 0.3, 0.6, 0.35], [0.1, 0.9, 0.5, 0.55], [0.55, 1.5, 0.62, 0.22]].forEach(([bx, by, br, rate], n) => {
        const span = h * 2.2, r = Math.max(w, h) * br;
        const y = ((((by * h - window.scrollY * rate) % span) + span) % span) - h * 0.6 + view;
        const ink = inkAt(top + y);
        const bright = ink[0] > 130 ? 1 : 0.62;
        const away = smooth(h * 0.25, h * 0.9, window.scrollY); // the first ball keeps its own light
        const g = ctx.createRadialGradient(bx * w, y, 0, bx * w, y, r);
        const c = n === 1 ? '72,104,240' : '118,74,248';
        g.addColorStop(0, `rgba(${c},${0.2 * bright * away})`);
        g.addColorStop(0.5, `rgba(${c},${0.07 * bright * away})`);
        g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, tall);
      });

      const small = w < 600 ? 0.4 : 1;
      const ats: ((y: number) => number)[] = [], strengths: ((y: number) => number)[] = [];

      const from = offset('night'), to = offset('brand');
      for (let i = 0; i < N; i++) {
        const c = curve(i, from, to);
        const { first, last } = c;
        const p = paths[i];
        const a1 = (13 + 15 * own(i, 7)) * S * small, a2 = (6 + 7 * own(i, 8)) * S * small;
        const r1 = 0.17 + 0.2 * own(i, 9), r2 = 0.26 + 0.24 * own(i, 10);
        const l1 = (330 + 260 * own(i, 11)) * S, l2 = (150 + 110 * own(i, 12)) * S;
        const turn = i % 3 ? 1 : -1;
        const fall = (own(i, 13) > 0.5 ? 1 : -1) * (45 + 85 * own(i, 14)) * S * small;
        const settled = 0.46 + 0.24 * own(i, 15); // how high up the screen it comes to rest
        const drag = (own(i, 16) - 0.5) * 2;
        const at = (y: number) => {
          const loose = smooth(first, first + 420 * S, y) * (1 - smooth(last - 420 * S, last, y)) * (0.12 + 0.88 * c.free(y));
          const sy = (y - window.scrollY) / h;
          const settle = quiet ? 0 : fall * smooth(settled, settled + 0.62, sy);
          return c.at(y) + loose * (a1 * Math.sin(y / l1 + i * 1.9 + turn * t * r1) + a2 * Math.sin(y / l2 - i * 1.3 - t * r2)
            + settle + sway * drag * Math.sin(y / (260 * S) + i));
        };
        const lit = (y: number) => {
          let sum = 0;
          for (const spot of p.held) {
            const g = glow.get(spot.el) ?? 0;
            if (g < 0.01) continue;
            const d = y - spot.y;
            sum = Math.max(sum, g * Math.exp(-((d / ((d > 0 ? 330 : 170) * S)) ** 2)));
          }
          return sum;
        };
        // strength: strongest where it leaves a ball, then rising and falling, never gone
        const gap = BEADS * S, pace = (11 + 40 * own(i, 17)) * S;
        const gone = t * pace + own(i, 18) * gap, beat = gone % gap;
        const strength = (y: number) => {
          const near = Math.max(1 - smooth(first, first + 520 * S, y), smooth(last - 520 * S, last, y));
          const breath = 0.5 + 0.5 * Math.sin(y / (290 * S) + i * 2.4 + t * 0.12);
          const base = 0.07 + 0.19 * breath;
          const d = (((y - first - beat) % gap) + gap) % gap;
          const passing = 0.1 * Math.exp(-((Math.min(d, gap - d) / (90 * S)) ** 2)); // around each ball of data
          return Math.min(0.85, base + (0.46 - base) * near + passing + 0.5 * lit(y)) * behind(at(y), y) + 0.8 * swept(at(y), y) * (0.35 + 0.65 * behind(at(y), y));
        };
        ats.push(at); strengths.push(strength);

        const y0 = Math.max(first, top), y1 = Math.min(last, top + tall);
        if (y1 > y0) {
          const g = ctx.createLinearGradient(0, y0 - top, 0, y1 - top);
          const steps = w < 600 ? 36 : 48;
          for (let s = 0; s <= steps; s++) {
            const y = y0 + ((y1 - y0) * s) / steps;
            const k = tint(y, i);
            g.addColorStop(s / steps, `rgba(${k.map(Math.round).join()},${Math.min(0.9, strength(y) * lift(y, k)).toFixed(3)})`);
          }
          ctx.strokeStyle = g;
          ctx.lineWidth = 0.95 * S;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(at(y0), y0 - top);
          for (let y = y0 + 9; y < y1; y += 9) ctx.lineTo(at(y), y - top);
          ctx.lineTo(at(y1), y1 - top);
          ctx.stroke();
        }

        // the stretch it shares with its loop, strengthening towards the join
        const share = (arc: Point[], o: number[], leaving: boolean) => {
          if (o[1] - top > tall + h || o[1] - top < -h * 1.6) return;
          for (let j = 1; j < arc.length; j++) {
            const u = j / (arc.length - 1);
            const k = tint(arc[j][1] + o[1], i);
            ctx.strokeStyle = `rgba(${k.join()},${0.46 * (leaving ? u : 1 - u)})`;
            ctx.beginPath();
            ctx.moveTo(arc[j - 1][0] + o[0], arc[j - 1][1] + o[1] - top);
            ctx.lineTo(arc[j][0] + o[0], arc[j][1] + o[1] - top);
            ctx.stroke();
          }
        };
        share(c.ja.arc, c.from, true);
        share(c.jb.arc, c.to, false);

        // the balls of data on this strand
        for (let m = Math.floor((y0 - first - beat) / gap); ; m++) {
          const y = first + beat + m * gap;
          if (y > y1) break;
          if (y < y0 || y < first) continue;
          const ends = smooth(first, first + 60 * S, y) * (1 - smooth(last - 60 * S, last, y));
          bead(at(y), y - top, y, i, i * 31 + (((m - Math.floor(gone / gap)) % 29) + 29) % 29, ends * behind(at(y), y), t);
        }
      }

      // forks: each leaves its strand along the strand's own line, bound for an outpost
      forks.forEach((f) => {
        if (f.y < top - h || f.y > top + tall + h) return;
        const at = ats[f.i], x0 = at(f.y), way = f.away ? 1 : -1;
        const slope = (at(f.y + 6) - at(f.y - 6)) / 12;
        const [x3, y3] = f.to;
        const reach = Math.abs(x3 - x0), run = Math.abs(y3 - f.y) * 0.62 * way;
        const P: Point[] = [[x0, f.y], [x0 + slope * run, f.y + run],
          [x3 - Math.sign(x3 - x0) * reach * 0.55, y3 - way * (12 + 26 * own(f.seed, 1)) * S + 9 * S * Math.sin(t * 0.3 + f.seed)], [x3, y3]];
        const k = tint(f.y, f.i);
        const edge = x3 < 0 ? 0 : w;
        const start = Math.min(0.8, strengths[f.i](f.y) * lift(f.y, k));
        const g = ctx.createLinearGradient(x0, 0, edge, 0);
        g.addColorStop(0, `rgba(${k.map(Math.round).join()},${start.toFixed(3)})`);
        g.addColorStop(1, `rgba(${k.map(Math.round).join()},${Math.min(0.42, 0.2 * lift(y3, k)).toFixed(3)})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 0.95 * S;
        ctx.beginPath();
        ctx.moveTo(P[0][0], P[0][1] - top);
        ctx.bezierCurveTo(P[1][0], P[1][1] - top, P[2][0], P[2][1] - top, P[3][0], P[3][1] - top);
        ctx.stroke();
        // data going out, or coming back in
        const u0 = (t * (0.02 + 0.04 * own(f.seed, 2)) + own(f.seed, 3)) % 1;
        const u = f.away ? u0 : 1 - u0, v = 1 - u;
        const on = (d: 0 | 1) => v * v * v * P[0][d] + 3 * v * v * u * P[1][d] + 3 * v * u * u * P[2][d] + u * u * u * P[3][d];
        const x = on(0), y = on(1);
        bead(x, y - top, y, f.i, f.seed, smooth(0, 0.12, u) * behind(x, y), t);
      });
    };

    /** A ball of data: no two quite the same size. Every third is a tiny wound ball like the big ones, the rest are points of light. */
    const bead = (x: number, y: number, pageY: number, i: number, seed: number, alpha: number, t: number) => {
      if (alpha < 0.02) return;
      const k = tint(pageY, i).map(Math.round).join();
      const a = Math.min(1, alpha * lift(pageY, inkAt(pageY)));
      if (seed % 3) {
        const r = (0.75 + 0.6 * own(seed, 6)) * S;
        ctx.fillStyle = `rgba(${k},${0.08 * a})`;
        ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(${k},${0.55 * a})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        return;
      }
      const R = (2.1 + 1.7 * own(seed, 6)) * S * (w < 600 ? 0.85 : 1);
      ctx.fillStyle = `rgba(${k},${0.08 * a})`;
      ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(${k},${0.36 * a})`;
      ctx.lineWidth = 0.5 * S;
      for (let n = 0; n < 3; n++) {
        const spin = t * 0.5 + seed + (n * Math.PI) / 3;
        ctx.beginPath();
        ctx.ellipse(x, y, R, Math.max(0.4, R * Math.abs(Math.cos(spin))), n * 0.8 + seed, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const warm = (all: boolean) => root.querySelectorAll<HTMLElement>('[data-catch]').forEach((el) => {
      const g = glow.get(el) ?? 0, to = Number(el.dataset.lit ?? 0);
      glow.set(el, all ? to : g + (to - g) * 0.055);
    });

    const frame = () => {
      warm(false);
      moved *= 0.94;
      const speed = Math.max(-60, Math.min(60, window.scrollY - lastTop));
      lastTop = window.scrollY;
      sway += (speed * 0.55 * S - sway) * 0.05;
      draw(now());
      raf = requestAnimationFrame(frame);
    };

    const ro = new ResizeObserver(measure);
    ro.observe(root);
    window.addEventListener('resize', measure);
    const send = (e: Event) => {
      const b = (e as CustomEvent<DOMRect>).detail;
      wave = { x: b.left + b.width / 2, y: b.top + b.height / 2 + window.scrollY, at: now() + 0.12 };
    };
    if (!quiet) window.addEventListener(PULSE, send);
    document.fonts?.ready.then(measure);
    measure();
    const redraw = () => { warm(true); moved = 0; draw(1.6); };
    if (quiet) {
      window.addEventListener('scroll', redraw, { passive: true });
      window.addEventListener(REDRAW, redraw);
      requestAnimationFrame(() => requestAnimationFrame(redraw));
    } else raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener(PULSE, send);
      window.removeEventListener('scroll', redraw);
      window.removeEventListener(REDRAW, redraw);
    };
  }, []);

  return <canvas ref={ref} className="strands" aria-hidden="true" />;
}

/** A steady random number between 0 and 1 for strand i */
function own(i: number, k: number) {
  const v = Math.sin(i * 127.1 + k * 311.7 + 4.2) * 43758.5453;
  return v - Math.floor(v);
}

/** The colour of the sky, and of the strands over it, at this height in the page. */
export function Sky({ at, bg, ink }: { at: string; bg: string; ink: string }) {
  return <i className="sky-mark" style={{ top: at }} data-sky={bg} data-ink={ink} aria-hidden="true" />;
}
