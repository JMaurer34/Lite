import { uiScale } from '@/lib/scale';
import { useEffect, useRef } from 'react';

/**
 * Transition from the light story sections into the dark Ghost OS section.
 *
 * Three tide lines are drawn every frame from a travelling-wave formula
 * (sine waves moving left to right at slightly different speeds), so the
 * motion is continuous and never loops or restarts. The canvas only animates
 * while it is on screen, and holds a still frame for reduced-motion users.
 */

const INK = [7, 7, 16]; // #070710, the Ghost OS background

type Wave = { amp: number; cycles: number; speed: number; phase: number };
type Layer = {
  base: number;      // resting height of the line, as a fraction of canvas height
  alpha: number;     // strength of the layer
  soft: number;      // fallback soft edge (fraction of height) where canvas blur isn't supported
  blur: number;      // feathering in CSS pixels (0 = crisp)
  swell: { amp: number; period: number; phase: number };
  waves: Wave[];
};

// speed = screen widths travelled per second (positive = left to right)
const LAYERS: Layer[] = [
  { base: 0.34, alpha: 0.09, soft: 0.16, blur: 10, swell: { amp: 0.025, period: 7, phase: 1.1 },
    waves: [{ amp: 0.085, cycles: 1, speed: 0.025, phase: 0.4 }, { amp: 0.035, cycles: 2.3, speed: 0.04, phase: 2.1 }] },
  { base: 0.5, alpha: 0.26, soft: 0.07, blur: 4, swell: { amp: 0.022, period: 5.5, phase: 2.6 },
    waves: [{ amp: 0.075, cycles: 1.2, speed: 0.033, phase: 2.0 }, { amp: 0.03, cycles: 3.1, speed: 0.05, phase: 0.7 }] },
  { base: 0.68, alpha: 1, soft: 0, blur: 0, swell: { amp: 0.02, period: 6, phase: 0 },
    waves: [{ amp: 0.065, cycles: 1, speed: 0.042, phase: 4.1 }, { amp: 0.025, cycles: 2.2, speed: 0.06, phase: 1.3 }] },
];

export default function TideTransition() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!wrap || !canvas || !ctx) return;

    const canBlur = typeof ctx.filter === 'string';
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let w = 0, h = 0, dpr = 1;
    let raf = 0;
    let visible = false;
    const t0 = performance.now();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrap.clientWidth;
      h = wrap.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw((performance.now() - t0) / 1000);
    };

    const lineY = (layer: Layer, u: number, t: number) => {
      let y = layer.base + layer.swell.amp * Math.sin((2 * Math.PI * t) / layer.swell.period + layer.swell.phase);
      for (const wv of layer.waves) {
        // (u - speed*t): the shape travels to the right as time passes
        y += wv.amp * Math.sin(2 * Math.PI * wv.cycles * (u - wv.speed * t) + wv.phase);
      }
      return y * h;
    };

    const draw = (t: number) => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      const step = Math.max(4, w / 180);
      for (const layer of LAYERS) {
        ctx.beginPath();
        ctx.moveTo(-40, h + 40);
        let top = h;
        for (let x = -40; x <= w + 40 + step; x += step) {
          const y = lineY(layer, x / w, t);
          if (y < top) top = y;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w + 40 + step, h + 40);
        ctx.closePath();
        const [r, g, b] = INK;
        if (layer.blur > 0 && canBlur) {
          ctx.filter = `blur(${layer.blur * uiScale()}px)`;
          ctx.fillStyle = `rgba(${r},${g},${b},${layer.alpha})`;
        } else if (layer.soft > 0) {
          const grad = ctx.createLinearGradient(0, top - layer.soft * h, 0, top + layer.soft * h * 1.5);
          grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
          grad.addColorStop(1, `rgba(${r},${g},${b},${layer.alpha})`);
          ctx.fillStyle = grad;
        } else {
          ctx.fillStyle = `rgba(${r},${g},${b},${layer.alpha})`;
        }
        ctx.fill();
        ctx.filter = 'none';
      }
    };

    const frame = (now: number) => {
      raf = 0;
      draw((now - t0) / 1000);
      if (visible && !reduce) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduce && !raf) raf = requestAnimationFrame(frame);
    }, { rootMargin: '200px 0px' });

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    io.observe(wrap);
    resize();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={wrapRef} className="story-tide" aria-hidden="true">
      <canvas ref={canvasRef} className="tide-canvas" />
    </div>
  );
}
