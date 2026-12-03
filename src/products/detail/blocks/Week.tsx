// Scroll is time: Usage Explorer's own limits screen (stage/UsageDemo.tsx) over its sample week, with the scroll as
// the clock. Each day's evening, Monday to Sunday, as you scroll: the tiles and the spend fill, and the headline is the
// plugin's verdict for that minute, by its rules: calm, Wrap up as Wednesday's session runs out, Ease off on Thursday,
// room again by the weekend. The week bar under it runs from Monday evening to Sunday evening with each day's name
// where its evening is, and a drag of it scrolls there. Pinned on desktop with a mouse, where it goes a day at a time:
// one push of the wheel glides to the next day's evening and it never rests between two days (a scroll that stops
// between them settles on the nearer). Elsewhere it plays as it passes. With reduced motion (and before any script
// runs) it is Sunday evening.
import { lazy, Suspense, useId, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../motion';
import { isJumping, scrollToY, setWheelGate, stepToY, wheelHand } from '../../scroll';
import { DAYS } from '../../stage/usageWeek';
import { Label, useBlockMotion, type BlockProps } from './shared';
import '../../styles/blocks-visual.css';

// the plugin's screen is the stage's own: it loads only on the page that shows it
const UsageDemo = lazy(() => import('../../stage/UsageDemo').then(m => ({ default: m.UsageDemo })));

/**
 * Where each day rests: its evening, 18:00, the same hour every day so the days sit evenly along the bar. It is the
 * hour the sample week tells its story at: Wednesday's session nearly gone (Wrap up), Thursday's week running tight
 * (Ease off), and the weekend with room again.
 */
const RESTS = DAYS.map((_, d) => d * 1440 + 18 * 60);
const FIRST = RESTS[0], LAST = RESTS[RESTS.length - 1];
/** The minute shown for a point of the scroll: on a day when within a pixel or so of it, so the circle lands on it. */
const shown = (m: number) => RESTS.find(r => Math.abs(r - m) < 6) ?? m;

export function Week({ block }: BlockProps<'week'>) {
  const root = useRef<HTMLElement>(null);
  const span = useRef<{ start: number; end: number } | null>(null);
  const id = useId();
  const [minute, setMinute] = useState(LAST);

  useBlockMotion(root, ({ pin, q }) => {
    const box = q('.bv-wk-pin');
    if (!box) return;
    const time = { m: FIRST };
    setMinute(FIRST);
    // a minute of the week for each step of the scroll, straight through: the page's smooth scrolling is the easing
    const tl = gsap.timeline().fromTo(time, { m: FIRST }, { m: LAST, duration: 1, ease: 'none', onUpdate: () => setMinute(shown(time.m)) });
    // held in the room under the page's top bar, so the bar never covers the label
    const room = () => { const bar = document.querySelector<HTMLElement>('.dt-top')?.offsetHeight ?? 0; return [bar, window.innerHeight - bar]; };
    const st = pin
      ? {
          trigger: box, pin: box, end: () => `+=${window.innerHeight * 2.6}`,
          start: () => { const [bar, h] = room(); return box.offsetHeight > h ? `top ${bar}px` : `center ${bar + h / 2}px`; },
        }
      : { trigger: box, start: 'top 75%', end: 'bottom 25%' };
    // stopped between two days (keys, the scrollbar, a drag of the week): it settles on the nearer
    // (made before the trigger, which restarts it from its first update)
    const settle = gsap.delayedCall(0.25, () => {
      if (busy || isJumping() || !trig.isActive) return;
      const i = nearest();
      if (Math.abs(window.scrollY - yAt(RESTS[i])) >= 1) step(i);
    }).pause();
    const trig = ScrollTrigger.create({
      ...st, scrub: true, invalidateOnRefresh: true, animation: tl,
      onRefresh: self => { span.current = { start: self.start, end: self.end }; },
      onUpdate: () => { if (pin) settle.restart(true); },
    });
    // A day at a time (the main page's featured products do the same): while the screen is held, one push of the
    // wheel glides to the next day's evening in a fixed time, and a push past Monday or Sunday hands the wheel back.
    const wheel = wheelHand();
    let busy = false, endedAt = 0, carried = false;
    const yAt = (m: number) => Math.round(trig.start + (trig.end - trig.start) * ((m - FIRST) / (LAST - FIRST)));
    const minuteNow = () => FIRST + ((window.scrollY - trig.start) / Math.max(1, trig.end - trig.start)) * (LAST - FIRST);
    const nearest = () => RESTS.reduce((k, r, i) => (Math.abs(r - minuteNow()) < Math.abs(RESTS[k] - minuteNow()) ? i : k), 0);
    const step = (i: number) => {
      if (busy) return;
      busy = true;
      const free = () => { busy = false; endedAt = performance.now(); wheel.reset(); };
      const guard = window.setTimeout(free, 1600);
      stepToY(yAt(RESTS[i]), () => { window.clearTimeout(guard); free(); }, 0.9);
    };
    if (pin) {
      setWheelGate(({ deltaY, event }) => {
        if (!(event instanceof WheelEvent) || event.ctrlKey || isJumping()) return true;
        const now = performance.now();
        const { byHand, fresh } = wheel.push(Math.abs(deltaY), now);
        if (fresh) carried = false;
        const y = window.scrollY;
        if (y < trig.start - 1 || y > trig.end + 1) return true;
        const m = minuteNow();
        const to = deltaY > 0 ? RESTS.findIndex(r => r > m + 6) : RESTS.reduce((k, r, i) => (r < m - 6 ? i : k), -1);
        // one push, one day; a push still going after its move waits a while before it counts again
        const push = byHand && !busy && now - endedAt > (carried ? 600 : 120);
        if (push && to < 0) return true;
        if (push) { carried = true; step(to); }
        if (event.cancelable) event.preventDefault();
        return false;
      });
    }
    return () => { trig.kill(); settle.kill(); if (pin) setWheelGate(null); span.current = null; setMinute(LAST); };
  });

  // dragging the week moves the page to that minute, and the scroll brings the screen with it
  const seek = (m: number) => {
    const s = span.current;
    if (s) scrollToY(s.start + (s.end - s.start) * ((Math.min(LAST, Math.max(FIRST, m)) - FIRST) / (LAST - FIRST)), true);
  };

  return (
    <section className="dt-block dt-sec bv-wk pp-wrap" ref={root} aria-labelledby={id}>
      <div className="bv-wk-pin">
        <Label id={id}>{block.label}</Label>
        <div className="bv-wk-screen">
          <Suspense fallback={<div className="bv-wk-hold" />}><UsageDemo active={false} minute={minute} marks={RESTS} onSeek={seek} /></Suspense>
        </div>
      </div>
    </section>
  );
}
