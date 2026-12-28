// The journey block's drawings: one ring that travels down the page with the scroll, and the four parts of the plugin
// beside it, one for each quarter: the checks and their re-run, a diff to comment on and a verdict that lands as a
// stamp, the threads, and the branch on its way into main. What is done in a part is what the ring shows. The block
// (detail/blocks/Journey.tsx) moves the ring and plays a part by itself when the reader scrolls past without a press.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Checkbox } from '@ui-sdk/react/checkbox';
import { Radio, RadioGroup } from '@ui-sdk/react/radio';
import { Slide } from '../detail/blocks/shared';
import { blockersOf, blockerTone, leadBlocker, prSteps, readyLabel, type PrFacts, type StopKey, type Tone } from './pr';
import { Av, G, MERGED, Ring, Sparks, STOP_NAME, stopIcon, type GlyphName } from './PrView';

const VERDICTS = { Comment: 'Commented', Approve: 'Approved', 'Request changes': 'Changes requested' } as const;
type Verdict = keyof typeof VERDICTS;
export interface JourneyState {
  checks: 'failed' | 'running' | 'passed';
  verdict: Verdict | null;
  /** The author pushed after the verdict: it has to be looked at again. */
  pushed: boolean;
  /** Threads still open, by index. */
  left: number[];
  updated: boolean;
  merge: 'idle' | 'armed' | 'merged';
  deleted: boolean;
}
export const STUCK: JourneyState = { checks: 'failed', verdict: null, pushed: false, left: [0, 1], updated: false, merge: 'idle', deleted: false };
export type SetJourney = (f: (s: JourneyState) => JourneyState) => void;

const factsOf = (s: JourneyState): PrFacts => ({
  isDraft: false, stackedOn: null, conflicts: false, failingChecks: s.checks === 'failed' ? 2 : 0,
  ci: ({ failed: 'failing', running: 'pending', passed: 'passing' } as const)[s.checks],
  reviewDecision: s.pushed || !s.verdict || s.verdict === 'Comment' ? 'REVIEW_REQUIRED' : s.verdict === 'Approve' ? 'APPROVED' : 'CHANGES_REQUESTED',
  unresolvedThreads: s.left.length,
});
/** The pull request's four stops as the page opens: stuck. */
export const STUCK_STEPS = prSteps(factsOf(STUCK));
/** A stop finished, as scrolling past it leaves it. */
export const DONE: Record<StopKey, (s: JourneyState) => JourneyState> = {
  checks: s => (s.checks === 'passed' ? s : { ...s, checks: 'passed' }),
  review: s => (s.verdict === 'Approve' && !s.pushed ? s : { ...s, verdict: 'Approve', pushed: false }),
  comments: s => (s.left.length ? { ...s, left: [] } : s),
  merge: s => (s.merge === 'merged' ? s : { ...s, merge: 'merged' }),
};
/** The same stop as it was before, for a reader on the way back up. */
export const UNDONE: Record<StopKey, (s: JourneyState) => JourneyState> = {
  checks: s => ({ ...s, checks: STUCK.checks }),
  review: s => ({ ...s, verdict: STUCK.verdict, pushed: STUCK.pushed }),
  comments: s => ({ ...s, left: STUCK.left }),
  merge: s => ({ ...s, updated: STUCK.updated, merge: STUCK.merge, deleted: STUCK.deleted }),
};

