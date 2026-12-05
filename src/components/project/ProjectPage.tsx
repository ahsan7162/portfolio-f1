import { useRef, useState, type CSSProperties, type HTMLAttributes, type RefObject } from 'react';
import { Arrow } from '@/components/Arrow';
import type { SceneApi } from '@/components/archive/scene';
import { Bars } from '@/components/dialogs/Bars';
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
const SEC = 'relative flex min-h-[62svh] flex-col justify-center px-5 py-16 md:px-10 lg:min-h-[calc(100svh-4rem)] lg:pb-32 lg:pl-20 lg:pr-12';

/** " · Ch 01 + 02": the chapters pinned to plate `i` (a flagship's: 0 the product; else window i), if any. */
function chapterRefs(t: Teardown, i: number) {
  const at = (pin: Teardown['chapters'][number]['pin']) => ('layers' in pin ? pin.layers.includes(i) : t.featured ? i === 0 : (pin.panel ?? 0) === i);
  const on = t.chapters.flatMap((c, k) => (at(c.pin) ? [nn(k + 1)] : []));
  return on.length ? ` · Ch ${on.join(' + ')}` : '';
}

/** A chapter's tag on the rail: the plates it isolates (L1+L2), the product, or the window it points at. */
function railTag(t: Teardown, i: number) {
  const pin = t.chapters[i].pin;
  if ('layers' in pin) return pin.layers.map(n => `L${n}`).join('+');
  return t.featured ? 'Product' : (t.panels![pin.panel ?? 0].name ?? `Panel ${(pin.panel ?? 0) + 1}`);
}

/** Where a chapter's number is pinned, as its label says it: the layers, else the window or the product. */
function pinLabel(t: Teardown, i: number) {
  const pin = t.chapters[i].pin;
  if ('layers' in pin) return pin.layers.map(n => `L${n} ${t.layers![n - 1].name}`).join(' + ');
  return t.featured ? t.top! : (t.panels![pin.panel ?? 0].name ?? t.name);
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
        <p className="td-k flex min-w-0 items-center gap-4 md:gap-7">
          <span className="td-brand">AHSAN<i>.</i></span>
          <span className="tabular-nums">Work <i>·</i> {nn(pos)} / {nn(total)}</span>
          <b className="hidden truncate sm:inline">{t.name}</b>
        </p>
        <div className="flex items-center gap-1 md:gap-4">
          <button type="button" onClick={() => onStep(-1)} className={btn} aria-label={`Previous project: ${prev.name}`}>
            <span aria-hidden="true" className="inline-block rotate-180"><Arrow /></span><span className="hidden md:inline">Prev</span>
          </button>
          <button type="button" onClick={() => onStep(1)} className={btn} aria-label={`Next project: ${next.name}`}>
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
      <Body key={t.id} {...{ t, next, pos, total, onStep, autoplay, els, flipId, sub }} />
    </div>
  );
}

