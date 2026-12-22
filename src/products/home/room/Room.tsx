// The footer room: my day on a loop. Loaded on its own, when the footer comes near (Home.tsx).
import { useEffect, useRef, useState } from 'react';
import { whenIdle } from '../../../lib/idle';
import { onReveal } from '../../arrive';
import { gsap, reducedMotion } from '../../motion';
import { ACTS, buildLoop, initialState, makeRender, nextMark, type Act } from './day';
import { Scene } from './Scene';
import { Floor, Wall } from './Set';
import { Street } from './Street';
import '../../styles/room.css';

export default function Room() {
  const root = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLTimeElement>(null);
  const doing = useRef<HTMLSpanElement>(null);
  const jumpTo = useRef<(act: Act) => void>(() => {});
  const toggle = useRef<() => void>(() => {});
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    // The drawing mounts hidden. Its materials are fetched and decoded first, so it never shows as bare paint and no image is
    // decoded while the camera moves (a slow network, or a browser without AVIF, gets the paint). Then the timeline is built
    // and the room posed in the next idle moment, so the mount and the setup never share one frame.
    let stop = () => {}, drop = () => {}, gone = false;
    const made = Array.from(root.current!.querySelectorAll('image'), el => {
      const img = new Image();
      img.src = el.getAttribute('href')!;
      return img.decode().catch(() => {});
    });
    void Promise.race([Promise.all(made), new Promise(r => { setTimeout(r, 2500); })]).then(() => {
      if (!gone) drop = whenIdle(() => { stop = setUp(root.current!, { time: time.current!, doing: doing.current!, jumpTo, toggle, setPaused }); }, 600, 60);
    });
    return () => { gone = true; drop(); stop(); };
  }, []);

  return (
    <div className="rm" ref={root}>
      <figure className="rm-stage">
        <Wall />
        <Floor />
        <Scene onSpot={act => jumpTo.current(act)} />
        <Street />
        <figcaption className="pp-sr">
          A drawing of my room, on a loop: I sleep, eat biryani, code with Claude and Codex, watch Netflix and play a game, a different one each night, while my cat keeps its own day around me.
        </figcaption>
      </figure>
      <div className="rm-bar pp-mono">
        <p className="rm-now"><time ref={time}>01:30</time><span ref={doing}>Asleep</span></p>
        <ul className="rm-ctrl" aria-label="Skip to a part of the day">
          {ACTS.map(a => (
            <li key={a.id}><button type="button" data-act={a.id} aria-current="false" onClick={() => jumpTo.current(a.id)}>{a.name}</button></li>
          ))}
          <li><button type="button" className="rm-pause" onClick={() => toggle.current()}>{paused ? 'Play' : 'Pause'}</button></li>
        </ul>
      </div>
    </div>
  );
}

type Handles = { time: HTMLTimeElement; doing: HTMLSpanElement; jumpTo: { current: (act: Act) => void }; toggle: { current: () => void }; setPaused: (on: boolean) => void };

/** Builds the day, poses the room and starts watching for when it should play. Returns the clean-up. */
function setUp(el: HTMLDivElement, { time, doing, jumpTo, toggle, setPaused }: Handles) {
  const stage = el.querySelector<HTMLElement>('.rm-stage')!, svg = stage.querySelector<SVGSVGElement>('[data-layer="mid"]')!;
  const S = initialState();
  const loop = buildLoop(S);
  const box = stage.getBoundingClientRect();
  const narrow = { on: box.width < 700, w: box.width, h: box.height };
  const render = makeRender(stage, S, loop, {
    root: el, time, doing, narrow,
    acts: Array.from(el.querySelectorAll<HTMLElement>('[data-act]')),
  });
  const { tl } = loop;
  tl.eventCallback('onUpdate', render);
  const still = reducedMotion();
  let seen = false, revealed = false, stopped = false, skipping: gsap.core.Tween | null = null;
  // The day's own clock draws each frame while it runs; what moves the camera on its own draws only when it doesn't.
  const redraw = () => { if (tl.paused()) render(); };
  const crane = gsap.quickTo(S, 'crane', { duration: 0.7, ease: 'power3.out', onUpdate: redraw });
  const torch = gsap.quickTo(S, 'torch', { duration: 0.6, ease: 'power2.out', onUpdate: redraw });
  const look = gsap.quickTo(S, 'look', { duration: 1.4, ease: 'power3.out', onUpdate: redraw }), lookY = gsap.quickTo(S, 'lookY', { duration: 1.4, ease: 'power3.out' });
  // the day opens on the street, and waits there until most of it has scrolled in
  let opened = false;
  const run = () => { if (skipping) return; if (seen && opened && revealed && !stopped && !still) tl.play(); else tl.pause(); };
  if (still) S.crane = 0;

  // Reduced motion: the room holds one moment (mid-morning at the desk) and a skip jumps straight to its part.
  tl.totalTime(still ? nextMark(loop, 'code', 0) + 2.5 : 0);
  render();
  el.dataset.ready = '';

  jumpTo.current = act => {
    const at = nextMark(loop, act, tl.totalTime());
    skipping?.kill();
    if (still) { tl.totalTime(at + 2.5); render(); return; }
    tl.pause();
    // the day fast-forwards to it, everything in the room moving at speed
    skipping = gsap.to(tl, {
      totalTime: at, duration: Math.min(2.4, Math.max(0.9, (at - tl.totalTime()) / 25)), ease: 'power2.inOut',
      onComplete: () => { skipping = null; run(); },
    });
  };
  toggle.current = () => { stopped = !stopped; setPaused(stopped); run(); };

  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (still) return;
    const shown = e.intersectionRect.height / Math.min(e.boundingClientRect.height, e.rootBounds?.height ?? Infinity);
    // coming in from below, the camera is up on the roof and comes down the building with the scroll
    crane(1 - shown);
    if (shown > 0.72) opened = true;
    run();
  }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  io.observe(el);
  const cancel = onReveal(() => { revealed = true; run(); });
  const ro = new ResizeObserver(([e]) => { narrow.on = e.contentRect.width < 700; narrow.w = e.contentRect.width; narrow.h = e.contentRect.height; render(); });
  ro.observe(stage);

  // the cat watches the pointer, and answers a click; the camera leans with it
  const watch = (e: PointerEvent) => {
    if (!still && e.pointerType === 'mouse') {
      const at = stage.getBoundingClientRect();
      look((e.clientX - at.left) / at.width * 2 - 1); lookY((e.clientY - at.top) / at.height * 2 - 1); torch(1);
    }
    const m = svg.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    S.px = p.x; S.py = p.y;
  };
  const cat = svg.querySelector('[data-r="cat"]')!;
  const meow = () => {
    gsap.timeline({ onUpdate: render })
      .fromTo(S, { hop: 0 }, { hop: 1, duration: 0.45, ease: 'power1.inOut' })
      .to(S, { meow: 1, duration: 0.2 }, 0)
      .to(S, { meow: 0, duration: 0.4 }, 1.3);
  };
  const leave = () => { look(0); lookY(0); torch(0); };
  el.addEventListener('pointermove', watch, { passive: true });
  el.addEventListener('pointerleave', leave);
  cat.addEventListener('click', meow);

  return () => {
    io.disconnect(); ro.disconnect(); cancel();
    el.removeEventListener('pointermove', watch);
    el.removeEventListener('pointerleave', leave);
    cat.removeEventListener('click', meow);
    skipping?.kill(); tl.kill(); gsap.killTweensOf(S);
  };
}