/** The ring. `on` is the quarter whose chapter is on screen: it swells, and the words inside are its own. */
export function JourneyRing({ s, on, turn }: { s: JourneyState; on: StopKey | null; turn: Ref<HTMLSpanElement> }) {
  const f = factsOf(s), blockers = blockersOf(f), lead = leadBlocker(blockers), merged = s.merge === 'merged';
  const steps = prSteps(f, blockers), stop = merged ? undefined : steps.find(x => x.key === on);
  const tone: Tone = merged ? 'merged' : stop ? stop.tone : lead ? blockerTone(lead) : 'good';
  const said = merged ? 'Merged' : stop ? stop.text : lead ?? readyLabel(f);
  return (
    <div className="prd prd-jr" data-tone={tone} data-on={merged ? undefined : on ?? undefined}>
      <i className="prd-jr-light" aria-hidden="true" />
      <div className="prd-jr-c">
        <span className="prd-jr-r" ref={turn}><Ring width={2.4} parts={(merged ? MERGED : steps).map(x => ({ id: x.key, n: 1, tone: merged ? 'merged' as const : x.tone, live: x.key === 'checks' && s.checks === 'running' }))} /></span>
        {merged && <Sparks n={24} />}
        <div className="prd-jr-in">
          <p className="prd-jr-pr"><G n={merged ? 'merge' : stop ? stopIcon(stop) : 'pr'} />{stop ? STOP_NAME[stop.key] : 'acme/mobile-app#340'}</p>
          <p className="prd-jr-lead" key={said} aria-live="polite">{said}</p>
          <p className="prd-jr-n">{merged ? 'into main' : `${steps.filter(x => x.tone === 'good').length} of 4 clear`}</p>
        </div>
      </div>
    </div>
  );
}

const JOBS: { flow: string; name: string; error?: string; at?: string }[] = [
  { flow: 'test', name: 'unit', error: 'expected 12 to be 8', at: 'haptics.test.ts:14' }, { flow: 'ci', name: 'lint', error: '‘success’ is never used', at: 'haptics.ts:7' },
  { flow: 'test', name: 'e2e' }, { flow: 'ci', name: 'typecheck' }, { flow: 'ci', name: 'build' }, { flow: 'security', name: 'audit' },
];
/** Six jobs as lamps. A re-run sets the two red ones spinning, then turns them over in green one after the other. */
function Checks({ s, set }: PartProps) {
  const later = useRef(0);
  useEffect(() => { // a re-run takes its time, whoever pressed it
    if (s.checks !== 'running') return;
    later.current = window.setTimeout(() => set(DONE.checks), 1900);
    return () => clearTimeout(later.current);
  }, [s.checks, set]);
  return (
    <>
      <ul className="prd-lamps" aria-live="polite">
        {JOBS.map((j, i) => {
          const tone = !j.error || s.checks === 'passed' ? 'good' : s.checks === 'running' ? 'warn' : 'bad';
          return (
            <li key={j.name} data-tone={tone} data-wide={!!j.error || undefined} style={{ '--i': i } as CSSProperties}>
              <span className="prd-lamp" key={tone}><G n={tone === 'good' ? 'tick' : tone === 'warn' ? 'refresh' : 'cross'} /></span>
              <p><small>{j.flow}</small><b>{j.name}</b></p>
              {j.error && <p className="prd-lamp-err" data-gone={tone !== 'bad' || undefined}><code>{j.at}</code>{j.error}</p>}
            </li>
          );
        })}
      </ul>
      <div className="prd-part-acts">
        <button type="button" className="prd-btn prd-btn--solid prd-big-btn" disabled={s.checks === 'running'} onClick={() => set(x => ({ ...x, checks: x.checks === 'passed' ? 'failed' : 'running' }))}><G n="refresh" />{s.checks === 'passed' ? 'Break them again' : s.checks === 'running' ? 'Running' : 'Re-run failed jobs'}</button>
      </div>
    </>
  );
}

