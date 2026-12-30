export const DECK_BATCH_SIZE = 5;

/** Single source for fan spread: geometry AND pointer slot math use this. */
export const FAN_SPREAD = { mobile: 26, desktop: 62 } as const;

export interface FanCardGeometry {
  angleDeg: number;
  offsetX: number;
  offsetY: number;
  liftY: number;
  scale: number;
  zIndex: number;
}

export interface SpiralCardPose {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity: number;
}

export interface ProjectBatchSlice<T> {
  items: { item: T; globalIndex: number; slotIndex: number }[];
  batchIndex: number;
  totalBatches: number;
  startIndex: number;
  endIndex: number;
}

export function getBatchCount(totalItems: number, batchSize: number = DECK_BATCH_SIZE): number {
  if (totalItems <= 0 || batchSize <= 0) return 0;
  return Math.ceil(totalItems / batchSize);
}

export function stepBatchIndex(
  currentBatch: number,
  totalBatches: number,
  delta: 1 | -1,
): number {
  if (totalBatches <= 0) return 0;
  return (currentBatch + delta + totalBatches) % totalBatches;
}

export function getBatchForProjectIndex(
  projectIndex: number,
  batchSize: number = DECK_BATCH_SIZE,
): number {
  if (projectIndex <= 0 || batchSize <= 0) return 0;
  return Math.floor(projectIndex / batchSize);
}

export function getBatchSlice<T>(
  allItems: T[],
  batchIndex: number,
  batchSize: number = DECK_BATCH_SIZE,
): ProjectBatchSlice<T> {
  const totalBatches = getBatchCount(allItems.length, batchSize);
  if (totalBatches === 0) {
    return {
      items: [],
      batchIndex: 0,
      totalBatches: 0,
      startIndex: 0,
      endIndex: 0,
    };
  }

  const safeBatch = ((batchIndex % totalBatches) + totalBatches) % totalBatches;
  const startIndex = safeBatch * batchSize;
  const slice = allItems.slice(startIndex, startIndex + batchSize);

  return {
    items: slice.map((item, slotIndex) => ({
      item,
      globalIndex: startIndex + slotIndex,
      slotIndex,
    })),
    batchIndex: safeBatch,
    totalBatches,
    startIndex,
    endIndex: startIndex + slice.length - 1,
  };
}

export function computeFanCardGeometry(
  index: number,
  total: number,
  hoveredIndex: number | null,
  revealed: boolean,
  isMobile: boolean,
): FanCardGeometry {
  const center = (total - 1) / 2;
  const delta = index - center;

  if (!revealed) {
    return {
      angleDeg: delta * 1.6,
      offsetX: 0,
      offsetY: 22,
      liftY: 0,
      scale: 0.88,
      zIndex: index + 1,
    };
  }

  // Balanced 5-card fan calibrated so all 5 cards fit inside 390px phones & 1440px PCs cleanly
  const baseAngle = delta * (isMobile ? 8.4 : 11.5);
  const archDrop = delta * delta * (isMobile ? 3.8 : 5.2);

  let spreadX = delta * (isMobile ? FAN_SPREAD.mobile : FAN_SPREAD.desktop);
  let liftY = 0;
  let scale = 1;
  let angleDeg = baseAngle;
  let zIndex = total - Math.abs(Math.round(delta)) + (delta === 0 ? 3 : 1);

  if (hoveredIndex !== null) {
    const distFromHover = index - hoveredIndex;
    if (distFromHover === 0) {
      liftY = isMobile ? -34 : -38;
      scale = isMobile ? 1.09 : 1.08;
      angleDeg = baseAngle * 0.25;
      zIndex = total + 12;
    } else {
      const pushDir = Math.sign(distFromHover);
      const decay = Math.max(0.38, 1 - Math.abs(distFromHover) * 0.2);
      spreadX += pushDir * (isMobile ? 16 : 26) * decay;
      angleDeg += pushDir * (isMobile ? 3.2 : 3.6) * decay;
    }
  }

  return {
    angleDeg,
    offsetX: spreadX,
    offsetY: archDrop,
    liftY,
    scale,
    zIndex,
  };
}

/**
 * Computes GPU-composited polar spiral enter/exit poses for a 5-card batch swap.
 * Outgoing cards whirl outward along an Archimedean spiral arm while incoming
 * cards sweep smoothly inward from the opposite spiral arc into the fan.
 */
export function computeSpiralCardPose(
  slotIndex: number,
  totalInBatch: number,
  direction: 1 | -1,
  phase: 'enter' | 'exit',
  isMobile: boolean,
): SpiralCardPose {
  const safeTotal = Math.max(1, totalInBatch);
  const progress = slotIndex / safeTotal;

  // Opposite spiral arms for enter vs exit create a continuous vortex swap
  const baseAngleRad = progress * Math.PI * 1.35 + (phase === 'enter' ? -Math.PI * 0.85 : Math.PI * 0.25);
  const swirlAngleRad = baseAngleRad * direction;

  const radiusX = (isMobile ? 115 : 260) + progress * (isMobile ? 36 : 85);
  const radiusY = (isMobile ? 64 : 128) + progress * (isMobile ? 20 : 48);

  const x = Math.cos(swirlAngleRad) * radiusX;
  const y = Math.sin(swirlAngleRad) * radiusY;
  const rotate = (phase === 'enter' ? -1 : 1) * direction * (68 + slotIndex * 16);

  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    rotate: Number(rotate.toFixed(1)),
    scale: phase === 'enter' ? 0.42 : 0.32,
    opacity: 0,
  };
}

export function stepDeckIndex(current: number, total: number, delta: 1 | -1): number {
  if (total <= 0) return 0;
  return (current + delta + total) % total;
}
