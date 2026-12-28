// The hero: an F1 car in a pit garage at night. It starts as a sketch, and is built in front of you: each time a part
// lands, one of the five lights overhead comes on. Each part stands for a layer of the work: point at one (or its label)
// and it shows what it is. Scrolling is the start: the lights go out, and it is away.
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { onReveal } from '../../arrive';
import { IconOut as Out } from '../../detail/blocks/icons';
import { pad } from '../../format';
import { gsap, useGSAP } from '../../motion';
import { AXLE, Body, Glint, Leads, Over, PARTS, Sheet, Sketch, Under, VIEW, Wheels, type PartId } from './Car';
import { Ground, Rig, Wall } from './Garage';
import { FACTS, ME, toNext } from './shared';
import '../../styles/hero-car.css';

/** How far the car travels when it leaves, in drawing units: well off the edge. */
const RUN = 2400;
const isPart = (v: string | undefined): v is PartId => PARTS.some(p => p.id === v);

/**
 * `parts`: how much of it is there while the page mounts behind the curtain (Home.tsx): the words, then the garage, the
 * car, and its motion. All of it at once is one long layout.
 */
export function HeroCar({ parts }: { parts: number }) {
  const garage = parts > 1, car = parts > 2, moving = parts > 3;
  const root = useRef<HTMLElement>(null);
  // Two ways to pick a part: pointing at it shows it while the pointer is there; a click (or tap, or
  // the keyboard) keeps it shown. Pointing wins while it lasts.
  const [hovered, setHovered] = useState<PartId | null>(null);
  const [pinned, setPinned] = useState<PartId | null>(null);
  const leaving = useRef(0);
  const picked = hovered ?? pinned;
  const layer = picked ? ME.layers[PARTS.find(p => p.id === picked)?.layer ?? 0] : null;

  /** Point at a part, or at nothing. Leaving waits a moment, so crossing a gap between parts does not flicker. */
  const point = (id: PartId | null) => {
    window.clearTimeout(leaving.current);
    if (id) setHovered(id);
    else leaving.current = window.setTimeout(() => setHovered(null), 140);
  };
  useEffect(() => () => window.clearTimeout(leaving.current), []);

  useGSAP(() => {
    const el = root.current;
    if (!el || !moving) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const part = (id: PartId) => el.querySelector(`[data-part="${id}"] .hc-in`);
      const thud = { yPercent: 0.6, duration: 0.05, ease: 'power1.out', yoyo: true, repeat: 1 };
      /** A light comes on, and with it what it lights: the wall, the floor, and a fifth of the car. */
      const light = (i: number, at: number) => build
        .fromTo(`[data-lamp="${i}"]`, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: 'power2.out' }, at)
        .to('.hc-dusk', { opacity: 0.88 * (1 - (i + 1) / 5), duration: 0.2, ease: 'power2.out' }, at)
        .to('.hc-words', { opacity: 0.16 + 0.168 * (i + 1), duration: 0.2, ease: 'power2.out' }, at);

      // The build: a sketch in the dark, then the floor, everything that bolts to it, and the wheels last. Held until the page is seen.
      const build = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .set('.hc-dusk', { opacity: 0.88 }, 0).set('.hc-words', { opacity: 0.16 }, 0)
        .fromTo('.hc-sketch', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.5, ease: 'none' }, 1.25)
        .fromTo('.hc-sketch > *', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.75, ease: 'power2.inOut', stagger: 0.02 }, 0)
        .from('.hc-start', { autoAlpha: 0, duration: 0.5 }, 0.6)
        .from(part('floor'), { x: -460, autoAlpha: 0, duration: 0.55 }, 0.42)
        .from(part('body'), { y: -150, autoAlpha: 0, duration: 0.42, ease: 'power2.in' }, 0.72)
        .to('.hc-shake', thud, 1.14)
        .from(part('power'), { y: -170, x: -40, autoAlpha: 0, duration: 0.42, ease: 'power2.in' }, 0.98)
        .to('.hc-shake', thud, 1.4)
        .from(part('driver'), { y: -150, autoAlpha: 0, duration: 0.4, ease: 'power2.in' }, 1.22)
        .from(part('wing'), { x: 260, autoAlpha: 0, duration: 0.46 }, 1.34)
        .from('.hc-seat', { scale: 1.5, autoAlpha: 0, duration: 0.42, stagger: 0.12 }, 1.62)
        .from('.hc-spin', { rotation: -300, duration: 0.75, stagger: 0.12 }, 1.62)
        .to('.hc-shake', thud, 2.02)
        .from('.hc-under', { autoAlpha: 0, duration: 0.7, clearProps: 'all' }, 1.7)
        .from('.hc-tag', { autoAlpha: 0, duration: 0.4, stagger: 0.05 }, 1.95) // fade only: the CSS owns the labels' position
        .from('.hc-band > *', { autoAlpha: 0, y: 20, duration: 0.6, stagger: 0.08 }, 0.3);
      [0.62, 1.14, 1.4, 1.64, 2.02].forEach((at, i) => light(i, at));
      const off = onReveal(() => build.play());

      // The light on the paint runs along the car once it is built, and again now and then; a pointer takes it over.
      const glint = el.querySelector<HTMLElement>('.hc-glint')!, at = { x: -60 };
      const shine = () => glint.style.setProperty('--at', `${at.x.toFixed(1)}%`);
      const sweep = gsap.fromTo(at, { x: -60 }, { x: 160, duration: 2.2, ease: 'power1.inOut', repeat: -1, repeatDelay: 5, delay: 2.5, paused: true, onUpdate: shine });
      let seen = false, led = false;
      const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; sweep.paused(!seen || led); });
      watch.observe(el);

      // Leaving: lights out, and the car pulls away over its own rubber as the page scrolls on.
      gsap.timeline({ defaults: { ease: 'power1.in', duration: 1 }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } })
        .fromTo('.hc-out', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05, ease: 'none', immediateRender: false }, 0.03)
        .fromTo('.hc-dusk', { opacity: 0 }, { opacity: 0.52, duration: 0.05, ease: 'none', immediateRender: false }, 0.03)
        .to('.hc-drive', { xPercent: (RUN / VIEW.w) * 100 }, 0.02)
        .to('.hc-spin', { rotation: (RUN / (2 * Math.PI * AXLE.r)) * 360 }, 0.02)
        .fromTo('.hc-rubber', { scaleX: 0 }, { scaleX: 1 }, 0.02)
        .fromTo('.hc-smoke > *', { scale: 0.2, autoAlpha: 0, transformOrigin: '50% 90%' }, { scale: 1, autoAlpha: 1, duration: 0.2, stagger: 0.03, ease: 'power1.out' }, 0.05)
        .to('.hc-smoke > *', { scale: 1.5, autoAlpha: 0, duration: 0.45, stagger: 0.03, ease: 'none' }, 0.28)
        .to('.hc-band, .hc-tags', { autoAlpha: 0, y: -24, duration: 0.3, ease: 'none' }, 0);

      // The pointer moves the eye. The wall is far, so it keeps up with it; the lights are near, so they fall behind; the
      // floor joins the two, sheared about the line the car stands on.
      const wall = gsap.quickTo('.hc-wall', 'x', { duration: 1, ease: 'power3' }), rig = gsap.quickTo('.hc-rig', 'x', { duration: 1, ease: 'power3' });
      const floor = gsap.quickTo('.hc-ground', 'skewX', { duration: 1, ease: 'power3' });
      gsap.set('.hc-ground', { transformOrigin: '50% 62.86%' });
      const lead = gsap.quickTo(at, 'x', { duration: 0.7, ease: 'power3', onUpdate: shine });
      const torch = el.querySelector<SVGElement>('.hc-torch')!, fit = el.querySelector<HTMLElement>('.hc-fit')!;
      const spot = { x: 800, y: 60, on: 0 }, draw = () => { torch.setAttribute('cx', spot.x.toFixed(0)); torch.setAttribute('cy', spot.y.toFixed(0)); torch.setAttribute('opacity', spot.on.toFixed(2)); };
      const sx = gsap.quickTo(spot, 'x', { duration: 0.6, ease: 'power3', onUpdate: draw }), sy = gsap.quickTo(spot, 'y', { duration: 0.6, ease: 'power3' }), on = gsap.quickTo(spot, 'on', { duration: 0.5, onUpdate: draw });
      const onMove = (e: globalThis.PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const eye = e.clientX / window.innerWidth - 0.5, box = fit.getBoundingClientRect(), x = ((e.clientX - box.left) / box.width) * VIEW.w, y = ((e.clientY - box.top) / box.width) * VIEW.w;
        wall(eye * 34); rig(eye * -26); floor(eye * 7);
        sx(x); sy(Math.min(300, y)); on(0.55);
        if (!led) { led = true; sweep.pause(); }
        lead(((x - 318) / 1174 - 0.16) / 0.0068);
      };
      // the light runs off the end of the car, and the sweep takes over again once it has gone
      const resume = gsap.delayedCall(0.9, () => { if (seen && !led) sweep.restart(true); }).pause();
      const onLeave = () => { wall(0); rig(0); floor(0); on(0); led = false; lead(at.x > 50 ? 160 : -60); resume.restart(true); };
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);

      return () => { off(); watch.disconnect(); resume.kill(); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); };
    });
  }, { scope: root, dependencies: [moving] });

  /** Which part's fixed hit zone the pointer is over, if any. */
  const zone = (e: { target: EventTarget }) => {
    const id = (e.target as Element).closest<SVGElement>('[data-hit]')?.dataset.hit;
    return isPart(id) ? id : null;
  };
  // The labels own their hover: their pointerover bubbles up here too and would otherwise read as "over nothing".
  const overCar = (e: PointerEvent<HTMLDivElement>) => { if (e.pointerType === 'mouse' && !(e.target as Element).closest('.hc-tag')) point(zone(e)); };
  const pin = (id: PartId | null) => { if (id) setPinned(now => (now === id ? null : id)); };

  return (
    <section className="hero hc" aria-label="Introduction" ref={root} data-picked={picked ?? undefined}>
      <div className="hc-stage">
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- pointer shortcut only: every part has a real button in the label row below */}
        <div className="hc-fit" onPointerOver={overCar} onPointerLeave={() => point(null)} onClick={e => pin(zone(e))}>
          {garage && <Wall><p className="hc-words pp-display" aria-hidden="true">I build.</p></Wall>}
          {garage && <Ground />}
          {garage && <Rig />}
          <div className="hc-out" aria-hidden="true" />
          <svg className="hc-svg hc-away" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true" focusable="false">
            <rect className="hc-rubber" x={AXLE.rear} y="417.4" width={RUN} height="5" />
            <g className="hc-smoke">{[[250, 392, 150, 58], [330, 400, 190, 52], [190, 404, 170, 44], [420, 408, 210, 40], [120, 410, 180, 34]].map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#h-air)" />)}</g>
          </svg>
          {car && <Sheet />}
          {car && <Sketch />}
          <div className="hc-drive">
            {car && <Under />}
            {car && <div className="hc-shake"><Body /><Glint /><Wheels /></div>}
            {car && <Over />}
          </div>
          {car && <Leads />}
          {car && <div className="hc-tags">
            {PARTS.map(p => (
              <Toggle className="hc-tag pp-mono" key={p.id} style={{ '--at': `${(p.at[0] / VIEW.w) * 100}%` } as CSSProperties}
                pressed={pinned === p.id} data-on={picked === p.id ? '' : undefined}
                onPointerEnter={e => { if (e.pointerType === 'mouse') point(p.id); }} onPointerLeave={() => point(null)}
                onFocus={() => point(p.id)} onBlur={() => point(null)}
                onClick={e => e.stopPropagation()} onPressedChange={() => pin(p.id)}>
                <b>{pad(p.layer + 1)}</b>{ME.layers[p.layer].name}
              </Toggle>
            ))}
          </div>}
        </div>
      </div>
      {/* the garage falls away to the page's black at the edges of the screen */}
      <div className="hc-fade" aria-hidden="true" />
      <div className="hc-band">
        <div className="hc-say">
          <h1 className="hc-name pp-mono"><span className="pp-sr">I build. </span>{ME.name}</h1>
          <p className="hc-line pp-lede">{ME.line}</p>
          <div className="hc-cta">
            <button type="button" className="pp-btn" onClick={() => toNext(root.current)}>See the products ↓</button>
            <a className="pp-btn pp-btn--ghost" href="/">Portfolio <Out /></a>
          </div>
        </div>
        <div className="hc-side">
          <p className="hc-note pp-mono" aria-live="polite">
            {layer ? <><b>{layer.name}.</b> {layer.note}</> : <span className="hc-cue">Every part is a layer of the work. Point at one.</span>}
          </p>
          <p className="hc-facts">{FACTS}</p>
        </div>
      </div>
      {/* film grain, on the hero only: the rest of the section stays clean black for the screenshots */}
      <div className="pp-grain" aria-hidden="true" />
    </section>
  );
}
