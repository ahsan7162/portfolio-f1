// The page's spine: one pull request's ring that travels with the reader. It rises into the first screen, stuck; docks
// to the side and turns a quarter for each of its four stops, beside a working part of the product for that stop; then
// comes back to the middle and opens until the page passes through it. The scroll moves it from one place (`put`); the
// chapters set what is true. A part left alone plays itself as its chapter goes by, and takes it back on the way up, so
// scrolling alone tells it all, in both directions.
// With reduced motion the ring stands above the four parts, which still work.
import { useCallback, useId, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../motion';
import type { StopKey } from '../../stage/pr';
import { DONE, JourneyPart, JourneyRing, STUCK, UNDONE, type JourneyState } from '../../stage/PrJourney';
import { Accented, useBlockMotion, type BlockProps } from './shared';
import '../../styles/blocks-visual.css';

export function Journey({ block }: BlockProps<'journey'>) {
  const root = useRef<HTMLElement>(null);
  const turn = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [s, setS] = useState<JourneyState>(STUCK);
  const [on, setOn] = useState<StopKey | null>(null);
  const [round, setRound] = useState(0);
  /** The stops that played themselves, and those the reader has their hands on. */
  const played = useRef(new Set<StopKey>()), touched = useRef(new Set<StopKey>());
  const set = useCallback((f: (x: JourneyState) => JourneyState) => setS(f), []);

  useBlockMotion(root, ({ q, qa }) => {
    const ring = q('.bv-jny-ring'), stick = q('.bv-jny-stick'), open = q('.bv-jny-open'), end = q('.bv-jny-end');
    const chs = qa('.bv-jny-ch');
    if (!ring || !stick || !open || !end || !turn.current) return;
    const wide = () => window.innerWidth >= 900;
    const st = (trigger: HTMLElement, start: string, stop: string, scrub: number | boolean = 0.5): ScrollTrigger.Vars => ({ trigger, start, end: stop, scrub, invalidateOnRefresh: true });
    // Where the ring is comes from how far along each move is, all of them at once: a jump down the page lands it right,
    // where a tween of its own for each move would leave it to whichever ran last
    const at = { rise: 0, dock: 0, home: 0, open: 0, turns: chs.map(() => 0) };
    const put = () => {
      const big = ring.offsetWidth, h = window.innerHeight, w = window.innerWidth, k = at.dock * (1 - at.home);
      // docked beside the parts on a wide screen, small under the bar on a narrow one
      const [x, y, scale] = wide() ? [-w * 0.245, h * 0.02, 0.76] : [0, 106 - h / 2, 92 / big];
      gsap.set(ring, { x: x * k, y: y * k, scale: 1 + (scale - 1) * k + ((Math.hypot(w, h) / big) * 1.25 - 1) * at.open });
      // a quarter turn for each stop: its quarter faces the part beside it
      gsap.set(turn.current, { rotation: -150 * (1 - at.rise) + at.turns.reduce((r, t, i) => r + t * (i ? -90 : wide() ? 45 : 0), 0) });
      stick.style.setProperty('--docked', String(k));
      stick.toggleAttribute('data-open', at.open > 0);
    };
    put();
    const run = (key: 'rise' | 'dock' | 'home' | 'open', ease: string, trigger: ScrollTrigger.Vars) => gsap.to(at, { [key]: 1, ease, onUpdate: put, scrollTrigger: trigger });

    // it rises as the hero leaves, with the two halves of the line crossing behind it
    gsap.timeline({ scrollTrigger: st(open, 'top 70%', 'bottom 70%') })
      .fromTo(q('.bv-jny-w1'), { xPercent: -28 }, { xPercent: 6, ease: 'none' }, 0)
      .fromTo(q('.bv-jny-w2'), { xPercent: 28 }, { xPercent: -6, ease: 'none' }, 0);
    run('rise', 'none', st(open, 'top bottom', 'top top'));
    run('dock', 'power2.inOut', st(chs[0], 'top bottom', 'top 30%'));
    // home, then through it
    run('home', 'power2.inOut', st(end, wide() ? 'top 90%' : 'top 22%', wide() ? 'top top' : 'top -36%')); // on a narrow screen, once the last part is out of the way
    run('open', 'power3.in', { ...st(end, 'top -40%', 'bottom bottom'), onRefresh: put });
    chs.forEach((ch, i) => {
      gsap.to(at.turns, { [i]: 1, ease: 'back.inOut(1.4)', onUpdate: put, scrollTrigger: st(ch, 'top 85%', 'top 25%') });
      const inside = ch.querySelector('.bv-jny-in');
      gsap.fromTo(inside, { yPercent: 16, rotation: wide() ? 5 : 0, opacity: 0, transformOrigin: '0% 100%' }, { yPercent: 0, rotation: 0, opacity: 1, ease: 'power2.out', scrollTrigger: st(ch, 'top 82%', 'top 30%') });
      if (wide()) gsap.fromTo(ch, { y: 0, opacity: 1 }, { y: -140, opacity: 0, ease: 'power2.in', immediateRender: false, scrollTrigger: st(ch, 'bottom 72%', 'bottom 28%') });
      const key = ch.dataset.stop as StopKey;
      // a part the reader has their hands on is theirs: it no longer plays itself
      const mine = () => { touched.current.add(key); };
      // a swipe over it is a scroll, not a hand on it: a finger counts when it taps
      inside?.addEventListener('pointerdown', e => { if ((e as PointerEvent).pointerType === 'mouse') mine(); });
      inside?.addEventListener('click', mine);
      inside?.addEventListener('keydown', mine);
      ScrollTrigger.create({
        trigger: ch, start: 'top 55%', end: 'bottom 55%',
        onToggle: t => setOn(o => (t.isActive ? key : o === key ? null : o)),
        onUpdate: t => {
          if (touched.current.has(key)) return;
          if (t.progress >= 0.52 && !played.current.has(key)) {
            played.current.add(key);
            set(x => (key === 'checks' && x.checks === 'failed' ? { ...x, checks: 'running' } : DONE[key](x)));
          } else if (t.progress < 0.46 && played.current.delete(key)) set(UNDONE[key]);
        },
        // passed, it is done, whoever did it; back above it, it is as it was
        onLeave: () => { touched.current.delete(key); played.current.add(key); set(DONE[key]); },
        onLeaveBack: () => { touched.current.delete(key); played.current.delete(key); set(UNDONE[key]); },
      });
    });
    // back above the first chapter, what the reader left in the parts (a reply, a file marked viewed) goes too
    ScrollTrigger.create({ trigger: chs[0], start: 'top 90%', onLeaveBack: () => { played.current.clear(); touched.current.clear(); setS(STUCK); setRound(n => n + 1); } });
    gsap.timeline({ scrollTrigger: st(end, 'top 90%', 'bottom bottom') })
      .fromTo(q('.bv-jny-e1'), { xPercent: -60, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.04)
      .fromTo(q('.bv-jny-e2'), { xPercent: 60, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.04)
      .to(q('.prd-jr-in'), { opacity: 0, duration: 0.14, ease: 'none' }, 0.68)
      .to([q('.bv-jny-e1'), q('.bv-jny-e2')], { opacity: 0, duration: 0.16, ease: 'none' }, 0.7)
      .set({}, {}, 1);
    // it leans toward the pointer
    const lean = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      stick.style.setProperty('--px', String((e.clientX / window.innerWidth - 0.5) * 2));
      stick.style.setProperty('--py', String((e.clientY / window.innerHeight - 0.5) * 2));
    };
    window.addEventListener('pointermove', lean, { passive: true });
    return () => { window.removeEventListener('pointermove', lean); played.current.clear(); touched.current.clear(); setOn(null); };
  });

  return (
    <section className="dt-block bv-jny" ref={root} aria-labelledby={id}>
      <h2 id={id} className="pp-sr">{block.label}</h2>
      <div className="bv-jny-stick"><div className="bv-jny-ring"><JourneyRing s={s} on={on} turn={turn} /></div></div>
      <div className="bv-jny-flow">
        <p className="bv-jny-open pp-display"><span className="bv-jny-w1">{block.open[0]}</span> <span className="bv-jny-w2">{block.open[1]}</span></p>
        {block.stops.map(c => (
          <article key={c.stop} className="bv-jny-ch" data-stop={c.stop}>
            <div className="bv-jny-in">
              <h3 className="pp-display">{c.title}</h3>
              <p className="bv-jny-body"><Accented text={c.body} /></p>
              <JourneyPart key={round} stop={c.stop} s={s} set={set} />
            </div>
          </article>
        ))}
        <p className="bv-jny-end pp-display"><span className="bv-jny-e1">{block.end[0]}</span> <span className="bv-jny-e2">{block.end[1]}</span></p>
      </div>
    </section>
  );
}
