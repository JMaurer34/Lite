import { useEffect, useRef } from 'react';
import { uiScale } from '@/lib/scale';
import { now, still } from './pulse';

export interface Frame {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** screen pixels per design pixel */
  S: number;
  t: number;
}

/** Runs a drawing on a canvas that fills its parent: sharp, on the shared clock,
 *  only while visible, and still for people who prefer reduced motion. */
export function useCanvas(draw: (f: Frame) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !box || !ctx) return;
    const quiet = still();
    let w = 0, h = 0, S = 1, raf = 0, visible = false;
    const paint = () => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      drawRef.current({ ctx, w, h, S, t: quiet ? 1.6 : now() });
    };
    const frame = () => {
      raf = 0;
      paint();
      if (visible) raf = requestAnimationFrame(frame);
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth; h = box.clientHeight; S = uiScale();
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }, { rootMargin: '400px 0px' });
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    io.observe(box);
    resize();
    return () => { if (raf) cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, []);

  return ref;
}