function Body({ t, next, pos, total, onStep, autoplay, els, flipId, sub }: Pick<Props, 't' | 'next' | 'pos' | 'total' | 'onStep' | 'autoplay' | 'els' | 'flipId'> & { sub: string }) {
  const root = useRef<HTMLDivElement>(null);
  const { big, info } = els;
  const [scenes] = useState(() => new Set<SceneApi>());
  useTeardown(t, root, autoplay, scenes);
  // Each plate's label: its name, layer, role and the chapters pinned to it.
  const plates = t.featured ? [{ name: t.top!, sub: 'The product' }, ...t.layers!.map((l, i) => ({ name: l.name, sub: `L${i + 1}${l.role ? ` · ${l.role}` : ''}` }))]
    .map((p, i) => ({ ...p, sub: `${p.sub}${chapterRefs(t, i)}` }))
    : t.panels!.map((p, i, all) => ({ name: p.name ?? `Panel ${i + 1}`, sub: `Panel ${i + 1} of ${all.length}${chapterRefs(t, i)}` }));
  const n = t.highlights.length;

  // A rail click scrolls its chapter to where it pins (just above the middle).
  const go = (i: number) => {
    const pane = root.current?.parentElement, sec = root.current?.querySelectorAll<HTMLElement>('[data-chapter]')[i];
    if (!pane || !sec) return;
    const top = sec.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop - 64;
    pane.scrollTo({ top, behavior: motionEnabled() ? 'smooth' : 'auto' });
  };

  return (
    <div ref={root} className="relative">
      {/* The opening shot's light (desktop): a vignette, and a dark, blurred foot for the title. Lit only while the camera is in. */}
      <div data-shade aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1] hidden lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_40%_30%,transparent_50%,rgb(0_0_0/0.6)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,var(--carbon)_0,color-mix(in_srgb,var(--carbon)_90%,transparent)_50%,transparent_72%)] backdrop-blur-[6px] [mask-image:linear-gradient(to_top,#000_50%,transparent_72%)]" />
        <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-carbon/80 to-transparent" />
      </div>
      {/* The stage: sticky beside the text on desktop, above it on phones. data-cam is the camera: in on the product, edge to edge, as the page opens. */}
      <div aria-hidden="true" className="td-stage pointer-events-none sticky top-16 z-10 h-[42svh] bg-carbon lg:z-0 lg:ml-[42%] lg:h-[calc(100svh-4rem)] lg:bg-transparent">
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_45%_60%,color-mix(in_srgb,var(--ac)_9%,transparent),transparent_70%)]" />
        <div data-cam className="absolute inset-0"><Stack t={t} autoplay={autoplay} fly={big} flipId={flipId} scenes={scenes} /></div>
        <span className="absolute inset-x-0 bottom-0 h-px bg-line lg:hidden"><span data-head className="block h-full origin-left bg-ac2" /></span>
      </div>

      <div ref={info} className="relative z-[2] lg:-mt-[calc(100svh-4rem)]">
        {/* The title card, set over the product across the full width (desktop), at the foot of the shot. */}
        <section data-intro className="@container relative flex min-h-[62svh] flex-col justify-center px-5 py-16 md:px-10 lg:min-h-[calc(100svh-4rem)] lg:justify-end lg:px-20 lg:pb-36">
          <p data-din className="td-k">{[nn(pos), sub, t.where, t.when].filter(Boolean).map((s, i) => <span key={s}>{i > 0 && <i> · </i>}{s}</span>)}</p>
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
        <div data-show className="hidden h-[130svh] lg:block" />

        <div className="@container lg:w-[42%]">

        <div data-chapters>
          {t.highlights.map((h, i) => (
            <section key={h.title} data-chapter className={SEC}>
              <p className="label"><span className="text-ac2">{nn(i + 1)}</span> / {nn(n)} · {pinLabel(t, i)}</p>
              {h.delta && <p className="display mt-8 text-[clamp(1.5rem,3.2vw,2.75rem)] text-mute line-through decoration-ac2 decoration-[0.08em]">{h.delta.fromLabel}</p>}
              <p className={cn('display leading-[0.86] whitespace-nowrap text-ac2', h.delta ? 'mt-3' : 'mt-8')} style={fit(h.stat, '9rem', true)}><span data-stat className="inline-block whitespace-pre">{h.stat}</span></p>
              <h3 className="display mt-8 text-[clamp(1.5rem,2.4vw,2.4rem)] leading-[0.95]">{h.title}<span className="text-ac2">.</span></h3>
              <p className="mt-5 max-w-[44ch] text-[17px] leading-relaxed text-mute">{h.text}</p>
              {h.delta && <Bars d={h.delta} />}
            </section>
          ))}
        </div>

        <section data-next className={SEC}>
          <p className="label">Up next · {nn((pos % total) + 1)} / {nn(total)}</p>
          <p className="display mt-6 leading-[0.9]" style={fit(next.name, '6rem')}>{next.name}<span className="text-ac2">.</span></p>
          <p className="mt-6 text-xl font-semibold font-stretch-semi-expanded">{next.headline}</p>
          <div><button type="button" onClick={() => onStep(1)} className="btn btn-primary mt-10">Open {next.name} <Arrow /></button></div>
        </section>
        </div>
      </div>

      {/* Leaders, crops and plate labels: 2D, over the 3D stack, posed every frame. */}
      <svg data-overlay aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 h-full w-full" fill="none">
        <line data-beamline pathLength={1} strokeDasharray="1" stroke="var(--ac)" strokeWidth="2" opacity="0" style={{ filter: 'drop-shadow(0 0 6px var(--ac))' }} />
        <path data-lead pathLength={1} strokeDasharray="1" stroke="var(--ac2)" strokeWidth="1" opacity="0" />
        {[0, 1, 2, 3, 4, 5].map(i => <circle key={i} data-beamdot r="4" fill="var(--ac)" opacity="0" style={{ filter: 'drop-shadow(0 0 6px var(--ac))' }} />)}
        <path data-crop stroke="var(--fg)" strokeWidth="1.5" opacity="0" />
        <circle data-leadpin r="10" stroke="var(--ac2)" strokeWidth="1" opacity="0" />
        <circle data-leadpin r="3.5" fill="var(--ac2)" opacity="0" />
        {plates.map(p => <line key={p.name} data-lblline stroke="rgb(244 244 237 / 0.35)" strokeWidth="1" opacity="0" />)}
        {plates.map(p => <circle key={p.name} data-lblring r="5" stroke="var(--ac2)" strokeWidth="1" fill="var(--carbon)" opacity="0" />)}
      </svg>
      {plates.length > 0 && (
        <div data-overlay aria-hidden="true" className="pointer-events-none fixed top-0 right-20 z-20 hidden w-[15rem] xl:block">
          {plates.map(p => (
            <div key={p.name} data-lbl className="absolute top-0 left-0 w-full opacity-0">
              <p className="display text-[1.2rem] leading-tight">{p.name}</p>
              <p className="label mt-1 truncate">{p.sub}</p>
            </div>
          ))}
        </div>
      )}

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
          <p aria-hidden="true" data-readout className="td-k absolute right-0 -bottom-3 !text-[11px] tabular-nums opacity-0">Scroll <b data-pct>0%</b> <i>·</i> {t.featured ? `${t.layers!.length + 1} layers` : `${t.panels!.length} panels`}</p>
          <p aria-hidden="true" data-cue className="td-k absolute right-0 -bottom-3 !text-[11px]">Scroll to run it, and take it apart <b>↓</b></p>
        </div>
      </nav>
    </div>
  );
}
