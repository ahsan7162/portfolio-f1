import { Fragment, useRef, useState, type CSSProperties, type HTMLAttributes, type RefObject } from 'react';
import { Arrow } from '@/components/Arrow';
import type { SceneApi } from '@/components/archive/scene';
import type { Delta } from '@/content/data';
import type { Teardown } from '@/content/teardown';
import { twoDigits as nn } from '@/lib/format';
import { cn } from '@/lib/utils';
import { motionEnabled } from '@/motion/prefs';
import { Mark } from './logos';
import { Stack } from './Stack';
import { useTeardown } from './useTeardown';
import './project.css';

export type PageEls = {
  pane: RefObject<HTMLDivElement | null>;
  bg?: RefObject<HTMLDivElement | null>;
  bar?: RefObject<HTMLDivElement | null>;
  /** The stack's box, which the archive's Flip moves between card and page. */
  big?: RefObject<HTMLDivElement | null>;
  info?: RefObject<HTMLDivElement | null>;
  close?: RefObject<HTMLButtonElement | null>;
};

type Props = {
  t: Teardown; next: Teardown; prev: Teardown;
  /** Its place in what Previous and Next walk (1-based), and how many. */
  pos: number; total: number;
  onClose: () => void; onStep: (d: 1 | -1) => void;
  /** Seconds before the product plays, once the page is in. */
  autoplay: number;
  els: PageEls;
  closeLabel: string;
  flipId?: string;
  className?: string;
  /** The pane's role and labels, and its key handling. */
  pane?: HTMLAttributes<HTMLDivElement>;
};

/** Display words sized to the column (cqw), less its padding: the longest word fits (Hubot at 125%: ~0.79em a capital on average, M and W wider). */
const fit = (s: string, max: string, whole = false, room = 78): CSSProperties => {
  const longest = whole ? s.length : Math.max(...s.split(/\s+/).map(w => w.length)) + 1;
  return { fontSize: `min(${max}, ${(room / (longest * 0.88)).toFixed(2)}cqw)` };
};
/** The stat, as large as the column's width and the screen's height allow: on desktop a block per word ("10 min" runs to two lines), on phones one line. */
const statSize = (stat: string): CSSProperties => {
  const words = stat.split(' '), longest = Math.max(...words.map(w => w.length)), one = words.length === 1;
  const w = (n: number) => `${(100 / (n * 0.86)).toFixed(2)}cqw`;
  return { '--sd': `min(${one ? '20rem' : '10.5rem'}, ${one ? 31 : 17}svh, ${w(longest)})`, '--sp': `min(${one ? 16 : 11}svh, ${w(stat.length)})` } as CSSProperties;
};
/** A frame's note: the left column on desktop, under the stack on phones. */
const NOTE = 'px-5 md:px-10 lg:w-[42%] lg:px-0 lg:pt-[clamp(5.5rem,14svh,8rem)] lg:pr-12 lg:pl-20';
const FRAME = 'td-frame absolute inset-0 pt-[calc(4rem+2.75rem+var(--stg)+1.25rem)] lg:pt-0';

/** "Ch 01 + 02": the chapters pinned to plate `i` (a flagship's: 0 the product; else window i), if any. */
function chapterRefs(t: Teardown, i: number) {
  const at = (pin: Teardown['chapters'][number]['pin']) => ('layers' in pin ? pin.layers.includes(i) : t.featured ? i === 0 : (pin.panel ?? 0) === i);
  const on = t.chapters.flatMap((c, k) => (at(c.pin) ? [nn(k + 1)] : []));
  return on.length ? [`Ch ${on.join(' + ')}`] : [];
}
/** Each plate's label: its name, then its layer or window, its role and (`refs`) the chapters pinned to it. */
const plateLabels = (t: Teardown, refs: boolean) => (t.featured
  ? [{ name: t.top!, sub: ['Product'].concat(refs ? chapterRefs(t, 0) : []) }].concat(t.layers!.map((l, i) => ({ name: l.name, sub: [`L${i + 1}`].concat(l.role ?? [], refs ? chapterRefs(t, i + 1) : []) })))
  : t.panels!.map((p, i, all) => ({ name: p.name ?? `Panel ${i + 1}`, sub: [`Panel ${i + 1} of ${all.length}`].concat(refs ? chapterRefs(t, i) : []) })));
