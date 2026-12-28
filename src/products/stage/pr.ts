// The PR Dashboard demo's model: the plugin's rules for what blocks a pull request, its four stops on the way to a
// merge and whose move it is, and the small world the demo plays in. The rules are copied from the plugin's prs.ts
// (github.com/ahsan7162/bb-github-pr-dashboard, MIT, © Muhammad Ahsan), and pr.test.ts pins them to the plugin's own
// output (prRules.gen.ts); rowTone is copied by hand from app.tsx, as the plugin keeps it beside React.
import { FINDINGS, OPEN, PR, type FindingKey } from './prSample';

export type Tone = 'bad' | 'warn' | 'good' | 'merged' | 'neutral';
export type Ci = 'failing' | 'pending' | 'passing';
export type Review = 'CHANGES_REQUESTED' | 'REVIEW_REQUIRED' | 'APPROVED';
/** The fields of the plugin's Pr that its blocker rule reads. */
export interface PrFacts {
  isDraft: boolean; stackedOn: number | null; conflicts: boolean; ci: Ci; failingChecks: number;
  reviewDecision: Review | null; unresolvedThreads: number;
}

/** Why an open pull request is not merged yet, worst first; empty when nothing blocks it (prs.ts). */
export function blockersOf(pr: PrFacts): string[] {
  const out: string[] = [];
  if (pr.isDraft) out.push('Draft');
  if (pr.stackedOn) out.push(`Stacked on #${pr.stackedOn}`);
  if (pr.conflicts) out.push('Merge conflicts');
  if (pr.ci === 'failing') {
    const n = pr.failingChecks;
    out.push(n > 0 ? `CI failing (${n} check${n === 1 ? '' : 's'})` : 'CI failing');
  }
  if (pr.ci === 'pending') out.push('CI running');
  if (pr.reviewDecision === 'CHANGES_REQUESTED') out.push('Changes requested');
  if (pr.unresolvedThreads > 0) {
    const n = pr.unresolvedThreads;
    out.push(`${n} unresolved comment${n === 1 ? '' : 's'}`);
  }
  if (pr.reviewDecision === 'REVIEW_REQUIRED') out.push('Awaiting review');
  return out;
}

/** Broken, waiting on something, or only how things are (prs.ts). */
export function blockerTone(blocker: string): 'bad' | 'warn' | 'neutral' {
  if (/conflict|failing|changes requested|unresolved/i.test(blocker)) return 'bad';
  if (/running|awaiting|^behind |^blocked /i.test(blocker)) return 'warn';
  return 'neutral';
}

/** The blocker to lead with: what is broken, then being a draft, then what it waits for (prs.ts). */
export function leadBlocker(blockers: readonly string[]): string | undefined {
  const first = (tone: string) => blockers.find(b => blockerTone(b) === tone);
  return first('bad') ?? blockers.find(b => b === 'Draft') ?? first('warn') ?? blockers[0];
}

/** Whether the checks, review or comments stop already says this blocker (prs.ts). */
export const saidByStops = (blocker: string) => /^(CI |Changes requested|Awaiting review|\d+ unresolved)/.test(blocker);

/** One stop on the way to a merge, and one quarter of the ring (prs.ts). */
export interface PrStep { key: 'checks' | 'review' | 'comments' | 'merge'; tone: 'good' | 'bad' | 'warn' | 'neutral'; text: string }
export type StopKey = PrStep['key'];

