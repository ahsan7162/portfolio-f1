import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type Ref, type RefObject } from 'react';
import { flushSync } from 'react-dom';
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
import { Sheet } from './Sheet';
import { N, useProjectView, type View, type ViewCtl } from './useProjectView';
import { useRun } from './useRun';
import '@/components/project/project.css';
import './run.css';

// The All projects screen, in its own code chunk (ArchiveGate), seen two ways (the top bar's switch, kept in
// this browser): the run (storyboard C, with D's one row height), every project newest first, each a museum
// label and its scene, the scroll its playhead; or the sheet (Sheet.tsx), the grid of cards it was before.

/** Where each year starts in the run, newest first. */
const YEARS = RUN.flatMap((e, i) => (i === 0 || RUN[i - 1].year !== e.year ? [{ year: e.year, i }] : []));
const [FIRST, LAST] = [RUN[0].year, RUN.at(-1)!.year];
/** Where row i sits: down the rail (--i ticks) and along the phone's strip (--x of its width). */
const along = (i: number, more?: object) => ({ '--i': i, '--x': i / (N - 1), ...more }) as CSSProperties;

type RowProps = {
  i: number; on: boolean; hidden: boolean;
  scenes: Set<SceneApi>; box: Ref<HTMLDivElement>; tile: Ref<HTMLButtonElement>;
  onOpen: (i: number) => void;
  /** Brings row i under the needle. */
  onFocusRow: (i: number) => void;
};