/** The plate labels at the right of the stage (1280 up), each level with its plate (useTeardown places them). */
function Labels({ plates, attr }: { plates: ReturnType<typeof plateLabels>; attr: string }) {
  return (
    <div data-overlay aria-hidden="true" className="pointer-events-none fixed top-0 right-20 z-20 hidden w-[15rem] xl:block">
      {plates.map(p => (
        <div key={p.name} {...{ [attr]: '' }} className="absolute top-0 left-0 w-full opacity-0">
          <p className="td-lab"><Mark name={p.name} />{p.name}</p>
          <p className="td-k mt-2 !text-[11px]"><Dots parts={p.sub} /></p>
        </div>
      ))}
    </div>
  );
}
/** Parts set as one mono line, red dots between them. */
const Dots = ({ parts }: { parts: string[] }) => parts.map((s, k) => <span key={s}>{k > 0 && <i> · </i>}{s}</span>);

/** A chapter's tag on the rail: the plates it isolates (L1+L2), the product, or the window it points at. */
function railTag(t: Teardown, i: number) {
  const pin = t.chapters[i].pin;
  if ('layers' in pin) return pin.layers.map(n => `L${n}`).join('+');
  return t.featured ? 'Product' : (t.panels![pin.panel ?? 0].name ?? `Panel ${(pin.panel ?? 0) + 1}`);
}

/** What a chapter's shot does, for the phone's thumb row: a layer isolated, a part pinned, a window lifted. */
function thumbNote(t: Teardown, pin: Teardown['chapters'][number]['pin']) {
  if ('layers' in pin) return pin.layers.length > 1 ? 'Isolated' : 'Layer isolated';
  return t.featured ? 'Part pinned' : 'Window lifted';
}

/** Where a chapter's number is pinned, as its label says it: the layers, else the product or the window. (A before-and-after chapter's says what it measures: its title, up to the first comma.) */
function pinLabel(t: Teardown, i: number) {
  const pin = t.chapters[i].pin;
  if ('layers' in pin) return [pin.layers.map(n => t.layers![n - 1].name).join(' + '), railTag(t, i)];
  return t.featured ? [t.top!, 'Product'] : [railTag(t, i)];
}

/** The parts the page names (its stack, layers, their parts, its windows), longest first, to pick out in a chapter's text. */
const named = (t: Teardown) => [...new Set(t.stack.concat((t.layers ?? []).flatMap(l => [l.name].concat(l.items ?? [], l.chips ?? [])), (t.panels ?? []).flatMap(p => (p.name ? [p.name] : []))))]
  .filter(s => s.length > 2).sort((a, b) => b.length - a.length);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A chapter's text with the parts it names set in chalk, as the storyboard sets them. */
function Emph({ text, parts }: { text: string; parts: string[] }) {
  if (!parts.length) return text;
  // Whole words only: "Forecast" doesn't light the start of "forecasting".
  const re = new RegExp(`(?<!\\w)(${parts.map(esc).join('|')})(?!\\w)`, 'gi');
  // Keyed by where each piece starts in the text.
  let at = 0;
  return text.split(re).map((s, k) => { const key = at; at += s.length; return k % 2 ? <b key={key} className="font-medium text-fg">{s}</b> : s; });
}

/**
 * A project as one page that scroll plays and takes apart (Playhead teardown). The product sits
 * on a sticky stage beside the text and comes apart as you read; each highlight is a chapter that
 * pins its number to the part or layer that produced it; the rail at the foot is the run.
 */
