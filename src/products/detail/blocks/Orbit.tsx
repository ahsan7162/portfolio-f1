// One example large, in a window with what was asked typed under it, and around it four cards: other parts that kind
// of thing could hold. The headline's words are the tabs: picking one, or the clock, sends the cards away and brings
// the next example's in, while the window builds the next example. With a wall, scrolling on carries the window and
// the cards down into it: they hang on screen while the page moves under them, the window shrinking to a card, and land
// on landing places on the wall as the rest of it rises from the depth. Then the wall bends and drifts.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { gsap, reducedMotion, ScrollTrigger } from '../../motion';
import { Shot } from '../../stage/Frames';
import { HOLD, PauseButton, RotRoot, useCaseMotion } from './Cases';
import { Coded, Label, useBlockMotion, useShowcaseFit, type BlockProps } from './shared';
import { useRotate } from './rotate';
import { cardKey, landed, startDrift, TURNS, useWallPlace, WallPause, WallRows, type WallEntry, type WallState } from './Wall';
import { deal, withLanding } from './wallLayout';
import '../../styles/blocks-visual.css';

/** Where the cards float around the window, in the order an example's `around` fills them: left top, right top, left low, right low. */
const SLOTS = ['l1', 'r1', 'l2', 'r2'];
/**
 * Where each place around the window lands on the wall: the top cards in the top row either side of the middle, the
 * window in the middle of the middle row, the low cards in the bottom row. In card widths from the middle.
 */
const LANDINGS = [
  { row: 0, at: -1.5, slot: 'l1' }, { row: 0, at: 1.5, slot: 'r1' }, { row: 1, at: 0, slot: 'c' },
  { row: 2, at: -1.5, slot: 'l2' }, { row: 2, at: 1.5, slot: 'r2' },
];
/** A phone has room for the middle only: no cards around it, so nothing to fly. */
const NARROW = '(max-width: 760px)';

/**
 * One card on its way down to the wall: how far it goes, how much it grows or shrinks, how far it untilts, and how far
 * it turns (seen from `eye` away) to sit like the card it lands on, which is on the bent wall.
 */
type Flight = { it: HTMLElement; target: HTMLElement; dx: number; dy: number; k: number; tilt: number; turn: number; eye: number };

const smooth = (t: number) => t * t * (3 - 2 * t);

