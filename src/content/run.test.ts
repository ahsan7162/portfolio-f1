import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLACES, RUN } from './run';

void test('the run is newest first, flagships ahead within a year, as the storyboard set it', () => {
  assert.deepEqual(RUN.map(e => e.t.id), ['agents', 'partner-ops', 'notify', 'booking', 'react19', 'xtel', 'llm-server', 'etl', 'catalog', 'wpf', 'telemetry', 'i18n', 'weather']);
  assert.equal(RUN.at(-1)!.year, 2021);
});

void test('the run holds four places, each one stretch', () => {
  assert.deepEqual(PLACES.map(p => [p.name, p.n]), [['Careem', 5], ['Xtel, Italy', 1], ['Astera', 6], ['Global challenge', 1]]);
  for (const p of PLACES) assert.ok(RUN.slice(p.from, p.from + p.n).every(e => e.place === p.name), p.name);
});

void test('every project can ring its lead number on its flat scene', () => {
  for (const { t } of RUN) assert.ok(t.chapters[0].pin.el, `${t.id}: its first pin names no part of its scene`);
});