/** The four stops of an open pull request, in order: checks, review, comments, merge (prs.ts). `ready`: GitHub would merge it now, open comments or not. */
export function prSteps(pr: PrFacts, blockers = blockersOf(pr), ready = !blockers.length): PrStep[] {
  const checks = {
    failing: { tone: 'bad', text: pr.failingChecks > 0 ? `${pr.failingChecks} failing` : 'Failing' },
    pending: { tone: 'warn', text: 'Running' },
    passing: { tone: 'good', text: 'Passed' },
  } as const;
  const review = {
    APPROVED: { tone: 'good', text: 'Approved' },
    CHANGES_REQUESTED: { tone: 'bad', text: 'Needs work' },
    REVIEW_REQUIRED: { tone: 'warn', text: 'Waiting' },
  } as const;
  const has = (start: string) => blockers.find(b => b.startsWith(start));
  const merge = (): Omit<PrStep, 'key'> => {
    if (ready) return { tone: 'good', text: 'Ready' };
    if (has('Merge conflicts')) return { tone: 'bad', text: 'Conflicts' };
    if (has('Draft')) return { tone: 'neutral', text: 'Draft' };
    const stacked = has('Stacked on ');
    return { tone: 'neutral', text: stacked ? stacked.replace('Stacked on', 'After') : 'Not yet' };
  };
  return [
    { key: 'checks', ...checks[pr.ci] },
    { key: 'review', ...(pr.reviewDecision ? review[pr.reviewDecision] : { tone: 'neutral', text: 'Optional' } as const) },
    { key: 'comments', ...(pr.unresolvedThreads > 0 ? { tone: 'bad', text: `${pr.unresolvedThreads} open` } as const : { tone: 'good', text: 'All clear' } as const) },
    { key: 'merge', ...merge() },
  ];
}

/** What the tiles on the Open tab count, and show when clicked (prs.ts), in the order the plugin sets them. */
export const FOCUS = {
  ready: (p: PrFacts) => blockersOf(p).length === 0,
  failing: (p: PrFacts) => p.ci === 'failing',
  changes: (p: PrFacts) => p.reviewDecision === 'CHANGES_REQUESTED',
  comments: (p: PrFacts) => p.unresolvedThreads > 0,
};
export type Focus = keyof typeof FOCUS;

/** An open row's colour, its ring's and its glow's: the blocker it leads with, else ready (app.tsx). */
export function rowTone(pr: PrFacts, blockers = blockersOf(pr)): Tone {
  const lead = leadBlocker(blockers);
  return lead ? blockerTone(lead) : 'good';
}

/** What the row says when nothing blocks it (app.tsx). */
export const readyLabel = (pr: PrFacts) => (pr.reviewDecision === 'APPROVED' ? 'Approved, ready to merge' : 'Nothing blocking');

// ---- Everything that can hold one up, as the stickers block sticks it on ----

export const CLEAR: PrFacts = { isDraft: false, stackedOn: null, conflicts: false, ci: 'passing', failingChecks: 0, reviewDecision: 'APPROVED', unresolvedThreads: 0 };
/** One reason each. Two in the same group cannot both hold: CI has one state, and so has the review. */
export const STICKERS = [
  { id: 'draft', group: 'draft', facts: { isDraft: true } }, { id: 'stacked', group: 'stacked', facts: { stackedOn: 478 } },
  { id: 'conflicts', group: 'conflicts', facts: { conflicts: true } }, { id: 'failing', group: 'ci', facts: { ci: 'failing', failingChecks: 2 } },
  { id: 'running', group: 'ci', facts: { ci: 'pending' } }, { id: 'changes', group: 'review', facts: { reviewDecision: 'CHANGES_REQUESTED' } },
  { id: 'comments', group: 'comments', facts: { unresolvedThreads: 3 } }, { id: 'awaiting', group: 'review', facts: { reviewDecision: 'REVIEW_REQUIRED' } },
] as const satisfies { id: string; group: string; facts: Partial<PrFacts> }[];
export type StickerId = (typeof STICKERS)[number]['id'];
export const stuckWith = (on: readonly StickerId[]): PrFacts => Object.assign({}, CLEAR, ...STICKERS.filter(k => on.includes(k.id)).map(k => k.facts)) as PrFacts;
/** A sticker's words: the plugin's, for that reason alone. */
export const stickerText = (id: StickerId) => blockersOf(stuckWith([id]))[0];

// ---- The demo's world: #482, its four findings, and an agent and a reviewer played by the demo ----

export const KEYS = FINDINGS.map(f => f.key);
export const CHECKS: FindingKey[] = FINDINGS.filter(f => f.subject.kind === 'check').map(f => f.key);
export const THREADS: FindingKey[] = FINDINGS.filter(f => f.subject.kind === 'thread').map(f => f.key);
/** The reviewer who requested changes, and the thread she waits on. */
export const REVIEWER = { who: 'mina-k', waitsOn: 'jitter' as FindingKey };

