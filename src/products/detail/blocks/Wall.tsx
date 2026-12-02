// A wall of the product's parts, each drawn live on a card in the product's colour, in rows that drift sideways
// along a wall bowed toward the viewer. Scrolling speeds the rows up, pointing at the wall slows them to a stop, and
// Pause stops them. Decorative and inert: screen readers get the card titles once, as a list.
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { gsap, ScrollTrigger } from '../../motion';
import { Shot } from '../../stage/Frames';
import { IconPlayPause } from './icons';
import { Label, useBlockMotion, type BlockProps } from './shared';
import { bow, deal, radius, wrap } from './wallLayout';
import '../../styles/blocks-visual.css';

const ROWS = 3;
/** Cards a row needs to run past both edges of a wide screen; shorter rows repeat. */
const MIN = 8;
/** Drift, in card widths a second. */
const SPEED = 0.09;
/** Room between cards, as a share of a card's width. */
const GAP = 0.07;

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function Wall({ block, product }: BlockProps<'wall'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const rows = useMemo(() => deal(block.cards, ROWS, MIN), [block.cards]);
  const [paused, setPaused] = useState(false);
  const stop = useRef(false);
  stop.current = paused;
  /** How far the rows have drifted, in card widths. */
  const at = useRef(0);
  const place = useRef(() => {});

  // Lays the cards out on the bow at the current drift; with reduced motion this is all that runs.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const rowEls = [...el.querySelectorAll<HTMLElement>('.bv-wall-row')];
    let geo: { cards: HTMLElement[]; pitch: number; span: number }[] = [];
    let r = 1;
    place.current = () => geo.forEach((g, ri) => {
      // rows alternate direction, and every other row sits half a card over, like bricks
      const moved = (ri % 2 ? -1 : 1) * at.current * g.pitch + (ri % 2 ? g.pitch / 2 : 0);
      g.cards.forEach((c, i) => {
        const { x, z, turn } = bow(wrap((i + 0.5) * g.pitch - g.span / 2 + moved, g.span), r);
        c.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${turn.toFixed(2)}deg)`;
      });
    });
    const measure = () => {
      geo = rowEls.map((row) => {
        const cards = [...row.children] as HTMLElement[];
        const pitch = (cards[0]?.offsetWidth ?? 0) * (1 + GAP);
        return { cards, pitch, span: pitch * cards.length };
      });
      const span = Math.max(...geo.map((g) => g.span));
      r = radius(el.clientWidth, span);
      // the camera stays well behind the nearest a row's end ever comes, or that card would pass through it
      const rowsEl = el.querySelector<HTMLElement>('.bv-wall-rows');
      if (rowsEl) rowsEl.style.perspective = `${Math.max(el.clientWidth * 0.9 + 400, bow(span / 2, r).z * 1.5)}px`;
      place.current();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rows]);

  useBlockMotion(root, () => {
    const el = root.current;
    if (!el) return;
    const boost = { v: 1 };
    const hover = { v: 1 };
    const tick = (_: number, dt: number) => {
      if (stop.current) return;
      at.current += (SPEED * boost.v * hover.v * Math.min(dt, 50)) / 1000;
      place.current();
    };
    let on = false;
    const run = (yes: boolean) => {
      if (yes !== on) gsap.ticker[yes ? 'add' : 'remove'](tick);
      on = yes;
    };
    const st = ScrollTrigger.create({
      trigger: el, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => run(self.isActive),
      onUpdate: (self) => {
        const to = 1 + Math.min(6, Math.abs(self.getVelocity()) / 300);
        gsap.to(boost, { v: to, duration: 0.15, overwrite: true, onComplete: () => { gsap.to(boost, { v: 1, duration: 0.8, ease: 'power2.out' }); } });
      },
    });
    run(st.isActive);
    // a mouse resting on the wall slows it to a stop, to read a card; touch never does. The rows are inert, not the
    // wall, so the pointer still reaches it.
    const wall = el.querySelector<HTMLElement>('.bv-wall-rows');
    const slow = (e: PointerEvent) => { if (e.pointerType === 'mouse') gsap.to(hover, { v: 0, duration: 0.9, ease: 'power2.out', overwrite: true }); };
    const go = () => gsap.to(hover, { v: 1, duration: 0.9, ease: 'power2.in', overwrite: true });
    wall?.addEventListener('pointerenter', slow);
    wall?.addEventListener('pointerleave', go);
    return () => {
      run(false);
      st.kill();
      wall?.removeEventListener('pointerenter', slow);
      wall?.removeEventListener('pointerleave', go);
    };
  });

  return (
    <section className="dt-block dt-sec bv-wall" ref={root} aria-labelledby={id}>
      <div className="pp-wrap">
        <Label id={id}>{block.label}</Label>
        {block.head && <p className="bv-wall-head pp-lede">{block.head}</p>}
      </div>
      <ul className="pp-sr">{block.cards.map((c, i) => <li key={i}>{c.title}</li>)}</ul>
      <div className="bv-wall-rows" aria-hidden="true">
        {rows.map((row, ri) => (
          <div className="bv-wall-row" key={ri} inert>
            {row.map(({ card }, i) => {
              const n = ri * 7 + i;
              const look: Vars = { '--hx': `${(n * 37) % 100}%`, '--hy': `${(n * 53) % 60}%`, '--mix': `${34 + ((n * 23) % 36)}%` };
              return (
                <div className="bv-wall-card bv-tint" key={i} style={look}>
                  <p className="bv-wall-title">{card.title}</p>
                  <div className="bv-wall-screen"><Shot media={card.media} kind={product.kind} /></div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="bv-wall-bar pp-wrap">
        <Toggle className="bv-wall-pause bv-rot-btn pp-ib" pressed={paused} aria-label="Pause the wall" data-tip={paused ? 'Play' : 'Pause'} onPressedChange={() => setPaused(!paused)}>
          <IconPlayPause paused={paused} />
        </Toggle>
        {block.note && <p className="bv-wall-note pp-cap">{block.note}</p>}
      </div>
    </section>
  );
}
