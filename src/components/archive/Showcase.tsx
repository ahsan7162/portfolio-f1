import { memo, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react';
import { Arrow } from '@/components/Arrow';
import type { DialogProps } from '@/components/dialogs/DialogFrame';
import { useDialogIn } from '@/components/dialogs/useDialogIn';
import { Stack } from '@/components/project/Stack';
import { PLACES, RUN } from '@/content/run';
import { trapTab } from '@/lib/focus';
import { twoDigits as nn } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ProjectView } from './ProjectView';
import type { SceneApi } from './scene';
import { N, useProjectView } from './useProjectView';
import { useRun } from './useRun';
import '@/components/project/project.css';
import './run.css';

// The All projects screen as the run (storyboard d1-d7), in its own code chunk (ArchiveGate): every
// project newest first, each a museum label and its glass case; the scroll is the playhead.

/** Where each year starts in the run, newest first. */
const YEARS = RUN.flatMap((e, i) => (i === 0 || RUN[i - 1].year !== e.year ? [{ year: e.year, i }] : []));
const [FIRST, LAST] = [RUN[0].year, RUN.at(-1)!.year];
/** The head of the run: on the rail (desktop), over the first case (phone). */
const HEAD = <><p>{N} projects<br />{PLACES.length} places<br />{LAST} to now<span className="text-ac2">.</span></p><p className="td-k mt-4">Newest first</p></>;
/** Where row i sits: down the rail (--i ticks) and along the phone's strip (--x of its width). */
const along = (i: number, more?: object) => ({ '--i': i, '--x': i / (N - 1), ...more }) as CSSProperties;

type RowProps = {
  i: number; on: boolean;
  /** Its windows built (archive): the case at the needle and its neighbours. */
  full: boolean;
  hidden: boolean;
  scenes: Set<SceneApi>; box: Ref<HTMLDivElement>; tile: Ref<HTMLButtonElement>;
  posed: (i: number) => void; onOpen: (i: number) => void;
  /** Brings row i under the needle. */
  onFocusRow: (i: number) => void;
};

/** A project in the run: its label (number, name, when and where, lead mark, caption, stack) and its case. */
const Row = memo(function Row({ i, on, full, hidden, scenes, box, tile, posed, onOpen, onFocusRow }: RowProps) {
  const { t } = RUN[i], h = t.highlights[0];
  // A case's plates take its pose as they are built (its windows come and go with `full`).
  // oxlint-disable-next-line react/exhaustive-effect-dependencies -- `full` rebuilds the plates
  useLayoutEffect(() => { posed(i); }, [full, posed, i]);
  return (
    <li data-runrow={i} data-on={on || undefined} className="run-row">
      <div className="run-label">
        <i aria-hidden="true" />
        <p className="run-no td-k">{nn(i + 1)}{t.featured && <> <i>·</i> <b>Featured</b></>}</p>
        <span aria-hidden="true" className="run-op td-k">Open <Arrow /></span>
        <div className="run-hd">
          <h3 className="run-name">{t.name}<span className="text-ac2">.</span></h3>
          <p className="td-k">{t.when}<span className="run-wh"> <i>·</i> {t.where}</span></p>
        </div>
        <b data-lm aria-hidden="true" className="run-mark">{h.stat}</b>
        <p className="run-cap">{h.title}</p>
        <p className="run-st td-k">{t.stack.map((s, k) => <span key={s}>{k > 0 && <i> · </i>}{s}</span>)}</p>
      </div>
      <div aria-hidden="true" className={cn('run-case', hidden && 'invisible')}>
        <Stack t={t} fly={box} flipId={`arch-${i}`} scenes={scenes} windows={full} />
      </div>
      {/* The whole row opens its page. */}
      <button type="button" ref={tile} data-cursor="view" aria-label={`Open ${t.name}`} onClick={() => onOpen(i)}
        onFocus={e => { if (e.currentTarget.matches(':focus-visible')) onFocusRow(i); }}
        className="absolute inset-0 z-[1] outline-none" />
      {/* The end of the run (d5): where it stands, and the way back to the newest. */}
      {i === N - 1 && (
        <div className="run-end td-k">
          <span>{nn(N)} / {nn(N)} <i>·</i> {LAST}</span>
          <button type="button" onClick={() => onFocusRow(0)} className="!text-fg transition-opacity duration-(--dur-hit) hover:opacity-70">Back to {FIRST} <span aria-hidden="true">↑</span></button>
        </div>
      )}
    </li>
  );
});

