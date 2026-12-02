import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bow, deal, MAX_TURN, radius, wrap } from './wallLayout';

test('wrap keeps a position on the row and loops it', () => {
  assert.equal(wrap(0, 100), 0);
  assert.equal(wrap(49, 100), 49);
  assert.equal(wrap(50, 100), -50);
  assert.equal(wrap(-51, 100), 49);
  assert.equal(wrap(1030, 100), 30);
});

test('the bow is flat in the middle, symmetric, and only ever moves a card further out', () => {
  assert.deepEqual(bow(0, 500), { x: 0, z: 0, turn: -0 });
  const [l, r] = [bow(-300, 500), bow(300, 500)];
  assert.ok(Math.abs(l.x + r.x) < 1e-9 && Math.abs(l.z - r.z) < 1e-9 && Math.abs(l.turn + r.turn) < 1e-9);
  // across a whole row at the tightest radius it allows, x keeps growing and z never goes behind the middle
  const span = 3000, rad = radius(400, span);
  let last = -Infinity;
  for (let s = -span / 2; s < span / 2; s += 10) {
    const b = bow(s, rad);
    assert.ok(b.x > last && b.z >= 0);
    last = b.x;
  }
  assert.ok(span / 2 / rad <= MAX_TURN + 1e-9);
});

test('deal shares cards out in turn and repeats short rows', () => {
  const rows = deal([1, 2, 3, 4, 5], 3, 4);
  assert.deepEqual(rows.map((r) => r.map((c) => c.card)), [[1, 4, 1, 4], [2, 5, 2, 5], [3, 3, 3, 3]]);
  assert.deepEqual(rows[0].map((c) => c.copy), [false, false, true, true]);
  assert.equal(deal([1], 3, 2).length, 1);
});
