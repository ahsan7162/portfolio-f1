// The run block's drawings: a marble run built from the plugin's own controls, large and loose, and the ring that rolls
// through it. What the ring has reached (`at`, the marks it has passed, in order) says what every part shows, so rolling
// back up undoes it. The block (detail/blocks/Run.tsx) measures the parts by their `data-p` and moves the ring.
import type { CSSProperties } from 'react';
import type { RunPart } from './names';
import type { PrStep } from './pr';
import { G, Orb, Pill, Sparks, type GlyphName } from './PrView';

export const MARKS = ['ready', 'r', 'e', 'f', 'u', 'k0', 'k1', 'k2', 'k3', 'fold', 'hour', 'morning', 'monday', 'fri', 'sat', 'sun', 'mon', 'n0', 'n1', 'n2', 'n3', 'n4', 'jira', 'ask', 'said', 'in', 'out', 'home'] as const;
/** Where the ring lands hard enough to feel. */
export const HITS: readonly string[] = ['ready', 'r', 'e', 'f', 'u', 'k0', 'k1', 'k2', 'k3', 'fold', 'monday', 'jira', 'ask', 'home'];
export type Mark = (typeof MARKS)[number];
/** While the ring does a part's job: from one mark to another, each with a head start or a wait in screens. */
export const JOB: Record<RunPart, [Mark, number, Mark, number]> = {
  'pr:ready': ['ready', -0.04, 'ready', 0.24], 'pr:find': ['r', 0, 'u', 0.06], 'pr:keys': ['k0', -0.02, 'k3', 0.12], 'pr:fold': ['fold', -0.24, 'fold', 0.2], 'pr:snooze': ['monday', 0, 'monday', 0.42],
  'pr:new': ['n0', 0, 'n4', 0.1], 'pr:jira': ['jira', 0, 'jira', 0.36], 'pr:ask': ['ask', 0, 'said', 0.06], 'pr:link': ['in', -0.38, 'in', -0.12], 'pr:home': ['out', 0, 'home', 0.2],
};
const by = (at: number, m: Mark) => at > MARKS.indexOf(m);
const flag = (x: boolean) => (x ? '' : undefined);

const steps = (...tones: PrStep['tone'][]): PrStep[] => (['checks', 'review', 'comments', 'merge'] as const).map((key, i) => ({ key, tone: tones[i], text: '' }));
const DRAFT = steps('neutral', 'neutral', 'neutral', 'neutral'), WAITS = steps('good', 'warn', 'good', 'neutral'), CLEAR = steps('good', 'good', 'good', 'good');
const TITLE = 'Add idempotency keys to refunds';
export const toneOf = (at: number) => (by(at, 'mon') ? 'good' : by(at, 'ready') ? 'warn' : 'neutral');

/** What the whole screen does with the ring: it takes the colour of what was just hit, night falls while the ring sleeps
    and Monday comes up. */
export function RunSky({ at }: { at: number }) {
  const wash = by(at, 'home') ? 'home' : by(at, 'out') ? undefined : by(at, 'in') ? 'link' : by(at, 'jira') && !by(at, 'ask') ? 'jira' : by(at, 'ready') && !by(at, 'r') ? 'ready' : undefined;
  return (
    <div className="prd-run-sky" aria-hidden="true"><div>
      <i className="prd-run-wash" data-of={wash} />
      <i className="prd-run-stars" /><span className="prd-run-night-only"><i className="prd-run-shoot" /><i className="prd-run-shoot" /></span><i className="prd-run-moon" /><i className="prd-run-dawn" />
    </div></div>
  );
}

/** Loose letters, each of which can move: `--i` is its place in the text. They are kept in words (an address breaks after a slash). */
export const Letters = ({ text, start = 0 }: { text: string; start?: number }) => text.split(/(?<=[/ ])/).map((w, k, all) => {
  const from = start + all.slice(0, k).join('').length;
  return <span key={`${w}${from}`} className="prd-run-word">{Array.from(w, (c, i) => <i key={`${c}${from + i}`} style={{ '--i': from + i } as CSSProperties}>{c === ' ' ? '\u00a0' : c}</i>)}</span>;
});

/** A stop's title, in two lines that never break anew, as its letters change width. They do what it says in step with the
    ring (`--go`), and the type itself answers to where the page is: thin and narrow far off, heavy and wide on the spot
    (`--here`), most of all beside the ring (`--near`, per letter). */
export function RunTitle({ part, text }: { part: RunPart; text: string }) {
  const middle = Array.from(text.matchAll(/ /g), m => m.index).reduce((best, i) => (Math.max(i, text.length - i) < Math.max(best, text.length - best) ? i : best), text.length);
  return (
    <span className="prd-run-say" data-say={part} aria-hidden="true" style={{ '--n': text.length } as CSSProperties}>
      <span><Letters text={text.slice(0, middle)} /></span>
      <span><Letters text={text.slice(middle + 1)} start={middle + 1} /></span>
    </span>
  );
}

