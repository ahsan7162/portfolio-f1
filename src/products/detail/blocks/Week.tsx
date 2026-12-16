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
import { scrollToY } from '../../scroll';
import { DAYS } from '../../stage/usageWeek';
import { Label, SAMPLE, useBlockMotion, type BlockProps } from './shared';
import { holdStops, underBar } from './stops';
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
    const st = pin
      ? { trigger: box, pin: box, start: underBar(box), end: () => `+=${window.innerHeight * 2.6}` }
      : { trigger: box, start: 'top 75%', end: 'bottom 25%' };
    // A day at a time (stops.ts): while the screen is held, one push of the wheel glides to the next day's evening,
    // and a scroll that stops between two days settles on the nearer
    const stops = pin ? holdStops(RESTS.length) : null;
    const trig = ScrollTrigger.create({
      ...st, scrub: true, invalidateOnRefresh: true, animation: tl,
      onRefresh: self => { span.current = { start: self.start, end: self.end }; },
      onUpdate: stops?.moved,
    });
    stops?.hold(trig);
    // the trigger places the timeline without its update (a page opened already past the block): show where it is
    setMinute(shown(time.m));
    return () => { trig.kill(); stops?.kill(); span.current = null; setMinute(LAST); };
  });

  // dragging the week moves the page to that minute, and the scroll brings the screen with it
  const seek = (m: number) => {
    const s = span.current;
    if (s) scrollToY(s.start + (s.end - s.start) * ((Math.min(LAST, Math.max(FIRST, m)) - FIRST) / (LAST - FIRST)), true);
  };

  return (
    <section className="dt-block dt-sec bv-wk pp-wrap" ref={root} aria-labelledby={id}>
      <div className="bv-wk-pin">
        <Label id={id} aside={SAMPLE}>{block.label}</Label>
        <div className="bv-wk-screen">
          <Suspense fallback={<div className="bv-wk-hold" />}><UsageDemo active={false} minute={minute} marks={RESTS} onSeek={seek} /></Suspense>
        </div>
      </div>
    </section>
  );
}
