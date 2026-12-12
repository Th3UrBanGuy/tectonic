import type { WordBounds } from './halftoneEngine';

export interface SpiralGeometryInput {
  index: number;
  count: number;
  offset: number;
  hoverAmount: number;
  isHovered: boolean;
  stageWidth: number;
  stageHeight: number;
  bounds: WordBounds;
  propositionTop: number;
}

export interface SpiralNodeState {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  tiltDeg: number;
  blurPx: number;
  opacity: number;
  zIndex: number;
  interactive: boolean;
}

const SPIRAL_TURNS = 2.35;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeSpiralNodeState(input: SpiralGeometryInput): SpiralNodeState {
  const {
    index,
    count,
    offset,
    hoverAmount,
    isHovered,
    stageWidth,
    stageHeight,
    bounds,
    propositionTop,
  } = input;

  const base = index / Math.max(1, count);
  const s = (((base + offset) % 1) + 1) % 1;
  const ease = s * s;

  const mobile = stageWidth < 700;
  const cx = stageWidth * 0.5;
  const cy = stageHeight * 0.5;

  const theta = s * SPIRAL_TURNS * Math.PI * 2 + Math.PI * 0.35;
  const diag = Math.hypot(stageWidth, stageHeight);

  const rx = (mobile ? 96 : 185) + ease * diag * (mobile ? 0.44 : 0.38);
  const ry = (mobile ? 88 : 124) + ease * stageHeight * (mobile ? 0.48 : 0.42);

  const x = cx + Math.cos(theta) * rx;
  const y = cy + Math.sin(theta) * ry;

  // Keep icons upright and readable while subtly banking along orbital direction
  const tiltDeg = clamp(Math.cos(theta) * 9, -9, 9) * (1 - hoverAmount);

  let scale = (mobile ? 0.34 : 0.42) + ease * (mobile ? 0.74 : 0.96);
  scale *= 1 + hoverAmount * 0.34;

  const blurPx = Math.max(0, (s - 0.74) * 16) * (1 - hoverAmount);
  const stretch = 1 + Math.max(0, s - 0.72) * 0.35 * (1 - hoverAmount);

  // Smooth fade-in from center and fade-out at outer orbital perimeter
  let opacity = Math.min(1, s * 11) * Math.min(1, (1 - s) * 7.5);

  // Keep center TECTONIC wordmark, proposition copy, and corner UI controls unobstructed
  // while allowing icons to orbit symmetrically across all four quadrants around the center
  const wordHalfW = bounds.totalWidth * 0.5 + (mobile ? 18 : 26);
  const inWordX = Math.abs(x - cx) < wordHalfW;
  const inWordY = y > bounds.topY - (mobile ? 28 : 34) && y < bounds.botY + (mobile ? 24 : 28);

  const inPropX = Math.abs(x - cx) < (mobile ? 165 : 240);
  const inPropY = y > propositionTop - 16 && y < propositionTop + 118;

  const inBottomRightControls = mobile
    ? Math.abs(x - cx) < 160 && y > stageHeight - 104
    : x > stageWidth - 330 && y > stageHeight - 104;
  const inBottomLeftManifesto = !mobile && x < 340 && y > stageHeight - 96;
  const inTopHeaderEdge = y < 28;

  let clearance = 1;
  if (
    (inWordX && inWordY) ||
    (inPropX && inPropY) ||
    inBottomRightControls ||
    inBottomLeftManifesto ||
    inTopHeaderEdge
  ) {
    clearance = 0;
  }

  opacity *= clearance;

  return {
    x,
    y,
    scaleX: scale * stretch,
    scaleY: scale,
    tiltDeg,
    blurPx,
    opacity,
    zIndex: Math.round(s * 100) + (isHovered ? 200 : 0),
    interactive: clearance > 0.5 && opacity > 0.18,
  };
}
