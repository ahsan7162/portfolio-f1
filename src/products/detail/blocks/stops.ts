// A pinned, scrubbed block held to evenly spaced stops (the week's days, the editor's layers), as the main page's
// featured products are: one push of the wheel glides to the next stop in a fixed time, and a push past the first or
// the last hands the wheel back to the page. A scroll that stops between two (keys, the scrollbar, a drag) settles on
// the nearer. Stop 0 is the trigger's start and the last its end.
import { gsap, type ScrollTrigger } from '../../motion';
import { addWheelGate, isJumping, stepToY, wheelHand } from '../../scroll';

/** One speed all the way, but for a short start and stop. */
const SOFT = 0.1;
const steady = (t: number) => (t < SOFT ? t * t / (2 * SOFT) : t > 1 - SOFT ? 1 - SOFT - (1 - t) ** 2 / (2 * SOFT) : t - SOFT / 2) / (1 - SOFT);

/** `glide` is a move's seconds. Make it before the trigger (pass `moved` as the trigger's onUpdate), then `hold` the trigger; `kill` on cleanup.
    `uneven` is for stops that are not evenly spaced: where each one is (its share of the trigger) and the one speed, in
    pixels a second, at which every move goes, however far it is. */
export function holdStops(count: number, glide = 0.9, uneven?: { place: (i: number) => number; speed: () => number }) {
  let trig: ScrollTrigger | null = null;
  let busy = false, endedAt = 0, carried = false, peak = 0, ungate = () => {};
  const wheel = wheelHand();
  const place = uneven?.place ?? ((i: number) => i / (count - 1));
  const yAt = (t: ScrollTrigger, i: number) => Math.round(t.start + (t.end - t.start) * place(i));
  const at = (t: ScrollTrigger) => {
    const share = (window.scrollY - t.start) / Math.max(1, t.end - t.start);
    let i = 0;
    while (i < count - 2 && place(i + 1) <= share) i++;
    return i + (share - place(i)) / (place(i + 1) - place(i));
  };
  const step = (t: ScrollTrigger, i: number) => {
    if (busy) return;
    busy = true;
    const y = yAt(t, i), seconds = uneven ? Math.max(0.4, Math.abs(y - window.scrollY) / uneven.speed()) : glide;
    const free = () => { busy = false; endedAt = performance.now(); wheel.reset(); };
    const guard = window.setTimeout(free, seconds * 1000 + 700);
    stepToY(y, () => { window.clearTimeout(guard); free(); }, seconds, uneven && steady);
  };
  const settle = gsap.delayedCall(0.25, () => {
    const t = trig;
    if (!t || busy || isJumping() || !t.isActive) return;
    // far apart, the nearer stop is the one an arrow key just left: it goes on the way it was going
    const a = at(t), near = !uneven ? Math.round(a) : t.direction > 0 ? Math.ceil(a - 0.01) : Math.floor(a + 0.01);
    const i = Math.min(count - 1, Math.max(0, near));
    if (Math.abs(window.scrollY - yAt(t, i)) >= 1) step(t, i);
  }).pause();

  return {
    moved: () => { settle.restart(true); },
    /** A wheel still running as it comes into the block would carry on through its stops: this takes it to stop `i` instead. */
    meet(i: number) { if (trig && wheel.wheeling() && !isJumping()) { carried = true; step(trig, i); } },
    hold(t: ScrollTrigger) {
      trig = t;
      ungate();
      ungate = addWheelGate(({ deltaY, event }) => {
        if (!(event instanceof WheelEvent) || event.ctrlKey || isJumping()) return true;
        const now = performance.now();
        const size = Math.abs(deltaY), { byHand, fresh } = wheel.push(size, now);
        if (fresh) { carried = false; peak = 0; }
        peak = Math.max(peak, size);
        if (window.scrollY < t.start - 1 || window.scrollY > t.end + 1) return true;
        // the next stop on in the push's direction, from wherever it is now (a hair past a stop is still on it)
        const a = at(t);
        const to = deltaY > 0 ? Math.floor(a + 0.01) + 1 : Math.ceil(a - 0.01) - 1;
        // one push, one stop; a push still going after its move waits a while before it counts again, and never counts
        // once it has faded: a flick's long tail ends in the same small numbers, which look like a hand
        const push = byHand && !busy && now - endedAt > (carried ? 600 : 120) && (!carried || size >= peak * 0.6);
        if (push && (to < 0 || to >= count)) return true;
        if (push) { carried = true; peak = size; step(t, to); }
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
