import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPANY_MEMBERS } from '../data/companyData.ts';
import { TECTONIC_WINGS } from '../data/wingsData.ts';
import { computeFloatingLogoMotion, stepWingIndex } from './wingGeometry.ts';

test('wings data holds CODEX and Robo Avengers with timeline, capabilities, and stack', () => {
  assert.equal(TECTONIC_WINGS.length, 2);
  assert.equal(TECTONIC_WINGS[0].name, 'CODEX');
  assert.equal(TECTONIC_WINGS[1].name, 'Robo Avengers');
  assert.ok(TECTONIC_WINGS[0].timeline.length === 2);
  assert.ok(TECTONIC_WINGS[1].timeline.length === 4);
  assert.equal(COMPANY_MEMBERS.length, 4);
});

test('computeFloatingLogoMotion produces desynchronized organic float cycles across wings', () => {
  const first = computeFloatingLogoMotion(0, 2);
  const second = computeFloatingLogoMotion(1, 2);

  assert.notDeepEqual(first.floatY, second.floatY);
  assert.notEqual(first.delaySec, second.delaySec);
  assert.ok(first.durationSec >= 4 && second.durationSec >= 4);
});

test('computeFloatingLogoMotion scales cleanly when additional wings are added', () => {
  for (let count = 2; count <= 6; count += 1) {
    for (let i = 0; i < count; i += 1) {
      const motion = computeFloatingLogoMotion(i, count);
      assert.equal(motion.floatY.length, 3);
      assert.equal(motion.floatRotate.length, 3);
      assert.ok(Number.isFinite(motion.durationSec));
    }
  }
});

test('stepWingIndex wraps cleanly in both directions for any wing count', () => {
  assert.equal(stepWingIndex(0, 2, -1), 1);
  assert.equal(stepWingIndex(1, 2, 1), 0);
  assert.equal(stepWingIndex(2, 4, 1), 3);
});
