/**
 * The ball of strands, shared by everything that touches it: the two spheres
 * (Heart) and the strands that run between them (Strands).
 */
const LOOPS = 30;
const GOLD = Math.PI * (3 - Math.sqrt(5));

// Each loop is a circle on a sphere: an axis, a height along it, and a phase
export const loops = Array.from({ length: LOOPS }, (_, k) => {
  const y = 1 - (2 * (k + 0.5)) / LOOPS;
  const r = Math.sqrt(1 - y * y);
  const n = [Math.cos(k * GOLD) * r, y * 0.8, Math.sin(k * GOLD) * r];
  const len = Math.hypot(n[0], n[1], n[2]);
  const a = n.map((v) => v / len);
  const ref = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = [a[1] * ref[2] - a[2] * ref[1], a[2] * ref[0] - a[0] * ref[2], a[0] * ref[1] - a[1] * ref[0]];
  const ul = Math.hypot(u[0], u[1], u[2]);
  u[0] /= ul; u[1] /= ul; u[2] /= ul;
  const v = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  return { a, u, v, lift: 0.42 * Math.sin(k * 2.4), phase: k * 1.7 };
});

/** The most strands that ever leave a ball. Each is one of its loops, unwinding. */
export const MOST = 14;
/** Loops that always have a side running downwards, however the ball turns */
export const loopOf = (i: number) => 8 + i;
export const ARC = 16; // points along the part of a loop that a strand shares

export type Point = [number, number];

/** Where strand i leaves (or joins) a ball, relative to the ball's section. */
export interface Join {
  /** the stretch of loop shared with the strand, ending (or starting) at the join */
  arc: Point[];
  /** sideways movement per unit of downward movement at the join */
  slope: number;
}
export interface Ball { section: HTMLElement | null; R: number; joins: Join[] }
export const balls: Record<'night' | 'brand', Ball> = {
  night: { section: null, R: 0, joins: [] },
  brand: { section: null, R: 0, joins: [] },
};
