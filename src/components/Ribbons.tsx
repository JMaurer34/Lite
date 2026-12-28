import { useEffect, useRef } from 'react';
import { uiScale, isDesktopLayout } from '@/lib/scale';

/**
 * Two flowing ribbons: purple for the human force, blue for the artificial force.
 *
 *  - mode "gap":   the ribbons start together on the left and drift apart to the
 *                  right, out of step with each other. The space between them is
 *                  shaded light grey (the alignment gap) and moves with their edges.
 *                  Runs edge to edge of its container.
 *  - mode "merge": the ribbons enter apart, come together, and then run on as one
 *                  rope: every strand of both colours woven through the same band,
 *                  with no white space between them. The four outcomes are marked
 *                  along the merged stretch. Runs the full width of the screen;
 *                  labels and marks line up with the page content.
 *
 * Animates only while on screen; holds a still frame for reduced-motion users.
 */

type Mode = 'gap' | 'merge';

const HUMAN: [number, number, number] = [91, 43, 214];     // purple
const MACHINE: [number, number, number] = [47, 91, 222];   // blue
const STRANDS = 7;
const CONTENT_MAX = 1080; // page content width the merge labels line up with

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

const MERGE_MARKS = [
  { u: 0.43, label: 'Context' },
  { u: 0.58, label: 'Unity' },
  { u: 0.73, label: 'Productivity' },
  { u: 0.88, label: 'Efficiency' },
];

