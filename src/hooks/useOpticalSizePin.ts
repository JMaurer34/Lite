import { useEffect } from 'react';
import { uiScale } from '@/lib/scale';

/**
 * Fraunces changes its letterforms with its size (optical sizing): larger text
 * gets a tighter, more condensed cut. Because the whole page scales with the
 * window, that would make headings look different on a big screen than on a
 * laptop. This pins each Fraunces element to the cut it has at the design width,
 * so the type looks identical at every size, only larger or smaller.
 */
export function useOpticalSizePin() {
  useEffect(() => {
    let raf = 0;
    const pin = () => {
      raf = 0;
      const S = uiScale();
      document.querySelectorAll<HTMLElement>('body *').forEach((el) => {
        const cs = getComputedStyle(el);
        if (!cs.fontFamily.includes('Fraunces')) return;
        const opsz = Math.min(Math.max(parseFloat(cs.fontSize) / S, 9), 144);
        el.style.fontVariationSettings = `"opsz" ${opsz.toFixed(1)}`;
      });
    };
    let lastW = window.innerWidth;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(pin); };
    const onResize = () => { if (window.innerWidth !== lastW) { lastW = window.innerWidth; schedule(); } };
    pin();
    document.fonts?.ready.then(schedule);
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); if (raf) cancelAnimationFrame(raf); };
  }, []);
}
