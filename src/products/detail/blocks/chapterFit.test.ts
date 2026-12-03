import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DESIGN_W, frameScale } from './chapterFit';

void test('a chapters frame scales to its column, and never past the room the screen leaves it', () => {
  // a laptop column: the desktop window, scaled to fit the width
  assert.equal(frameScale(540, 600, 1000), 0.6);
  // a short screen: the height decides, so the chapter bar stays in view
  assert.equal(frameScale(DESIGN_W, 600, 300), 0.5);
  // a wide screen grows it a little at most
  assert.equal(frameScale(DESIGN_W * 3, 600, 5000), 1.2);
  // a phone draws the product's own narrow layout, unscaled
  assert.equal(frameScale(360, 600, 1000), null);
  // never so small it can't be seen
  assert.equal(frameScale(DESIGN_W, 600, 10), 0.3);
});
