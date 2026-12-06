import { memo, useLayoutEffect, useRef, type Ref, type RefObject } from 'react';
import { Arrow } from '@/components/Arrow';
import { Stack } from '@/components/project/Stack';
import { RUN } from '@/content/run';
import { cn } from '@/lib/utils';
import { gsap } from '@/motion/gsap';
import type { SceneApi } from './scene';
import { useCardReveal } from './useCardReveal';
import type { View, ViewCtl } from './useProjectView';

// All projects as the sheet, the grid view (the contact sheet All projects was before the run): every project
// a card with its scene, in rows of two and three on a six-column grid.
/** Rows [3,3] [2,2,2] [3,3] [2,2,2] [2,2,2]. shortcut: laid out for 13; a 14th card would sit alone, give it a row then. */
const SPAN = [3, 3, 2, 2, 2, 3, 3, 2, 2, 2, 2, 2, 2].map(n => (n === 3 ? 'lg:col-span-3' : 'lg:col-span-2'));

type CardProps = { i: number; hidden: boolean; scenes: Set<SceneApi>; box: Ref<HTMLDivElement>; tile: Ref<HTMLButtonElement>; onOpen: (i: number) => void };

const Card = memo(function Card({ i, hidden, scenes, box, tile, onOpen }: CardProps) {
  const { t, year, place } = RUN[i];
  return (
    <li data-card={i} className={SPAN[i] ?? 'lg:col-span-2'}>
      <button type="button" ref={tile} onClick={() => onOpen(i)} data-cursor="view"
        className="group relative block h-full w-full border border-line bg-graphite text-left transition-colors duration-(--dur-hit) hover:border-ac2/60">
        {/* Its scene, flat; the box is what opens into the page (hidden while it is open). */}
        <div ref={box} aria-hidden="true" data-box data-flip-id={`arch-${i}`} className={cn('sheet-case relative aspect-[16/10] overflow-hidden border-b border-line bg-carbon', hidden && 'invisible')}>
          <div data-drift className="relative h-full w-full"><Stack t={t} scenes={scenes} windows={false} /></div>
        </div>
        <span className="block p-5 md:p-6">
          <span data-cardtxt className="label block">{year}, {place}</span>
          <span data-cardtxt className="mt-3 block text-lg font-semibold font-stretch-semi-expanded">{t.name}</span>
          <span data-cardtxt className="mt-2 block text-sm leading-relaxed text-mute">{t.headline}</span>
          <span data-cardtxt className="mt-4 flex items-center justify-between gap-4 text-sm">
            <span className="truncate font-mono text-xs text-mute">{t.stack.join(', ')}</span>
            <span className="shrink-0 font-semibold text-ac2">Open <span aria-hidden="true" className="inline-block transition-transform duration-(--dur-split) ease-out-expo group-hover:translate-x-1.5"><Arrow /></span></span>
          </span>
        </span>
      </button>
    </li>
  );
});

type SheetProps = {
  dref: RefObject<HTMLDivElement | null>;
  view: View | null;
  scenes: Set<SceneApi>[];
  refs: { box: Ref<HTMLDivElement>; tile: Ref<HTMLButtonElement> }[];
  boxes: RefObject<(HTMLDivElement | null)[]>;
  onOpen: (i: number) => void;
  /** Hands the project view the sheet's moves (null when it goes). */
  onCtl: (c: ViewCtl | null) => void;
};

export function Sheet({ dref, view, scenes, refs, boxes, onOpen, onCtl }: SheetProps) {
  const landed = useRef(new Set<number>()), wrap = useRef<HTMLDivElement>(null);
  useCardReveal(wrap, { scenes, landed });
  useLayoutEffect(() => {
    onCtl({
      hold: () => {},
      // Behind the page, the card it closes into comes on screen, landed at once if the arrows reached one not yet revealed.
      land: i => {
        const root = dref.current, box = boxes.current[i];
        if (!root || !box) return;
        const r = box.getBoundingClientRect();
        if (r.bottom < 64 || r.top > innerHeight) root.scrollBy({ top: r.top - (innerHeight - r.height) / 2 });
        if (!landed.current.has(i)) {
          landed.current.add(i);
          gsap.set(box.closest('[data-card]'), { opacity: 1, clearProps: 'transform' });
        }
      },
    });
    return () => onCtl(null);
  }, [onCtl, dref, boxes]);

  return (
    <>
      {/* The cards pass under the top bar. */}
      <div aria-hidden="true" className="pointer-events-none sticky top-0 z-10 -mb-24 h-24 bg-linear-to-b from-carbon from-60% to-carbon/0" />
      <div ref={wrap} className="mx-auto max-w-[1400px] px-4 pt-28 pb-12 md:px-8">
        <p className="display text-display-section">All projects</p>
        <p className="mt-3 text-mute">Everything I have shipped, {RUN.at(-1)!.year} to now. Open one to see what it did.</p>
        <ul inert={!!view || undefined} aria-label="Projects, newest first" className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-6">
          {RUN.map((e, i) => <Card key={e.t.id} i={i} hidden={view?.origin === i} scenes={scenes[i]} box={refs[i].box} tile={refs[i].tile} onOpen={onOpen} />)}
        </ul>
      </div>
    </>
  );
}
