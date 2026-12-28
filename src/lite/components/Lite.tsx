import { Fragment } from 'react';

/** The product mark: Wake, with Lite as a small raised tag, the way an edition is marked. */
export default function Lite() {
  return (
    <span className="wl">
      <span aria-hidden="true">Wake<b className="wl-tag">Lite</b></span>
      <span className="sr">Wake Lite</span>
    </span>
  );
}

/**
 * Copy with every “Wake Lite” set as the mark. Not for the connect steps: there the name
 * has to be typed, or matched against what the agent shows, exactly as plain words.
 */
export function Named({ children }: { children: string }) {
  return <>{children.split('Wake Lite').map((part, i) => <Fragment key={i}>{i > 0 && <Lite />}{part}</Fragment>)}</>;
}
