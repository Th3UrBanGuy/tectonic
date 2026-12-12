export type CanvasMode = 0 | 1 | 2;

export interface InkBlob {
  x: number;
  y: number;
  age: number;
  r: number;
}

export interface InkDrip {
  x: number;
  y: number;
  vy: number;
  r: number;
  age: number;
}

export interface GlyphMetric {
  ch: string;
  x: number;
  w: number;
  lift: number;
  rot: number;
}

export interface WordBounds {
  fontSize: number;
  totalWidth: number;
  startX: number;
  baseY: number;
  topY: number;
  botY: number;
}

export function sanitizeBrandWord(raw: string, fallback: string = 'TECT0NIC'): string {
  const cleaned = raw.trim().toUpperCase().slice(0, 12);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function computeWordBounds(
  viewportW: number,
  viewportH: number,
  widthAt100Px: number,
): WordBounds {
  const safeWidthAt100 = Math.max(10, widthAt100Px);
  const widthRatio = viewportW >= 900 ? 0.66 : 0.88;
  const fontSize = Math.min(((viewportW * widthRatio) / safeWidthAt100) * 100, viewportH * 0.34);
  const totalWidth = (safeWidthAt100 / 100) * fontSize;
  const startX = (viewportW - totalWidth) / 2;
  const baseY = viewportH * 0.5 + fontSize * 0.34;
  const topY = baseY - fontSize * 0.78;
  const botY = baseY + fontSize * 0.12;

  return {
    fontSize,
    totalWidth,
    startX,
    baseY,
    topY,
    botY,
  };
}

export function stepInkSimulation(
  trail: InkBlob[],
  drips: InkDrip[],
  dt: number,
  maxAge: number = 1.6,
): { trail: InkBlob[]; drips: InkDrip[] } {
  const nextTrail: InkBlob[] = [];
  for (const blob of trail) {
    const nextAge = blob.age + dt;
    if (nextAge < maxAge) {
      nextTrail.push({ ...blob, age: nextAge });
    }
  }

  const nextDrips: InkDrip[] = [];
  for (const drip of drips) {
    const nextAge = drip.age + dt;
    const nextVy = drip.vy + 500 * dt;
    const nextY = drip.y + nextVy * dt * 0.4;
    const nextR = drip.r * Math.pow(0.6, dt);
    if (nextAge < maxAge && nextR > 0.6) {
      nextDrips.push({
        ...drip,
        age: nextAge,
        vy: nextVy,
        y: nextY,
        r: nextR,
      });
    }
  }

  return { trail: nextTrail, drips: nextDrips };
}

export function computeGlyphPaperLift(
  glyph: GlyphMetric,
  baseY: number,
  fontSize: number,
  viewportW: number,
  pointerX: number,
  pointerY: number,
  pointerInside: boolean,
): { lift: number; rot: number } {
  const cx = glyph.x + glyph.w / 2;
  const cy = baseY - fontSize * 0.35;
  const dist = Math.hypot(pointerX - cx, pointerY - cy);
  const near = pointerInside ? Math.max(0, 1 - dist / (fontSize * 1.3)) : 0;

  const nextLift = glyph.lift + (near - glyph.lift) * 0.12;
  const targetRot = ((pointerX - cx) / Math.max(1, viewportW)) * -14 * near;
  const nextRot = glyph.rot + (targetRot - glyph.rot) * 0.12;

  return {
    lift: nextLift,
    rot: nextRot,
  };
}
