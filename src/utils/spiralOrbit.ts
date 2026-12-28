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
  /** Hanging-tile centres the spiral pills must not collapse into. */
  avoidPoints?: { x: number; y: number; r: number }[];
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
    avoidPoints,
  } = input;

  const base = index / Math.max(1, count);
  const s = (((base + offset) % 1) + 1) % 1;
  const ease = s * s;

  const mobile = stageWidth < 700;
  const cx = stageWidth * 0.5;
  // On phones the notch navbar owns the top strip; drop the orbit centre
  // and shrink its vertical reach so tiles never collide with it.
  const cy = stageHeight * (mobile ? 0.55 : 0.5);

  const theta = s * SPIRAL_TURNS * Math.PI * 2 + Math.PI * 0.35;
  const diag = Math.hypot(stageWidth, stageHeight);

  const rx = (mobile ? 96 : 185) + ease * diag * (mobile ? 0.44 : 0.38);
  const ry = (mobile ? 76 : 124) + ease * stageHeight * (mobile ? 0.4 : 0.42);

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

  const inBottomRightControls = mobile
    ? Math.abs(x - cx) < 160 && y > stageHeight - 104
    : x > stageWidth - 330 && y > stageHeight - 104;
  const inBottomLeftManifesto = !mobile && x < 340 && y > stageHeight - 96;
  const inTopHeaderEdge = y < 28;

  let clearance = 1;
  if (
    (inWordX && inWordY) ||
    inBottomRightControls ||
    inBottomLeftManifesto ||
    inTopHeaderEdge
  ) {
    clearance = 0;
  }

  // Tile pill is 92x70 before scale/tilt (see TechStackSpiral); use its
  // rotated half-extents so edge/proposition checks cover the whole tile,
  // not just its center.
  const scaleX = scale * stretch;
  const tiltRad = (Math.abs(tiltDeg) * Math.PI) / 180;
  const halfW = 46 * scaleX * Math.cos(tiltRad) + 35 * scale * Math.sin(tiltRad);
  const halfH = 46 * scaleX * Math.sin(tiltRad) + 35 * scale * Math.cos(tiltRad);

  // Fade out before any part of the tile crosses the stage edge, so a
  // visible tile is never clipped half-off screen (mobile especially,
  // where the outer spiral arms reach well past the viewport).
  const edgeMargin = Math.min(x - halfW, stageWidth - (x + halfW), y - halfH, stageHeight - (y + halfH));
  const edgeFade = clamp(edgeMargin / 28, 0, 1);

  // Proposition copy is centered, max-w-lg (512px) inside inset-x-6, so
  // its half-width is min(256, stageWidth / 2 - 24). Fade tiles out as
  // they approach that box instead of letting them overlap the text.
  const propHalfW = Math.min(256, stageWidth / 2 - 24);
  const propGapX = Math.max(0, Math.abs(x - cx) - halfW - propHalfW);
  const propGapY = Math.max(
    0,
    propositionTop - (y + halfH),
    y - halfH - (propositionTop + 118),
  );
  const propFade = clamp(Math.hypot(propGapX, propGapY) / 28, 0, 1);

  // Mobile navbar clearance: fade tiles out before they enter the top
  // strip the notch navbar occupies (closed ~64px + breathing padding).
  const navFade = mobile ? clamp((y - halfH - 84) / 36, 0, 1) : 1;

  // Fade out before a spiral pill reaches a hanging tile, so the two
  // floating systems never visually collapse into each other.
  let tileFade = 1;
  if (avoidPoints && !isHovered) {
    for (const point of avoidPoints) {
      const dist = Math.hypot(x - point.x, y - point.y);
      tileFade = Math.min(tileFade, clamp((dist - point.r) / 26, 0, 1));
      if (tileFade <= 0) break;
    }
  }

  opacity *= clearance * edgeFade * propFade * navFade * tileFade;

  return {
    x,
    y,
    scaleX,
    scaleY: scale,
    tiltDeg,
    blurPx,
    opacity,
    zIndex: Math.round(s * 100) + (isHovered ? 200 : 0),
    interactive: clearance > 0.5 && opacity > 0.18,
  };
}