export function ProjectPage({ t, next, prev, pos, total, onClose, onStep, autoplay, els, closeLabel, flipId, className, pane }: Props) {
  const { pane: paneRef, bg, bar, close } = els;
  const sub = t.full.replace(t.name, '').replace(/^[:\s]+/, '');
  const btn = 'td-k inline-flex min-h-11 items-center gap-2 px-2 !text-fg transition-opacity duration-(--dur-hit) hover:opacity-70';
  return (
    <div ref={paneRef} data-lenis-prevent {...pane} className={cn('fixed inset-0 overflow-y-auto overscroll-contain text-fg', className)}>
      <div ref={bg} aria-hidden="true" className="pointer-events-none fixed inset-0 bg-carbon" />
      <div ref={bar} data-dhead className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 bg-linear-to-b from-carbon from-55% to-carbon/0 px-5 md:px-10 lg:px-20">
        <p className="td-k flex min-w-0 items-center gap-3.5 max-md:!text-[11px] md:gap-7">
          <span className="td-brand max-md:!text-base">AHSAN<i>.</i></span>
          <span className="whitespace-nowrap tabular-nums"><span className="hidden md:inline">Work <i>·</i> </span>{nn(pos)} / {nn(total)}</span>
          <b className="-ml-1.5 truncate md:ml-0"><i className="md:hidden">· </i>{t.name}</b>
        </p>
        <div className="flex items-center gap-1 md:gap-4">
          <button type="button" onClick={() => onStep(-1)} className={cn(btn, 'max-md:hidden')} aria-label={`Previous project: ${prev.name}`}>
            <span aria-hidden="true" className="inline-block rotate-180"><Arrow /></span><span className="hidden md:inline">Prev</span>
          </button>
          <button type="button" onClick={() => onStep(1)} className={cn(btn, 'max-md:hidden')} aria-label={`Next project: ${next.name}`}>
            <span className="hidden md:inline">Next</span><Arrow />
          </button>
          <span aria-hidden="true" className="td-k hidden px-2 lg:inline">Esc</span>
          <button ref={close} type="button" data-dclose onClick={onClose} aria-label={closeLabel}
            className="group ml-1 grid size-11 place-items-center rounded-full bg-carbon/50 shadow-[inset_0_0_0_1px_rgb(244_244_237/0.28)] transition-shadow duration-(--dur-hit) hover:shadow-[inset_0_0_0_1px_var(--ac2)]">
            <span aria-hidden="true" className="relative block size-3.5 transition-transform duration-(--dur-hit) group-hover:rotate-90">
              <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 rotate-45 bg-fg" />
              <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 -rotate-45 bg-fg" />
            </span>
          </button>
        </div>
      </div>
      <Body key={t.id} {...{ t, next, prev, pos, total, onStep, autoplay, els, flipId, sub, btn }} />
    </div>
  );
}

/** The to-scale track (d3): the before as a hatched run, the after as a red sliver on the same scale, along the foot of the frame. */
function Track({ d, ticks }: { d: Delta; ticks?: string[] }) {
  const max = Math.max(d.from, d.to), before = (100 * d.from) / max;
  const marks = ticks?.length ? ticks.map((s, k) => [s, (before * (k + 1)) / ticks.length] as const) : [[d.fromLabel, before] as const];
  return (
    <div aria-hidden="true" data-track className="relative mt-5 h-[3.75rem] [@media(max-height:720px)]:mt-3 lg:absolute lg:inset-x-20 lg:bottom-[8.25rem] lg:mt-0 lg:h-[4.5rem]">
      {marks.map(([s, at]) => (
        <span key={s} data-tick className={cn('td-k absolute top-0 flex h-[22px] items-start', at > 99 ? 'border-r border-fg/30 pr-2.5' : 'border-l border-fg/30 pl-2.5')}
          style={at > 99 ? { right: 0 } : { left: `${at}%` }}>{s}</span>
      ))}
      <span className="td-hatch absolute top-7 left-0 h-3" style={{ width: `${before}%` }} />
      <span data-line className="absolute top-[33px] left-0 h-[1.5px] origin-left bg-fg" style={{ width: `${before}%` }} />
      <span data-sliver className="absolute top-[25px] left-0 h-[18px] min-w-1 bg-ac2 shadow-[0_0_16px_rgb(255_36_56/0.8)]" style={{ width: `${(100 * d.to) / max}%` }} />
      <p className="td-k absolute bottom-0 left-0 !text-fg"><i>{d.toLabel}</i> <i>·</i> to scale</p>
      <p className="td-k absolute right-0 bottom-0 hidden sm:block">Before <i>·</i> {d.fromLabel}</p>
    </div>
  );
}

