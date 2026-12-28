// PR Dashboard drawn in code: the pieces its demo and its blocks (journey, stickers, run, replay) draw with. A lookalike
// of the plugin in bb's dark theme, on its own tokens (MASTER.md); styles in pr-demo.css under `prd-`. Everything
// comes from one ring: a quarter for each stop on the way to a merge, in that stop's colour, closed when all four agree.
import type { CSSProperties, PointerEvent, ReactNode, Ref } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { FINDINGS, PR, THREAD, type FindingKey } from './prSample';
import { blockerTone, leadBlocker, prSteps, readyLabel, saidByStops, type Focus, type Move, type PrFacts, type PrStep, type StopKey, type Tone } from './pr';
import '../styles/pr-demo.css';

// Lucide's icon paths (ISC licence), the set the plugin draws with.
const PATHS = {
  pr: <><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M13 6h3a2 2 0 0 1 2 2v7M6 9v12" /></>,
  draft: <><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M18 6V5M18 11v-1M6 9v12" /></>,
  x: <><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6M9 9l6 6" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
  check: <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>,
  fix: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  msg: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  merge: <><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M6 21V9a9 9 0 0 0 9 9" /></>,
  tick: <path d="M20 6 9 17l-5-5" />,
  cross: <path d="M18 6 6 18M6 6l12 12" />,
  minus: <path d="M5 12h14" />,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  closed: <><circle cx="6" cy="6" r="3" /><path d="M6 9v12M21 3l-6 6M21 9l-6-6M18 11.5V15" /><circle cx="18" cy="18" r="3" /></>,
  go: <path d="M5 12h14m-7-7 7 7-7 7" />,
  bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
  ext: <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />,
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  sliders: <path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4" />,
  refresh: <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5" />,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M20 21a8 8 0 0 0-16 0" /></>,
  chev: <path d="m6 9 6 6 6-6" />,
  back: <path d="M19 12H5m7 7-7-7 7-7" />,
  file: <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4" />,
  diff: <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM9 10h6M12 7v6M9 17h6" />,
  commit: <><circle cx="12" cy="12" r="3" /><path d="M3 12h6M15 12h6" /></>,
  home: <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  grid: <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />,
  book: <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />,
  zap: <path d="M13 2 3 14h9l-1 8 10-12h-9z" />,
  layers: <path d="m12 2 10 5-10 5L2 7zM2 17l10 5 10-5M2 12l10 5 10-5" />,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" /></>,
};
export type GlyphName = keyof typeof PATHS;
export const G = ({ n }: { n: GlyphName }) => <svg className="prd-g" viewBox="0 0 24 24" aria-hidden="true">{PATHS[n]}</svg>;

const TONE_ICON: Record<Tone, GlyphName> = { bad: 'x', warn: 'clock', good: 'check', merged: 'merge', neutral: 'minus' };

export function Pill({ tone, icon, children }: { tone: Tone; icon?: GlyphName | false; children: ReactNode }) {
  const g = icon === false || (!icon && tone === 'neutral') ? undefined : (icon ?? TONE_ICON[tone]);
  return <span className="prd-pill" data-tone={tone}>{g && <G n={g} />}{children}</span>;
}
export const Av = ({ who }: { who: string }) => <span className="prd-av" aria-hidden="true">{who.slice(0, 2)}</span>;

/** Light in the state's colour under the pointer: put `onPointerMove={followPointer}` on what it lies in. */
export const Glow = () => <i className="prd-lit" aria-hidden="true" />;
export function followPointer(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
}

