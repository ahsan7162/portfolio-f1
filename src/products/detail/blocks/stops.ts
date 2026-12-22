// A pinned, scrubbed block held to evenly spaced stops (the week's days, the editor's layers), as the main page's
// featured products are: one push of the wheel glides to the next stop in a fixed time, and a push past the first or
// the last hands the wheel back to the page. A scroll that stops between two (keys, the scrollbar, a drag) settles on
// the nearer. Stop 0 is the trigger's start and the last its end.
import { gsap, type ScrollTrigger } from '../../motion';
import { addWheelGate, isJumping, stepToY, wheelHand } from '../../scroll';

/** `glide` is a move's seconds. Make it before the trigger (pass `moved` as the trigger's onUpdate), then `hold` the trigger; `kill` on cleanup. */
export function holdStops(count: number, glide = 0.9) {
  let trig: ScrollTrigger | null = null;
  let busy = false, endedAt = 0, carried = false, ungate = () => {};
  const wheel = wheelHand();
  const yAt = (t: ScrollTrigger, i: number) => Math.round(t.start + (t.end - t.start) * (i / (count - 1)));
  const at = (t: ScrollTrigger) => ((window.scrollY - t.start) / Math.max(1, t.end - t.start)) * (count - 1);
  const step = (t: ScrollTrigger, i: number) => {
    if (busy) return;
    busy = true;
    const free = () => { busy = false; endedAt = performance.now(); wheel.reset(); };
    const guard = window.setTimeout(free, glide * 1000 + 700);
    stepToY(yAt(t, i), () => { window.clearTimeout(guard); free(); }, glide);
  };
  const settle = gsap.delayedCall(0.25, () => {
    const t = trig;
    if (!t || busy || isJumping() || !t.isActive) return;
    const i = Math.min(count - 1, Math.max(0, Math.round(at(t))));
    if (Math.abs(window.scrollY - yAt(t, i)) >= 1) step(t, i);
  }).pause();

  return {
    moved: () => { settle.restart(true); },
    hold(t: ScrollTrigger) {
      trig = t;
      ungate();
      ungate = addWheelGate(({ deltaY, event }) => {
        if (!(event instanceof WheelEvent) || event.ctrlKey || isJumping()) return true;
        const now = performance.now();
        const { byHand, fresh } = wheel.push(Math.abs(deltaY), now);
        if (fresh) carried = false;
        if (window.scrollY < t.start - 1 || window.scrollY > t.end + 1) return true;
        // the next stop on in the push's direction, from wherever it is now (a hair past a stop is still on it)
        const a = at(t);
        const to = deltaY > 0 ? Math.floor(a + 0.01) + 1 : Math.ceil(a - 0.01) - 1;
        // one push, one stop; a push still going after its move waits a while before it counts again
        const push = byHand && !busy && now - endedAt > (carried ? 600 : 120);
        if (push && (to < 0 || to >= count)) return true;
        if (push) { carried = true; step(t, to); }
        if (event.cancelable) event.preventDefault();
        return false;
      });
    },
    kill() { settle.kill(); ungate(); trig = null; },
  };
}

/** Where a held block pins: centred in the room under the page's top bar, so the bar never covers it (at the top of
    that room when it is taller). */
export const underBar = (box: HTMLElement) => () => {
  const bar = document.querySelector<HTMLElement>('.dt-top')?.offsetHeight ?? 0, room = window.innerHeight - bar;
  return box.offsetHeight > room ? `top ${bar}px` : `center ${bar + room / 2}px`;
};
