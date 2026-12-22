import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brandVars } from './brand';
import { products } from './data';
import { LIFTS } from './lifts';
import { parseRoute, RESERVED } from './router';

void test('routes: /products is the main page, /products/<slug> a product', () => {
  assert.deepEqual(parseRoute('/products'), { page: 'home' });
  assert.deepEqual(parseRoute('/products/'), { page: 'home' });
  assert.deepEqual(parseRoute('/products/pr-dashboard'), { page: 'detail', slug: 'pr-dashboard' });
  assert.deepEqual(parseRoute('/products/pr-dashboard/'), { page: 'detail', slug: 'pr-dashboard' });
  assert.deepEqual(parseRoute('/products/system'), { page: 'system' });
  for (const p of products) assert.ok(!RESERVED.includes(p.slug), `${p.slug} is a page of its own`);
});

void test('every product can be listed, routed to and shown', () => {
  assert.equal(new Set(products.map(p => p.slug)).size, products.length, 'slugs are unique');
  for (const p of products) {
    assert.match(p.slug, /^[a-z0-9-]+$/, `${p.name}: slug is URL-safe`);
    assert.match(p.brand, /^#[0-9a-f]{6}$/i, `${p.name}: brand is a 6-digit hex colour`);
    assert.equal(p.lines.join(' '), p.name, `${p.name}: lines spell the name`);
    assert.equal(new Set(p.lines).size, p.lines.length, `${p.name}: lines are distinct`);
  }
  assert.ok(products.some(p => p.featured), 'something leads the main page');
});

void test('text on a product colour stays readable: dark on light colours, light on dark', () => {
  assert.equal(brandVars('#3DDC84')['--on-brand' as never], 'var(--black)');
  assert.equal(brandVars('#1B2A6B')['--on-brand' as never], 'var(--bone)');
});

void test('search titles and descriptions fit, differ, and a product’s keywords are in its own copy', async () => {
  const { allMeta, productMeta } = await import('./seo');
  const indexed = allMeta(products).filter(m => !m.noindex);
  for (const m of indexed) {
    assert.ok(m.title.length <= 60, `${m.path}: title is ${m.title.length} characters`);
    assert.ok(m.description.length >= 70 && m.description.length <= 160, `${m.path}: description is ${m.description.length} characters`);
  }
  assert.equal(new Set(indexed.map(m => m.title)).size, indexed.length, 'titles are unique');
  assert.equal(new Set(indexed.map(m => m.description)).size, indexed.length, 'descriptions are unique');
  for (const p of products) {
    assert.equal(productMeta(p).noindex, !!p.sample, `${p.slug}: only samples are kept out of search`);
    const copy = JSON.stringify([p.name, p.line, p.hook, p.stack, p.blocks, p.seo?.title, p.seo?.description]).toLowerCase();
    for (const k of p.seo?.keywords ?? []) assert.ok(copy.includes(k.toLowerCase()), `${p.slug}: "${k}" is not in the page's copy`);
  }
});

void test('a chapters block tells as many chapters as its scene draws, and lands one stamp at most', async () => {
  const { CHAPTER_STEPS } = await import('./stage/names');
  for (const p of products) {
    for (const b of p.blocks) {
      if (b.type !== 'chapters') continue;
      assert.equal(b.chapters.length, CHAPTER_STEPS[b.scene], `${p.slug}: ${b.scene} draws ${CHAPTER_STEPS[b.scene]} chapters, the block lists ${b.chapters.length}`);
      assert.equal(new Set(b.chapters.map(c => c.verb)).size, b.chapters.length, `${p.slug}: every verb is its own`);
      assert.ok(b.chapters.filter(c => c.stamp).length <= 1, `${p.slug}: one stamp at most`);
    }
  }
});

void test('a statement head places each of its live chips once, in order, and only when it names a chip set', async () => {
  const { HEAD_CHIP_COUNT } = await import('./stage/names');
  for (const p of products) {
    for (const b of p.blocks) {
      if (b.type !== 'statement') continue;
      const marks = [...b.head.matchAll(/\{(\d+)\}/g)].map(m => Number(m[1]));
      const n = b.chips ? HEAD_CHIP_COUNT[b.chips] : 0;
      assert.deepEqual(marks, Array.from({ length: n }, (_, i) => i), `${p.slug}: the head places {0} to {${n - 1}} in order, once each`);
      // a chip rides on the word before it, so it can never open the sentence
      assert.ok(!/^\s*\{/.test(b.head), `${p.slug}: a chip never opens the sentence`);
    }
  }
});

void test('a scenes block sits only on a demo that plays that many scenes, and never beside a stage block', async () => {
  const { SCENES } = await import('./stage/names');
  for (const p of products) {
    for (const b of p.blocks) {
      if (b.type !== 'scenes') continue;
      assert.equal(b.scenes.length, SCENES[p.stage], `${p.slug}: its demo plays ${SCENES[p.stage] ?? 'no'} scenes, the block lists ${b.scenes.length}`);
      assert.ok(!p.blocks.some(x => x.type === 'stage'), `${p.slug}: scenes takes the place of stage`);
      // the tag's number is read off the front of the words and rolled in as an odometer
      for (const sc of b.scenes) if (sc.cost) assert.match(sc.cost, /^\d+ \S/, `${p.slug} ${sc.tab}: a cost starts with its number ("1 model call")`);
    }
  }
});

void test('every screenshot has its half-width copy beside it', async () => {
  const { existsSync } = await import('node:fs');
  const { srcSet } = await import('./paths');
  // Screenshots are the `src` of a picture or a gallery screen; a film's `src` is a video and has no copy.
  const shots = new Set<string>();
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'src' && typeof x === 'string' && x.endsWith('.jpg')) shots.add(x); else walk(x); }
  };
  walk(products.map(p => [p.shots, p.blocks]));
  assert.ok(shots.size > 0);
  for (const src of shots) {
    const small = srcSet(src)?.split(' ')[0];
    assert.ok(small && existsSync(`public${small}`), `${src}: make ${small} (ffmpeg -i in.jpg -vf scale=960:-2 -q:v 4 out-960.jpg)`);
  }
});

void test('every part a turntable screen comes apart into is on disk', async () => {
  const { existsSync } = await import('node:fs');
  const srcs = [...JSON.stringify(LIFTS).matchAll(/"(\/products-media[^"]+)"/g)].map(m => m[1]);
  assert.ok(srcs.length > 0);
  assert.deepEqual(srcs.filter(s => !existsSync(`public${s}`)), []);
});
