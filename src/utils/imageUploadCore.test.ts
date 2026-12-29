import assert from 'node:assert/strict';
import test from 'node:test';
import { storeUploadedImage, validateUploadDataUrl } from './imageUploadCore.js';

// 1x1 transparent PNG
const PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
const PNG_DATA_URL = `data:image/png;base64,${PNG_B64}`;

test('validateUploadDataUrl accepts a PNG data URL', () => {
  const v = validateUploadDataUrl(PNG_DATA_URL);
  assert.equal(v.ok, true);
  if (v.ok) {
    assert.equal(v.ext, 'png');
    assert.ok(v.bytes > 0);
    assert.equal(v.media.contentType, 'image/png');
  }
});

test('validateUploadDataUrl rejects non-image and malformed input', () => {
  assert.equal(validateUploadDataUrl('https://example.com/x.png').ok, false);
  assert.equal(validateUploadDataUrl('data:text/html;base64,PHNjcmlwdD4=').ok, false);
  assert.equal(validateUploadDataUrl('').ok, false);
  assert.equal(validateUploadDataUrl(undefined).ok, false);
  const bad = validateUploadDataUrl('data:image/tiff;base64,AAAA');
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.status, 400);
});

test('validateUploadDataUrl rejects oversized images', () => {
  const big = `data:image/jpeg;base64,${'A'.repeat(12 * 1024 * 1024)}`;
  const v = validateUploadDataUrl(big);
  assert.equal(v.ok, false);
  if (!v.ok) assert.equal(v.status, 413);
});

test('storeUploadedImage uploads to Urban Cloud when PIN configured', async () => {
  const v = validateUploadDataUrl(PNG_DATA_URL);
  assert.equal(v.ok, true);
  if (!v.ok) return;
  let seenFilename = '';
  const outcome = await storeUploadedImage(v.media, v.ext, {
    getPin: async () => 'test-pin',
    uploadToCloud: async (_pin, buffer, filename, mime) => {
      seenFilename = filename;
      assert.ok(buffer.length > 0);
      assert.equal(mime, 'image/png');
      return { url: `http://osama.totalh.net/files/tectonic/${filename}` };
    },
    persistFallback: async () => {
      throw new Error('fallback must not run');
    },
  });
  assert.equal(outcome.hosted, 'urban-cloud');
  assert.match(outcome.url, /\/files\/tectonic\/tectonic-[a-f0-9]{24}\.png$/);
  assert.match(seenFilename, /^tectonic-[a-f0-9]{24}\.png$/);
});

test('storeUploadedImage falls back to media store on cloud failure', async () => {
  const v = validateUploadDataUrl(PNG_DATA_URL);
  assert.equal(v.ok, true);
  if (!v.ok) return;
  const outcome = await storeUploadedImage(v.media, v.ext, {
    getPin: async () => 'test-pin',
    uploadToCloud: async () => {
      throw new Error('cloud down');
    },
    persistFallback: async (media) => `/api/media/${media.hash}`,
  });
  assert.equal(outcome.hosted, 'media');
  assert.match(outcome.url, /^\/api\/media\/[a-f0-9]{64}$/);
});

test('storeUploadedImage falls back when PIN not configured', async () => {
  const v = validateUploadDataUrl(PNG_DATA_URL);
  assert.equal(v.ok, true);
  if (!v.ok) return;
  let cloudCalled = false;
  const outcome = await storeUploadedImage(v.media, v.ext, {
    getPin: async () => '',
    uploadToCloud: async () => {
      cloudCalled = true;
      return { url: 'http://example.com/x.png' };
    },
    persistFallback: async (media) => `/api/media/${media.hash}`,
  });
  assert.equal(cloudCalled, false);
  assert.equal(outcome.hosted, 'media');
});
