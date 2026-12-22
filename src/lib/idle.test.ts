import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { whenIdle } from './idle';

const src = new URL('../', import.meta.url);

void test('nothing calls requestIdleCallback itself: Safari has none, and the error blanks the page', () => {
  const direct = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter(f => /\.tsx?$/.test(f) && !f.startsWith('lib/idle.'))
    .filter(f => /(request|cancel)IdleCallback/.test(readFileSync(new URL(f, src), 'utf8')));
  assert.deepEqual(direct, []);
});

void test('without requestIdleCallback it still runs, and can be called off', async () => {
  Object.assign(globalThis, { window: {} });
  let ran = 0;
  whenIdle(() => { ran++; }, 1000, 1);
  whenIdle(() => { ran += 10; }, 1000, 1)();
  await new Promise(r => { setTimeout(r, 20); });
  assert.equal(ran, 1);
});
