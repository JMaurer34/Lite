import { loops } from './sphere';

/** A small ball of strands, wound the same way as the two large ones. */
export function drawBall(
  ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, t: number,
  { alpha, colours, width, count = 14 }: { alpha: number; colours: [string, string]; width: number; count?: number },
) {
  if (alpha < 0.01) return;
  const yaw = t * 0.16, pitch = 0.42;
  const cY = Math.cos(yaw), sY = Math.sin(yaw), cP = Math.cos(pitch), sP = Math.sin(pitch);
  const every = loops.length / count;
  ctx.lineWidth = width;
  for (let n = 0; n < count; n++) {
    const l = loops[Math.floor(n * every)];
    const flat = Math.sqrt(1 - l.lift * l.lift);
    let depth = 0;
    ctx.beginPath();
    for (let j = 0; j <= 48; j++) {
      const th = (j / 48) * Math.PI * 2;
      const wob = 1 + 0.045 * Math.sin(3 * th + l.phase + t * 0.5) + 0.03 * Math.sin(5 * th - l.phase);
      const c = Math.cos(th) * flat * wob, d = Math.sin(th) * flat * wob;
      const p = [0, 1, 2].map((a) => l.u[a] * c + l.v[a] * d + l.a[a] * l.lift);
      const x = p[0] * cY + p[2] * sY, z = -p[0] * sY + p[2] * cY;
      const y = p[1] * cP - z * sP;
      depth += z;
      if (j) ctx.lineTo(cx + x * R, cy + y * R); else ctx.moveTo(cx + x * R, cy + y * R);
    }
    ctx.strokeStyle = `rgba(${colours[n % 2]},${alpha * (0.55 + 0.4 * Math.max(-1, Math.min(1, depth / 24)))})`;
    ctx.stroke();
  }
}
