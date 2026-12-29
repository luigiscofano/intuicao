import test from 'node:test';
import assert from 'node:assert/strict';
import { reachesScrollEnd, reachesScrollStart } from '../dist/scroll-bounce.mjs';

test('identifica somente o limite inferior de documentos roláveis', () => {
  assert.equal(reachesScrollEnd(0, 800, 800), false);
  assert.equal(reachesScrollEnd(1, 801, 800), false);
  assert.equal(reachesScrollEnd(0, 1200, 800), false);
  assert.equal(reachesScrollEnd(395, 1200, 800), false);
  assert.equal(reachesScrollEnd(398, 1200, 800), true);
  assert.equal(reachesScrollEnd(401, 1200, 800), true);
});

test('identifica somente o limite superior de documentos roláveis', () => {
  assert.equal(reachesScrollStart(0, 800, 800), false);
  assert.equal(reachesScrollStart(1, 801, 800), false);
  assert.equal(reachesScrollStart(0, 1200, 800), true);
  assert.equal(reachesScrollStart(2, 1200, 800), true);
  assert.equal(reachesScrollStart(3, 1200, 800), false);
  assert.equal(reachesScrollStart(400, 1200, 800), false);
});
