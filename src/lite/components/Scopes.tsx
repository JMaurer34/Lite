import { useRef } from 'react';
import { drawBall } from '../lib/ball';
import { Named } from './Lite';
import { TONES } from '../lib/pulse';
import { useCanvas } from '../lib/useCanvas';

/** Where Wake Lite sits: the way to try Wake, then the two full versions. Lite is a spark,
 *  Wake a working ball, and Wake Pro holds a group of balls each the size of Wake. */
const SCOPES = [
  { name: 'Wake Lite', desc: 'Designed for one thing: experiencing the intelligence for yourself. Free to use.' },
  { name: 'Wake', desc: 'The full version, licensed to an organization and working across all of it.' },
  { name: 'Wake Pro', desc: 'The full version for ownership groups and investors, across every company they hold.' },
];

interface Ball { x: number; y: number; r: number }

export default function Scopes() {
  const list = useRef<HTMLOListElement>(null);
  const canvas = useCanvas(({ ctx, S, t }) => {
    const spots = Array.from(list.current?.querySelectorAll<HTMLElement>('.sc-ball') ?? []);
    if (spots.length < 3) return;
    const [purple, blue] = TONES.day;
    const look = { colours: [purple, blue] as [string, string], width: 0.85 * S };
    const spot = spots.map((s) => ({ x: s.offsetLeft + s.offsetWidth / 2, y: s.offsetTop + s.offsetHeight / 2, r: s.offsetHeight / 2 }));
    const pro: Ball = { ...spot[2], r: spot[2].r * 0.95 };
    const size = pro.r * 0.285; // one Wake, on its own or inside Pro
    const wake: Ball = { ...spot[1], r: size };
    const lite: Ball = { ...spot[0], r: Math.max(pro.r * 0.095, 8 * S) };
    const ring = pro.r * 0.61, spin = t * 0.04 - 0.35;
    const held: Ball[] = Array.from({ length: 5 }, (_, i) => {
      const th = spin + (i * Math.PI * 2) / 5;
      return { x: pro.x + Math.cos(th) * ring, y: pro.y + Math.sin(th) * ring, r: size };
    });

    drawBall(ctx, pro.x, pro.y, pro.r, t + 4, { ...look, alpha: 0.4, count: 22 });
    held.forEach((o, i) => drawBall(ctx, o.x, o.y, o.r, t + i * 5, { ...look, alpha: 0.8, count: 13 }));
    drawBall(ctx, wake.x, wake.y, wake.r, t + 9, { ...look, alpha: 0.85, count: 13 });
    drawBall(ctx, lite.x, lite.y, lite.r, t, { ...look, alpha: 1, count: 8 });
  });

  return (
    <div className="sc reveal">
      <canvas ref={canvas} aria-hidden="true" />
      <ol ref={list} data-flow="part">
        {SCOPES.map((s) => (
          <li key={s.name}>
            <div className="sc-ball" aria-hidden />
            <div><h3><Named>{s.name}</Named></h3><p>{s.desc}</p></div>
          </li>
        ))}
      </ol>
    </div>
  );
}
