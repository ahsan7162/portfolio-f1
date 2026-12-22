import assert from 'node:assert/strict';
import test from 'node:test';
import { between, BOX, fitInto, inTurn, letter, PIECES, SHAPES, still } from './pieces';

void test('every drawing is made of the same twelve pieces, whole and inside its box', () => {
  for (const [name, shape] of Object.entries(SHAPES)) {
    for (const sway of [still, () => 1, () => -1]) {
      const pieces = shape(sway);
      assert.equal(pieces.length, PIECES, name);
      for (const p of pieces) {
        assert.equal(p.out.length, 144, name);
        p.out.forEach((n, i) => assert.ok(n >= -60 && n <= (i % 2 ? BOX.h : BOX.w) + 60, `${name}: ${n}`));
        assert.ok(p.tone >= -1 && p.tone <= 1, `${name}: tone ${p.tone}`);
      }
    }
  }
});

void test('the name has a letter for every piece, and each has an outline', () => {
  const letters = 'bbDashboards'.split('').map(c => letter(c, 0, 0, 100, 1));
  assert.equal(letters.length, PIECES);
  for (const l of letters) assert.equal(l?.out.length, 144);
  assert.equal(letter('x', 0, 0, 100, 1), null);
});

void test('a piece starts as the one and ends as the other, and a hole opens from a point', () => {
  const a = SHAPES.podium(still)[0], b = letter('o', 10, 20, 100, 1)!;
  const [start, end] = [between(a, b, 0), between(a, b, 1)];
  assert.ok(start.d.startsWith(`M${a.out[0].toFixed(1)} ${a.out[1].toFixed(1)}`));
  assert.ok(end.d.startsWith(`M${b.out[0].toFixed(1)} ${b.out[1].toFixed(1)}`));
  assert.equal(end.d.split('Z').length - 1, 2);
  assert.equal(end.tone, 1);
});

void test('pieces go in turn: all begin at 0 and all have arrived at 1', () => {
  for (let i = 0; i < PIECES; i++) { assert.equal(inTurn(0, i), 0); assert.equal(inTurn(1, i), 1); }
  assert.ok(inTurn(0.4, 0) > inTurn(0.4, 11));
});

void test('a drawing fitted into a place is centred in it', () => {
  const xs = fitInto(SHAPES.sunburst(still), { x: 100, y: 50, w: 500, h: 640 }).flatMap(p => p.out.filter((_, i) => i % 2 === 0));
  assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 350) < 8);
});