/** Shares of one ring, clockwise from the top. When they all agree they grow into each other and the ring is whole. */
export function Ring({ parts, width = 3 }: { parts: { id: string; n: number; tone: Tone; live?: boolean }[]; width?: number }) {
  const shown = parts.filter(p => p.n > 0), total = shown.reduce((n, p) => n + p.n, 0);
  const whole = shown.every(p => p.tone === shown[0].tone);
  return (
    <svg className="prd-ring" viewBox="0 0 48 48" aria-hidden="true" strokeWidth={width}>
      {shown.map((p, i) => {
        const share = (p.n / total) * 100, start = (shown.slice(0, i).reduce((n, q) => n + q.n, 0) / total) * 100;
        return (
          <circle key={p.id} cx="24" cy="24" r="22" pathLength="100" data-tone={p.tone} data-live={p.live || undefined} data-part={p.id}
            style={whole ? { strokeDasharray: `${share + 0.4} 100`, strokeDashoffset: -start } : { strokeDasharray: `${Math.max(share - 7, 0.5)} 100`, strokeDashoffset: -start - 3.5 }} />
        );
      })}
    </svg>
  );
}
const quarters = (steps: PrStep[]) => steps.map(s => ({ id: s.key, n: 1, tone: s.tone as Tone, live: s.key === 'checks' && s.tone === 'warn' }));
/** Merged: the four quarters turn violet together. */
export const MERGED: PrStep[] = (['checks', 'review', 'comments', 'merge'] as const).map(key => ({ key, tone: 'good', text: 'Merged' }));
const WHOLE = quarters(MERGED).map(p => ({ id: p.id, n: 1, tone: 'merged' as const }));

/** Twelve sparks off a ring, once, as it is merged. */
export const Sparks = ({ n = 12 }: { n?: number }) => <>{Array.from({ length: n }, (_, i) => (
  <i key={i * (360 / n)} className="prd-spark" data-tone={(['merged', 'good', 'warn'] as const)[i % 3]} style={{ '--turn': `${i * (360 / n)}deg`, animationDelay: `${(i % 3) * 60}ms` } as CSSProperties} aria-hidden="true" />
))}</>;

/** A pull request's face: its state's icon in the ring. Under the pointer the ring turns a quarter and the icon tips. */
export function Orb({ steps, tone, icon = 'pr', big, merged }: { steps: PrStep[]; tone: Tone; icon?: GlyphName; big?: boolean; merged?: boolean }) {
  return (
    <span className="prd-orb" data-tone={merged ? 'merged' : tone} data-big={big || undefined} aria-hidden="true">
      <span className="prd-orb-r"><Ring parts={merged ? WHOLE : quarters(steps)} /></span>
      <i className="prd-orb-d" /><G n={merged ? 'merge' : icon} />
      {merged && <Sparks />}
    </span>
  );
}

