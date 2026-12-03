import assert from 'node:assert/strict';
import { test } from 'node:test';
import { products } from './data';
import { stream, vocabulary } from './noise';

void test('the noise field is made of each product’s own words, not its file paths', () => {
  const pr = vocabulary(products.find(p => p.slug === 'pr-dashboard')!);
  assert.ok(pr.includes('DRAFT') && pr.includes('GRAPHQL'), 'PR Dashboard’s field holds its blockers and its stack');
  const jira = vocabulary(products.find(p => p.slug === 'jira-board')!);
  assert.ok(jira.includes('PRIORITY'), 'Jira Board’s field holds the parts of its row');
  for (const p of products) {
    const words = vocabulary(p);
    assert.ok(words.length >= 20, `${p.slug}: enough words for a field`);
    assert.ok(words.every(w => !/JPG|PNG|MP4|PRODUCTS-MEDIA/.test(w)), `${p.slug}: no file names`);
    assert.equal(new Set(words).size, words.length, `${p.slug}: each word once`);
  }
  assert.match(stream(['A', 'B']), /^A · B$/);
});
