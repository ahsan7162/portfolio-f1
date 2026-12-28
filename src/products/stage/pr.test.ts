import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PR_PROMPTS, PR_RUNS } from './prData.gen';
import { BLOCKERS, MOVES } from './prRules.gen';
import { blockersOf, facts, land, leadBlocker, merge, nextMoves, openCount, pick, promptKey, prSteps, push, refocus, rows, send, START, STICKERS, stickerText, stuckWith, tally, totals, type Ci, type Review, type World } from './pr';

void test('the page gives the plugin’s blockers, headline and four stops for every state it can be in', () => {
  assert.equal(BLOCKERS.length, 288);
  for (const [state, want, lead, steps] of BLOCKERS) {
    const s = JSON.parse(state) as { isDraft: boolean; stacked: boolean; conflicts: boolean; ci: Ci; reviewDecision: Review; unresolvedThreads: number };
    const f = { ...s, stackedOn: s.stacked ? 478 : null, failingChecks: s.ci === 'failing' ? 2 : 0 };
    const got = blockersOf(f);
    assert.deepEqual(got, want, state);
    assert.equal(leadBlocker(got) ?? null, lead, state);
    assert.deepEqual(prSteps(f).map(x => `${x.tone} ${x.text}`), steps, state);
  }
});

void test('each sticker is one reason in the plugin’s words, and every one off leaves nothing in the way', () => {
  for (const k of STICKERS) assert.deepEqual(blockersOf(stuckWith([k.id])), [stickerText(k.id)], k.id);
  assert.equal(new Set(STICKERS.map(k => stickerText(k.id))).size, 8);
  assert.equal(blockersOf(stuckWith(['draft', 'stacked', 'conflicts', 'failing', 'changes', 'comments'])).length, 6);
  assert.deepEqual(blockersOf(stuckWith([])), []);
});

const all = (w: World, keys: World['picked']) => keys.reduce(pick, w);

void test('#482 starts with three blockers, and one Send of everything clears them all', () => {
  assert.deepEqual(blockersOf(facts(START)), ['CI failing (2 checks)', 'Changes requested', '2 unresolved comments']);
  assert.equal(tally(START), 3);
  const sent = send(all(START, ['lint', 'jitter', 'unit', 'gone']));
  assert.deepEqual(sent.sent, ['jitter', 'gone', 'unit', 'lint'], 'sent in the PR’s order, as the plugin does');
  assert.deepEqual(blockersOf(facts(push(sent))), ['CI running', 'Changes requested', '2 unresolved comments']);
  const done = land(push(sent));
  assert.equal(tally(done), 0);
  assert.equal(done.alerts, 1, 'the approval arrives as one alert');
  assert.deepEqual(totals(done), { ready: 2, failing: 0, changes: 0, comments: 0 });
});

void test('the world fixes only what was sent', () => {
  const checks = land(push(send(all(START, ['unit', 'lint']))));
  assert.deepEqual(blockersOf(facts(checks)), ['Changes requested', '2 unresolved comments']);
  const mina = land(push(send(all(START, ['jitter']))));
  assert.deepEqual(blockersOf(facts(mina)), ['CI failing (2 checks)', '1 unresolved comment']);
  assert.equal(pick(mina, 'jitter'), mina, 'a fixed finding can’t be picked again');
});

void test('Your move and Waiting on others say what the plugin says about #482', () => {
  // the plugin's `go` names a tab or a thread; the page only opens the tab
  const plain = (ms: readonly object[]) => JSON.parse(JSON.stringify(ms).replaceAll('{"tab":"checks"}', '"checks"').replaceAll(/\{"thread":"\w+"\}/g, '"comments"')) as unknown;
  for (const [fixed, sent, approved, want] of MOVES) {
    const got = nextMoves({ ...START, fixed: fixed, sent: sent, running: sent.some(k => k === 'unit' || k === 'lint'), approved });
    assert.deepEqual([plain(got.yours), plain(got.others)], [plain(want.yours), plain(want.others)], JSON.stringify([fixed, sent, approved]));
  }
});

void test('a merged pull request leaves the list, and a tile keeps only what it counts', () => {
  const done = merge(land(push(send(all(START, ['jitter', 'gone', 'unit', 'lint'])))));
  assert.equal(openCount(done), openCount(START) - 1);
  assert.ok(!rows(done).flatMap(g => g.prs).some(p => p.number === 482));
  for (const k of ['ready', 'failing', 'changes', 'comments'] as const) assert.equal(rows(refocus(START, k)).flatMap(g => g.prs).length, totals(START)[k], k);
  assert.equal(refocus(refocus(START, 'failing'), 'failing').focus, null, 'a second press shows them all again');
});

void test('every pick has the plugin’s prompt, and the morning replays as the plugin alerts', () => {
  assert.equal(Object.keys(PR_PROMPTS).length, 15);
  assert.ok(PR_PROMPTS[promptKey(['lint', 'jitter'])]?.includes('### 2. Failed CI job'));
  const at = (key: string) => PR_RUNS[key].filter(c => c.alerts.length).map(c => `${c.at} ${c.alerts.map(a => a.headline).join(' | ')}`);
  assert.deepEqual(at('11||5'), [
    '09:30 ci-helper commented · acme/web-checkout#1210',
    '09:35 CI failing · acme/web-checkout#1207',
    '09:45 mina-k commented · acme/payments-api#482 | priya-n commented · acme/payments-api#479',
  ], 'the first check only records a baseline; the bot and your own comment never alert');
  assert.equal(at('11|ci-helper|5').length, 2, 'an ignored name never alerts');
  assert.equal(PR_RUNS['11||5'].find(c => c.at === '09:45')?.push?.title, '2 new PR alerts', 'one notification per check');
});
