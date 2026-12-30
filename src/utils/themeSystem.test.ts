import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDerivedThemeTokens,
  DEFAULT_THEME_CONFIG,
  normalizeHex,
  THEME_PRESETS,
} from './themeSystem.ts';

test('default theme is black & white logo mono with dark ink', () => {
  const tokens = computeDerivedThemeTokens(DEFAULT_THEME_CONFIG);
  assert.equal(tokens.bg, '#FFFFFF');
  assert.equal(tokens.ink, '#0A0A0A');
  assert.equal(tokens.accent, '#0A0A0A');
  assert.equal(tokens.isDark, false);
  assert.equal(tokens.radiusCard, '16px');
});

test('dark background automatically switches ink and border tokens to light high contrast', () => {
  const tokens = computeDerivedThemeTokens({
    presetId: 'noir-ink',
    bg: '#0E1015',
    accent: '#FF3D8B',
    cornerStyle: 'sharp',
    calmMotion: false,
  });

  assert.equal(tokens.isDark, true);
  assert.equal(tokens.ink, '#FFFFFF');
  assert.equal(tokens.radiusCard, '8px');
});

test('normalizeHex handles 3-digit shorthand and invalid fallback cleanly', () => {
  assert.equal(normalizeHex('#fff'), '#FFFFFF');
  assert.equal(normalizeHex('bad-hex', '#F3F1EC'), '#F3F1EC');
});

test('THEME_PRESETS exposes 5 distinct palettes including Archival Paper and Noir Ink', () => {
  assert.equal(THEME_PRESETS.length, 5);
  assert.ok(THEME_PRESETS.some((p) => p.id === 'archival-paper'));
  assert.ok(THEME_PRESETS.some((p) => p.id === 'noir-ink'));
});