export default function Ribbons({ mode }: { mode: Mode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!wrap || !canvas || !ctx) return;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let w = 0, h = 0, S = 1, raf = 0, visible = false;
    const t0 = performance.now();

    // ── gap: two ribbons drifting apart ──
    const gapCentre = (which: 0 | 1, u: number, t: number) => {
      const spread = 0.075 + 0.27 * Math.pow(u, 1.35); // apart from the start
      const dir = which === 0 ? -1 : 1;
      const wave = which === 0
        ? 0.07 * Math.sin(2 * Math.PI * (1.3 * u - 0.05 * t) + 0.4)
        : 0.07 * Math.sin(2 * Math.PI * (2.1 * u - 0.07 * t) + 2.2);
      return 0.5 + dir * spread + wave * (0.35 + u);
    };
    // Each strand twists on a slightly different phase (by its place across the
    // ribbon), so where the ribbon turns the strands cross over a stretch of
    // the curve instead of meeting at one point: a looser, more 3D twist.
    const gapStrand = (which: 0 | 1, k: number, u: number, t: number, width: number) => {
      const off = (k / (STRANDS - 1) - 0.5) * 2;
      const phase = (which === 0 ? 0 : 1.3) + off * 0.55;
      return gapCentre(which, u, t) * h + off * width * Math.cos(2 * Math.PI * (1.6 * u - 0.09 * t) + phase);
    };

    // technical dot grid: fine dots, with a small cross at every fourth point
    const drawDotGrid = () => {
      const cell = 10 * S;
      ctx.fillStyle = 'rgba(30, 30, 46, 0.26)';
      for (let gy = cell / 2; gy < h; gy += cell) {
        for (let gx = cell / 2; gx < w; gx += cell) ctx.fillRect(gx - 0.6 * S, gy - 0.6 * S, 1.2 * S, 1.2 * S);
      }
      ctx.strokeStyle = 'rgba(38, 38, 46, 0.62)';
      ctx.lineWidth = S;
      ctx.beginPath();
      for (let gy = cell / 2; gy < h; gy += cell * 4) {
        for (let gx = cell / 2; gx < w; gx += cell * 4) {
          ctx.moveTo(gx - 3 * S, gy); ctx.lineTo(gx + 3 * S, gy);
          ctx.moveTo(gx, gy - 3 * S); ctx.lineTo(gx, gy + 3 * S);
        }
      }
      ctx.stroke();
    };

    const drawGap = (t: number) => {
      const step = Math.max(3 * S, w / 240);
      const width = 0.06 * h;
      // the alignment gap: between purple's lowest strand and blue's highest
      const top: [number, number][] = [];
      const bot: [number, number][] = [];
      for (let x = 0; x <= w + step; x += step) {
        const u = Math.min(x / w, 1);
        let a = -Infinity, b = Infinity;
        for (let k = 0; k < STRANDS; k++) {
          a = Math.max(a, gapStrand(0, k, u, t, width));
          b = Math.min(b, gapStrand(1, k, u, t, width));
        }
        top.push([x, a]);
        bot.push([x, Math.max(a, b)]);
      }
      ctx.save();
      ctx.beginPath();
      top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      for (let i = bot.length - 1; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
      ctx.closePath();
      ctx.clip();
      // fixed to the card, so the ribbons' edges sweep across it
      drawDotGrid();
      ctx.restore();

      for (const which of [0, 1] as const) {
        const [r, g, b] = which === 0 ? HUMAN : MACHINE;
        for (let k = 0; k < STRANDS; k++) {
          const off = (k / (STRANDS - 1) - 0.5) * 2;
          ctx.beginPath();
          for (let x = 0; x <= w + step; x += step) {
            const u = Math.min(x / w, 1);
            const y = gapStrand(which, k, u, t, width);
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          const edge = 1 - Math.abs(off);
          ctx.strokeStyle = `rgba(${r},${g},${b},${0.2 + 0.5 * edge})`;
          ctx.lineWidth = (1 + edge * 0.6) * S;
          ctx.stroke();
        }
      }
    };

    // ── merge: apart, then one rope ──
    const drawMerge = (t: number) => {
      // the page content column: 1080 on desktop, 640 on tablet, phone padding otherwise
      const colMax = isDesktopLayout() ? CONTENT_MAX : w / S >= 600 ? 640 : Infinity;
      const contentW = Math.min(w - 40 * S, colMax * S);
      const inset = (w - contentW) / 2;
      const uc = (x: number) => (x - inset) / contentW; // position along the content
      const step = Math.max(3 * S, w / 300);
      const ribbonW = 0.05 * h;
      const ropeW = 0.075 * h;
      // on a narrow screen the ribbons meet in the middle of it
      const narrow = contentW < 560 * S;
      const [s0, s1] = narrow ? [0.16, 0.5] : [0.06, 0.36];   // separation closes
      const [m0, m1] = narrow ? [0.34, 0.56] : [0.2, 0.42];   // ribbon becomes rope
      const [f0, f1] = narrow ? [0.44, 0.58] : [0.3, 0.44];   // fill behind the rope
      const [w0, w1] = narrow ? [0.34, 0.64] : [0.2, 0.5];    // the rope's wave grows

      const centre = (which: 0 | 1, u: number) => {
        const dir = which === 0 ? -1 : 1;
        const sep = 0.24 * (1 - smooth(s0, s1, u));
        const wave = 0.07 * smooth(w0, w1, u) * Math.sin(2 * Math.PI * (1.0 * u - 0.05 * t) + 0.8)
          + 0.02 * Math.sin(2 * Math.PI * (2.2 * u - 0.08 * t));
        return (0.5 + dir * sep + wave) * h;
      };
      const strandY = (which: 0 | 1, k: number, u: number) => {
        const m = smooth(m0, m1, u); // 0 = separate ribbon, 1 = woven rope
        const off = (k / (STRANDS - 1) - 0.5) * 2;
        const twist = Math.cos(2 * Math.PI * (1.6 * u - 0.09 * t) + (which === 0 ? 0 : Math.PI));
        const ribbon = off * ribbonW * twist;
        // in the rope, every strand of both colours takes its own turn across the
        // whole band, so the band is always full
        const phase = (2 * Math.PI * k) / STRANDS + (which === 0 ? 0 : Math.PI / STRANDS);
        const rope = ropeW * Math.sin(2 * Math.PI * (1.4 * u - 0.07 * t) + phase);
        return centre(which, u) + ribbon * (1 - m) + rope * m;
      };

      // soft fill behind the rope so the merged band has no white in it
      const xs: number[] = [];
      for (let x = 0; x <= w + step; x += step) xs.push(x);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgba(${HUMAN.join(',')},0.10)`);
      grad.addColorStop(1, `rgba(${MACHINE.join(',')},0.10)`);
      ctx.beginPath();
      xs.forEach((x, i) => {
        const u = uc(x);
        const m = smooth(f0, f1, u);
        const y = (centre(0, u) + centre(1, u)) / 2 - ropeW * m;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      for (let i = xs.length - 1; i >= 0; i--) {
        const u = uc(xs[i]);
        const m = smooth(f0, f1, u);
        ctx.lineTo(xs[i], (centre(0, u) + centre(1, u)) / 2 + ropeW * m);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // strands, interleaved purple / blue so neither sits on top
      for (let k = 0; k < STRANDS; k++) {
        for (const which of [0, 1] as const) {
          const [r, g, b] = which === 0 ? HUMAN : MACHINE;
          ctx.beginPath();
          xs.forEach((x, i) => {
            const y = strandY(which, k, uc(x));
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          });
          const off = Math.abs((k / (STRANDS - 1) - 0.5) * 2);
          ctx.strokeStyle = `rgba(${r},${g},${b},${0.35 + 0.35 * (1 - off)})`;
          ctx.lineWidth = 1.2 * S;
          ctx.stroke();
        }
      }

      // labels and outcome marks, lined up with the page content
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = `500 ${13 * S}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = `rgb(${HUMAN.join(',')})`;
      const clampY = (y: number) => Math.min(Math.max(y, 12 * S), h - 12 * S);
      // labels: on a narrow screen they sit in from the edge, close to their ribbons
      const lx = narrow ? inset + 0.06 * contentW : inset;
      const gapY = narrow ? 14 * S : 18 * S;
      ctx.fillText('Human force', lx, clampY(centre(0, uc(lx)) - ribbonW - gapY));
      ctx.fillStyle = `rgb(${MACHINE.join(',')})`;
      ctx.fillText('Artificial force', lx, clampY(centre(1, uc(lx)) + ribbonW + gapY + 2 * S));
      if (contentW > 560 * S) {
        ctx.textAlign = 'center';
        for (const mk of MERGE_MARKS) {
          const x = inset + mk.u * contentW;
          const y = (centre(0, mk.u) + centre(1, mk.u)) / 2;
          ctx.beginPath();
          ctx.arc(x, y, 5.5 * S, 0, Math.PI * 2);
          ctx.fillStyle = '#fff';
          ctx.fill();
          ctx.lineWidth = 1.6 * S;
          ctx.strokeStyle = `rgb(${HUMAN.join(',')})`;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(25,25,25,0.2)';
          ctx.lineWidth = S;
          ctx.beginPath();
          ctx.moveTo(x, y - ropeW - 16 * S);
          ctx.lineTo(x, y - 8 * S);
          ctx.stroke();
          ctx.fillStyle = '#191919';
          ctx.font = `600 ${13 * S}px Inter, system-ui, sans-serif`;
          ctx.fillText(mk.label, x, y - ropeW - 28 * S);
        }
        ctx.textAlign = 'left';
      }
    };

    const draw = (t: number) => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      if (mode === 'gap') drawGap(t); else drawMerge(t);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      S = uiScale();
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw((performance.now() - t0) / 1000);
    };

    const frame = (now: number) => {
      raf = 0;
      draw((now - t0) / 1000);
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduce && !raf) raf = requestAnimationFrame(frame);
    }, { rootMargin: '120px 0px' });
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    io.observe(wrap);
    resize();
    document.fonts?.ready.then(resize);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [mode]);

  return (
    <div ref={wrapRef} className={`ribbons ribbons--${mode}`} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
