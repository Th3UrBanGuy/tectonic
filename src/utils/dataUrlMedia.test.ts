import assert from 'node:assert/strict';
import test from 'node:test';
import { mediaHash, parseDataImageUrl, replaceDataImageUrls } from './dataUrlMedia.js';

const PNG_1PX =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';

test('parseDataImageUrl accepts image data URLs, rejects others', () => {
  const parsed = parseDataImageUrl(PNG_1PX);
  assert.ok(parsed);
  assert.equal(parsed.contentType, 'image/png');
  assert.match(parsed.hash, /^[a-f0-9]{64}$/);
  assert.equal(parseDataImageUrl('/api/media/abc'), null);
  assert.equal(parseDataImageUrl('https://example.com/x.png'), null);
  assert.equal(parseDataImageUrl('data:text/html;base64,PHNjcmlwdD4='), null);
  assert.equal(parseDataImageUrl(42), null);
  assert.equal(parseDataImageUrl(null), null);
});

test('hash is content-addressed and stable', () => {
  assert.equal(mediaHash('image/png', 'AAAA'), mediaHash('image/png', 'AAAA'));
  assert.notEqual(mediaHash('image/png', 'AAAA'), mediaHash('image/jpeg', 'AAAA'));
  assert.notEqual(mediaHash('image/png', 'AAAA'), mediaHash('image/png', 'AAAB'));
});

test('replaceDataImageUrls rewrites nested payload and dedupes media', () => {
  const payload = {
    company: { leadership: [{ name: 'A', photo: PNG_1PX }, { name: 'B', photo: PNG_1PX }] },
    spotlight: [{ cover: PNG_1PX, gallery: [PNG_1PX, '/spotlight/entity-slide-1.jpg'] }],
    plain: 'data:image/png;base64,not valid base64!!',
    already: '/api/media/' + 'a'.repeat(64),
  };
  const { payload: out, media } = replaceDataImageUrls(payload);
  assert.equal(media.length, 1);
  const url = `/api/media/${media[0].hash}`;
  assert.equal(out.company.leadership[0].photo, url);
  assert.equal(out.company.leadership[1].photo, url);
  assert.equal(out.spotlight[0].cover, url);
  assert.equal(out.spotlight[0].gallery[0], url);
  assert.equal(out.spotlight[0].gallery[1], '/spotlight/entity-slide-1.jpg');
  assert.equal(out.plain, payload.plain);
  assert.equal(out.already, payload.already);
  assert.ok(!JSON.stringify(out).includes('base64,iVBOR'));
});
