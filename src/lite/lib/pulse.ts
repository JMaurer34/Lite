/**
 * The page's heartbeat. Everything that moves on /lite reads this one clock, so
 * the ball, the thread and the branches all beat together.
 */
export const PERIOD = 3.2; // seconds between beats: calm, a little slower than resting

const bump = (x: number, at: number, width: number) => Math.exp(-(((x - at) / width) ** 2));

/** 0 at rest, 1 at the peak: a strong beat, then a softer second one, then stillness. */
export function beat(t: number): number {
  const x = (((t % PERIOD) + PERIOD) % PERIOD);
  return bump(x, 0.16, 0.1) + 0.55 * bump(x, 0.5, 0.14);
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

export const now = () => performance.now() / 1000;
export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Strand colours for each kind of background: [purple, blue, highlight] */
export const TONES: Record<string, [string, string, string]> = {
  night: ['158,130,255', '112,150,255', '235,230,255'],
  day: ['91,43,214', '47,91,222', '124,82,255'],
  brand: ['255,255,255', '200,212,255', '255,255,255'],
};
