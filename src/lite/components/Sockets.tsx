import { useEffect, useState } from 'react';
import { CLIENTS } from '../lite.config';
import { REDRAW } from './Strands';
import Mark from './Mark';

/**
 * How Wake Lite is delivered, shown rather than explained: the strands that
 * pass through the question above run on through every agent here. Each is a button
 * that starts the connection. They warm when the switch above is on.
 */
export default function Sockets({ onPick, ready }: { onPick: (id: string) => void; ready: boolean }) {
  const [hot, setHot] = useState('');
  useEffect(() => { window.dispatchEvent(new Event(REDRAW)); }, [hot, ready]);
  const heat = (id: string) => ({
    'data-catch': true, 'data-lit': hot === id ? 1 : ready ? 0.45 : 0,
    onPointerEnter: () => setHot(id), onPointerLeave: () => setHot(''),
    onFocus: () => setHot(id), onBlur: () => setHot(''),
  });
  return (
    <div className="so" data-flow="hold" data-ready={ready || undefined}>
      {CLIENTS.map((c) => (
        <button key={c.id} type="button" className="so-tile" onClick={() => onPick(c.id)} {...heat(c.id)}>
          <Mark client={c} />
          <span>{c.name}</span>
        </button>
      ))}
      <button type="button" className="so-tile so-tile--any" onClick={() => onPick('other')} {...heat('other')}>
        <span className="so-any" aria-hidden />
        <span>Connect a different agent</span>
      </button>
    </div>
  );
}