/** A project in the run: its label (what it is, what it achieved, what it is built with) and its scene. */
const Row = memo(function Row({ i, on, hidden, scenes, box, tile, onOpen, onFocusRow }: RowProps) {
  const { t } = RUN[i], h = t.highlights[0];
  return (
    <li data-runrow={i} data-on={on || undefined} className="run-row">
      <div className="run-label">
        <i aria-hidden="true" />
        <p className="run-no td-k">{nn(i + 1)}{t.featured && <> <i>·</i> <b>Featured</b></>} <i>·</i> {t.when}<span className="run-wh"> <i>·</i> {t.where}</span></p>
        <span aria-hidden="true" className="run-op td-k">Open <Arrow /></span>
        <div className="run-hd">
          {/* Hidden while its page is open: it flew into the page's title (useProjectView). */}
          <h3 className={cn('display run-name', hidden && 'invisible')}>{t.name}<span className="text-ac2">.</span></h3>
        </div>
        {/* What it achieved: the number and what it counts (the leader runs from here to the part it came from). */}
        <p data-lm className="run-got"><b className="run-mark">{h.stat}</b> <span className="run-cap">{h.title}</span></p>
        <p className="run-st td-k">{t.stack.map((s, k) => <span key={s}>{k > 0 && <i> · </i>}{s}</span>)}</p>
        {/* A line on what it is: a flagship's summary, else its first highlight's. */}
        <p className="run-ds">{t.lede || h.text}</p>
      </div>
      {/* Its scene, flat (a stack at rest): the same object the page opens on. */}
      <div aria-hidden="true" className={cn('run-case', hidden && 'invisible')}>
        <Stack t={t} fly={box} flipId={`arch-${i}`} scenes={scenes} windows={false} />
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

type Mode = 'run' | 'sheet';
const KEY = 'v2-projects-view';
const stored = (): Mode => { try { return localStorage.getItem(KEY) === 'sheet' ? 'sheet' : 'run'; } catch { return 'run'; } };
const MODES: { id: Mode; label: string; icon: ReactNode }[] = [
  { id: 'run', label: 'Timeline', icon: <path d="M4 1.5v13M4 4h2.5M4 8h9.5M4 12h2.5" /> },
  { id: 'sheet', label: 'Grid', icon: <path d="M2 2h5v5H2zM9 2h5v5H9zM2 9h5v5H2zM9 9h5v5H9z" /> },
];

type ViewProps = {
  dref: RefObject<HTMLDivElement | null>;
  view: View | null;
  scenes: Set<SceneApi>[];
  refs: { box: Ref<HTMLDivElement>; tile: Ref<HTMLButtonElement> }[];
  boxes: RefObject<(HTMLDivElement | null)[]>;
  onOpen: (i: number) => void;
  /** Hands the project view this view's moves (null when it goes). */
  onCtl: (c: ViewCtl | null) => void;
};

/** The run: the light, the fades, the rail and needle and the leader, fixed while the rows glide under them. */
function Run({ view, scenes, refs, boxes, onOpen, onCtl }: ViewProps) {
  const list = useRef<HTMLOListElement>(null), run = useRun(list, boxes, scenes);
  const { hold, land, handOver, resume } = run;
  useLayoutEffect(() => {
    onCtl({ hold, land, handOver });
    return () => onCtl(null);
  }, [onCtl, hold, land, handOver]);
  // The run takes up its leader and scene again once the page has gone.
  useEffect(() => { if (!view) resume(); }, [view, resume]);

  return (
    <>
      {/* The light the open case stands in, behind the rows. */}
      <div aria-hidden="true" className="pointer-events-none sticky top-0 -mb-[100dvh] h-dvh"><div className="run-bloom" /></div>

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
              <div className="run-head"><p>{N} projects<br />{PLACES.length} places<br />{LAST} to now<span className="text-ac2">.</span></p><p className="td-k mt-4">Newest first</p></div>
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
      </div>

      <ol ref={list} inert={!!view || undefined} aria-label="Projects, newest first" className="run-list">
        {RUN.map((e, i) => (
          <Row key={e.t.id} i={i} on={i === run.at} hidden={view?.origin === i}
            scenes={scenes[i]} box={refs[i].box} tile={refs[i].tile} onOpen={onOpen} onFocusRow={run.go} />
        ))}
      </ol>
    </>
  );
}

export default function ArchiveShowcase({ origin, onClose, dref, wipe }: DialogProps) {
  useDialogIn(dref, origin, wipe);
  const [mode, setMode] = useState(stored);
  const tiles = useRef<(HTMLButtonElement | null)[]>([]), boxes = useRef<(HTMLDivElement | null)[]>([]);
  const [scenes] = useState(() => RUN.map(() => new Set<SceneApi>()));
  const refs = useMemo(() => RUN.map((_, i) => ({
    box: (el: HTMLDivElement | null) => { boxes.current[i] = el; },
    tile: (el: HTMLButtonElement | null) => { tiles.current[i] = el; },
  })), [boxes, tiles]);
  const ctl = useRef<ViewCtl | null>(null);
  const onCtl = useCallback((c: ViewCtl | null) => { ctl.current = c; }, []);
  const { view, open, close, step, els } = useProjectView(dref, { tiles, boxes, ctl });
  // Stable for the rows and cards (memo): the latest open.
  const opener = useRef(open);
  useEffect(() => { opener.current = open; });
  const [onOpen] = useState(() => (i: number) => opener.current(i));
  // The other view, from its top.
  const pick = (m: Mode) => {
    try { localStorage.setItem(KEY, m); } catch { /* no storage: this visit keeps it */ }
    flushSync(() => setMode(m));
    dref.current?.scrollTo({ top: 0 });
  };
  const props = { dref, view, scenes, refs, boxes, onOpen, onCtl };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the dialog keeps Tab inside itself
    <div ref={dref} role="dialog" aria-modal="true" aria-labelledby="archTitle" onKeyDown={e => trapTab(e, e.currentTarget)} data-lenis-prevent
      data-view={mode} className="run fixed inset-0 isolate z-[70] overflow-y-auto overscroll-contain bg-carbon text-fg [scrollbar-width:none]">
      {/* The top bar, over either view: the title, the switch between the views, and the way out. */}
      <div inert={!!view || undefined} className="pointer-events-none sticky top-0 z-20 -mb-[100dvh] h-dvh">
        <div data-dhead className="pointer-events-auto absolute inset-x-0 top-0 flex h-16 items-center justify-between gap-4 px-5 md:px-10 lg:px-20">
          <div className="td-k flex items-center gap-3.5 lg:gap-7">
            <span className="td-brand">AHSAN<i>.</i></span>
            {/* Under 640 px only read out: the brand, the switch and the way out take the bar (the views say where you are). */}
            <h2 id="archTitle" className="td-k whitespace-nowrap max-sm:sr-only">All projects <i>·</i> <b>{N}</b></h2>
          </div>
          <div className="flex items-center gap-3 lg:gap-4">
            <div role="group" aria-label="View" className="flex rounded-full bg-carbon/50 p-1 shadow-[inset_0_0_0_1px_rgb(244_244_237/0.2)]">
              {MODES.map(m => (
                <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => pick(m.id)}
                  className="td-k flex h-9 items-center gap-2 rounded-full px-2.5 transition-colors duration-(--dur-hit) hover:!text-fg aria-pressed:bg-fg/10 aria-pressed:!text-fg lg:px-3.5">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">{m.icon}</svg>
                  <span className="max-lg:sr-only">{m.label}</span>
                </button>
              ))}
            </div>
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

      {mode === 'run' ? <Run {...props} /> : <Sheet {...props} />}

      {view && <ProjectView view={view} els={els} onClose={close} onStep={step} />}
    </div>
  );
}
