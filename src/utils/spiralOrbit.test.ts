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

test('visible spiral tiles are never clipped by the stage edge (mobile + desktop sweep)', () => {
  for (const [stageWidth, stageHeight] of [[390, 844], [1440, 900]] as const) {
    const bounds = computeWordBounds(stageWidth, stageHeight, 620);
    for (let step = 0; step < 200; step++) {
      for (let index = 0; index < 28; index++) {
        const state = computeSpiralNodeState({
          index,
          count: 28,
          offset: step / 200,
          hoverAmount: 0,
          isHovered: false,
          stageWidth,
          stageHeight,
          bounds,
          propositionTop: stageHeight * 0.64,
        });
        if (state.opacity <= 0.01) continue;
        const tiltRad = (Math.abs(state.tiltDeg) * Math.PI) / 180;
        const halfW = 46 * state.scaleX * Math.cos(tiltRad) + 35 * state.scaleY * Math.sin(tiltRad);
        const halfH = 46 * state.scaleX * Math.sin(tiltRad) + 35 * state.scaleY * Math.cos(tiltRad);
        assert.ok(state.x - halfW >= -0.001, `left clip at ${stageWidth}px step ${step} index ${index}`);
        assert.ok(state.x + halfW <= stageWidth + 0.001, `right clip at ${stageWidth}px step ${step} index ${index}`);
        assert.ok(state.y - halfH >= -0.001, `top clip at ${stageWidth}px step ${step} index ${index}`);
        assert.ok(state.y + halfH <= stageHeight + 0.001, `bottom clip at ${stageWidth}px step ${step} index ${index}`);
      }
    }
  }
});

test('visible spiral tiles never overlap the hero proposition copy (desktop sweep)', () => {
  const stageWidth = 1440;
  const stageHeight = 900;
  const propositionTop = 578;
  const bounds = computeWordBounds(stageWidth, stageHeight, 620);
  const propLeft = stageWidth / 2 - 256;
  const propRight = stageWidth / 2 + 256;
  for (let step = 0; step < 200; step++) {
    for (let index = 0; index < 28; index++) {
      const state = computeSpiralNodeState({
        index,
        count: 28,
        offset: step / 200,
        hoverAmount: 0,
        isHovered: false,
        stageWidth,
        stageHeight,
        bounds,
        propositionTop,
      });
      if (state.opacity <= 0.01) continue;
      const tiltRad = (Math.abs(state.tiltDeg) * Math.PI) / 180;
      const halfW = 46 * state.scaleX * Math.cos(tiltRad) + 35 * state.scaleY * Math.sin(tiltRad);
      const halfH = 46 * state.scaleX * Math.sin(tiltRad) + 35 * state.scaleY * Math.cos(tiltRad);
      const overlaps =
        state.x + halfW > propLeft &&
        state.x - halfW < propRight &&
        state.y + halfH > propositionTop &&
        state.y - halfH < propositionTop + 118;
      assert.equal(overlaps, false, `proposition overlap at step ${step} index ${index}`);
    }
  }
});

test('spiral pills fade out before reaching a hanging tile', () => {
  const bounds = computeWordBounds(1280, 800, 620);
  const base = {
    index: 10,
    count: 30,
    offset: 0.2,
    hoverAmount: 0,
    isHovered: false,
    stageWidth: 1280,
    stageHeight: 800,
    bounds,
    propositionTop: 512,
  };
  const clear = computeSpiralNodeState(base);
  const blocked = computeSpiralNodeState({
    ...base,
    avoidPoints: [{ x: clear.x, y: clear.y, r: 72 }],
  });
  assert.ok(clear.opacity > 0.01, 'fixture tile should start visible');
  assert.equal(blocked.opacity, 0);
});
