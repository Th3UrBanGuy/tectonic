import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFanCardGeometry,
  computeSpiralCardPose,
  DECK_BATCH_SIZE,
  getBatchCount,
  getBatchForProjectIndex,
  getBatchSlice,
  stepBatchIndex,
  stepDeckIndex,
} from './fanDeck';

test('batch slicing returns 5 cards at a time and handles partial final batches cleanly', () => {
  const items = Array.from({ length: 12 }, (_, i) => `proj-${i + 1}`);
  assert.equal(DECK_BATCH_SIZE, 5);
  assert.equal(getBatchCount(12, 5), 3);

  const b0 = getBatchSlice(items, 0, 5);
  assert.equal(b0.items.length, 5);
  assert.equal(b0.startIndex, 0);
  assert.equal(b0.endIndex, 4);
  assert.equal(b0.items[4].globalIndex, 4);

  const b2 = getBatchSlice(items, 2, 5);
  assert.equal(b2.items.length, 2);
  assert.equal(b2.startIndex, 10);
  assert.equal(b2.endIndex, 11);
  assert.equal(getBatchForProjectIndex(11, 5), 2);
});

test('stepBatchIndex wraps smoothly across all batches in both directions', () => {
  assert.equal(stepBatchIndex(0, 3, -1), 2);
  assert.equal(stepBatchIndex(2, 3, 1), 0);
  assert.equal(stepBatchIndex(1, 3, 1), 2);
});

test('computeFanCardGeometry stacks cards until revealed and fans 5 cards symmetrically', () => {
  const hidden = computeFanCardGeometry(0, 5, null, false, false);
  const shownLeft = computeFanCardGeometry(0, 5, null, true, false);
  const shownRight = computeFanCardGeometry(4, 5, null, true, false);
  const mobileLeft = computeFanCardGeometry(0, 5, null, true, true);

  assert.ok(Math.abs(hidden.angleDeg) < Math.abs(shownLeft.angleDeg));
  assert.ok(shownLeft.angleDeg < 0);
  assert.ok(shownRight.angleDeg > 0);
  assert.equal(shownLeft.offsetY, shownRight.offsetY);
  assert.ok(Math.abs(mobileLeft.offsetX) < Math.abs(shownLeft.offsetX));
});

test('computeFanCardGeometry elevates hovered card and nudges neighbors outward', () => {
  const baseRight = computeFanCardGeometry(3, 5, null, true, false);
  const hovered = computeFanCardGeometry(2, 5, 2, true, false);
  const nudgedRight = computeFanCardGeometry(3, 5, 2, true, false);

  assert.ok(hovered.liftY < 0);
  assert.ok(hovered.zIndex > nudgedRight.zIndex);
  assert.ok(nudgedRight.offsetX > baseRight.offsetX);
});

test('computeSpiralCardPose generates compact mobile radii and opposing enter/exit vortex rotations', () => {
  const desktopEnter = computeSpiralCardPose(2, 5, 1, 'enter', false);
  const desktopExit = computeSpiralCardPose(2, 5, 1, 'exit', false);
  const mobileEnter = computeSpiralCardPose(2, 5, 1, 'enter', true);

  assert.equal(desktopEnter.opacity, 0);
  assert.equal(desktopExit.opacity, 0);
  assert.ok(desktopEnter.rotate < 0);
  assert.ok(desktopExit.rotate > 0);
  assert.ok(Math.hypot(mobileEnter.x, mobileEnter.y) < Math.hypot(desktopEnter.x, desktopEnter.y));
});

test('stepDeckIndex wraps around smoothly in both directions', () => {
  assert.equal(stepDeckIndex(0, 15, -1), 14);
  assert.equal(stepDeckIndex(14, 15, 1), 0);
  assert.equal(stepDeckIndex(4, 15, 1), 5);
});