export interface World {
  view: 'list' | 'pr';
  tab: 'overview' | 'checks' | 'comments';
  /** Findings picked with Fix with agent, waiting in the bar. */
  picked: FindingKey[];
  /** Handed to the agent and not yet pushed. */
  sent: FindingKey[];
  /** Fixed by the agent's push. */
  fixed: FindingKey[];
  /** The agent pushed and CI is running on the push. */
  running: boolean;
  approved: boolean;
  /** Merged from bb: it leaves the Open tab. */
  merged: boolean;
  /** The tile picked on the Open tab: only its pull requests show. */
  focus: Focus | null;
  /** Rows set aside with Done. */
  aside: number[];
  /** Alerts not yet looked at: the count on My PRs. */
  alerts: number;
}
export const START: World = { view: 'list', tab: 'checks', picked: [], sent: [], fixed: [], running: false, approved: false, merged: false, focus: null, aside: [], alerts: 0 };

/** In the PR's order, as the plugin's batch bar sends them. */
export const inOrder = (keys: FindingKey[]) => KEYS.filter(k => keys.includes(k));
export const pick = (w: World, k: FindingKey): World =>
  w.fixed.includes(k) || w.sent.includes(k) ? w : { ...w, picked: w.picked.includes(k) ? w.picked.filter(x => x !== k) : inOrder([...w.picked, k]) };
/** Send to agent: the picks go to the thread on the branch as one prompt. */
export const send = (w: World): World => (w.picked.length ? { ...w, sent: inOrder([...w.sent, ...w.picked]), picked: [] } : w);
/** The agent pushes what it fixed: CI runs again. */
export const push = (w: World): World => (w.sent.length ? { ...w, running: true } : w);
/** CI reports on the push; the fixed threads resolve, and the reviewer approves once her thread is addressed. */
export function land(w: World): World {
  const fixed = inOrder([...w.fixed, ...w.sent]);
  const approved = w.approved || fixed.includes(REVIEWER.waitsOn);
  return { ...w, fixed, sent: [], running: false, approved, alerts: w.alerts + (approved && !w.approved ? 1 : 0) };
}

/** Merge, once nothing blocks it: the plugin asks to confirm first, which the demo's button does. */
export const merge = (w: World): World => (canMerge(w) ? { ...w, merged: true } : w);
/** The plugin offers Merge on green checks and an approval; open comments alone don't stop GitHub (prs.ts, canMerge). */
export const canMerge = (w: World) => !w.merged && w.approved && facts(w).ci === 'passing';
export const refocus = (w: World, focus: Focus): World => ({ ...w, focus: w.focus === focus ? null : focus });

/** #482 as the plugin would see it now. */
export function facts(w: World): PrFacts {
  const failing = CHECKS.filter(k => !w.fixed.includes(k)).length;
  return {
    isDraft: false, stackedOn: null, conflicts: false,
    ci: w.running ? 'pending' : failing ? 'failing' : 'passing', failingChecks: failing,
    reviewDecision: w.approved ? 'APPROVED' : 'CHANGES_REQUESTED',
    unresolvedThreads: THREADS.filter(k => !w.fixed.includes(k)).length,
  };
}
/** The demo's tally: what still blocks #482. */
export const tally = (w: World) => (w.merged ? 0 : blockersOf(facts(w)).length);

