import assert from 'node:assert/strict';
import { test } from 'node:test';
import { swipeSteps } from './swipeSteps';

/** A scroll resting at stop 2, 100 px a stop, and a finger on it. */
function rig(off = false) {
  const el = Object.assign(new EventTarget(), { scrollTop: 200 }), went: number[] = [];
  let prevented = 0;
  const stop = swipeSteps(el as unknown as HTMLElement, { at: () => 2, hold: () => {}, go: i => went.push(i), off: () => off });
  const touch = (type: string, ...ys: number[]) => {
    const e = Object.assign(new Event(type, { cancelable: true }), { touches: ys.map(clientY => ({ clientY })) });
    el.dispatchEvent(e);
    if (e.defaultPrevented) prevented++;
  };
  return { el, went, touch, stop, prevented: () => prevented };
}

void test('a swipe follows the finger, then goes one stop on, however far it went', () => {
  const r = rig();
  r.touch('touchstart', 500); r.touch('touchmove', 440); r.touch('touchmove', 100);
  assert.equal(r.el.scrollTop, 600);
  r.touch('touchend');
  assert.deepEqual(r.went, [3]);
});

void test('a small move goes back to where it was, and a tap moves nothing', () => {
  const r = rig();
  r.touch('touchstart', 500); r.touch('touchmove', 480); r.touch('touchend');
  assert.deepEqual(r.went, [2]);
  r.touch('touchstart', 500); r.touch('touchend');
  assert.deepEqual(r.went, [2]);
});

void test('a second finger ends the swipe and is left to the browser', () => {
  const r = rig();
  r.touch('touchstart', 500); r.touch('touchmove', 560);
  r.touch('touchstart', 560, 300);
  assert.deepEqual(r.went, [1]);
  r.touch('touchmove', 580, 280);
  assert.equal(r.prevented(), 1);
});

void test('it lets touches be while something else has them, and once it is stopped', () => {
  const held = rig(true);
  held.touch('touchstart', 500); held.touch('touchmove', 300); held.touch('touchend');
  assert.deepEqual([held.went, held.el.scrollTop, held.prevented()], [[], 200, 0]);
  const gone = rig(); gone.stop();
  gone.touch('touchstart', 500); gone.touch('touchmove', 300); gone.touch('touchend');
  assert.deepEqual(gone.went, []);
});
