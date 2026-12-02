import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrival, bent, bow, deal, EYE, inSight, OUT_OF_SIGHT, withLanding, wrap } from './wallLayout';

void test('wrap keeps a position on the row and loops it', () => {
  assert.equal(wrap(0, 100), 0);
  assert.equal(wrap(49, 100), 49);
  assert.equal(wrap(50, 100), -50);
  assert.equal(wrap(-51, 100), 49);
  assert.equal(wrap(1030, 100), 30);
});

void test('the bow is flat in the middle, symmetric, and only ever moves a card further out', () => {
  assert.deepEqual(bow(0, 500), { x: 0, z: 0, turn: -0 });
  const [l, r] = [bow(-300, 500), bow(300, 500)];
  assert.ok(Math.abs(l.x + r.x) < 1e-9 && Math.abs(l.z - r.z) < 1e-9 && Math.abs(l.turn + r.turn) < 1e-9);
  // across the part of the ring in sight, x keeps growing, and no card in sight comes as near as the eye
  const rad = 500;
  let last = -Infinity;
  for (let s = -OUT_OF_SIGHT * rad; s <= OUT_OF_SIGHT * rad; s += 10) {
    const b = bow(s, rad);
    assert.ok(b.x > last && b.z >= 0 && b.z < EYE * rad);
    last = b.x;
  }
});

void test('deal shares cards out in turn and repeats short rows', () => {
  const rows = deal([1, 2, 3, 4, 5], 3, 4);
  assert.deepEqual(rows.map((r) => r.map((c) => c.card)), [[1, 4, 1, 4], [2, 5, 2, 5], [3, 3, 3, 3]]);
  assert.deepEqual(rows[0].map((c) => c.copy), [false, false, true, true]);
  assert.equal(deal([1], 3, 2).length, 1);
});

void test('bent goes from a straight row to the bow, keeping cards in order', () => {
  assert.deepEqual(bent(300, 500, 0), { x: 300, z: 0, turn: -0 });
  assert.deepEqual(bent(300, 500, 1), bow(300, 500));
  const half = bent(300, 500, 0.5);
  assert.ok(half.x < 300 && half.x > bow(300, 500).x && half.z > 0);
  for (const c of [0, 0.3, 1]) assert.ok(bent(-200, 500, c).x < bent(-100, 500, c).x);
});

void test('arrival brings the middle in first and every card in by the end', () => {
  assert.equal(arrival(0, 0), 0);
  for (const d of [0, 0.5, 1]) assert.equal(arrival(1, d), 1);
  assert.ok(arrival(0.4, 0) > arrival(0.4, 1));
  let last = -1;
  for (let p = 0; p <= 1; p += 0.05) { const a = arrival(p, 0.7); assert.ok(a >= last); last = a; }
});

void test('withLanding puts landing places where they were asked for and keeps every card', () => {
  const rows = [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], [21, 22, 23, 24, 25, 26, 27, 28, 29, 30]];
  const out = withLanding(rows, [{ row: 0, at: -1.5, land: 'a' }, { row: 0, at: 1.5, land: 'b' }, { row: 1, at: 0, land: 'c' }, { row: 2, at: -1.5, land: 'd' }]);
  const at = (ri: number, x: string) => { const r = out[ri]; return r.indexOf(x) + 0.5 - r.length / 2 + (ri % 2 ? 0.5 : 0); };
  assert.equal(at(0, 'a'), -1.5);
  assert.equal(at(0, 'b'), 1.5);
  assert.ok(Math.abs(at(1, 'c')) <= 0.5);
  assert.ok(Math.abs(at(2, 'd') + 1.5) <= 0.5);
  assert.deepEqual(out.flat().filter((x) => typeof x === 'number'), rows.flat());
  assert.deepEqual(withLanding(rows, [{ row: 5, at: 0, land: 'z' }]), rows);
});

void test('a card goes out of sight once it turns past the side, and only when the wall is bent', () => {
  assert.ok(inSight(0, 500, 1));
  assert.ok(inSight(700, 500, 1));
  assert.ok(!inSight(800, 500, 1));
  assert.ok(!inSight(-800, 500, 1));
  assert.ok(inSight(5000, 500, 0));
  // part bent, any card still in sight is no nearer than the eye
  for (const curve of [0.2, 0.5, 0.7, 0.9, 1]) for (let s = 0; s < 4000; s += 25) {
    if (inSight(s, 500, curve)) assert.ok(bent(s, 500, curve).z < EYE * 500, `${curve} ${s}`);
  }
});
