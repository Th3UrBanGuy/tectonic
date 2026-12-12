import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWordBounds } from './halftoneEngine';
import { computeSpiralNodeState } from './spiralOrbit';

test('computeSpiralNodeState fades cleanly at edges and grows toward outer spiral arms', () => {
  const bounds = computeWordBounds(1440, 860, 620);
  const inner = computeSpiralNodeState({
    index: 1,
    count: 28,
    offset: 0.05,
    hoverAmount: 0,
    isHovered: false,
    stageWidth: 1440,
    stageHeight: 860,
    bounds,
    propositionTop: 520,
  });

  const outer = computeSpiralNodeState({
    index: 22,
    count: 28,
    offset: 0.05,
    hoverAmount: 0,
    isHovered: false,
    stageWidth: 1440,
    stageHeight: 860,
    bounds,
    propositionTop: 520,
  });

  assert.ok(outer.scaleY > inner.scaleY);
  assert.ok(outer.zIndex > inner.zIndex);
});

test('computeSpiralNodeState removes blur and elevates zIndex when hovered', () => {
  const bounds = computeWordBounds(1440, 860, 620);
  const unhovered = computeSpiralNodeState({
    index: 24,
    count: 28,
    offset: 0,
    hoverAmount: 0,
    isHovered: false,
    stageWidth: 1440,
    stageHeight: 860,
    bounds,
    propositionTop: 520,
  });

  const hovered = computeSpiralNodeState({
    index: 24,
    count: 28,
    offset: 0,
    hoverAmount: 1,
    isHovered: true,
    stageWidth: 1440,
    stageHeight: 860,
    bounds,
    propositionTop: 520,
  });

  assert.equal(hovered.blurPx, 0);
  assert.ok(hovered.scaleY > unhovered.scaleY);
  assert.ok(hovered.zIndex >= 200);
});
