import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findBlock } from '../../types';
import { products } from '../../data';
import { followFormulas, placeOf, roundIn } from './sheet';

const rows = findBlock(products.find(p => p.slug === 'markwright')!, 'ask')!.rows;

void test('a pick is named as a sheet names it, whichever way it was dragged', () => {
  assert.equal(placeOf([1, 3, 1, 3]), 'D2');
  assert.equal(placeOf([4, 4, 1, 3]), 'D2:E5');
});

void test('rounding changes the typed numbers in the pick, and the formulas of their rows follow', () => {
  const { rows: next, changed } = roundIn(rows, [1, 3, 2, 3]);
  assert.deepEqual(changed, ['1-3', '2-3']);
  assert.deepEqual(next[1], ['Offline sync', 'Ada', '$42,000', '$39,000', '$3,000', '93%']);
  assert.deepEqual(next[3], rows[3]);
});

void test('formulas and words are left alone', () => {
  assert.deepEqual(roundIn(rows, [1, 4, 6, 5]), { rows, changed: [], formulas: true });
  assert.deepEqual(roundIn(rows, [1, 0, 6, 1]), { rows, changed: [], formulas: false });
});

void test('the sheet’s own numbers agree with its formulas', () => {
  for (const row of rows.slice(1)) assert.deepEqual(followFormulas(row), row);
});