export const STOP_NAME: Record<StopKey, string> = { checks: 'Checks', review: 'Review', comments: 'Comments', merge: 'Merge' };
const STOP_ICON: Record<PrStep['tone'], GlyphName> = { good: 'tick', bad: 'cross', warn: 'clock', neutral: 'minus' };
export const stopIcon = (s: PrStep): GlyphName => (s.key === 'merge' ? 'merge' : s.key === 'comments' ? 'msg' : STOP_ICON[s.tone]);
/** The line into a stop is green while nothing before it is in the way. */
function open(steps: PrStep[], i: number) {
  const stop = steps.findIndex(s => s.tone === 'bad' || s.tone === 'warn');
  return (stop === -1 || i <= stop) && !(steps[i].key === 'merge' && steps[i].tone === 'neutral');
}
/** The way to a merge: four stops and the line between them. On a pull request's page (`onStop`) a stop opens its tab. */
export function Route({ steps, checks, onStop }: { steps: PrStep[]; checks?: { id: string; n: number; tone: Tone; live?: boolean }[]; onStop?: (k: StopKey) => void }) {
  return (
    <ol className="prd-route">
      {steps.map((s, i) => {
        const face = (
          <>
            <span className="prd-stop-r" data-tone={s.tone}><Ring parts={(s.key === 'checks' && checks) || [{ id: s.key, n: 1, tone: s.tone, live: s.key === 'checks' && s.tone === 'warn' }]} /><G n={stopIcon(s)} /></span>
            <span className="prd-stop-t" data-tone={s.tone}><small>{STOP_NAME[s.key]}</small><b>{s.text}</b></span>
          </>
        );
        return (
          <li key={s.key} data-open={open(steps, i) || undefined}>
            {i > 0 && <i className="prd-line" aria-hidden="true" />}
            {onStop && s.key !== 'merge' ? <button type="button" className="prd-stop" data-stop={s.key} onClick={() => onStop(s.key)}>{face}</button> : <span className="prd-stop" data-stop={s.key}>{face}</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** What a pull request leads with: the blocker that matters most in words, and the rest as dots. */
export function Lead({ blockers, facts, jobs, merged }: { blockers: string[]; facts: PrFacts; jobs?: string[]; merged?: boolean }) {
  const lead = leadBlocker(blockers), tone: Tone = merged ? 'merged' : lead ? blockerTone(lead) : 'good';
  return (
    <span className="prd-why">
      <span className="prd-lead" data-tone={tone}><G n={TONE_ICON[tone]} />{merged ? 'Merged' : lead ?? readyLabel(facts)}</span>
      {jobs && jobs.length > 0 && <span className="prd-jobs">{jobs.join(', ')}</span>}
      {!merged && blockers.filter(b => b !== lead).map(b => <span className="prd-also" key={b} data-tone={blockerTone(b)}>{b}</span>)}
    </span>
  );
}

/**
 * The card a pull request opens with, tinted by its state: the ring, what it is, and the headline beside the four
 * stops. `meta` is what sits under the title.
 */
export function Head({ facts, blockers, ready, title, tag, meta, merged, checks, onStop }: {
  facts: PrFacts; blockers: string[]; ready?: boolean; title: ReactNode; tag: string; meta?: ReactNode; merged?: boolean; checks?: { id: string; n: number; tone: Tone; live?: boolean }[]; onStop?: (k: StopKey) => void;
}) {
  const lead = leadBlocker(blockers), tone: Tone = merged ? 'merged' : lead ? blockerTone(lead) : 'good', steps = prSteps(facts, blockers, ready || !blockers.length);
  const state: [Tone, GlyphName, string] = merged ? ['merged', 'merge', 'Merged'] : facts.isDraft ? ['neutral', 'draft', 'Draft'] : ['good', 'pr', 'Open'];
  return (
    <div className="prd-pr" data-tone={tone} onPointerMove={followPointer}>
      <Glow />
      <div className="prd-pr-top">
        <Orb steps={steps} tone={tone} icon={facts.isDraft ? 'draft' : 'pr'} big merged={merged} />
        <div>
          <p className="prd-state"><Pill tone={state[0]} icon={state[1]}>{state[2]}</Pill>{tag}</p>
          <h3 className="prd-h1">{title}</h3>
          {meta}
        </div>
      </div>
      {!merged && (
        <div className="prd-blk" data-tone={tone}>
          <p><strong key={lead ?? 'ready'}>{lead ?? readyLabel(facts)}</strong>{blockers.filter(b => b !== lead && !saidByStops(b)).map(b => <span className="prd-also" key={b} data-tone={blockerTone(b)}>{b}</span>)}</p>
          <Route steps={steps} checks={checks} onStop={onStop} />
        </div>
      )}
    </div>
  );
}

/** A failed job's name as the plugin's list writes it: "test › unit". */
export const jobName = (k: FindingKey) => {
  const s = FINDINGS.find(f => f.key === k)!.subject;
  return s.kind === 'check' ? `${s.check.workflow} › ${s.check.name}` : k;
};

export interface RowData {
  number: number; title: string; additions: number; deletions: number; updated: string;
  blockers: string[]; tone: Tone; draft: boolean; facts: PrFacts; jobs?: string[];
}
/** A pull request in the list: its ring, what it leads with, and Done, which hides it until something new happens. */
export function Row({ pr, onOpen, onDone, focused, hint }: { pr: RowData; onOpen?: () => void; onDone?: () => void; focused?: boolean; hint?: boolean }) {
  const body = (
    <>
      <Orb steps={prSteps(pr.facts, pr.blockers)} tone={pr.tone} icon={pr.draft ? 'draft' : 'pr'} />
      <span className="prd-row-b">
        <span className="prd-row-t">{pr.title}</span>
        <Lead blockers={pr.blockers} facts={pr.facts} jobs={pr.jobs} />
        <span className="prd-meta"><span>#{pr.number}</span><span className="prd-add">+{pr.additions}</span><span className="prd-del">−{pr.deletions}</span><span>updated {pr.updated}</span></span>
      </span>
    </>
  );
  return (
    <div className="prd-row" data-pr={pr.number} data-glide={pr.number} data-tone={pr.tone} data-focus={focused || undefined} data-hint={hint || undefined} onPointerMove={followPointer}>
      <Glow />
      {onOpen ? <button type="button" className="prd-row-o" onClick={onOpen}>{body}</button> : <div className="prd-row-o">{body}</div>}
      <span className="prd-row-x">
        {onDone ? <button type="button" aria-label={`Done with #${pr.number}`} title="Done: hide until something new happens" onClick={onDone}><G n="tick" /></button> : <G n="tick" />}
        <G n="clock" /><G n="ext" />
      </span>
    </div>
  );
}

const RAIL: GlyphName[] = ['home', 'zap', 'book', 'layers', 'grid'];
/** bb's rail with the My PRs icon and its count of new alerts. */
export const RailMe = ({ badge }: { badge?: number }) => (
  <span className="prd-rail-me"><G n="pr" />{badge ? <span className="prd-badge" key={badge}>{badge}</span> : null}</span>
);
export function Win({ title = 'My PRs', badge, children, over, top, winRef }: { title?: string; badge?: number; children: ReactNode; over?: ReactNode; top?: ReactNode; winRef?: Ref<HTMLDivElement> }) {
  return (
    <div className="prd-win" ref={winRef}>
      <div className="prd-rail" aria-hidden="true">{RAIL.map(n => <G key={n} n={n} />)}<RailMe badge={badge} /><span className="prd-rail-gap" /><G n="gear" /></div>
      <div className="prd-top"><G n="pr" />{title}{top}<span className="prd-top-end"><G n="sliders" /></span></div>
      <div className="prd-page">{children}</div>
      {over}
    </div>
  );
}

export function ListHead({ open: n, merged }: { open: number; merged?: boolean }) {
  const tabs: [string, number, GlyphName, Tone?][] = [['Open', n, 'pr', 'good'], ['Review requested', 3, 'eye'], ['Reviewed', 2, 'check'], ['Assigned', 1, 'user'], ['Merged', merged ? 129 : 128, 'merge', 'merged'], ['Closed', 9, 'closed', 'bad']];
  return (
    <>
      <div className="prd-bar1">
        <div className="prd-seg" aria-hidden="true">{tabs.map(([t, c, g, tone], i) => <span key={t} data-on={i === 0 || undefined}><i data-tone={tone}><G n={g} /></i>{t} <b key={c}>{c}</b></span>)}</div>
        <span className="prd-upd" aria-hidden="true"><G n="bell" /><G n="refresh" /></span>
      </div>
      <div className="prd-bar2" aria-hidden="true">
        <span className="prd-search"><G n="search" />Search title, #number, repo or author<kbd>/</kbd></span>
        <span className="prd-btn"><G n="sliders" />Repos 3</span><span className="prd-upd-t">Updated just now</span>
      </div>
    </>
  );
}

export interface AlertLine { headline: string; detail: string; kind: string }
const alertTone = (a: AlertLine): Tone => (a.kind === 'ci' ? 'bad' : 'neutral');
const TILES: { id: Focus; label: string; icon: GlyphName; tone: Tone }[] = [
  { id: 'ready', label: 'Ready to merge', icon: 'merge', tone: 'good' },
  { id: 'failing', label: 'CI failing', icon: 'x', tone: 'bad' },
  { id: 'changes', label: 'Changes requested', icon: 'diff', tone: 'bad' },
  { id: 'comments', label: 'Unresolved comments', icon: 'msg', tone: 'bad' },
];
/** The Open tab's totals. Press one to see only those pull requests, again to see them all. */
export function Tiles({ totals, focus, onFocus }: { totals: Record<Focus, number>; focus: Focus | null; onFocus: (f: Focus) => void }) {
  return (
    <div className="prd-tiles" role="group" aria-label="Show only" data-picked={focus ? '' : undefined}>
      {TILES.map(({ id, label, icon, tone }) => {
        const n = totals[id], on = focus === id;
        return (
          <Toggle key={id} className="prd-tile" data-tile={id} data-tone={n > 0 || on ? tone : 'neutral'} pressed={on} disabled={n === 0 && !on} onPressedChange={() => onFocus(id)}>
            <G n={icon} /><b key={n}>{n}</b><span>{label}</span>
          </Toggle>
        );
      })}
    </div>
  );
}
export function AlertList({ alerts }: { alerts: AlertLine[] }) {
  return (
    <div className="prd-new">
      <p className="prd-new-h"><G n="bell" />New since you last looked</p>
      {alerts.map(a => <div className="prd-alert" key={a.headline} data-tone={alertTone(a)}><G n={a.kind === 'ci' ? 'x' : 'msg'} /><p><strong>{a.headline}</strong>{a.detail}</p></div>)}
    </div>
  );
}

/** A bb toast. An alert's is its headline and detail with Open; a hand-off's says where it went. */
export function Toast({ tone = 'good', icon = 'check', title, body, action }: { tone?: Tone; icon?: GlyphName; title: string; body?: string; action?: string }) {
  return <div className="prd-toast" data-tone={tone} role="status"><G n={icon} /><div><strong>{title}</strong>{body && <p>{body}</p>}</div>{action && <span className="prd-btn prd-btn--sm">{action}</span>}</div>;
}
export const AlertToast = ({ a }: { a: AlertLine }) => <Toast tone={alertTone(a)} icon={a.kind === 'ci' ? 'x' : 'msg'} title={a.headline} body={a.detail} action="Open" />;

/** A desktop notification, sent through bb's Push notifications plugin: one per check. */
export const Banner = ({ title, body }: { title: string; body: string }) => (
  <div className="prd-banner" role="status"><span className="prd-app-ic">bb</span><div><strong>{title}</strong><p>{body}</p></div><small>now</small></div>
);

const MOVE_ICON: Record<Move['kind'], GlyphName> = { check: 'x', thread: 'msg', review: 'eye', merge: 'merge' };
/** What the pull request waits for, in plain words: a press on a line goes to it. */
export function Moves({ title, moves, onGo, tint }: { title: string; moves: Move[]; onGo: (m: Move) => void; tint?: boolean }) {
  return (
    <section className="prd-moves" data-tone={tint ? moves[0]?.tone ?? 'good' : undefined} aria-label={title}>
      <h4>{title}{tint && moves.length > 0 && <i>{moves.length}</i>}</h4>
      {moves.length === 0 && <p className="prd-move prd-move--none"><span data-tone="good"><G n="check" /></span>Nothing for you to do right now.</p>}
      {moves.map(m => {
        const body = (
          <>
            {m.who ? <Av who={m.who} /> : <span className="prd-move-i" data-tone={m.tone}><G n={m.kind === 'check' && m.tone !== 'bad' ? 'clock' : MOVE_ICON[m.kind]} /></span>}
            <span className="prd-move-t"><b>{m.text}</b>{(m.where || m.detail) && <small>{m.where && <code>{m.where}</code>}{m.detail}</small>}</span>
          </>
        );
        return m.go
          ? <button type="button" className="prd-move" key={m.id} data-move={m.id} onClick={() => onGo(m)}>{body}<G n="go" /></button>
          : <div className="prd-move" key={m.id} data-move={m.id}>{body}</div>;
      })}
    </section>
  );
}

/** A failed job: its errors from the run, and Fix with agent. */
export function CheckCard({ k, done, running, action }: { k: FindingKey; done?: boolean; running?: boolean; action?: ReactNode }) {
  const s = FINDINGS.find(f => f.key === k)!.subject;
  if (s.kind !== 'check') return null;
  const c = s.check;
  const tone = done ? 'good' : running ? 'warn' : 'bad';
  return (
    <div className="prd-card" data-tone={tone} data-k={k}>
      <div className="prd-card-h"><G n={done ? 'check' : running ? 'clock' : 'x'} /><div><strong>{c.name}</strong><small>{c.workflow}</small></div><Pill tone={tone} icon={false}>{done ? 'Passed' : running ? 'Running' : 'Failed'}</Pill></div>
      {!done && !running && <>
        <p>{c.title}</p>
        <div className="prd-anns">{c.annotations.map(a => <p className="prd-ann" key={a.line}><G n="x" /><code>{a.path}:{a.line}</code><span>{a.message}</span></p>)}</div>
        {action && <div className="prd-acts">{action}<span className="prd-btn">View logs<G n="ext" /></span></div>}
      </>}
    </div>
  );
}

/** A review thread: the comment and its replies, who it waits on, and Fix with agent. */
export function ThreadCard({ k, done, action }: { k: FindingKey; done?: boolean; action?: ReactNode }) {
  const s = FINDINGS.find(f => f.key === k)!.subject;
  if (s.kind !== 'thread') return null;
  const t = s.thread;
  const where = t.startLine ? `${t.startLine}–${t.line}` : `${t.line}`;
  const [dir, file] = [t.path.slice(0, t.path.lastIndexOf('/') + 1), t.path.slice(t.path.lastIndexOf('/') + 1)];
  return (
    <div className="prd-card" data-tone={done ? 'good' : 'warn'} data-k={k}>
      <p className="prd-thr-path">{dir}<b>{file}</b>:{where}{done ? <Pill tone="good">Resolved</Pill> : <Pill tone="warn">Waiting on your reply</Pill>}</p>
      {!done && <>
        {t.comments.map(c => <div className="prd-cmt" key={c.id}><Av who={c.author} /><div><small><b>{c.author}</b></small><p>{c.body.split('`').map((x, i) => (i % 2 ? <code key={x}>{x}</code> : x))}</p></div></div>)}
        {action && <div className="prd-acts"><span className="prd-btn"><G n="msg" />Reply</span>{action}</div>}
      </>}
    </div>
  );
}

/** The bb thread on the PR's branch, slid in when work is handed over. */
export function ThreadPanel({ prompt, steps, children }: { prompt: string; steps: { text: string; done: boolean }[]; children?: ReactNode }) {
  return (
    <aside className="prd-thread" aria-label={`bb thread: ${THREAD.title}`}>
      <div className="prd-thread-h">
        <strong><G n="msg" />{THREAD.title}</strong>
        <p><span>{THREAD.project}</span><code>{PR.headRefName}</code><span>the thread on the PR’s branch</span></p>
      </div>
      <div className="prd-thread-b">
        <div className="prd-msg"><pre>{sections(prompt).map(sec => (
          <span className="prd-msg-sec" key={sec.slice(0, 40)}>
            {/* oxlint-disable-next-line react/no-array-index-key -- lines of the prompt, by position */}
            {sec.split('\n').map((l, j) => <span key={j}>{l.startsWith('### ') ? <mark>{l}</mark> : l}{'\n'}</span>)}{'\n'}
          </span>
        ))}</pre></div>
        {steps.map(s => <p className="prd-step" key={s.text} data-live={s.done ? undefined : ''}><G n={s.done ? 'check' : 'clock'} />{s.text}</p>)}
        {children}
      </div>
    </aside>
  );
}

/** A prompt cut into its opening, one block per finding, and its closing line (for marking and revealing). */
export function sections(text: string) {
  const out: string[][] = [[]];
  for (const l of text.split('\n')) {
    if (l.startsWith('### ') || l.startsWith('Work through')) out.push([]);
    out[out.length - 1].push(l);
  }
  return out.map(s => s.join('\n').replace(/\n+$/, '')).filter(Boolean);
}
