import assert from 'node:assert/strict';
import { test } from 'node:test';
import { holePath } from './iconOpen';

void test('the curtain keeps the whole screen and cuts the tile out of its middle', () => {
  const p = holePath(1000, 600, 100, 100, 24);
  assert.match(p, /^path\(evenodd, "M0 0H1000V600H0Z/);
  // the hole starts after the top-left corner and its four corners are arcs of the tile's radius
  assert.match(p, /M474 250H526A24 24 0 0 1 550 274/);
  assert.equal(p.match(/A24 24/g)?.length, 4);
  // a radius bigger than the hole is held to half of it, so a nearly closed hole stays a circle, not a knot
  assert.equal(holePath(100, 100, 10, 10, 40).match(/A5 5/g)?.length, 4);
});