const CODE = Object.entries(['export function tap(kind: Tap) {', '  if (!navigator.vibrate) return;', '  const ms = kind === "add" ? 12 : 6;', '  navigator.vibrate(ms);', '}', '', 'export function success() {', '  navigator.vibrate([10, 40, 18]);', '}']);
/** A diff to drag across, and the verdict: a stamp that lands on it. */
function Review({ s, set }: PartProps) {
  const [range, setRange] = useState<[number, number]>([2, 3]);
  const [said, setSaid] = useState(true);
  const [seen, setSeen] = useState(false);
  const from = useRef<number | null>(null);
  const [a, b] = [Math.min(...range), Math.max(...range)];
  useEffect(() => {
    const up = () => { if (from.current !== null) { from.current = null; setSaid(true); } };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, []);
  return (
    <>
      <div className="prd-code">
        <p className="prd-code-h"><G n="diff" /><code>src/haptics.ts</code><span className="prd-add">+9</span>
          <Checkbox className="prd-toy-tick" checked={seen} onCheckedChange={() => setSeen(!seen)}><i><G n="tick" /></i>Viewed</Checkbox>
        </p>
        <div className="prd-code-fold" data-shut={seen || undefined} inert={seen}>
          <div>
            {CODE.map(([n, c], i) => (
              <div key={n}>
                <button type="button" className="prd-code-l" data-on={(i >= a && i <= b) || undefined} aria-label={`Comment on line ${i + 1}`}
                  onPointerDown={e => { if (e.pointerType !== 'mouse') return; from.current = i; setSaid(false); setRange([i, i]); }}
                  onPointerEnter={() => { if (from.current !== null) setRange([from.current, i]); }}
                  onClick={e => { if (e.detail === 0 || (e.nativeEvent as PointerEvent).pointerType !== 'mouse') { setRange([i, i]); setSaid(true); } }}><i>{i + 1}</i><code>{c || ' '}</code><b><G n="msg" /></b></button>
                {said && i === b && <p className="prd-code-say" key={`${a}-${b}`}><Av who="you" /><span>{a === b ? `Line ${a + 1}` : `Lines ${a + 1} to ${b + 1}`}<b>Could these come from one table?</b></span></p>}
              </div>
            ))}
          </div>
        </div>
        {s.verdict && <span className="prd-stamp" key={s.verdict} data-old={s.pushed || undefined} data-tone={s.verdict === 'Approve' ? 'good' : s.verdict === 'Comment' ? 'neutral' : 'bad'}>{VERDICTS[s.verdict]}</span>}
        {s.pushed && <p className="prd-pushed" data-tone="warn"><G n="refresh" />New commits since you approved</p>}
      </div>
      <div className="prd-part-acts">
        <RadioGroup className="prd-toy-seg prd-verdicts" aria-label="Your review" value={s.verdict ?? ''} onValueChange={o => set(x => ({ ...x, verdict: o as Verdict, pushed: false }))}>
          <Slide />{(Object.keys(VERDICTS) as Verdict[]).map(o => <Radio key={o} value={o}>{o}</Radio>)}
        </RadioGroup>
        <button type="button" className="prd-btn prd-btn--ghost" disabled={s.verdict !== 'Approve' || s.pushed} onClick={() => set(x => ({ ...x, pushed: true }))}><G n="commit" />What if they push?</button>
      </div>
    </>
  );
}

const TALKS = [
  { who: 'mina-k', at: 'haptics.ts:3', body: 'Is 12 ms enough to feel on an older phone?', reply: 'Tried it on three. It is.' },
  { who: 'priya-n', at: 'cart.tsx:88', body: 'Should this stay quiet when the phone is muted?', reply: 'Yes, it checks that first now.' },
];
/** Two threads as speech bubbles: reply, and they wait on them; resolve, and they pop. */
function Comments({ s, set }: PartProps) {
  const [told, setTold] = useState<number[]>([]);
  return (
    <>
      <div className="prd-talks" aria-live="polite">
        {TALKS.map((t, i) => {
          const gone = !s.left.includes(i), answered = told.includes(i);
          return (
            <div className="prd-talk" key={t.who} data-gone={gone || undefined} inert={gone} data-tone={answered ? 'neutral' : 'warn'}>
              <p className="prd-bub"><Av who={t.who} /><span><small>{t.who} · {t.at}</small>{t.body}</span></p>
              {answered && <p className="prd-bub prd-bub--you"><span>{t.reply}</span></p>}
              <div>
                {!answered && <button type="button" className="prd-btn" onClick={() => setTold([...told, i])}><G n="msg" />Reply</button>}
                <button type="button" className="prd-btn" onClick={() => set(x => ({ ...x, left: x.left.filter(k => k !== i) }))}><G n="check" />Resolve</button>
                <small key={String(answered)}>{answered ? `Waiting on ${t.who}` : 'Waiting on your reply'}</small>
              </div>
              {[0, 1, 2, 3, 4, 5].map(k => <i key={k} className="prd-pop" style={{ '--k': k } as CSSProperties} aria-hidden="true" />)}
            </div>
          );
        })}
        <p className="prd-hush" data-on={!s.left.length || undefined}><G n="tick" />All clear</p>
      </div>
      <div className="prd-part-acts">
        <button type="button" className="prd-btn prd-btn--ghost" disabled={s.left.length === 2} onClick={() => { setTold([]); set(x => ({ ...x, left: [0, 1] })); }}><G n="back" />Bring them back</button>
      </div>
    </>
  );
}

/** What each write asks before it is done, as the plugin asks. */
const SURE = {
  merge: { say: 'Confirm squash and merge', icon: 'merge', does: { merge: 'merged' } }, arm: { say: 'Confirm merge when ready', icon: 'merge', does: { merge: 'armed' } },
  update: { say: 'Confirm update', icon: 'refresh', does: { updated: true } }, drop: { say: 'Confirm delete', icon: 'cross', does: { deleted: true } },
} as const satisfies Record<string, { say: string; icon: GlyphName; does: Partial<JourneyState> }>;
/** The branch and main, drawn: update it from main, merge it, and delete it. */
function Merge({ s, set }: PartProps) {
  const merged = s.merge === 'merged', ready = !blockersOf(factsOf(s)).length;
  const [asked, setAsk] = useState<keyof typeof SURE | null>(null);
  const ask = asked && merged === (asked === 'drop') ? asked : null; // scrolled past, it merged by itself
  const later = useRef(0);
  useEffect(() => {
    if (s.merge !== 'armed') return;
    later.current = window.setTimeout(() => set(DONE.merge), 1800);
    return () => clearTimeout(later.current);
  }, [s.merge, set]);
  return (
    <>
      <div className="prd-graph" data-updated={s.updated || merged || undefined} data-merged={merged || undefined} data-deleted={s.deleted || undefined}>
        <svg viewBox="0 0 640 250" aria-hidden="true">
          <path className="prd-gm" d="M16 196H624" />
          <path className="prd-gu" pathLength="1" d="M250 196C290 196 290 74 330 74" />
          <path className="prd-gb" pathLength="1" d="M70 196C120 196 120 74 170 74H440" />
          <path className="prd-gj" pathLength="1" d="M440 74C500 74 500 196 560 196" />
          {[70, 160, 250].map(x => <circle key={x} className="prd-gd" cx={x} cy="196" r="8" />)}
          {[180, 260, 350, 440].map((x, i) => <circle key={x} className="prd-gc" style={{ '--i': i } as CSSProperties} cx={x} cy="74" r="8" />)}
          <circle className="prd-gx" cx="560" cy="196" r="13" />
          <circle className="prd-gw" cx="560" cy="196" r="13" />
        </svg>
        <code className="prd-gl">{s.deleted ? 'deleted' : 'haptics'}</code><code className="prd-gl prd-gl--main">main</code>
      </div>
      <div className="prd-part-acts" aria-live="polite">
        {ask ? <>
          <button type="button" className="prd-btn prd-btn--solid prd-big-btn prd-merge" onClick={() => { setAsk(null); set(x => ({ ...x, ...SURE[ask].does })); }}><G n={SURE[ask].icon} />{SURE[ask].say}</button>
          <button type="button" className="prd-btn prd-btn--ghost" onClick={() => setAsk(null)}>Cancel</button>
        </> : merged ? <button type="button" className="prd-btn prd-big-btn" disabled={s.deleted} onClick={() => setAsk('drop')}><G n="cross" />{s.deleted ? 'Branch deleted' : 'Delete branch'}</button> : <>
          <button type="button" className="prd-btn prd-btn--solid prd-big-btn" onClick={() => (s.merge === 'armed' ? set(x => ({ ...x, merge: 'idle' })) : setAsk(ready ? 'merge' : 'arm'))}><G n="merge" />{ready ? 'Squash and merge' : s.merge === 'armed' ? 'Merging once it can' : 'Merge when ready'}</button>
          <button type="button" className="prd-btn" disabled={s.updated} onClick={() => setAsk('update')}><G n="refresh" />{s.updated ? 'Up to date' : 'Update branch'}</button>
        </>}
      </div>
    </>
  );
}

interface PartProps { s: JourneyState; set: SetJourney }
const PARTS: Record<StopKey, (p: PartProps) => ReactNode> = { checks: Checks, review: Review, comments: Comments, merge: Merge };
export function JourneyPart({ stop, ...p }: PartProps & { stop: StopKey }) {
  const P = PARTS[stop];
  return <div className="prd prd-part" data-part={stop}><P {...p} /></div>;
}
