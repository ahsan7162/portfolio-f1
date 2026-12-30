// Sections that play themselves. A show is one looping timeline with the drawn pointer in it. It runs only while it is well
// on the screen, stops at the visitor's first press or key, and starts over once they have left it alone for a while. The
// pointer carries a name tag, as in a shared document: "You" while it shows what to press, "Your turn" when it waits.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { onReveal } from '../../arrive';
import { gsap, useGSAP } from '../../motion';
import { box, mid, pointer } from '../../stage/film';
import { IconPlayPause } from './icons';
import '../../styles/show.css';

export type Hand = ReturnType<typeof pointer> & {
  /** From `t` the pointer rests on `sel`, its tag says "Your turn" and the target pulses, for `d` seconds. */
  offer: (sel: string, t: number, d: number) => void;
  /** From one to the next at a steady pace, `each` seconds apiece: along a row of things. */
  glide: (sels: string[], t: number, each: number) => void;
};
type Build = (tl: gsap.core.Timeline, hand: Hand, root: HTMLElement) => void | (() => void);
interface Options {
  /** What counts as using it: a press or a key in here. The whole section unless said. */
  area?: string;
  /** Seconds without a press before it plays again. */
  idle?: number;
  /** Aim at things where they are drawn. Without it, where they are laid out: right for things still moving into place. */
  drawn?: boolean;
  /** Held still from outside. */
  off?: boolean;
  /** The visitor has started: put things where they can be used. */
  take?: () => void;
  /** Before it plays again. */
  back?: () => void;
}

