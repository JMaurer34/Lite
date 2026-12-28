import { useEffect, useRef } from 'react';

/**
 * Entrance animation hook.
 *
 * Each `.appear` element animates in on mount. On its own `animationend`
 * event it gets `.is-in` (which stops the animation and locks it visible).
 * If the animation never fires (e.g. reduced-motion or unsupported),
 * a fallback after two rAFs forces `.is-in` on every `.appear` and `.hero-photo`.
 */
export function useAppear() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const elements = Array.from(root.querySelectorAll<HTMLElement>('.appear'));
    const photo = document.querySelector<HTMLElement>('.hero-photo');

    const onAnimationEnd = (e: AnimationEvent) => {
      if (e.target === e.currentTarget) {
        (e.target as HTMLElement).classList.add('is-in');
      }
    };

    elements.forEach((el) => {
      el.addEventListener('animationend', onAnimationEnd as EventListener, { once: true });
    });

    // Fallback: if animations aren't running after two rAFs, force visible
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        elements.forEach((el) => {
          const anims = el.getAnimations();
          const running = anims.some((a) => a.playState === 'running');
          if (!running) el.classList.add('is-in');
        });
        if (photo) {
          const anims = photo.getAnimations();
          const running = anims.some((a) => a.playState === 'running');
          if (!running) photo.classList.add('is-in');
        }
      });
    });

    return () => {
      elements.forEach((el) => el.removeEventListener('animationend', onAnimationEnd as EventListener));
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  return rootRef;
}
