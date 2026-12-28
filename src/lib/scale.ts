/**
 * The page's scale factor: how many screen pixels one design pixel is right now.
 * 1rem tracks the window width (see the SCALE SYSTEM block in index.css), so a
 * size drawn in script (canvas line widths, label sizes, tile positions) is
 * multiplied by this to stay in step with everything styled in CSS.
 */
export function uiScale(): number {
  if (typeof window === 'undefined') return 1;
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return px > 0 ? px / 16 : 1;
}

/** True when the desktop layout is active (matches the CSS breakpoint). */
export function isDesktopLayout(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 1100px)').matches;
}