export function useShow(root: RefObject<HTMLElement | null>, build: Build, { area, idle = 10, drawn = false, off = false, take, back }: Options = {}) {
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [mine, setMine] = useState(false);
  const held = useRef({ paused: false, off: false });
  const apply = useRef(() => {});
  const now = useRef({ build, take, back });
  useEffect(() => { now.current = { build, take, back }; });
  useEffect(() => { held.current = { paused, off }; apply.current(); }, [paused, off]);

  useGSAP((_, contextSafe) => {
    const el = root.current;
    if (!el || !contextSafe) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const place = area ? el.querySelector<HTMLElement>(area) : el, arrow = el.querySelector<HTMLElement>('[data-hand]');
      if (!place || !arrow) return;
      let seen = false, busy = false, ready = false;
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.4 });
      const at = (sel: string) => {
        const to = el.querySelector(sel);
        if (!to) return { x: 0, y: 0 };
        if (!drawn) return mid(box(to, el));
        const a = to.getBoundingClientRect(), b = el.getBoundingClientRect();
        return { x: a.left + a.width / 2 - b.left, y: a.top + a.height / 2 - b.top };
      };
      const hand = pointer(tl, { hand: arrow, win: el, cam: el, amp: 1, at });
      gsap.set(arrow, { autoAlpha: 0 });
      // near the right edge the tag hangs on the pointer's left, so it is never cut off
      const side = (sel: string) => { const x = at(sel).x; arrow.toggleAttribute('data-near', x > el.offsetWidth - 74); arrow.toggleAttribute('data-late', x > el.offsetWidth - 230); };
      const undo = now.current.build(tl, {
        ...hand,
        move: (sel, t, d) => { hand.move(sel, t, d); tl.call(side, [sel], t); },
        press: (sel, t, run, d) => { hand.press(sel, t, run, d); tl.call(side, [sel], t - (d ?? 0.5)); },
        glide: (sels, t, each) => sels.forEach((s, i) => tl.to(arrow, { x: () => at(s).x, y: () => at(s).y, duration: each, ease: 'none' }, t + i * each)),
        offer: (sel, t, d) => {
          tl.call(() => arrow.setAttribute('data-turn', ''), undefined, t);
          for (let i = 0; i + 1.4 < d; i += 1.4) {
            tl.to(arrow, { scale: 0.86, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.inOut' }, t + i + 0.5)
              .fromTo(el.querySelector('[data-click]'), { x: () => at(sel).x, y: () => at(sel).y, scale: 0.4, autoAlpha: 1 }, { scale: 2.1, autoAlpha: 0, duration: 0.9, ease: 'power2.out', immediateRender: false }, t + i + 0.56);
          }
          tl.call(() => arrow.removeAttribute('data-turn'), undefined, t + d);
        },
      }, el);
      apply.current = () => { const go = ready && seen && !busy && !held.current.paused && !held.current.off; if (tl.paused() === go) tl.paused(!go); };
      const again = gsap.delayedCall(idle, () => {
        const on = document.activeElement;
        // still in it by keyboard, or typing: wait on
        if (on && place.contains(on) && on.matches(':focus-visible')) { again.restart(true); return; }
        busy = false; setMine(false); now.current.back?.(); tl.restart().pause(); apply.current();
      }).pause();
      let touch = false, from = { x: 0, y: 0 };
      const taken = (e: Event) => {
        if (!e.isTrusted || (e instanceof KeyboardEvent && (e.key === 'Tab' || e.metaKey || e.ctrlKey))) return;
        if (e.target instanceof Element && e.target.closest('.sh-pause')) return;
        again.restart(true);
        if (busy) return;
        busy = true; setMine(true); apply.current();
        gsap.set(arrow, { autoAlpha: 0 }); arrow.removeAttribute('data-turn');
        now.current.take?.();
      };
      // a thumb that comes down here is mostly on its way down the page: with touch only a tap, or a swipe sideways, is using it
      const down = (e: PointerEvent) => { touch = e.pointerType === 'touch'; if (!touch) taken(e); };
      const tap = (e: MouseEvent) => { if (touch) taken(e); };
      const start = (e: TouchEvent) => { from = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
      const swipe = (e: TouchEvent) => { const x = Math.abs(e.touches[0].clientX - from.x); if (x > 12 && x > Math.abs(e.touches[0].clientY - from.y) * 1.5) taken(e); };
      const passive = { passive: true }, end = new AbortController(), { signal } = end;
      place.addEventListener('pointerdown', down, { signal }); place.addEventListener('click', tap, { signal }); place.addEventListener('keydown', taken, { signal });
      place.addEventListener('touchstart', start, { ...passive, signal }); place.addEventListener('touchmove', swipe, { ...passive, signal });
      const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting && (e.intersectionRatio > 0.5 || e.intersectionRect.height > innerHeight * 0.5); apply.current(); }, { threshold: [0, 0.25, 0.5, 0.52, 0.75, 1] });
      io.observe(place);
      const cancel = onReveal(contextSafe(() => { ready = true; setLive(true); apply.current(); }), el);
      return () => { cancel(); io.disconnect(); end.abort(); again.kill(); tl.kill(); if (undo) undo(); apply.current = () => {}; arrow.removeAttribute('style'); arrow.removeAttribute('data-turn'); setLive(false); setMine(false); };
    });
    return () => mm.revert();
  }, { scope: root });

  return { live, paused, mine, toggle: () => setPaused(p => !p) };
}

/** The drawn pointer and the ring its press leaves. One in every section that plays; `turn` is what it says while it waits for the visitor, `left` hangs that on its left side. */
export const ShowHand = ({ turn = 'Your turn', left }: { turn?: string; left?: boolean }) => (
  <>
    <i className="sh-ring" data-click="" aria-hidden="true" />
    <span className="sh-hand" data-hand="" data-left={left || undefined} aria-hidden="true">
      <svg viewBox="0 0 14 19"><path d="M1 1v14.5l3.6-3.3 2.7 6 2.4-1.1-2.6-5.8H12z" /></svg>
      <b><span>You</span><span>{turn}</span></b>
    </span>
  </>
);

/** Stops and starts a show. Not drawn where there is none (reduced motion). */
export function ShowPause({ show, className = '' }: { show: Pick<ReturnType<typeof useShow>, 'live' | 'paused' | 'toggle'>; className?: string }) {
  if (!show.live) return null;
  const say = show.paused ? 'Play' : 'Pause';
  return <button type="button" className={`sh-pause pp-ib ${className}`} aria-label={say} data-tip={say} onClick={show.toggle}><IconPlayPause paused={show.paused} /></button>;
}