export default function ArchiveShowcase({ origin, onClose, dref, wipe }: DialogProps) {
  useDialogIn(dref, origin, wipe);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]), boxes = useRef<(HTMLDivElement | null)[]>([]);
  const [scenes] = useState(() => RUN.map(() => new Set<SceneApi>()));
  const refs = useMemo(() => RUN.map((_, i) => ({
    box: (el: HTMLDivElement | null) => { boxes.current[i] = el; },
    tile: (el: HTMLButtonElement | null) => { tiles.current[i] = el; },
  })), [boxes, tiles]);
  const run = useRun(dref, boxes, scenes);
  const { view, open, close, step, els } = useProjectView(dref, { tiles, boxes, fold: run.fold, land: run.land, handOver: run.handOver });
  const { resume } = run;
  // The windows of the cases near the needle are built in a render that yields (React's deferred), not in the step's own.
  const near = useDeferredValue(run.at);
  // The run lifts its case again once the page has gone.
  useEffect(() => { if (!view) resume(); }, [view, resume]);
  // Stable for the rows (memo): the latest open.
  const opener = useRef(open);
  useEffect(() => { opener.current = open; });
  const [onOpen] = useState(() => (i: number) => opener.current(i));

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the dialog keeps Tab inside itself
    <div ref={dref} role="dialog" aria-modal="true" aria-labelledby="archTitle" onKeyDown={e => trapTab(e, e.currentTarget)} data-lenis-prevent
      className="run fixed inset-0 isolate z-[70] overflow-y-auto overscroll-contain bg-carbon text-fg [scrollbar-width:none]">
      {/* The light the open case stands in, behind the rows. */}
      <div aria-hidden="true" className="pointer-events-none sticky top-0 -mb-[100dvh] h-dvh"><div className="run-bloom" /></div>

      {/* The run's chrome, fixed while the rows glide under it: the top bar, the rail and needle, the leader. */}
      <div inert={!!view || undefined} className="pointer-events-none sticky top-0 z-10 -mb-[100dvh] h-dvh">
        <div aria-hidden="true" className="run-ft absolute inset-x-0 top-0 bg-linear-to-b from-carbon from-55% to-carbon/0" />
        <div aria-hidden="true" className="run-fb absolute inset-x-0 bottom-0 bg-linear-to-t from-carbon from-15% to-carbon/0" />
        <nav aria-label="Years and places" className="run-rail">
          <i aria-hidden="true" className="run-rl" />
          <div data-trk aria-hidden="true" className="run-trk">
            {RUN.map((e, i) => <i key={e.t.id} className="run-tk" style={along(i)} />)}
            {PLACES.map(p => <i key={p.name} data-stint={p.name} className="run-bd" style={{ top: `calc(${p.from} * var(--rail) - 12 * var(--u))`, height: `calc(${p.n - 1} * var(--rail) + 24 * var(--u))` }} />)}
          </div>
          <div className="run-labs">
            <div data-trk className="run-trk">
              <div className="run-head">{HEAD}</div>
              {YEARS.map((y, k) => (
                <button key={y.year} type="button" data-yr={y.year} onClick={() => run.go(y.i)} className="run-yr td-k"
                  style={along(y.i, { '--al': k === 0 ? '0%' : k === YEARS.length - 1 ? '-100%' : '-50%' })}>{y.year}</button>
              ))}
              {PLACES.map(p => (
                <button key={p.name} type="button" data-stint={p.name} onClick={() => run.go(p.from)} className="run-plc" style={{ top: `calc(${p.from} * var(--rail))` }}>{p.name}<b>{p.n}</b></button>
              ))}
            </div>
          </div>
          <i aria-hidden="true" className="run-dn" />
          <i aria-hidden="true" className="run-nd" />
          <p aria-hidden="true" className="run-ro"><span data-yy className="run-yy">{FIRST}</span><span data-pp className="run-pp">{RUN[0].place}</span><span data-no className="td-k">01 / {nn(N)}</span></p>
        </nav>
        {/* The leader: crop and ring on the part, square turns back to the lead mark. */}
        <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
          <g data-leads style={{ opacity: 0 }}>
            <path stroke="var(--fg)" strokeWidth="1.5" opacity="0" />
            <path pathLength={1} strokeDasharray="1" strokeDashoffset="1" stroke="rgb(244 244 237 / 0.55)" strokeWidth="1" />
            <circle r="11" stroke="var(--ac2)" strokeWidth="1" opacity="0" />
            <circle r="4.5" fill="var(--ac2)" opacity="0" />
          </g>
        </svg>
        <div data-dhead className="pointer-events-auto absolute inset-x-0 top-0 flex h-16 items-center justify-between gap-4 px-5 md:px-10 lg:px-20">
          <div className="td-k flex items-center gap-3.5 lg:gap-7">
            <span className="td-brand">AHSAN<i>.</i></span>
            <h2 id="archTitle" className="td-k whitespace-nowrap">All projects <i>·</i> <b>{N}</b></h2>
          </div>
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="td-k hidden lg:inline">Esc</span>
            <button type="button" data-dclose onClick={onClose} aria-label="Close all projects"
              className="group grid size-11 place-items-center rounded-full bg-carbon/50 shadow-[inset_0_0_0_1px_rgb(244_244_237/0.28)] transition-shadow duration-(--dur-hit) hover:shadow-[inset_0_0_0_1px_var(--ac2)]">
              <span aria-hidden="true" className="relative block size-3.5 transition-transform duration-(--dur-hit) group-hover:rotate-90">
                <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 rotate-45 bg-fg" />
                <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 -rotate-45 bg-fg" />
              </span>
            </button>
          </div>
        </div>
        <div aria-hidden="true" className="td-grain absolute inset-0" />
      </div>

      {/* The head of the run on a phone, over the first case (its rail is a strip). */}
      <div className="run-phd">{HEAD}</div>
      <ol inert={!!view || undefined} aria-label="Projects, newest first" className="run-list">
        {RUN.map((e, i) => (
          <Row key={e.t.id} i={i} on={i === run.at} full={Math.abs(i - near) <= 1} hidden={view?.origin === i}
            scenes={scenes[i]} box={refs[i].box} tile={refs[i].tile} posed={run.posed} onOpen={onOpen} onFocusRow={run.go} />
        ))}
      </ol>

      {view && <ProjectView view={view} els={els} onClose={close} onStep={step} />}
    </div>
  );
}
