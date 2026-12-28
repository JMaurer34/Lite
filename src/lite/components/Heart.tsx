import { useRef } from 'react';
import { useCanvas, type Frame } from '../lib/useCanvas';
import { beat, TONES } from '../lib/pulse';
import { ARC, balls, loopOf, loops, MOST, type Point } from '../lib/sphere';

/**
 * The heart of the page: a ball wound from strands, turning slowly and beating.
 * In the hero, loose strands of everyday information drift in and are wound up,
 * and the thread that runs down the page unspools from it. At the end of the
 * page it returns around the button.
 *
 * It draws itself around the element marked [data-heart] inside the same section.
 */
const STEPS = 56;

// Loose information on its way in: where it starts (share of the section) and its name
const INCOMING = [
  { x: 0.5, y: -0.02, label: 'Overtime', at: 0.12, loops: [9, 14], bend: -0.25 },
  { x: 0.76, y: -0.03, label: '', at: 0, loops: [12, 20], bend: 0.2 },
  { x: 1.01, y: 0.04, label: 'Renewals', at: 0.16, loops: [16, 11], bend: -0.2 },
  { x: 1.02, y: 0.36, label: 'Open roles', at: 0.1, loops: [19, 13], bend: 0.22 },
  { x: 1.02, y: 0.76, label: 'Invoices', at: 0.14, loops: [10, 17], bend: -0.25 },
];