export function Orbit({ block, product }: BlockProps<'orbit'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const ex = block.examples;
  const r = useRotate(root, { count: ex.length, hold: HOLD });
  const rot = useRef(r);
  useEffect(() => { rot.current = r; });
  useCaseMotion(root, r);
  useShowcaseFit(root, { stage: '.bv-orb-stage', top: '.bv-orb-head', end: '.bv-orb-bar' });
  /** The example on the stage: it follows the tabs once the cards that were there have gone. */
  const [shown, setShown] = useState(r.index);
  const swap = useRef<gsap.core.Timeline | null>(null);

  // the wall it opens into, with landing places for the window and the four cards
  const wall = block.wall;
  const rows = useMemo<WallEntry[][]>(() => {
    if (!wall) return [];
    const lands = LANDINGS.map((l) => ({ row: l.row, at: l.at, land: { land: l.slot } }));
    return withLanding<WallEntry, WallEntry>(deal(wall.cards, 3, 8).map((row) => row.map(({ card }) => ({ card }))), lands);
  }, [wall]);
  const landing = (slot: string) => {
    const e = ex[shown];
    if (slot === 'c') return e.card ? { title: e.title, media: e.card } : null;
    return e.around?.[SLOTS.indexOf(slot)] ?? null;
  };
  const state = useRef<WallState>({ at: 0, curve: 1, arrive: 1, land: 1 });
  const place = useWallPlace(root, rows, state);
  const [paused, setPaused] = useState(false);
  const userPaused = useRef(false);
  /** How far the cards have gone down to the wall, 0 to 1: 0 is the orbit as it stands. */
  const down = useRef(0);
  /** True where the cards fly down to the wall; the wall then holds still until they have landed. */
  const flies = useRef(false);
  const stop = useRef(false);
  useEffect(() => {
    userPaused.current = paused;
    stop.current = paused || (flies.current && down.current < 1);
  }, [paused]);

  // A new example: its cards go, then the next example's come (the window builds the new screen as it mounts).
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || r.index === shown) return;
    swap.current?.progress(1);
    // with nothing to animate (a phone, reduced motion) the empty timeline completes on the next tick
    swap.current = gsap.timeline({ onComplete: () => setShown(r.index) });
    if (!reducedMotion() && !matchMedia(NARROW).matches) {
      swap.current
        .to(el.querySelectorAll('.bv-orb-item:not([data-slot="c"]) .bv-orb-body'), { autoAlpha: 0, scale: 0.92, y: '-0.6cqi', duration: 0.3, stagger: 0.04, ease: 'power2.in' }, 0)
        .to(el.querySelector('.bv-orb-item[data-slot="c"] .bv-orb-screen'), { autoAlpha: 0, duration: 0.25, ease: 'power1.in' }, 0);
    }
    // a swap must never be left half done
    return () => { swap.current?.progress(1); };
  }, [r.index, shown]);
  // the next example's cards come in, each time the example on the stage changes (not on the first show)
  const lastShown = useRef(shown);
  useLayoutEffect(() => {
    const el = root.current;
    if (lastShown.current === shown || !el) return;
    lastShown.current = shown;
    if (reducedMotion()) return;
    gsap.timeline()
      .fromTo(el.querySelectorAll('.bv-orb-item:not([data-slot="c"]) .bv-orb-body'), { autoAlpha: 0, scale: 0.9, y: '0.8cqi' }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.55, stagger: 0.07, ease: 'back.out(1.5)', clearProps: 'all' }, 0)
      .fromTo(el.querySelector('.bv-orb-item[data-slot="c"] .bv-orb-screen'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, clearProps: 'all' }, 0);
  }, [shown]);

  useBlockMotion(root, ({ pin }) => {
    const el = root.current;
    const part = el?.querySelector<HTMLElement>('.bv-orb-wall');
    const rowsEl = el?.querySelector<HTMLElement>('.bv-wall-rows');
    const stage = el?.querySelector<HTMLElement>('.bv-orb-stage');
    if (!el || !part || !rowsEl || !stage) return;
    const s = state.current;
    const triggers: ScrollTrigger[] = [];
    // only where there is room for the cards around the window (and a pin would be allowed) do they fly down
    const fly = pin && !matchMedia(NARROW).matches;
    flies.current = fly;

    if (!fly) {
      // the wall comes in on its own, as a wall block does
      const set = (p: number) => gsap.to(s, { arrive: p, curve: Math.max(0, (p - 0.5) / 0.5), duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => place.current() });
      triggers.push(ScrollTrigger.create({ trigger: rowsEl, start: 'top 95%', end: () => landed(rowsEl).land, onUpdate: (self) => set(self.progress) }));
      stop.current = userPaused.current;
      Object.assign(s, { arrive: triggers[0].progress, curve: Math.max(0, (triggers[0].progress - 0.5) / 0.5) });
    } else {
      let flights: Flight[] = [];
      const items = [...el.querySelectorAll<HTMLElement>('.bv-orb-item')];
      const clear = () => {
        for (const f of flights) { delete f.target.dataset.held; f.it.style.translate = f.it.style.scale = f.it.style.rotate = f.it.style.opacity = f.it.style.transform = ''; }
        flights = [];
      };
      // Where each card lands: its landing place, with the wall undrifted and bent, as it stands when they land. Both
      // scroll with the page, so the distance holds while scrolling. Its size comes from its height, which a turn
      // leaves alone.
      const measure = () => {
        clear();
        swap.current?.progress(1);
        const saved = { ...s };
        Object.assign(s, { at: 0, curve: 1, arrive: 1, land: 1 });
        place.current();
        const eye = parseFloat(rowsEl.style.perspective) || 1000;
        flights = items.flatMap((it) => {
          const target = rowsEl.querySelector<HTMLElement>(`[data-landing="${it.dataset.slot}"]`);
          if (!target) return [];
          const [from, to] = [centre(it), centre(target)];
          target.dataset.held = '';
          const k = target.getBoundingClientRect().height / it.offsetHeight;
          return [{ it, target, dx: to.x - from.x, dy: to.y - from.y, k, tilt: parseFloat(getComputedStyle(it).getPropertyValue('--tilt')) || 0, turn: TURNS.get(target) ?? 0, eye }];
        });
        Object.assign(s, saved);
      };
      let home: gsap.core.Tween | null = null;
      const apply = (p: number) => {
        if (p > 0 && down.current === 0) measure();
        down.current = p;
        // Leaving a wall that has drifted: its rows slide home first, where the cards were measured to land, and the
        // landed cards hold until they are there, so none takes off from where its twin is not.
        if (p < 1 && s.at !== 0 && !home) {
          home = gsap.to(s, { at: 0, duration: Math.min(1.2, 0.35 + Math.abs(s.at) * 0.1), ease: 'power2.inOut', onUpdate: () => place.current(), onComplete: () => { home = null; apply(down.current); } });
        }
        // across the page they glide; down it they keep pace with the scroll, so they seem to hang where they are
        // each hands over to its landing place only as it touches down, so the two are never seen apart
        const [e, land] = [smooth(p), home ? 1 : Math.min(1, Math.max(0, (p - 0.95) / 0.05))];
        for (const f of flights) {
          f.it.style.translate = `${(f.dx * e).toFixed(1)}px ${(f.dy * p).toFixed(1)}px`;
          f.it.style.scale = (1 + (f.k - 1) * e).toFixed(4);
          f.it.style.rotate = `${(-f.tilt * e).toFixed(2)}deg`;
          f.it.style.transform = `perspective(${f.eye.toFixed(0)}px) rotateY(${(f.turn * e).toFixed(2)}deg) rotate(var(--tilt, 0deg))`;
          f.it.style.opacity = (1 - land).toFixed(3);
        }
        el.style.setProperty('--down', p.toFixed(3));
        // the wall rises and bends while they fly, so it is a ring by the time it is all in view and they land on it
        Object.assign(s, { arrive: p, land, curve: smooth(Math.min(1, Math.max(0, (p - 0.35) / 0.65))) });
        stop.current = userPaused.current || p < 1;
        rot.current.hold(p > 0);
        place.current();
        if (p === 0) clear();
      };
      Object.assign(s, { at: 0, curve: 0, arrive: 0, land: 0 });
      triggers.push(ScrollTrigger.create({
        trigger: stage, start: 'center 50%', endTrigger: rowsEl, end: () => landed(rowsEl).land,
        onUpdate: (self) => apply(self.progress),
        onRefresh: (self) => { if (self.progress > 0) { measure(); apply(self.progress); } },
      }));
      apply(triggers[0].progress);
    }
    place.current();
    const undo = startDrift(part, state, place, stop);
    return () => {
      undo();
      gsap.killTweensOf(s);
      for (const t of triggers) t.kill();
      for (const it of el.querySelectorAll<HTMLElement>('.bv-orb-item')) it.style.translate = it.style.scale = it.style.rotate = it.style.opacity = it.style.transform = '';
      for (const c of el.querySelectorAll<HTMLElement>('[data-held]')) delete c.dataset.held;
      el.style.removeProperty('--down');
      flies.current = false;
      rot.current.hold(false);
      Object.assign(s, { at: 0, curve: 1, arrive: 1, land: 1 });
      place.current();
    };
  });

  const at = ex[r.index];
  const sentence = `${block.head} ${ex.map((e) => e.word).join(', ').replace(/, ([^,]*)$/, ' or $1')}.`;

  return (
    <RotRoot r={r} root={root} className="dt-block dt-sec pp-wrap bv-orb" aria-labelledby={id} data-rot-state={r.rotating ? 'run' : 'off'}>
      <Label id={id} aside="Redrawn · sample data">{block.label}</Label>
      <div className="bv-orb-head pp-lede">
        <p className="pp-sr">{sentence}</p>
        <span aria-hidden="true">{block.head} </span>
        <TabsList className="bv-orb-words">
          {ex.map((e, i) => (
            <TabsTab
              key={e.word} value={String(i)} id={`${id}-t${i}`} aria-controls={`${id}-p`}
              className="bv-orb-word" data-rot={i} data-on={i === r.index || undefined}
              onClick={() => r.go(i)}
            >
              <span className="bv-orb-word-t">{e.word}<span className="bv-rot-fill" aria-hidden="true" /></span>
            </TabsTab>
          ))}
        </TabsList>
      </div>
      {block.note && <p className="bv-rot-note">{block.note}</p>}
      <div className="bv-orb-stage" role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${r.index}`}>
        {(['c', ...SLOTS] as const).map((slot, k) => {
          const e = ex[shown];
          // the window shows the example; each place around it one of its `around` cards
          const card = slot === 'c' ? null : e.around?.[k - 1];
          if (slot !== 'c' && !card) return null;
          return (
            <div key={slot} className="bv-orb-item" data-slot={slot} aria-hidden={slot === 'c' ? undefined : true}>
              <div className="bv-orb-body">
                <div className="bv-orb-tint bv-tint" aria-hidden="true" />
                <div className="bv-orb-top" aria-hidden="true">
                  <span className="bv-orb-dots"><i /><i /><i /></span>
                  <span className="bv-orb-name">{product.name}</span>
                  <span className="bv-orb-title">{card ? card.title : e.title}</span>
                </div>
                <div className="bv-orb-screen" key={shown}>
                  {card
                    ? <div className="bv-orb-card bv-card-oui"><Shot media={card.media} kind={product.kind} /></div>
                    : <>
                        <div className="bv-orb-full"><Shot media={e.media} kind={product.kind} active={r.inView} /></div>
                        {e.card && <div className="bv-orb-card bv-card-oui"><Shot media={e.card} kind={product.kind} /></div>}
                      </>}
                </div>
              </div>
            </div>
          );
        })}
        {at.ask && (
          <div className="bv-orb-ask" key={r.index} data-case={r.index}>
            <p>
              <span className="pp-sr">{at.ask}</span>
              <span className="bv-rot-ask-t" aria-hidden="true">{at.ask}</span>
            </p>
            <i className="bv-orb-send" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="bv-orb-bar">
        <PauseButton r={r} />
        <p className="bv-orb-cap pp-cap" aria-live="polite">{at.caption && <Coded text={at.caption} />}</p>
      </div>
      {wall && (
        <div className="bv-orb-wall">
          {wall.head && <p className="bv-wall-head pp-lede">{wall.head}</p>}
          <ul className="pp-sr">{wall.cards.map((c) => <li key={cardKey(c.title, c.media)}>{c.title}</li>)}</ul>
          <WallRows rows={rows} product={product} landing={landing} />
          <div className="bv-wall-bar">
            <WallPause paused={paused} set={setPaused} />
            {wall.note && <p className="bv-wall-note pp-cap">{wall.note}</p>}
          </div>
        </div>
      )}
    </RotRoot>
  );
}

/** An element's centre on screen. */
function centre(el: Element) {
  const b = el.getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
}
