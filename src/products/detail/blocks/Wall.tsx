// A wall of the product's parts, each drawn live on a card in the product's colour, in rows that drift sideways
// along a wall bowed toward the viewer. Scrolling in brings it together: cards rise from the depth as bare screens,
// the middle first, their frames bloom around them, and the rows bend into the bow. Then scrolling speeds the drift,
// pointing at the wall slows it to a stop, and Pause stops it. Decorative and inert: screen readers get the titles once.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { gsap, reducedMotion, ScrollTrigger } from '../../motion';
import { Shot } from '../../stage/Frames';
import type { Media, Product } from '../../types';
import { IconPlayPause } from './icons';
import { Label, SAMPLE, useBlockMotion, type BlockProps } from './shared';
import { arrival, bent, deal, EYE, inSight, RING, wrap } from './wallLayout';
import '../../styles/blocks-visual.css';

const ROWS = 3;
/** Cards a row needs to run past both edges of a wide screen; shorter rows repeat. */
const MIN = 8;
/** Drift, in card widths a second. */
const SPEED = 0.09;
/** Room between cards, as a share of a card's width. */
const GAP = 0.07;
/** How far back a card starts before it arrives, in card widths. */
const DEPTH = 2.6;
/** While a card is pointed at, its screen builds itself again this often, in ms. */
const LOOP = 2800;

export type WallCard = { title: string; media: Media };

/** What a card shows, as a key. */
export const cardKey = (title: string, m: Media) => `${title} ${'live' in m ? m.live : 'src' in m ? m.src : `sample-${m.sample}`}`;

/**
 * The wall's moving state, read on every frame: `at` how far the rows have drifted (card widths), `curve` how bent
 * they are, `arrive` how far the wall has come in (0 to 1). Cards marked `data-held` are being flown in from elsewhere
 * and show only as far as `land` (0 to 1). With reduced motion it stays whole: bent, arrived, still.
 */
export interface WallState { at: number; curve: number; arrive: number; land?: number }

/** A place on the wall: a card, or a landing place that shows whatever card is flown into it (`land` names it). */
export type WallEntry = { card: WallCard } | { land: string };

/**
 * The rows, dealt. Each card is its screen with a frame behind it, which blooms out as the card arrives. A landing
 * place draws the card `landing` gives it, and is marked `data-landing` with its name. A card a mouse rests on builds
 * its screen again and again (a dashboard part draws itself in, an OpenUI reply streams in) until the mouse leaves.
 */
