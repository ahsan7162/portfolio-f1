import assert from 'node:assert/strict';
import test from 'node:test';
import { products } from '../data';
import { nested, type Part } from './nested';

const show = (p: Part): string => `${p.name}${p.times > 1 ? `x${p.times}` : ''}${p.parts.length ? `(${p.parts.map(show).join(' ')})` : ''}`;

void test('the drawing beside the program holds its parts as the program nests them, numbered as the code names them', () => {
  const block = products.flatMap(p => p.blocks).find(b => b.type === 'code' && b.parts);
  assert.ok(block?.type === 'code');
  const root = nested(block.code);
  assert.ok(root);
  assert.equal(show(root), 'Dashboard(Section(Row(Card(grid(@Eachx4(court(fill name pct)))))))');
  const order: number[] = [], walk = (p: Part) => { order.push(p.i); p.parts.forEach(walk); };
  walk(root);
  assert.deepEqual(order, order.map((_, i) => i));
  assert.equal(nested('{ "acme": 1 }'), undefined);
});
