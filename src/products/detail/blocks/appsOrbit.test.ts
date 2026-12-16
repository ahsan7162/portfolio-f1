import assert from 'node:assert/strict';
import { test } from 'node:test';
import { everyApp, orbitSpots, RINGS } from './appsOrbit';

void test('apps orbit: every tool once, in the order the tiles first name it', () => {
  const a = { name: 'A' }, b = { name: 'B', icon: 'b.svg' }, c = { name: 'C' };
  assert.deepEqual(everyApp<{ name: string; icon?: string }>([[a, b], [b, c], [{ name: 'A', icon: 'x' }]]), [a, b, c]);
  assert.deepEqual(everyApp([]), []);
});

void test('apps orbit: a third on the inner ring, the rest outside, each starting at the top and on its circle', () => {
  const spots = orbitSpots(24);
  assert.equal(spots.filter(s => s.ring === 'in').length, 8);
  assert.equal(spots.filter(s => s.ring === 'out').length, 16);
  assert.deepEqual([spots[0].left, spots[0].top], [50, 50 - RINGS.out]);
  assert.deepEqual([spots[16].left, spots[16].top], [50, 50 - RINGS.in]);
  for (const s of spots) assert.ok(Math.abs(Math.hypot(s.left - 50, s.top - 50) - RINGS[s.ring]) < 1e-9);
  for (const n of [0, 1, 2, 5]) assert.equal(orbitSpots(n).length, n);
});