export function WallRows({ rows, product, landing }: { rows: WallEntry[][]; product: Product; landing?: (name: string) => WallCard | null }) {
  const [hot, setHot] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!hot || reducedMotion()) return;
    const t = setInterval(() => setRound((n) => n + 1), LOOP);
    return () => clearInterval(t);
  }, [hot]);
  return (
    <div className="bv-wall-rows" aria-hidden="true">
      {rows.map((row, ri) => (
        // three rows that never move or reorder: the position is the key
        // oxlint-disable-next-line react/no-array-index-key
        <div className="bv-wall-row" key={ri}>
          {row.map((entry, i) => {
            const card = 'card' in entry ? entry.card : landing?.(entry.land);
            if (!card) return null;
            const key = cardKey(card.title, card.media);
            const land = 'land' in entry ? entry.land : undefined;
            const id = `${ri}-${i}`;
            const on = hot === id && !reducedMotion();
            return (
              // a landing place keeps its element when its card changes: the layout holds on to the elements it places
              <div
                className="bv-wall-card" key={land ?? i} data-card={key} data-landing={land} data-hot={on || undefined}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setHot(id); setRound((n) => n + 1); } }}
                onPointerLeave={() => setHot((h) => (h === id ? null : h))}
              >
                <i className="bv-wall-frame bv-tint" />
                <p className="bv-wall-title">{card.title}</p>
                {/* Remade when a landing place changes card, so a drawing is never left half built, and on each round
                    while pointed at, so it builds again. Inert: a card is a picture, never a control. */}
                <div className="bv-wall-screen bv-card-oui" key={on ? `${key} ${round}` : key} inert>
                  <Shot media={card.media} kind={product.kind} build={on} />
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** How far each card is turned (degrees) where it was last laid out: a card flown onto one turns to match it. */
export const TURNS = new WeakMap<Element, number>();

/** Lays the cards out from `state` each time the returned function runs, and again on every resize. */
export function useWallPlace(root: RefObject<HTMLElement | null>, rows: unknown[][], state: RefObject<WallState>) {
  const place = useRef(() => {});
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    // laid out again whenever the rows change
    const rowEls = [...el.querySelectorAll<HTMLElement>('.bv-wall-row')].slice(0, rows.length);
    let geo: { cards: HTMLElement[]; pitch: number; span: number }[] = [];
    let [r, half] = [1, 1];
    place.current = () => {
      const { at, curve, arrive } = state.current;
      geo.forEach((g, ri) => {
        // rows alternate direction, and every other row sits half a card over, like bricks
        const moved = (ri % 2 ? -1 : 1) * at * g.pitch + (ri % 2 ? g.pitch / 2 : 0);
        g.cards.forEach((c, i) => {
          const s = wrap((i + 0.5) * g.pitch - g.span / 2 + moved, g.span);
          const { x, z, turn } = bent(s, r, curve);
          TURNS.set(c, turn);
          const a = arrival(arrive, Math.min(1, Math.abs(s) / half) * 0.8 + ri * 0.1);
          const e = a * (2 - a);
          const back = (1 - e) * DEPTH * g.pitch;
          c.style.transform = `translate3d(${x.toFixed(1)}px,${((1 - e) * 0.25 * g.pitch).toFixed(1)}px,${(z - back).toFixed(1)}px) rotateY(${turn.toFixed(2)}deg) rotateX(${((1 - e) * 14).toFixed(2)}deg)`;
          c.style.opacity = (c.dataset.held !== undefined ? (state.current.land ?? 1) : Math.min(1, e * 1.6)).toFixed(3);
          c.style.setProperty('--b', Math.max(0, (e - 0.45) / 0.55).toFixed(3));
          // a card turned past the side of the ring is out of sight, as on a drum
          const sight = inSight(s, r, curve) ? '' : 'hidden';
          if (c.style.visibility !== sight) c.style.visibility = sight;
        });
      });
    };
    const measure = () => {
      geo = rowEls.map((row) => {
        const cards = [...row.children] as HTMLElement[];
        const pitch = (cards[0]?.offsetWidth ?? 0) * (1 + GAP);
        return { cards, pitch, span: pitch * cards.length };
      });
      const rowsEl = el.querySelector<HTMLElement>('.bv-wall-rows');
      const width = rowsEl?.clientWidth ?? el.clientWidth;
      // a ring sized to the screen, seen from close by, as on the reference
      [r, half] = [RING * width, width / 2];
      if (rowsEl) rowsEl.style.perspective = `${(EYE * r).toFixed(0)}px`;
      place.current();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [root, rows, state]);
  return place;
}

/**
 * The drift: a ticker that moves the rows on while the wall is on screen, faster while the page scrolls, slowing to a
 * stop under a resting mouse, held while `stop` is true. Returns its undo. Lays the wall out on every frame it runs.
 */
export function startDrift(el: HTMLElement, state: RefObject<WallState>, place: RefObject<() => void>, stop: RefObject<boolean>) {
  const boost = { v: 1 };
  const hover = { v: 1 };
  const tick = (_: number, dt: number) => {
    if (!stop.current) state.current.at += (SPEED * boost.v * hover.v * Math.min(dt, 50)) / 1000;
    place.current();
  };
  let on = false;
  const run = (yes: boolean) => {
    if (yes !== on) gsap.ticker[yes ? 'add' : 'remove'](tick);
    on = yes;
  };
  const st = ScrollTrigger.create({
    trigger: el, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => run(self.isActive),
    onUpdate: (self) => {
      const to = 1 + Math.min(6, Math.abs(self.getVelocity()) / 300);
      gsap.to(boost, { v: to, duration: 0.15, overwrite: true, onComplete: () => { gsap.to(boost, { v: 1, duration: 0.8, ease: 'power2.out' }); } });
    },
  });
  run(st.isActive);
  // a mouse resting on the wall slows it to a stop, to read a card; touch never does. The rows are inert, not the
  // wall, so the pointer still reaches it.
  const wall = el.querySelector<HTMLElement>('.bv-wall-rows');
  const slow = (e: PointerEvent) => { if (e.pointerType === 'mouse') gsap.to(hover, { v: 0, duration: 0.9, ease: 'power2.out', overwrite: true }); };
  const go = () => gsap.to(hover, { v: 1, duration: 0.9, ease: 'power2.in', overwrite: true });
  wall?.addEventListener('pointerenter', slow);
  wall?.addEventListener('pointerleave', go);
  return () => {
    run(false);
    st.kill();
    wall?.removeEventListener('pointerenter', slow);
    wall?.removeEventListener('pointerleave', go);
  };
}

/**
 * Where on the screen the wall must be for it to have come together, bent, with any cards flown in landed: as soon as
 * all of it and the note under it are in view, or, for a wall taller than the screen, once its middle is a little above
 * the screen's.
 */
export function landed(rows: HTMLElement) {
  // the note and Pause under the rows are in view too
  const bar = rows.nextElementSibling instanceof HTMLElement ? rows.nextElementSibling : null;
  const below = bar ? bar.offsetHeight + parseFloat(getComputedStyle(bar).marginTop) : 0;
  return { land: rows.offsetHeight + below < innerHeight * 0.95 ? `bottom bottom-=${Math.round(below + 12)}` : 'center 55%' };
}

/** The Pause toggle under a wall. */
export function WallPause({ paused, set }: { paused: boolean; set: (v: boolean) => void }) {
  return (
    <Toggle className="bv-wall-pause bv-rot-btn pp-ib" pressed={paused} aria-label="Pause the wall" data-tip={paused ? 'Play' : 'Pause'} onPressedChange={() => set(!paused)}>
      <IconPlayPause paused={paused} />
    </Toggle>
  );
}

export function Wall({ block, product }: BlockProps<'wall'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const rows = useMemo(() => deal(block.cards, ROWS, MIN), [block.cards]);
  const [paused, setPaused] = useState(false);
  const stop = useRef(false);
  useEffect(() => { stop.current = paused; }, [paused]);
  const state = useRef<WallState>({ at: 0, curve: 1, arrive: 1 });
  const place = useWallPlace(root, rows, state);

  useBlockMotion(root, () => {
    const el = root.current;
    const rowsEl = el?.querySelector<HTMLElement>('.bv-wall-rows');
    if (!el || !rowsEl) return;
    const s = state.current;
    // scrolling in brings the wall together, eased a little behind the scroll
    const set = (p: number) => gsap.to(s, { arrive: p, curve: Math.max(0, (p - 0.5) / 0.5), duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => place.current() });
    // together, and bent, as soon as all of it is in view
    const enter = ScrollTrigger.create({ trigger: rowsEl, start: 'top 95%', end: () => landed(rowsEl).land, onUpdate: (self) => set(self.progress) });
    Object.assign(s, { arrive: enter.progress, curve: Math.max(0, (enter.progress - 0.5) / 0.5) });
    place.current();
    const undo = startDrift(el, state, place, stop);
    return () => {
      undo();
      enter.kill();
      Object.assign(s, { arrive: 1, curve: 1 });
      place.current();
    };
  });

  return (
    <section className="dt-block dt-sec bv-wall" ref={root} aria-labelledby={id}>
      <div className="pp-wrap">
        <Label id={id} aside={SAMPLE}>{block.label}</Label>
        {block.head && <p className="bv-wall-head pp-lede">{block.head}</p>}
      </div>
      <ul className="pp-sr">{block.cards.map((c) => <li key={cardKey(c.title, c.media)}>{c.title}</li>)}</ul>
      <WallRows rows={rows} product={product} />
      <div className="bv-wall-bar pp-wrap">
        <WallPause paused={paused} set={setPaused} />
        {block.note && <p className="bv-wall-note pp-cap">{block.note}</p>}
      </div>
    </section>
  );
}
