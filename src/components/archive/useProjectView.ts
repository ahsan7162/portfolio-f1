import { useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { RUN } from '@/content/run';
import { Flip, gsap } from '@/motion/gsap';
import { playOnceDrawn } from '@/motion/playOnceDrawn';
import { motionEnabled } from '@/motion/prefs';
import { DUR, EASE } from '@/motion/tokens';

export const N = RUN.length;
/** Opening and closing a project: one shape between its scene in the run and the page. */
export const MORPH = { duration: 0.55, ease: EASE.out };

/** origin: the scene the view opened from (hidden while it is open); sel: the project shown. */
export type View = { origin: number; sel: number };

/** What the view under the page (the run or the sheet) does as a project opens and closes. */
export type ViewCtl = {
  /** Holds it still while a project is open. */
  hold: () => void;
  /** Brings project i where the page can shrink back into it, at once. */
  land: (i: number) => void;
  /** What else moves as a project opens (the run's hand-over), if anything. */
  handOver?: () => gsap.core.Timeline | null;
};

type Cases = {
  tiles: RefObject<(HTMLButtonElement | null)[]>;
  boxes: RefObject<(HTMLDivElement | null)[]>;
  /** The view on screen hands its moves here. */
  ctl: RefObject<ViewCtl | null>;
};

/**
 * The run's name grows into the page's title (d6), and back on close: a copy of the title, set where the
 * name is, at its size and wrapped as it is (its width grows with it, so its lines break as the title's
 * by the end), flies with the product while the name and the title wait unseen (the title's own rise is
 * skipped). Not from a title the page has scrolled away. `land` shows them both and drops the copy.
 */
function flyName(name: HTMLElement | null | undefined, title: HTMLElement | null | undefined, into: HTMLElement | null, back = false) {
  const line = title?.querySelector<HTMLElement>('[data-title]');
  if (!name || !title || !line || !into) return null;
  const a = name.getBoundingClientRect(), b = title.getBoundingClientRect();
  if (b.bottom < 0 || b.top > innerHeight) return null;
  gsap.killTweensOf(line);
  gsap.set(line, { yPercent: 0 });
  gsap.set([line, name], { visibility: 'hidden' });
  const copy = title.cloneNode(true) as HTMLElement, size = getComputedStyle(title).fontSize;
  copy.removeAttribute('id');
  copy.setAttribute('aria-hidden', 'true');
  copy.querySelector<HTMLElement>('[data-title]')!.style.visibility = 'visible';
  // Its size in pixels: the title's is set in its card's container units, which out here would measure the dialog.
  Object.assign(copy.style, { position: 'fixed', left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, fontSize: size, margin: '0', zIndex: '30', pointerEvents: 'none', transformOrigin: '0 0' });
  into.append(copy);
  const k = parseFloat(getComputedStyle(name).fontSize) / parseFloat(size);
  const at = { x: a.left - b.left, y: a.top - b.top, scale: k, width: a.width / k }, home = { x: 0, y: 0, scale: 1, width: b.width };
  return {
    tween: gsap.fromTo(copy, back ? home : at, { ...(back ? at : home), ...MORPH }),
    land: () => { gsap.set([line, name], { clearProps: 'visibility' }); copy.remove(); },
  };
}

/** A window keydown handler (capture phase) that always sees the latest render; true = handled. */
function useKeys(handler: (e: KeyboardEvent) => boolean) {
  const ref = useRef(handler);
  useEffect(() => { ref.current = handler; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (ref.current(e)) { e.preventDefault(); e.stopPropagation(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
}

/**
 * A project's page over All projects (the run or the sheet). Its scene opens into it with GSAP Flip (the
 * product grows from its frame or card into the page) and the page shrinks back into it on close; the
 * arrows step to the next or previous project. Returns the view, its actions, and the elements
 * its markup attaches (ProjectView).
 */
export function useProjectView(dref: RefObject<HTMLDivElement | null>, { tiles, boxes, ctl }: Cases) {
  const [view, setView] = useState<View | null>(null);
  const pane = useRef<HTMLDivElement>(null), bg = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);
  const big = useRef<HTMLDivElement>(null), info = useRef<HTMLDivElement>(null), back = useRef<HTMLButtonElement>(null);
  const busy = useRef(false);
  /** What lies over the page (its rail, the thumb row, the leaders): it fades with the page's ground. */
  const overlays = () => pane.current?.querySelectorAll('[data-overlay]') ?? [];

  /** Whether the page covers the run or the sheet: phones then stop holding it (run.css). */
  const cover = (on: boolean) => { dref.current?.toggleAttribute('data-covered', on); };

  const open = (i: number) => {
    if (busy.current || view) return;
    busy.current = true;
    ctl.current?.hold();
    const state = motionEnabled() ? Flip.getState(boxes.current[i]) : null;
    flushSync(() => setView({ origin: i, sel: i }));
    back.current?.focus({ preventScroll: true });
    if (!state) { busy.current = false; cover(true); return; }
    // Measured before the page's text starts its rise (below), so the name lands where the title rests.
    const name = flyName(tiles.current[i]?.parentElement?.querySelector<HTMLElement>('.run-name'), pane.current?.querySelector<HTMLElement>('#projTitle'), dref.current);
    const tl = gsap.timeline({ paused: true, onComplete: () => { name?.land(); busy.current = false; cover(true); } });
    const swing = ctl.current?.handOver?.();
    if (swing) tl.add(swing, 0);
    if (name) tl.add(name.tween, 0);
    tl.add(Flip.from(state, { targets: big.current, scale: true, ...MORPH }), 0)
      .fromTo([bg.current, ...overlays()], { opacity: 0 }, { opacity: 1, duration: DUR.split, ease: EASE.out }, 0)
      .fromTo([bar.current, info.current], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: DUR.wipe, ease: EASE.out, stagger: 0.06, clearProps: 'transform' }, 0.15);
    playOnceDrawn(tl);
  };

  const close = () => {
    const v = view;
    if (!v || busy.current) return;
    cover(false);
    const done = () => {
      flushSync(() => setView(null));
      busy.current = false;
      tiles.current[v.sel]?.focus({ preventScroll: true });
    };
    // Behind the page, the scene it closes into comes on screen (under the needle in the run), so the shape has a place to land.
    ctl.current?.land(v.sel);
    const tile = boxes.current[v.sel];
    if (!motionEnabled() || !tile || !big.current) { done(); return; }
    busy.current = true;
    const state = Flip.getState(big.current);
    gsap.set(big.current, { opacity: 0 });
    // The card's scene, lifted above the view while it shrinks back into place.
    gsap.set(tile, { visibility: 'visible', zIndex: 30 });
    // Its name flies back from the title, or waits in its place if the page has scrolled the title away.
    const name = tiles.current[v.sel]?.parentElement?.querySelector<HTMLElement>('.run-name');
    const fly = flyName(name, pane.current?.querySelector<HTMLElement>('#projTitle'), dref.current, true);
    if (!fly && name) gsap.set(name, { visibility: 'visible' });
    const tl = gsap.timeline({ onComplete: () => {
      gsap.set(tile, { clearProps: 'visibility,zIndex' });
      fly?.land();
      if (name) gsap.set(name, { clearProps: 'visibility' });
      done();
    } })
      .to([bar.current, info.current, bg.current, ...overlays()], { opacity: 0, duration: 0.25, ease: EASE.in }, 0)
      .add(Flip.from(state, { targets: tile, scale: true, ...MORPH }), 0);
    if (fly) tl.add(fly.tween, 0);
  };

  /** The next or previous project inside the view: out on ease-in, in on expo-out. */
  const step = (d: 1 | -1) => {
    const v = view;
    if (!v || busy.current) return;
    const next = { ...v, sel: (v.sel + d + N) % N };
    if (!motionEnabled()) { setView(next); if (pane.current) pane.current.scrollTop = 0; return; }
    busy.current = true;
    gsap.to([big.current, info.current], { x: -40 * d, opacity: 0, duration: 0.2, ease: EASE.in, onComplete: () => {
      flushSync(() => setView(next));
      if (pane.current) pane.current.scrollTop = 0;
      playOnceDrawn(gsap.fromTo([big.current, info.current], { x: 60 * d, opacity: 0 }, {
        x: 0, opacity: 1, duration: DUR.split, ease: EASE.out, stagger: 0.05, clearProps: 'transform', paused: true,
        onComplete: () => { busy.current = false; },
      }));
    } });
  };

  // Keys while a project is open. Capture phase: Escape closes the view before the dialog.
  useKeys(e => {
    // With a modifier the arrows are the browser's (Alt+← is Back).
    if (!view || e.altKey || e.ctrlKey || e.metaKey) return false;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else return false;
    return true;
  });
  // While a project is open, the dialog header behind it leaves the Tab order.
  useEffect(() => {
    const head = dref.current?.querySelector<HTMLElement>('[data-dhead]');
    if (head) head.inert = !!view;
  }, [view, dref]);

  return { view, open, close, step, els: { pane, bg, bar, big, info, back } };
}

export type ViewEls = ReturnType<typeof useProjectView>['els'];
