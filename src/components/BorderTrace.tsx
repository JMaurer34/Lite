import { uiScale } from '@/lib/scale';
import { useEffect, useRef, useState } from 'react';

/**
 * A soft band of light that drifts round the border of its parent box.
 * Brightest at its leading edge and fading out behind, slow and breathing.
 * The parent needs `position: relative` and a matching border-radius.
 */
export default function BorderTrace({
  radius,
  duration = 10,
  delay = 0,
  className = '',
}: {
  radius: number;
  duration?: number; // seconds per lap
  delay?: number;    // seconds, negative to start part-way round
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0, s: 1, r: 0 });

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    // the corner follows the parent's own rounding, so the light always hugs its edge
    const measure = () => setSize({
      w: parent.offsetWidth,
      h: parent.offsetHeight,
      s: uiScale(),
      r: parseFloat(getComputedStyle(parent).borderTopLeftRadius) || 0,
    });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  const { w, h, s, r } = size;
  const rx = r || radius * s;
  return (
    <svg
      ref={ref}
      className={`border-trace ${className}`}
      viewBox={`0 0 ${w || 1} ${h || 1}`}
      aria-hidden="true"
      style={{ ['--trace-dur' as string]: `${duration}s`, ['--trace-delay' as string]: `${delay}s` }}
    >
      {w > 0 &&
        [4, 8, 13, 19, 26].map((len) => (
          <rect
            key={len}
            x={0.5 * s} y={0.5 * s} width={w - s} height={h - s} rx={Math.max(rx - 0.5 * s, 0)} pathLength={100}
            style={{ strokeDasharray: `${len} ${100 - len}`, ['--o' as string]: len }}
          />
        ))}
    </svg>
  );
}
