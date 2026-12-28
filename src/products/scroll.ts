// The page's scroller. With smooth scrolling on, every programmatic scroll has to go through Lenis.
import type Lenis from 'lenis';

let lenis: Lenis | null = null;
export function setLenis(l: Lenis | null) { lenis = l; }

/** Tells the smooth scroller how tall the page is now. It notices by itself, but a moment late, and holds a jump to the old height until then. */
export const measureScroll = () => lenis?.resize();

/** Holds the page still (a dialog is open over it), or lets it scroll again. */
export function holdScroll(on: boolean) {
  if (on) lenis?.stop();
  else lenis?.start();
}

let jumping = false;
/** True while the page is being scrolled somewhere on purpose (a button, a link), not by the visitor. */
export const isJumping = () => jumping;

/** `done` runs once the scroll has landed (a part hidden while off screen can take focus then). */
export function scrollToY(y: number, immediate = false, done?: () => void) {
  // Whole pixels: Lenis ends a smooth scroll when the rounded position meets the rounded target, and creeping up on a
  // target like 3263.5 it never gets past 3263, so the scroll would never end (no done, and jumping stuck on).
  const to = Math.round(y);
  if (lenis) {
    jumping = true;
    lenis.scrollTo(to, { immediate, force: true, onComplete: () => { jumping = false; done?.(); } });
  } else {
    window.scrollTo({ top: to, behavior: immediate ? 'instant' : 'smooth' });
    done?.();
  }
}

/** Where the page is headed: the smooth scroller's target, else where it is. */
export const targetY = () => (lenis ? lenis.targetScroll : scrollY);
/** Moves the page as a wheel would, smoothly when the smooth scroller is on: for a wheel it never sees (one inside a frame). */
export function wheelToY(y: number) {
  if (lenis) lenis.scrollTo(y);
  else window.scrollTo({ top: y, behavior: 'instant' });
}

/** Move keyboard focus to a place on the page that is not a control (a heading, a section), so Tab carries on from there. */
export function focusOn(el: Element | null | undefined) {
  if (!(el instanceof HTMLElement)) return;
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/** Scroll until `el` sits `gap` px below the top of the screen (below a sticky bar marked data-sticky), and take keyboard focus there; `done` runs once it has landed. */
export function scrollToEl(el: Element | null | undefined, gap = 0, immediate = false, done?: () => void) {
  if (!el) return;
  const bar = document.querySelector<HTMLElement>('[data-sticky]')?.offsetHeight ?? 0;
  scrollToY(el.getBoundingClientRect().top + window.scrollY - gap - bar, immediate, done);
  focusOn(el);
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Glide to a position in a fixed time (`duration`, seconds), and do not let further scrolling interrupt it. */
export function stepToY(y: number, done: () => void, duration = 0.65, easing = easeInOut) {
  if (lenis) lenis.scrollTo(y, { lock: true, duration, easing, onComplete: done });
  else { window.scrollTo({ top: y, behavior: 'smooth' }); window.setTimeout(done, duration * 1000 + 50); }
}

/**
 * Tells a hand pushing the wheel from the momentum fading out after a push. Momentum arrives without a pause and only
 * ever shrinks. A hand starts after a pause, or grows, or holds steady: any of those counts, however gentle, so a slow
 * two-finger drag works as well as a flick or a wheel notch. `fresh` is true for an event that came after a pause.
 */
export function wheelHand() {
  let lastAt = 0, lastSize = 0, hand = 0;
  return {
    push(size: number, now: number) {
      const fresh = now - lastAt > 110;
      if (fresh) hand = 2;
      else if (size > lastSize * 1.15 + 1) hand += 2;
      else if (size >= lastSize) hand += 1;
      else hand = Math.max(0, hand - 1);
      lastAt = now; lastSize = size;
      return { byHand: hand >= 2, fresh };
    },
    /** A move has ended: whatever comes next has to be a hand again. */
    reset() { hand = 0; },
    /** Wheel events have been arriving lately. */
    wheeling: (now = performance.now()) => now - lastAt < 500,
  };
}

/** What a section sees of a wheel gesture. */
export type Wheel = { deltaY: number; event: Event };
type Gate = (wheel: Wheel) => boolean;
const gates = new Set<Gate>();

/** A section may take over wheel gestures while it is on screen: its gate returns false to swallow one. Returns the removal. */
export function addWheelGate(fn: Gate) { gates.add(fn); return () => { gates.delete(fn); }; }
/** Given to the smooth scroller: a gesture passes when no section wants it. */
export const wheelGate: Gate = wheel => { for (const g of gates) if (!g(wheel)) return false; return true; };
