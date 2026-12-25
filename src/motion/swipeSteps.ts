type Steps = {
  /** The stop the scroll rests at, or is headed for. */
  at: () => number;
  /** A finger takes the scroll, from stop `from`: whatever moves it lets go. */
  hold: (from: number) => void;
  /** Eases the scroll to stop i (clamped to the ends). */
  go: (i: number) => void;
  /** True while something else has the touch. */
  off?: () => boolean;
};

/**
 * Touch for a scroll that rests at stops: it follows the finger, then eases on to the next stop, one a
 * swipe (a small move goes back). The browser's own fling is too fast for this, and can't be slowed.
 */
export function swipeSteps(el: HTMLElement, { at, hold, go, off }: Steps) {
  let y0 = 0, top = 0, dy = 0, from = -1, held = false;
  const end = () => {
    if (held) go(from + (Math.abs(dy) > 40 ? Math.sign(dy) : 0));
    held = false;
    from = -1;
  };
  const start = (e: TouchEvent) => {
    end();
    if (off?.() || e.touches.length !== 1) return;
    y0 = e.touches[0].clientY;
    dy = 0;
    from = at();
  };
  const move = (e: TouchEvent) => {
    if (from < 0) return;
    e.preventDefault();
    // On the first move, not the touch: a tap stays a tap.
    if (!held) { held = true; hold(from); top = el.scrollTop; }
    dy = y0 - e.touches[0].clientY;
    el.scrollTop = top + dy;
  };
  el.addEventListener('touchstart', start, { passive: true });
  el.addEventListener('touchmove', move, { passive: false });
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
  return () => {
    el.removeEventListener('touchstart', start);
    el.removeEventListener('touchmove', move);
    el.removeEventListener('touchend', end);
    el.removeEventListener('touchcancel', end);
  };
}
