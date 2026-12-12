import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGlyphPaperLift,
  computeWordBounds,
  sanitizeBrandWord,
  stepInkSimulation,
} from './halftoneEngine';

test('sanitizeBrandWord uppercases, trims, clamps length, and handles empty fallback', () => {
  assert.equal(sanitizeBrandWord('  tect0nic  '), 'TECT0NIC');
  assert.equal(sanitizeBrandWord(''), 'TECT0NIC');
  assert.equal(sanitizeBrandWord('superlongbrandname'), 'SUPERLONGBRA');
});

test('computeWordBounds fits giant typography inside viewport width and height', () => {
  const bounds = computeWordBounds(1440, 900, 620);
  assert.ok(bounds.totalWidth <= 1440 * 0.89);
  assert.ok(bounds.fontSize <= 900 * 0.34 + 0.01);
  assert.ok(bounds.startX > 0);
  assert.ok(bounds.botY > bounds.topY);
});

test('stepInkSimulation ages ink blobs, applies gravity to drips, and prunes expired particles', () => {
  const result = stepInkSimulation(
    [
      { x: 100, y: 100, age: 0.2, r: 24 },
      { x: 120, y: 120, age: 1.58, r: 24 },
    ],
    [
      { x: 200, y: 200, vy: 0, r: 6, age: 0.1 },
      { x: 220, y: 220, vy: 10, r: 0.5, age: 0.5 },
    ],
    0.05,
  );

  assert.equal(result.trail.length, 1);
  assert.equal(result.trail[0].x, 100);
  assert.equal(result.drips.length, 1);
  assert.ok(result.drips[0].y > 200);
  assert.ok(result.drips[0].vy > 0);
});

test('computeGlyphPaperLift lifts and tilts glyphs near the pointer and settles when away', () => {
  const glyph = { ch: 'T', x: 100, w: 80, lift: 0, rot: 0 };
  const near = computeGlyphPaperLift(glyph, 480, 200, 1440, 140, 410, true);
  assert.ok(near.lift > 0);

  const far = computeGlyphPaperLift(
    { ...glyph, lift: 0.8, rot: 5 },
    480,
    200,
    1440,
    1200,
    800,
    false,
  );
  assert.ok(far.lift < 0.8);
  assert.ok(far.rot < 5);
});
