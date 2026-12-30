/**
 * Shared motion physics (Framer Motion style, owner 2026-12-31).
 * One spring language for every scroll-driven section so Products,
 * Projects and Clients feel like one native app.
 *
 * Scroll progress is a MotionValue fed into useSpring — React never
 * re-renders per frame; motion writes transform/opacity straight to
 * the compositor (GPU), which is what makes it buttery at 60/120Hz.
 */
export const SCROLL_SPRING = {
  stiffness: 110,
  damping: 28,
  mass: 0.55,
  restDelta: 0.0004,
  restSpeed: 0.0004,
} as const;

/** Snappier spring for sheets / panels entering. */
export const PANEL_SPRING = {
  type: 'spring',
  stiffness: 320,
  damping: 34,
  mass: 0.9,
} as const;

/** Frame-rate independent exponential damp factor. */
export function dampFactor(ratePerSecond: number, dtMs: number): number {
  return 1 - Math.exp((-ratePerSecond * dtMs) / 1000);
}

/** Smoothstep focus: 1 at centre, 0 one step away. */
export function focusFromOffset(offset: number): number {
  const dist = Math.min(1, Math.abs(offset));
  const eased = dist * dist * (3 - 2 * dist);
  return 1 - eased;
}
