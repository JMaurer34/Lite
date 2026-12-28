import { useEffect, useRef } from 'react';

/**
 * Scroll-triggered reveal. Adds `.is-in` to `.reveal` elements as they come
 * into view. Elements start their reveal a little before they reach the screen,
 * and a scroll check catches anything a fast scroll or a jump link passed over,
 * so nothing is ever left hidden.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const pending = new Set(Array.from(root.querySelectorAll<HTMLElement>('.reveal')));
    const show = (el: Element) => {
      el.classList.add('is-in');
      pending.delete(el as HTMLElement);
      observer.unobserve(el);
    };

    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) show(e.target); }),
      { threshold: 0, rootMargin: '0px 0px 8% 0px' },
    );
    pending.forEach((el) => observer.observe(el));

    // anything at or above the bottom of the screen is shown, however it got there
    let raf = 0;
    const sweep = () => {
      raf = 0;
      const limit = window.innerHeight * 1.05;
      pending.forEach((el) => { if (el.getBoundingClientRect().top < limit) show(el); });
      if (!pending.size) window.removeEventListener('scroll', onScroll);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(sweep); };
    window.addEventListener('scroll', onScroll, { passive: true });
    sweep();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return ref;
}
