// Why it stays: a chat thread answers the same question every day, and every day its chart scrolls away. Then one chart
// stays where it is while the thread goes on without it, grows into its place, and the dashboard builds round it. Last,
// the dashboard answers its own filters. One sentence says it beside the picture, a clause a stop. Pinned on desktop
// with a mouse (stops.ts). Elsewhere, and with reduced motion, the thread sits over the finished dashboard; on a phone
// it scrolls by with the page. The drawing is bb Dashboards' own (stage/DashLift.tsx), loaded only where it shows.
import { lazy, Suspense, useCallback, useId, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../motion';
import { clamp01, smooth } from '../../pieces/pieces';
import { scrollToY } from '../../scroll';
import { Label, useBlockMotion, type BlockProps } from './shared';
import { holdStops, underBar } from './stops';
import { travel } from './storyMotion';
import '../../styles/blocks-story.css';

const DashLift = lazy(() => import('../../stage/DashLift'));
/** `t` from 0 to 1 as `p` goes from `a` to `b`, eased. */
const over = (p: number, a: number, b: number) => smooth(clamp01((p - a) / (b - a)));

/** Where everything is at `p`: 0 the first answer, 1 the last, 2 the dashboard, 3 its filters. */
function scene(pic: HTMLElement) {
  const get = (s: string) => pic.querySelector<HTMLElement>(s);
  const log = get('.bs-lift-log'), card = get(".bs-lift-board [data-flip-id='t']"), slot = get('.bs-lift-log li:last-child .bs-lift-slot'), frame = get('.bs-lift-frame'), bar = get('.bs-lift-bar'), chips = get('.bs-lift-bar .dsd-chips');
  if (!log || !card || !slot || !frame || !bar || !chips) return null;
  const others = [bar, ...pic.querySelectorAll<HTMLElement>('.bs-lift-board .dsd-card')].filter(c => c !== card);
  let from = { x: 0, y: 0, k: 1 }, last = 0, tall = 0;
  const measure = () => {
    gsap.set([log, card], { clearProps: 'transform' });
    const o = pic.getBoundingClientRect(), a = slot.getBoundingClientRect(), b = card.getBoundingClientRect(), end = log.lastElementChild!.getBoundingClientRect();
    from = { x: a.left - b.left, y: a.top - b.top, k: a.width / b.width };
    last = o.top - end.top + (o.height - end.height) / 2; // the last answer, in the middle
    tall = o.height;
  };
  const place = (p: number) => {
    const scroll = last * over(p, 0, 1), away = tall * 1.25 * clamp01(p - 1) ** 1.6, home = over(p, 1.12, 1.8);
    gsap.set(log, { y: scroll - away });
    gsap.set(card, { x: from.x * (1 - home), y: (from.y + scroll) * (1 - home), scale: from.k + (1 - from.k) * home, transformOrigin: '0 0' });
    others.forEach((el, i) => { const t = over(p, 1.42 + i * 0.1, 1.78 + i * 0.1); gsap.set(el, { opacity: t, x: el === bar || i === 1 ? 0 : 60 * (1 - t), y: el === bar || i === 1 ? -46 * (1 - t) : 0 }); });
    gsap.set(frame, { opacity: over(p, 1.4, 1.8) });
    gsap.set(chips, { opacity: over(p, 2.2, 2.6), x: 24 * (1 - over(p, 2.2, 2.7)), pointerEvents: p < 2.4 ? 'none' : 'auto' });
  };
  return { measure, place, clear: () => { gsap.set([log, card, frame, chips, ...others], { clearProps: 'transform,opacity,pointerEvents' }); } };
}

export function Lift({ block }: BlockProps<'lift'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const { head, counts } = block, n = head.length - 1;
  // the clause it has reached: all of them where nothing plays
  const [at, setAt] = useState(n);
  const [film, setFilm] = useState(false);
  // the drawing loads on its own: it says when it is there to be placed
  const ready = useRef<() => void>(() => {});
  const onReady = useCallback(() => ready.current(), []);

  useBlockMotion(root, ({ pin, q, qa, enter }) => {
    const box = q('.bs-lift-pin'), pic = q('.bs-lift-pic');
    if (!box || !pic) return;
    const rest = qa('.dt-why-body, .dt-point');
    if (rest[0]) gsap.from(rest, { y: 18, opacity: 0, duration: 0.5, stagger: 0.03, scrollTrigger: enter(rest[0], 'top 92%') });
    if (!pin) {
      travel(pic, pic, { y: 60, opacity: 0 });
      let roll: gsap.core.Tween | undefined;
      ready.current = () => {
        const thread = q('.bs-lift-thread'), log = q('.bs-lift-log');
        if (!thread || !log) return;
        roll?.scrollTrigger?.kill(); roll?.kill();
        roll = gsap.fromTo(log, { y: () => log.offsetHeight - thread.offsetHeight }, { y: 0, ease: 'none', scrollTrigger: { trigger: thread, start: 'top 85%', end: 'top 20%', scrub: true, invalidateOnRefresh: true } });
      };
      ready.current();
      return () => { ready.current = () => {}; roll?.scrollTrigger?.kill(); roll?.kill(); };
    }
    let sc: ReturnType<typeof scene> = null, p = 0, shown = -1;
    const go = (to: number) => {
      p = to;
      sc?.place(p);
      const i = Math.round(p);
      if (i !== shown) { shown = i; setAt(i); }
    };
    setFilm(true);
    root.current!.dataset.film = '';
    const stops = holdStops(n + 1, 1.15);
    const trig = ScrollTrigger.create({ trigger: box, pin: box, start: underBar(box), end: () => `+=${window.innerHeight * 0.6 * n}`, onUpdate: s => { stops.moved(); go(s.progress * n); }, onRefresh: s => { sc?.measure(); go(s.progress * n); } });
    stops.hold(trig);
    // coming up the screen the thread is still rising into place
    travel(pic, pic, { y: 90 });
    ready.current = () => { sc = scene(pic); sc?.measure(); go(trig.progress * n); };
    ready.current();
    // Tab gets to the filters before the scroll does: go to where they show
    const reach = (e: FocusEvent) => { if (trig.progress < 1 && (e.target as Element).matches(':focus-visible')) scrollToY(trig.end); };
    pic.addEventListener('focusin', reach);
    return () => { pic.removeEventListener('focusin', reach); ready.current = () => {}; stops.kill(); trig.kill(); sc?.clear(); delete root.current?.dataset.film; setFilm(false); setAt(n); };
  });

  return (
    <section className="dt-block dt-sec pp-wrap bs-lift" ref={root} aria-labelledby={id}>
      <div className="bs-lift-pin">
        <Label id={id}>{block.label}</Label>
        <div className="bs-stage"><div className="bs-in">
          <div className="bs-lift-say">
            <p className="bs-lift-head pp-lede">{head.map((s, i) => <span key={s} data-on={i <= at || undefined} data-last={i === n || undefined}>{s} </span>)}</p>
            <p className="bs-lift-count">
              {counts.map((c, i) => <span key={c.label} data-on={i === at || undefined} data-past={i < at || undefined}><b className="pp-display">{c.value}</b><small>{c.label}</small></span>)}
            </p>
          </div>
          <div className="bs-lift-pic"><Suspense fallback={null}><DashLift ask={block.ask} days={block.days} answers={film && at === n} onReady={onReady} /></Suspense></div>
        </div></div>
      </div>
      {block.body && <p className="dt-why-body">{block.body}</p>}
      {block.points && <ul className="dt-points bs-lift-points">{block.points.map(t => <li className="dt-point" key={t}>{t}</li>)}</ul>}
    </section>
  );
}