const factsOf = (w: World, p: (typeof OPEN)[number]['prs'][number]): PrFacts => (p.number === PR.number ? facts(w) : {
  isDraft: 'isDraft' in p && p.isDraft, stackedOn: ('stackedOn' in p && p.stackedOn) || null, conflicts: false,
  ci: ('ci' in p ? p.ci : 'passing') as Ci, failingChecks: 0, reviewDecision: ('reviewDecision' in p ? p.reviewDecision : null) as Review | null, unresolvedThreads: 0,
});
/** Your open pull requests, whatever the tiles and Done hide: what the tab and the tiles count. */
const open = (w: World) => OPEN.map(g => ({
  repo: g.repo,
  prs: g.prs.filter(p => !(w.merged && p.number === PR.number)).map(p => {
    const f = factsOf(w, p), blockers = blockersOf(f);
    return Object.assign({}, p, { facts: f, blockers, tone: rowTone(f, blockers), draft: f.isDraft });
  }),
}));
export const openCount = (w: World) => open(w).reduce((n, g) => n + g.prs.length, 0);
/** The rows My PRs shows, as the plugin's list draws them: only the picked tile's, without what is set aside. */
export const rows = (w: World) => open(w)
  .map(g => ({ repo: g.repo, prs: g.prs.filter(p => !w.aside.includes(p.number) && (!w.focus || FOCUS[w.focus](p.facts))) }))
  .filter(g => g.prs.length > 0);

/** The Open tab's totals, one per tile. Like the plugin's, they count what is set aside too. */
export function totals(w: World): Record<Focus, number> {
  const all = open(w).flatMap(g => g.prs);
  const n = (k: Focus) => all.filter(p => FOCUS[k](p.facts)).length;
  return { ready: n('ready'), failing: n('failing'), changes: n('changes'), comments: n('comments') };
}

/** Something #482 waits for, in the plugin's plain words (prs.ts, nextMoves). `go` is the tab a click opens. */
export interface Move { id: string; kind: 'check' | 'thread' | 'review' | 'merge'; tone: PrStep['tone']; text: string; where?: string; detail?: string; who?: string; go?: 'checks' | 'comments' }
/** A comment's first readable line, without its Markdown marks. */
const gist = (md: string) => md.split('\n')[0].replaceAll('`', '');
/** Whose move it is on #482: yours first, then everyone else's. The plugin's rule over this one pull request. */
export function nextMoves(w: World): { yours: Move[]; others: Move[] } {
  const yours: Move[] = [], others: Move[] = [];
  if (w.merged) return { yours, others };
  if (canMerge(w)) yours.push({ id: 'merge', kind: 'merge', tone: 'good', text: 'Merge it', detail: 'Everything it needs is done.' });
  const left = FINDINGS.filter(f => !w.fixed.includes(f.key));
  const running = w.running ? CHECKS.filter(k => w.sent.includes(k)) : [];
  // as the plugin lists them: failed checks first, then the comments waiting on you
  for (const { subject: s } of left) if (s.kind === 'check' && !running.includes(s.check.name)) yours.push({ id: `check:${s.check.workflow}/${s.check.name}`, kind: 'check', tone: 'bad', text: `Fix ${s.check.name}`, detail: s.check.annotations[0].message, go: 'checks' });
  for (const { subject: s, who } of left) if (s.kind === 'thread') {
    const t = s.thread;
    yours.push({ id: `thread:${t.id}`, kind: 'thread', tone: 'warn', text: `Answer ${who}`, where: `${t.path.split('/').at(-1)}:${t.line}`, detail: gist(t.comments.at(-1)!.body), go: 'comments' });
  }
  if (!w.approved) others.push({ id: `review:${REVIEWER.who}`, kind: 'review', tone: 'warn', text: `${REVIEWER.who} to review it again`, detail: 'Asked for changes', who: REVIEWER.who });
  if (running.length) others.push({ id: 'running', kind: 'check', tone: 'warn', text: `${running.length} check${running.length === 1 ? '' : 's'} to finish`, who: `${running.length} check${running.length === 1 ? '' : 's'}`, go: 'checks' });
  return { yours, others };
}

/** The prompt key for a set of findings (prData.gen.ts). */
export const promptKey = (keys: FindingKey[]) => inOrder(keys).join('+');

/** What the agent says it did, per finding. The agent is played by the demo; these lines are invented. */
export const AGENT_STEPS: Record<FindingKey, string> = {
  jitter: 'Jitter comes from the delivery id, with a test · retry.ts',
  gone: 'A 410 now stops the retries · dispatcher.ts',
  unit: 'Both retry tests pass · retry.test.ts',
  lint: 'markFailed imported · dispatcher.ts',
};