export default function Heart({ tone, incoming = false }: { tone: 'night' | 'brand'; incoming?: boolean }) {
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0, bound: false });

  const ref = useCanvas(({ ctx, w, h, S, t }: Frame) => {
    const canvas = ctx.canvas;
    const section = canvas.parentElement!;
    const spot = section.querySelector<HTMLElement>('[data-heart]');
    if (!spot) return;
    const p = pointer.current;
    if (!p.bound && window.matchMedia('(hover: hover)').matches) {
      p.bound = true;
      section.addEventListener('pointermove', (e) => {
        const b = section.getBoundingClientRect();
        p.x = (e.clientX - b.left) / b.width - 0.5;
        p.y = (e.clientY - b.top) / b.height - 0.5;
      });
    }
    p.sx += (p.x - p.sx) * 0.05;
    p.sy += (p.y - p.sy) * 0.05;

    const b0 = section.getBoundingClientRect();
    const b1 = spot.getBoundingClientRect();
    const cx = b1.left - b0.left + b1.width / 2;
    const cy = b1.top - b0.top + b1.height / 2;
    const R = b1.width / 2;
    const [purple, blue, light] = TONES[tone];
    const pulse = beat(t);

    // warmth at the centre, swelling with each beat
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.75);
    const g = tone === 'night' ? '104,62,240' : '255,255,255';
    const s = tone === 'night' ? 0.42 : 0.16;
    glow.addColorStop(0, `rgba(${g},${s + 0.22 * pulse})`);
    glow.addColorStop(0.45, `rgba(${g},${(s + 0.2 * pulse) * 0.36})`);
    glow.addColorStop(1, `rgba(${g},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(cx - R * 1.8, cy - R * 1.8, R * 3.6, R * 3.6);

    // the ball
    const yaw = t * 0.16 + p.sx * 1.1, pitch = 0.42 + Math.sin(t * 0.11) * 0.16 + p.sy * 0.8;
    const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pitch), sP = Math.sin(pitch);
    const BUCKETS = 6;
    const paths: Path2D[][] = [0, 1].map(() => Array.from({ length: BUCKETS }, () => new Path2D()));
    const point = (k: number, th: number) => {
      const l = loops[k];
      const swell = 1 + 0.075 * beat(t - k * 0.008);
      const flat = Math.sqrt(1 - l.lift * l.lift);
      const wob = 1 + 0.045 * Math.sin(3 * th + l.phase + t * 0.5) + 0.03 * Math.sin(5 * th - l.phase);
      const c = Math.cos(th) * flat * wob, d = Math.sin(th) * flat * wob;
      const X = l.u[0] * c + l.v[0] * d + l.a[0] * l.lift;
      const Y = l.u[1] * c + l.v[1] * d + l.a[1] * l.lift;
      const Z = l.u[2] * c + l.v[2] * d + l.a[2] * l.lift;
      const x2 = X * cY + Z * sY, z2 = -X * sY + Z * cY;
      const y3 = Y * cP - z2 * sP, z3 = Y * sP + z2 * cP;
      const persp = 1 / (1 - z3 * 0.16);
      return [cx + x2 * R * swell * persp, cy + y3 * R * swell * persp, z3];
    };
    loops.forEach((_, k) => {
      let px = 0, py = 0;
      for (let j = 0; j <= STEPS; j++) {
        const [sx, sy, z3] = point(k, (j / STEPS) * Math.PI * 2);
        if (j) {
          const path = paths[k % 2][Math.min(BUCKETS - 1, Math.max(0, Math.floor(((z3 + 1) / 2) * BUCKETS)))];
          path.moveTo(px, py);
          path.lineTo(sx, sy);
        }
        px = sx; py = sy;
      }
    });

    // The angle on loop k where it runs most directly along (dx, dy), and so where a
    // strand travelling that way can leave it without a corner.
    const runs = (k: number, dx: number, dy: number) => {
      const l = loops[k];
      const along = (v: number[]) => {
        const x2 = v[0] * cY + v[2] * sY, z2 = -v[0] * sY + v[2] * cY;
        return x2 * dx + (v[1] * cP - z2 * sP) * dy;
      };
      return Math.atan2(-along(l.u), along(l.v));
    };

    // the strands of the page: each shares a stretch of its loop, then leaves it
    const ball = balls[tone];
    ball.section = section;
    ball.R = R;
    for (let i = 0; i < MOST; i++) {
      const k = loopOf(i);
      const th = runs(k, 0, 1);
      const out = tone === 'night';
      const arc: Point[] = [];
      for (let j = 0; j <= ARC; j++) {
        const [x, y] = point(k, th + (out ? j / ARC - 1 : j / ARC) * 1.7);
        arc.push([x, y]);
      }
      const p = point(k, th - 0.02), q = point(k, th + 0.02);
      const fall = q[1] - p[1];
      ball.joins[i] = { arc, slope: fall > 0.01 ? Math.max(-3, Math.min(3, (q[0] - p[0]) / fall)) : 0 };
    }

    // information drifting in: each strand meets a loop running its way and follows it
    if (incoming) {
      ctx.font = `500 ${13 * S}px Inter, system-ui, sans-serif`;
      ctx.textBaseline = 'middle';
      INCOMING.forEach((q, i) => {
        const x0 = q.x * w, y0 = q.y * h;
        const ux = cx - x0, uy = cy - y0, ul = Math.hypot(ux, uy);
        [0, 1].forEach((n) => {
          const k = q.loops[n];
          const th = runs(k, ux / ul, uy / ul);
          const [x1, y1] = point(k, th);
          const [xa, ya] = point(k, th - 0.02), [xb, yb] = point(k, th + 0.02);
          const tl = Math.hypot(xb - xa, yb - ya) || 1;
          const reach = Math.hypot(x1 - x0, y1 - y0);
          const sway = Math.sin(t * 0.3 + i * 2 + n) * 10 * S;
          const c1: Point = [x0 + (ux / ul) * reach * 0.3 - (uy / ul) * (q.bend * R + sway), y0 + (uy / ul) * reach * 0.3 + (ux / ul) * (q.bend * R + sway)];
          const c2: Point = [x1 - ((xb - xa) / tl) * reach * 0.38, y1 - ((yb - ya) / tl) * reach * 0.38];
          const colour = n ? blue : purple;
          const grad = ctx.createLinearGradient(x0, y0, x1, y1);
          grad.addColorStop(0, `rgba(${colour},0)`);
          grad.addColorStop(0.35, `rgba(${colour},.16)`);
          grad.addColorStop(1, `rgba(${colour},.42)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 0.85 * S;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], x1, y1);
          ctx.stroke();
          let from: Point = [x1, y1];
          for (let j = 1; j <= 14; j++) {
            const [x, y] = point(k, th + (j / 14) * 1.3);
            ctx.strokeStyle = `rgba(${colour},${0.42 * (1 - j / 14)})`;
            ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(x, y); ctx.stroke();
            from = [x, y];
          }
          if (n === 0) {
            const at = (u: number): Point => {
              const m = 1 - u;
              return [m * m * m * x0 + 3 * m * m * u * c1[0] + 3 * m * u * u * c2[0] + u * u * u * x1,
                m * m * m * y0 + 3 * m * m * u * c1[1] + 3 * m * u * u * c2[1] + u * u * u * y1];
            };
            const u = (t / 7.5 + i * 0.37) % 1;
            const [lx, ly] = at(u);
            ctx.fillStyle = `rgba(${light},${0.7 * Math.sin(Math.PI * u)})`;
            ctx.beginPath(); ctx.arc(lx, ly, 1.5 * S, 0, Math.PI * 2); ctx.fill();
            if (q.label && w > 560 * S) {
              const [tx, ty] = at(q.at);
              ctx.fillStyle = 'rgba(205,205,226,.7)';
              const tw = ctx.measureText(q.label).width;
              ctx.fillText(q.label, Math.min(tx + 12 * S, w - tw - 16 * S), Math.max(ty - 12 * S, 18 * S));
            }
          }
        });
      });
    }

    for (let z = 0; z < BUCKETS; z++) {
      const near = z / (BUCKETS - 1);
      [purple, blue].forEach((c, i) => {
        ctx.strokeStyle = `rgba(${c},${0.13 + 0.62 * near ** 1.5 + 0.16 * pulse * near})`;
        ctx.lineWidth = (0.65 + 0.75 * near) * S;
        ctx.stroke(paths[i][z]);
      });
    }
  });

  return <canvas ref={ref} className="heart" aria-hidden="true" />;
}
