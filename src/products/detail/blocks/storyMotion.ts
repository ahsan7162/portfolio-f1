// The scroll motion the story blocks share: a headline whose lines rise out of a mask, and pieces that travel into
// place with the scroll itself (scrubbed, so nothing trails the hand). Called inside useBlockMotion only, so with
// reduced motion none of it runs and the block is simply whole.
import { gsap, SplitText } from '../../motion';
import type { Motion } from './shared';

/** Every `.bs-head` in the block: its lines rise as it enters. Returns the undo. */
export function headIn(m: Motion) {
  const splits = m.qa('.bs-head').map(h => {
    const s = SplitText.create(h, { type: 'lines', mask: 'lines' });
    // once risen, the headline is plain text again: split lines are fixed, and would not rewrap when the window resizes
    gsap.from(s.lines, { yPercent: 110, duration: 0.8, stagger: 0.09, scrollTrigger: m.enter(h, 'top 92%'), onComplete: () => s.revert() });
    return s;
  });
  return () => { for (const s of splits) s.revert(); };
}

/**
 * `els` travel from `from` to where they sit, tied to the scroll: begun as `trigger`'s top crosses the bottom of the
 * screen, and done by the time its block's top is near the top of the screen, which is where a jump from the rail
 * lands. So at rest every piece has arrived, at any screen height. Several elements follow one another by `each`.
 * Fade with `opacity`, never `autoAlpha`: a hidden control can't take focus, so Tab would skip what isn't on screen yet.
 */
export function travel(trigger: Element, els: Element | Element[], from: gsap.TweenVars, { each = 0 }: { each?: number } = {}) {
  const to: gsap.TweenVars = { ease: 'none', stagger: each };
  // on a narrow screen a long sideways run starts off the edge and reads as a cut-off piece: keep it to 8% of the width
  const reach = window.innerWidth * 0.08;
  if (typeof from.x === 'number') from = { ...from, x: Math.max(-reach, Math.min(reach, from.x)) };
  for (const k of Object.keys(from)) to[k] = k === 'opacity' || k === 'scale' || k === '--open' ? 1 : k === 'clipPath' ? 'inset(0% 0% 0% 0% round 0em)' : 0;
  return gsap.timeline({ scrollTrigger: { trigger, start: 'top 98%', endTrigger: trigger.closest('.dt-block') ?? trigger, end: 'top 14%', scrub: true } }).fromTo(els, from, to);
}
