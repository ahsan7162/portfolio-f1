// The turntable's front screen, coming apart: its plate and the parts that climb out of the frame and move.
// Mounted only for the screen in front and the next one. Until every part is in, the whole picture under it shows.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap, reducedMotion } from '../../motion';
import type { Lift, Lifts, Part } from '../../types';

/** The parts start once the wall has nearly stopped turning. */
const WAIT = 0.75;

/** A part is laid out at the size it has once it is out, so it is never a small picture blown up. */
const out = ({ from: [cx, cy], size }: Lift, [x, y]: [number, number]): [number, number] => [cx + (x - cx) * size, cy + (y - cy) * size];

const place = (l: Lift, p: Part) => {
  const [x, y] = out(l, [p.box[0], p.box[1]]), w = p.box[2] * l.size, h = p.box[3] * l.size;
  const at = p.about && out(l, p.about);
  return {
    left: x, top: y, width: w, height: h, '--time': p.time && `${p.time}s`, '--late': p.late && `${p.late}s`, '--turn': p.turn && `${p.turn}deg`,
    transformOrigin: at && `${at[0] - x}px ${at[1] - y}px`,
    // a part that runs along a path starts from the board's corner, where the path is measured from
    ...(p.path && { left: 0, top: 0, offsetPath: `path("M${p.path.map(q => out(l, q).map(Math.round).join(' ')).join('L')}")` }),
  } as CSSProperties;
};

export function TurnParts({ lifts: { plate, lifts }, open, run }: { lifts: Lifts; /** Out of the frame, or back in it. */ open: boolean; run: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let here = true;
    Promise.all([...ref.current!.querySelectorAll('img')].map(i => i.decode()))
      .then(() => { if (here) setReady(true); }, () => { /* a part did not load: the whole picture stays */ });
    return () => { here = false; };
  }, []);

  const on = ready && open;
  useEffect(() => {
    const el = ref.current!, still = reducedMotion(), els = [...el.querySelectorAll<HTMLElement>('.bs-turn-lift')];
    const inside = (l: Lift) => ({ x: 0, y: 0, z: 1, scale: 1 / l.size });
    const outside = (l: Lift) => ({ x: l.by[0], y: l.by[1], z: l.near, scale: 1 });
    if (still) {
      gsap.set(el, { autoAlpha: on ? 1 : 0 });
      els.forEach((e, i) => gsap.set(e, outside(lifts[i])));
      return;
    }
    const tl = gsap.timeline({ delay: on ? WAIT : 0 });
    if (!on) {
      els.forEach((e, i) => tl.to(e, { ...inside(lifts[i]), autoAlpha: 1, duration: 0.32, ease: 'power2.in', overwrite: true }, 0));
      tl.to(el, { autoAlpha: 0, duration: 0.12, overwrite: true });
    } else {
      els.forEach((e, i) => gsap.set(e, { ...inside(lifts[i]), autoAlpha: 1 }));
      tl.to(el, { autoAlpha: 1, duration: 0.25, ease: 'none', overwrite: true });
      els.forEach((e, i) => {
        const l = lifts[i], at = 0.1 + i * 0.09;
        if (l.stamp) {
          tl.set(e, { autoAlpha: 0 }, 0).fromTo(e, { ...outside(l), z: 90, scale: 1.35, rotation: 5 }, { ...outside(l), rotation: 0, autoAlpha: 1, duration: 0.38, ease: 'power4.in' }, at + 0.75);
        } else if (l.via) {
          // along the way at the size it was drawn, then out toward the reader
          const start = l.via[0], rest = l.via.slice(1);
          tl.set(e, { x: start[0], y: start[1] }, 0)
            .to(e, { keyframes: { x: rest.map(p => p[0]), y: rest.map(p => p[1]), ease: 'power1.inOut', easeEach: 'none' }, duration: 0.95 }, at)
            .to(e, { ...outside(l), duration: 1.1, ease: 'power3.inOut' });
        } else tl.to(e, { ...outside(l), duration: 1.3, ease: 'power3.out' }, at);
      });
    }
    return () => { tl.kill(); };
  }, [on, lifts]);

  return (
    <div ref={ref} className="bs-turn-parts" aria-hidden="true" data-run={(on && run) || undefined}>
      <img className="bs-turn-plate" src={plate} alt="" decoding="async" />
      {lifts.map(l => (
        <div key={l.from.join()} className="bs-turn-lift" style={{ transformOrigin: `${l.from[0]}px ${l.from[1]}px` }}>
          {l.parts.map(p => <img key={p.src} src={p.src} alt="" decoding="async" data-move={p.move} style={place(l, p)} />)}
        </div>
      ))}
    </div>
  );
}