function Body({ t, next, prev, pos, total, onStep, autoplay, els, flipId, sub, btn }: Pick<Props, 't' | 'next' | 'prev' | 'pos' | 'total' | 'onStep' | 'autoplay' | 'els' | 'flipId'> & { sub: string; btn: string }) {
  const root = useRef<HTMLDivElement>(null);
  const { big, info } = els;
  const [scenes] = useState(() => new Set<SceneApi>()), [peekScenes] = useState(() => new Set<SceneApi>());
  useTeardown(t, root, autoplay, scenes);
  // The overview labels this project's plates; what's next labels the next project's.
  const plates = plateLabels(t, true), nextPlates = plateLabels(next, false);
  const n = t.highlights.length, parts = named(t);
  const nextSub = next.full.replace(next.name, '').replace(/^[:\s]+/, '');

  // A rail click scrolls the run to its chapter's frame (the middle of its stretch).
  const go = (i: number) => {
    const pane = root.current?.parentElement, run = root.current?.querySelector<HTMLElement>('[data-run]');
    if (!pane || !run) return;
    const frames = [...run.querySelectorAll<HTMLElement>('[data-frame]')].filter(f => f.getClientRects().length > 0);
    const k = frames.indexOf(run.querySelectorAll<HTMLElement>('[data-chapter]')[i]);
    const top = run.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop + ((k + 0.5) * (run.offsetHeight - pane.clientHeight)) / frames.length;
    pane.scrollTo({ top, behavior: motionEnabled() ? 'smooth' : 'auto' });
  };

  return (
    <div ref={root} className="relative">
      {/* The opening shot's light (desktop): a vignette, and a dark foot for the title (no blur: a backdrop filter over the whole screen costs every frame). Lit only while the camera is in. */}
      <div data-shade aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] hidden lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_40%_30%,transparent_50%,rgb(0_0_0/0.6)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--carbon)_0,var(--carbon)_50%,color-mix(in_srgb,var(--carbon)_92%,transparent)_60%,color-mix(in_srgb,var(--carbon)_60%,transparent)_72%,transparent_88%)]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-carbon/80 to-transparent" />
      </div>
      {/* The stage: sticky beside the text on desktop, above it on phones. data-cam is the camera: in on the product, edge to edge, as the page opens. */}
      <div aria-hidden="true" className="td-stage pointer-events-none sticky top-16 z-10 h-[calc(var(--stg)+2.75rem)] bg-carbon lg:z-0 lg:ml-[42%] lg:h-[calc(100svh-4rem)] lg:bg-transparent">
        <div className="absolute inset-0 top-11 bg-[radial-gradient(60%_50%_at_45%_60%,color-mix(in_srgb,var(--ac)_9%,transparent),transparent_70%)] lg:top-0" />
        <div data-cam className="absolute inset-0 top-11 lg:top-0"><Stack t={t} autoplay={autoplay} fly={big} flipId={flipId} scenes={scenes} /></div>
        {/* What's next (d6): the next project's stack, apart, waiting to slide in as this one slides off. */}
        <div data-peek className="absolute inset-0 top-11 lg:top-0"><Stack t={next} scenes={peekScenes} /></div>
        {/* The run on phones (d7): the rail as a progress bar, a tick where each chapter starts, the chapter and how far under it. */}
        <div data-overlay className="absolute inset-x-0 top-0 h-11 px-5 md:px-10 lg:hidden">
          <div className="relative h-3.5">
            <span className="absolute inset-x-0 top-1.5 h-0.5 bg-fg/20" />
            <span data-head className="absolute inset-x-0 top-1.5 h-0.5 origin-left bg-ac2 shadow-[0_0_10px_rgb(255_36_56/0.6)]" style={{ transform: 'scaleX(0)' }} />
            {Array.from({ length: n + 1 }, (_, i) => (
              <span key={i} data-pip className="absolute top-0.5 h-2.5 w-px bg-fg/45 data-[on]:-ml-px data-[on]:w-0.5 data-[on]:bg-ac2" style={{ left: `${(100 * i) / n}%` }} />
            ))}
          </div>
          <div className="mt-2 flex justify-between gap-4">
            <p className="td-k min-w-0 truncate !text-[11px]">
              <span data-at={-1}>Scroll to take it apart <b>↓</b></span>
              {t.highlights.map((h, i) => <span key={h.title} data-at={i} hidden><i>{nn(i + 1)}</i> / {nn(n)} <i>·</i> <b>{h.title.split(/[,:]/)[0]}</b></span>)}
              <span data-at={n} hidden>Up next <i>·</i> {nn((pos % total) + 1)} <i>·</i> <b>{next.name}</b></span>
            </p>
            <p className="td-k !text-[11px] tabular-nums" data-pct>0%</p>
          </div>
        </div>
      </div>

      <div ref={info} className="relative z-[2] lg:-mt-[calc(100svh-4rem)]">
        {/* The title card, set over the product across the full width (desktop), at the foot of the shot. */}
        <section data-intro className="@container relative flex min-h-[62svh] flex-col justify-start px-5 pt-8 pb-16 md:px-10 lg:pt-16 lg:min-h-[calc(100svh-4rem)] lg:justify-end lg:px-20 lg:pb-36">
          <p data-din className="td-k"><Dots parts={[nn(pos), sub, t.where, t.when].filter(Boolean)} /></p>
          <h2 id="projTitle" className="display mt-5 leading-[0.88]" style={{ fontSize: `min(${fit(t.name, '12rem', false, 100).fontSize}, 20svh)` }}>
            <span className="-mb-[0.04em] block overflow-hidden pb-[0.04em]"><span data-title className="block">{t.name}<span className="text-ac2">.</span></span></span>
          </h2>
          <div className="mt-8 grid gap-x-6 gap-y-4 lg:grid-cols-12 lg:items-start">
            <p data-din className="text-[1.375rem] leading-[1.22] font-semibold tracking-[-0.01em] md:text-[1.625rem] lg:col-span-5">{t.headline}</p>
            {t.lede && <p data-din className="max-w-[46ch] text-[17px] leading-[1.55] text-mute lg:col-span-4">{t.lede}</p>}
            <ul data-din className={cn('flex flex-wrap gap-2 lg:justify-end', t.lede ? 'lg:col-span-3' : 'lg:col-span-7')} aria-label={`${t.name} stack`}>
              {t.stack.map(s => <li key={s} className="td-chip"><Mark name={s} />{s}</li>)}
            </ul>
          </div>
        </section>
        {/* The product's beat (desktop): the title card gone, the product whole and centred, playing on a loop, before it comes apart. */}
        <div data-show className="hidden h-svh lg:block" />

        {/* The run: one frame held on the screen while the scroll steps it from the overview through each chapter to what's next. */}
        <div data-run className="td-run relative" style={{ '--f': n + 1 } as CSSProperties}>
          <div className="pointer-events-none sticky top-0 h-svh overflow-hidden">
            {/* The overview (desktop, d2): the title beside the stack, its plates labelled. The intro said it all, so it's hidden from readers. */}
            <div data-frame data-overview aria-hidden="true" className={cn(FRAME, 'hidden lg:block')}>
              <div className={NOTE}><div className="@container">
                <p data-in className="td-k whitespace-nowrap"><Dots parts={[nn(pos), sub, t.where, t.when].filter(Boolean)} /></p>
                <p data-in className="display mt-4 leading-[0.88]" style={fit(t.name, 'min(4.5rem, 9svh)', false, 100)}>{t.name}<span className="text-ac2">.</span></p>
                <p data-in className="mt-[clamp(2rem,9svh,6rem)] text-[1.625rem] leading-[1.22] font-semibold tracking-[-0.01em]">{t.headline}</p>
                {t.lede && <p data-in className="mt-4 max-w-[46ch] text-[17px] leading-[1.55] text-mute">{t.lede}</p>}
                <ul data-in className="mt-7 flex flex-wrap gap-2">{t.stack.map(s => <li key={s} className="td-chip"><Mark name={s} />{s}</li>)}</ul>
              </div></div>
            </div>

            {t.highlights.map((h, i) => (
              <section key={h.title} data-frame data-chapter className={FRAME}>
                <div className={NOTE}><div className="@container">
                  <p data-in className="td-k hidden lg:block"><i>{nn(i + 1)}</i> / {nn(n)}{(h.delta ? [h.title.split(/[,:]/)[0], railTag(t, i)] : pinLabel(t, i)).map(s => <span key={s}><i> · </i>{s}</span>)}</p>
                  {h.delta && <p data-in className="lg:mt-6"><span className="td-was">{h.delta.fromLabel}<s data-strike /></span></p>}
                  <div className="flex flex-wrap items-end gap-x-[18px] gap-y-3 lg:block">
                    <p data-stat className={cn('td-stat whitespace-nowrap lg:whitespace-normal', h.delta ? 'mt-3 lg:mt-[clamp(0.75rem,3svh,1.875rem)]' : 'lg:mt-[clamp(0.75rem,2.4svh,1.25rem)]')} style={statSize(h.delta ? `${h.stat}.` : h.stat)}>
                      {/* A before-and-after chapter's number is its headline: it takes the red full stop. */}
                      {h.stat.split(' ').map((w, k, ws) => <Fragment key={w}>{k > 0 && ' '}<span className="inline-block overflow-hidden pb-[0.02em] lg:block"><span data-w className="inline-block">{w}</span>{h.delta && k === ws.length - 1 && <span data-in aria-hidden="true" className="inline-block">.</span>}</span></Fragment>)}
                    </p>
                    {/* A before-and-after chapter tells it with the struck number and its track; its title stays for readers. */}
                    <h3 data-in className={h.delta ? 'sr-only' : 'display mb-0.5 text-[1.4375rem] leading-[0.94] lg:mt-[clamp(1rem,3svh,1.625rem)] lg:mb-0 lg:text-[clamp(1.5rem,min(3.1vw,5.2svh),2.875rem)] lg:leading-[0.92]'}
                      style={{ flex: `1 0 ${(Math.max(...h.title.split(' ').map(s => s.length)) * 0.84).toFixed(2)}em` }}>{h.title}<span className="text-ac2">.</span></h3>
                  </div>
                  <p data-in className="mt-5 max-w-[30rem] text-base [@media(max-height:720px)]:mt-3 leading-normal text-fg/80 lg:mt-[clamp(0.75rem,2.4svh,1.5rem)] lg:text-lg"><Emph text={h.text} parts={parts} /></p>
                </div></div>
                {h.delta && <div className="px-5 md:px-10 lg:p-0"><Track d={h.delta} ticks={t.chapters[i].scale} /></div>}
              </section>
            ))}

            {/* Up next (d6): the run complete, the next project's title card. */}
            <section data-frame data-next className={FRAME}>
              <div className={NOTE}><div className="@container">
                <p data-in className="td-k hidden lg:block"><b>{nn(pos)} {t.name}</b> <i>·</i> Run complete <i>·</i> {nn(n)} / {nn(n)}</p>
                <p data-in className="display leading-[0.88] whitespace-nowrap lg:mt-4" style={fit(next.name, 'min(7.5rem, 13svh)', false, 105)}>{next.name}<span className="text-ac2">.</span></p>
                {nextSub && <p data-in className="td-k mt-[clamp(1.5rem,6svh,3.5rem)] hidden !text-fg lg:block">{nextSub}</p>}
                <p data-in className="mt-4 text-[1.625rem] leading-[1.22] font-semibold tracking-[-0.01em]">{next.headline}</p>
                {next.lede && <p data-in className="mt-3 hidden max-w-[46ch] text-[17px] leading-[1.55] text-mute lg:block">{next.lede}</p>}
                <ul data-in className="mt-6 hidden flex-wrap gap-2 lg:flex">{next.stack.map(s => <li key={s} className="td-chip"><Mark name={s} />{s}</li>)}</ul>
                <div data-in className="mt-6 lg:mt-7">
                  <button type="button" onClick={() => onStep(1)} className="pointer-events-auto inline-flex min-h-12 items-center gap-3 rounded-full px-5 font-semibold shadow-[inset_0_0_0_1px_rgb(244_244_237/0.28)] transition-shadow duration-(--dur-hit) hover:shadow-[inset_0_0_0_1px_var(--ac2)]">
                    Take {next.name} apart <span aria-hidden="true" className="text-ac2">↓</span>
                  </button>
                </div>
              </div></div>
              <p data-in data-peeknote className="td-k hidden lg:absolute lg:block"><Dots parts={['Up next', `${nn((pos % total) + 1)} / ${nn(total)}`, next.where, next.when].filter(Boolean)} /></p>
            </section>
          </div>
        </div>
      </div>

      {/* Leaders, crops and plate labels: 2D, over the 3D stack, posed every frame. */}
      <svg data-overlay aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-full w-full" fill="none">
        <line data-beamline pathLength={1} strokeDasharray="1" stroke="var(--ac)" strokeWidth="2" opacity="0" style={{ filter: 'drop-shadow(0 0 6px var(--ac))' }} />
        {[0, 1, 2, 3, 4, 5].map(i => <circle key={i} data-beamdot r="4" fill="var(--ac)" opacity="0" style={{ filter: 'drop-shadow(0 0 6px var(--ac))' }} />)}
        <path data-crop stroke="var(--fg)" strokeWidth="1.5" opacity="0" />
        <path data-lead pathLength={1} strokeDasharray="1" stroke="rgb(244 244 237 / 0.55)" strokeWidth="1" opacity="0" />
        <circle data-leadpin r="11" stroke="var(--ac2)" strokeWidth="1" opacity="0" />
        <circle data-leadpin r="4.5" fill="var(--ac2)" opacity="0" />
        {plates.map(p => <path key={p.name} data-lblline stroke="rgb(244 244 237 / 0.4)" strokeWidth="1" opacity="0" />)}
        {plates.map(p => <circle key={p.name} data-lblring r="9" stroke="var(--ac2)" strokeWidth="1" fill="rgb(11 11 12 / 0.6)" opacity="0" />)}
        {plates.map(p => <circle key={p.name} data-lbldot r="3.5" fill="var(--ac2)" opacity="0" />)}
        <path data-peekcrop stroke="var(--fg)" strokeWidth="1.5" opacity="0" />
        {nextPlates.map(p => <path key={p.name} data-plblline stroke="rgb(244 244 237 / 0.4)" strokeWidth="1" opacity="0" />)}
        {nextPlates.map(p => <circle key={p.name} data-plblring r="9" stroke="var(--ac2)" strokeWidth="1" fill="rgb(11 11 12 / 0.6)" opacity="0" />)}
        {nextPlates.map(p => <circle key={p.name} data-plbldot r="3.5" fill="var(--ac2)" opacity="0" />)}
      </svg>
      <Labels plates={plates} attr="data-lbl" />
      <Labels plates={nextPlates} attr="data-plbl" />

      {/* The run (storyboard): a track with a tick per chapter, its name above, the playhead riding it; a readout under its end. */}
      <nav data-overlay aria-label="Chapters" className="fixed inset-x-0 bottom-0 z-20 hidden bg-linear-to-t from-carbon from-55% to-carbon/0 px-20 pt-12 pb-[34px] lg:block">
        <div className="relative h-16">
          <span aria-hidden="true" className="absolute inset-x-0 bottom-4 h-px bg-fg/20" />
          <span aria-hidden="true" data-head className="absolute inset-x-0 bottom-4 h-px origin-left bg-ac2" />
          <ol>
            {t.highlights.map((h, i) => (
              <li key={h.title} className="absolute bottom-4" style={{ left: `${(100 * i) / n}%`, width: `${100 / n}%` }}>
                <button type="button" data-cell onClick={() => go(i)}
                  className="td-k group relative flex h-11 w-full items-start gap-2.5 truncate pl-3.5 text-left !text-[11px] !tracking-[0.1em] transition-colors duration-(--dur-hit) before:absolute before:bottom-0 before:left-0 before:h-4 before:w-px before:bg-fg/40 hover:text-fg data-[on]:text-fg data-[past]:text-fg">
                  <b className="!text-mute group-data-[on]:!text-ac2 group-data-[past]:!text-fg">{nn(i + 1)}</b>
                  <span className="truncate">{h.title} <span className="text-mute/60">{railTag(t, i)}</span></span>
                </button>
              </li>
            ))}
          </ol>
          {/* The playhead: a red needle through the track, a triangle on it. */}
          <span aria-hidden="true" data-tip className="absolute bottom-1 left-0 -ml-px h-7 w-0.5 bg-ac2 shadow-[0_0_18px_rgb(255_36_56/0.7)]">
            <span className="absolute -top-[7px] -left-[5px] h-2 w-3 bg-ac2 [clip-path:polygon(0_0,100%_0,50%_100%)]" />
          </span>
          <p aria-hidden="true" data-readout className="td-k absolute right-0 -bottom-3 !text-[11px] tabular-nums opacity-0">Scroll <b data-pct>0%</b>
            {/* What the shot does once a chapter is up (d4): "L3 · Layer isolated"; before it, what the stack holds. */}
            <span data-at={-1}> <i>·</i> {t.featured ? `${t.layers!.length + 1} layers` : `${t.panels!.length} panels`}</span>
            {t.chapters.map((c, i) => <span key={t.highlights[i].title} data-at={i} hidden> <i>·</i> {railTag(t, i)} <i>·</i> {thumbNote(t, c.pin)}</span>)}
          </p>
          <p aria-hidden="true" data-upnext className="td-k absolute right-0 -bottom-3 !text-[11px] opacity-0">Up next <i>·</i> {nn((pos % total) + 1)} <i>·</i> <b>{next.name}</b> →</p>
          <p aria-hidden="true" data-cue className="td-k absolute right-0 -bottom-3 !text-[11px]">Scroll to run it, and take it apart <b>↓</b></p>
        </div>
      </nav>
      {/* The thumb row (phones, d7): Prev and Next in reach, what the frame shows between them. */}
      <nav data-overlay aria-label="Projects" className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-carbon from-60% to-carbon/0 px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="flex h-11 items-center justify-between gap-2 border-t border-line">
          <button type="button" onClick={() => onStep(-1)} className={cn(btn, '-ml-2')} aria-label={`Previous project: ${prev.name}`}>
            <span aria-hidden="true" className="inline-block rotate-180"><Arrow /></span>Prev
          </button>
          <p aria-hidden="true" className="td-k min-w-0 truncate !text-[11px]">
            <span data-at={-1}>{nn(pos)} / {nn(total)}</span>
            {t.chapters.map((c, i) => <span key={t.highlights[i].title} data-at={i} hidden>{railTag(t, i)} <i>·</i> {thumbNote(t, c.pin)}</span>)}
            <span data-at={n} hidden>Run complete</span>
          </p>
          <button type="button" onClick={() => onStep(1)} className={cn(btn, '-mr-2')} aria-label={`Next project: ${next.name}`}>
            Next<Arrow />
          </button>
        </div>
      </nav>
      {/* The film's grain and vignette over it all, as in every storyboard frame. */}
      <div aria-hidden="true" className="td-grain pointer-events-none fixed inset-0 z-[35]" />
    </div>
  );
}