/** The ring before it falls, where a page stands still. */
export const Draft = () => <span className="prd-run-still"><Orb steps={DRAFT} tone="neutral" icon="draft" /></span>;

/** The ring itself: grey as a draft, lit once it is ready, dark while it is snoozed, whole on Monday. */
export function RunRing({ at }: { at: number }) {
  const lit = by(at, 'ready'), whole = by(at, 'mon'), asleep = by(at, 'fri') && !whole;
  return (
    <span className="prd-run-ring" data-asleep={flag(asleep)} data-tone={whole ? 'good' : lit ? 'warn' : 'neutral'}>
      <span className="prd-run-spin"><Orb steps={whole ? CLEAR : lit ? WAITS : DRAFT} tone={whole ? 'good' : lit ? 'warn' : 'neutral'} icon={lit ? 'pr' : 'draft'} /></span>
      <em aria-hidden="true"><i>z</i><i>z</i><i>z</i></em>
    </span>
  );
}

function Ready({ at }: { at: number }) {
  const on = by(at, 'ready');
  return (
    <div className="prd-run-ready">
      <div className="prd-run-btn" data-p="ready" data-on={flag(on)}><span><G n={on ? 'check' : 'eye'} />Ready for review</span></div>
      <p><Pill tone={on ? 'good' : 'neutral'} icon={on ? 'pr' : 'draft'}>{on ? 'Open' : 'Draft'}</Pill>{TITLE}</p>
    </div>
  );
}

