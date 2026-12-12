export interface FloatingLogoMotion {
  /** Idle vertical bobbing keyframes (px) */
  floatY: [number, number, number];
  /** Gentle tilt sway keyframes (deg) */
  floatRotate: [number, number, number];
  /** Asymmetric duration so multiple floating logos never move in robotic lockstep */
  durationSec: number;
  /** Phase offset (s) */
  delaySec: number;
}

export function stepWingIndex(current: number, total: number, delta: 1 | -1): number {
  if (total <= 0) return 0;
  return (current + delta + total) % total;
}

/**
 * Generates organic, desynchronized floating motion parameters for any number of wing logos.
 * Works seamlessly whether there are 2 logos now or 3, 4, 6+ logos added later.
 */
export function computeFloatingLogoMotion(index: number, total: number): FloatingLogoMotion {
  const safeTotal = Math.max(1, total);
  const isEven = index % 2 === 0;
  const centerBias = safeTotal > 1 ? index / (safeTotal - 1) - 0.5 : 0;

  const amplitude = isEven ? 9 : 11;
  const floatY: [number, number, number] = isEven
    ? [-amplitude, amplitude * 0.7, -amplitude]
    : [amplitude * 0.8, -amplitude, amplitude * 0.8];

  const baseTilt = isEven ? -1.4 : 1.4;
  const tiltShift = Number((centerBias * 0.8).toFixed(2));
  const floatRotate: [number, number, number] = [
    Number((baseTilt + tiltShift).toFixed(2)),
    Number((-baseTilt + tiltShift).toFixed(2)),
    Number((baseTilt + tiltShift).toFixed(2)),
  ];

  const durationSec = Number((4.6 + (index % 3) * 0.65).toFixed(2));
  const delaySec = Number(((index * 0.45) % 1.8).toFixed(2));

  return {
    floatY,
    floatRotate,
    durationSec,
    delaySec,
  };
}