// each letter the ring types costs the list one more: `until` is how much of “refu” a title still holds
const ROWS: { title: string; repo: string; until: number; tone: PrStep['tone'] }[] = [
  { title: TITLE, repo: 'acme/payments-api', until: 4, tone: 'good' },
  { title: 'Show saved cards first', repo: 'acme/web-checkout', until: 1, tone: 'warn' },
  { title: 'Prefetch the next page', repo: 'acme/web-checkout', until: 3, tone: 'good' },
  { title: 'Fix the slow tab', repo: 'acme/mobile-app', until: 0, tone: 'bad' },
  { title: 'Retry failed hooks', repo: 'acme/payments-api', until: 2, tone: 'warn' },
];
function Find({ at }: { at: number }) {
  const typed = (['r', 'e', 'f', 'u'] as const).filter(m => by(at, m)).join('');
  return (
    <div className="prd-run-find">
      <div className="prd-run-field" data-p="field"><G n="search" />{typed ? <b>{typed}<i /></b> : <span>Search title, #number, repo or author</span>}</div>
      <ul>
        {ROWS.map((r, i) => (
          <li key={r.title} data-off={flag(typed.length > r.until)} data-hit={flag(typed.length === 4 && i === 0)} style={{ '--i': i } as CSSProperties}>
            {i ? <Orb steps={steps(r.tone, 'good', 'good', 'neutral')} tone={r.tone} /> : <i className="prd-run-hole" />}
            <span>{r.title}<small>{r.repo}</small></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Snooze = ({ at }: { at: number }) => (
  <div className="prd-run-menu" data-p="menu">
    <p><G n="clock" />Snooze</p>
    <span data-p="hour" data-on={flag(by(at, 'hour') && !by(at, 'morning'))}>For 1 hour</span>
    <span data-p="morning" data-on={flag(by(at, 'morning') && !by(at, 'monday'))}>Until tomorrow, 9:00</span>
    <span data-p="monday" data-open={flag(by(at, 'monday'))}>Until Monday, 9:00<b data-p="hatch"><i /><i /></b></span>
  </div>
);

const DAYS: [Mark, string][] = [['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun'], ['mon', 'Mon 9:00']];
/** The weekend as a pipe: the ring goes in on Friday and comes out on Monday. Its back lies under the ring, its glass over it. */
export const RunTube = ({ at }: { at: number }) => (
  <div className="prd-run-tube" data-p="tube">
    <i className="prd-run-night" /><i className="prd-run-glass" />
    <p>{DAYS.map(([m, day]) => <span key={m} data-on={flag(by(at, m))}>{day}</span>)}</p>
  </div>
);

const KEYS: [string, string][] = [['J', 'Down'], ['↵', 'Open'], ['N', 'Next comment'], [']', 'Next one']];
const Keys = ({ at }: { at: number }) => (
  <div className="prd-run-keys">
    {KEYS.map(([k, what], i) => <div key={k} data-on={flag(by(at, `k${i}` as Mark))} style={{ '--i': i } as CSSProperties}><span data-p={`k${i}`}>{k}</span><small>{what}</small></div>)}
  </div>
);

/** A repository and its pull requests, as a stack the ring lands on and squashes flat. */
const Fold = ({ at }: { at: number }) => (
  <div className="prd-run-fold" data-p="stack" data-on={flag(by(at, 'fold'))}>
    <div>
      <p><G n="chev" />acme/web-checkout<b>4</b></p>
      {['Show saved cards first', 'Prefetch the next page', 'Animate the summary', 'Empty the cart after paying'].map((t, i) => <span key={t}><Orb steps={steps('good', i % 2 ? 'good' : 'warn', 'good', 'neutral')} tone={i % 2 ? 'good' : 'warn'} />{t}</span>)}
    </div>
  </div>
);

const EVENTS: [GlyphName, string, boolean][] = [['commit', 'Store the key', false], ['msg', 'mina-k: what if it expires?', false], ['eye', 'Your review', false], ['commit', 'Expire keys after a day', true], ['commit', 'Test the second try', true]];
/** What happened to it, along the rail it rolls down: the commits pushed after your review light up. */
const News = ({ at }: { at: number }) => (
  <div className="prd-run-line" data-p="line">
    {EVENTS.map(([g, what, isNew], i) => (
      <span key={what} data-on={flag(by(at, `n${i}` as Mark))} data-new={flag(isNew)} style={{ '--along': 0.14 + i * 0.185 } as CSSProperties}>
        <i><G n={g} /></i><small>{isNew && <b>New</b>}<em>{what}</em></small>
      </span>
    ))}
  </div>
);

const Jira = ({ at }: { at: number }) => (
  <div className="prd-run-jira" data-p="jira" data-on={flag(by(at, 'jira'))}>
    <div><b>PAY-198</b><span><small>PAY-198<i>In progress</i></small>Refunds can be sent twice</span></div>
  </div>
);

const Ask = ({ at }: { at: number }) => (
  <div className="prd-run-ask" data-on={flag(by(at, 'ask'))} data-said={flag(by(at, 'said'))}>
    <div className="prd-run-item" data-p="ask"><G n="msg" />Explain this PR</div>
    <p>What does it do, and what deserves a close read?</p>
    <p><i /><i /><i /><span>Each refund now carries a key, so a second try finds the first. Read how long a key lives.</span></p>
  </div>
);

/** A link in a thread, as a way through: the ring goes in and the address after it, letter by letter, and over the list
    they come out as the ring and the pull request's title. */
const Link = ({ at }: { at: number }) => (
  <div className="prd-run-link" data-on={flag(by(at, 'in'))}>
    <p>Yes, and every check is green:<b className="prd-run-hoop" data-p="in" /><span data-p="link"><Letters text="github.com/acme/payments-api/pull/479" /></span></p>
  </div>
);

const REST: [string, string, 'warn' | 'bad'][] = [['Show saved cards first', 'Awaiting review', 'warn'], ['Fix the slow tab', 'CI failing (1 check)', 'bad'], ['Retry failed hooks', 'Awaiting review', 'warn']];
function Home({ at }: { at: number }) {
  const home = by(at, 'home');
  return (
    <ul className="prd-run-list">
      <li data-home={flag(home)}>
        <b className="prd-run-hoop" data-p="out" data-on={flag(by(at, 'in') && !home)} />
        <i className="prd-run-hole" data-p="slot"><span className="prd-run-still"><Orb steps={CLEAR} tone="good" /></span>{home && <Sparks />}</i>
        <span><span data-p="title" style={{ '--n': TITLE.length } as CSSProperties}><Letters text={TITLE} /></span><small data-tone={home ? 'good' : 'neutral'}><G n={home ? 'check' : 'clock'} />{home ? 'Approved, ready to merge' : 'Snoozed until Monday, 9:00'}</small></span>
      </li>
      {REST.map(([title, what, tone], i) => (
        <li key={title} style={{ '--i': i } as CSSProperties}>
          <i className="prd-run-hole"><span className="prd-run-rain" data-on={flag(home)}><Orb steps={tone === 'bad' ? steps('bad', 'warn', 'good', 'neutral') : steps('good', 'warn', 'good', 'neutral')} tone={tone} /></span></i>
          <span>{title}<small data-tone={home ? tone : 'neutral'}><G n={tone === 'bad' ? 'x' : 'clock'} />{what}</small></span>
        </li>
      ))}
    </ul>
  );
}

const PARTS = { 'pr:ready': Ready, 'pr:find': Find, 'pr:keys': Keys, 'pr:fold': Fold, 'pr:snooze': Snooze, 'pr:new': News, 'pr:jira': Jira, 'pr:ask': Ask, 'pr:link': Link, 'pr:home': Home } satisfies Record<RunPart, unknown>;
export function RunArt({ part, at }: { part: RunPart; at: number }) {
  const P = PARTS[part];
  return <P at={at} />;
}
