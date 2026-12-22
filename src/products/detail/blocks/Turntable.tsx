// Several unlike screens on a wall that curves round the reader and runs off both sides of the window: the front one
// in colour with black around it, what was asked for it typed in a prompt bar, the names under it as tabs. One number, `pos`, says
// how far the wall has turned, so the clock, a name and a drag all move the same thing. The front screen's subject
// slides past its frame (TurnParts), and it leans after the pointer.
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react';
import { TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { gsap, reducedMotion } from '../../motion';
import { Shot } from '../../stage/Frames';
import { bare } from '../../stop';
import { AskBar } from './AskBar';
import { PauseButton, RotRoot, useTabInView } from './Cases';
import { useOnScreen } from './diagramDraw';
import { shortTurn, stepIndex, useRotate, type Rot } from './rotate';
import { Label, usePreload, type BlockProps, type Motion } from './shared';
import { headIn, travel } from './storyMotion';
import { TurnParts } from './TurnParts';
import '../../styles/blocks-story.css';

const HOLD = 7;
const TURN = 1.3;
/** A pointer that moves less than this many px is a click, not a drag. */
const SLOP = 6;

/** Where screen `i` hangs once the wall has turned to `pos`: 0 in front, -1 and 1 beside it, out of sight past those. */
const hang = (i: number, pos: number, n: number) => {
  const d = shortTurn(pos, i, n), off = Math.abs(d);
  return { '--d': d.toFixed(4), '--a': Math.min(1, off).toFixed(4), 'z-index': String(4 - Math.round(off)), visibility: off > 1.6 ? 'hidden' : 'visible' };
};

/** Scrolling in: the screens start as one stack and the wall opens out of it to both sides. */
function arrive(m: Motion) {
  const undo = headIn(m), wall = m.q('.bs-turn-wall'), ask = m.q('.bs-turn-ask');
  if (wall) {
    travel(wall, wall, { '--open': 0, y: 90, scale: 0.8 });
    travel(wall, m.qa('.bs-turn-name'), { y: 40, opacity: 0 }, { each: 0.06 });
  }
  if (ask) travel(ask, ask, { x: 70, opacity: 0 });
  return undo;
}

/** Turns the wall: to the picked screen, and by hand under a drag or a click beside the front one (`onDrag` says when). */
function useWall(ref: RefObject<HTMLDivElement | null>, r: Rot, n: number, onDrag: (on: boolean) => void) {
  const wall = useRef({ pos: 0, ease: 'power4.inOut', drag: null as { id: number; x: number; from: number; at: number; v: number; moved: boolean } | null });
  const show = useCallback(() => {
    const el = ref.current, { pos } = wall.current, f = pos - Math.floor(pos);
    if (!el) return;
    // the camera steps back between two screens and in again on the next
    el.style.setProperty('--back', (4 * f * (1 - f)).toFixed(4));
    el.querySelectorAll<HTMLElement>('.bs-turn-card').forEach((c, i) => {
      for (const [k, v] of Object.entries(hang(i, pos, n))) c.style.setProperty(k, v);
    });
  }, [ref, n]);
  const settle = useCallback((to: number) => {
    const w = wall.current;
    gsap.to(w, { pos: to, duration: reducedMotion() ? 0 : TURN, ease: w.ease, overwrite: true, onUpdate: show });
    w.ease = 'power4.inOut';
  }, [show]);
  useEffect(() => {
    const w = wall.current, at = Math.round(w.pos), to = at + shortTurn(at, r.index, n);
    if (to !== w.pos) settle(to);
    return () => gsap.killTweensOf(w);
  }, [r.index, n, settle]);

  const drop = (go: number) => {
    const w = wall.current, i = ((go % n) + n) % n;
    w.drag = null;
    w.ease = 'power3.out'; // it is already moving
    r.hold(false);
    onDrag(false);
    if (i === r.index) settle(go);
    r.go(i);
  };
  /** Which side of the front screen the pointer is on: 1 the next, -1 the one before, 0 the front one itself. */
  const sideOf = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), side = e.clientX - box.left - box.width / 2;
    return Math.abs(side) > (e.currentTarget.firstElementChild as HTMLElement).offsetWidth / 2 ? Math.sign(side) : 0;
  };
  /** The screen a click would bring forward says so: it lights and comes a little closer (none for 0). */
  const point = (el: HTMLElement, side: number) => {
    el.toggleAttribute('data-near', side !== 0);
    const near = side ? stepIndex(r.index, n, side > 0 ? 'next' : 'prev') : -1;
    el.querySelectorAll('.bs-turn-card').forEach((c, i) => c.toggleAttribute('data-near', i === near));
  };
  return {
    onPointerDown: (e: PointerEvent) => { if (e.button === 0) wall.current.drag = { id: e.pointerId, x: e.clientX, from: 0, at: e.timeStamp, v: 0, moved: false }; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const w = wall.current, d = w.drag;
      if (!d) { if (e.pointerType === 'mouse') point(e.currentTarget, sideOf(e)); return; }
      if (d.id !== e.pointerId) return;
      if (!e.buttons) { w.drag = null; return; } // let go outside the wall
      if (!d.moved) {
        if (Math.abs(e.clientX - d.x) < SLOP) return;
        Object.assign(d, { moved: true, x: e.clientX, from: w.pos });
        gsap.killTweensOf(w);
        r.hold(true);
        onDrag(true);
        point(e.currentTarget, 0);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      const pos = d.from - (e.clientX - d.x) / (e.currentTarget.firstElementChild as HTMLElement).offsetWidth;
      d.v = 0.6 * d.v + (0.4 * (pos - w.pos)) / Math.max(1, e.timeStamp - d.at);
      d.at = e.timeStamp;
      w.pos = pos;
      show();
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const w = wall.current, d = w.drag;
      if (!d || d.id !== e.pointerId) return;
      if (d.moved) { drop(Math.round(w.pos + Math.max(-0.6, Math.min(0.6, d.v * 200)))); return; }
      w.drag = null;
      const side = sideOf(e);
      point(e.currentTarget, 0);
      if (side) r.go(side > 0 ? 'next' : 'prev');
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => point(e.currentTarget, 0),
    onPointerCancel: () => { const w = wall.current; if (w.drag?.moved) drop(Math.round(w.pos)); w.drag = null; },
  };
}

/** The front screen leans after the pointer; `--k` keeps the parts' 900-wide board the size of the screen. */
function useLean(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = new ResizeObserver(() => el.style.setProperty('--k', (((el.firstElementChild as HTMLElement).offsetWidth) / 900).toFixed(4)));
    fit.observe(el);
    if (reducedMotion() || !matchMedia('(hover: hover)').matches) return () => fit.disconnect();
    const lean = (e: globalThis.PointerEvent) => {
      const b = el.getBoundingClientRect(), leave = e.type === 'pointerleave';
      gsap.to(el, { '--px': leave ? 0 : (e.clientX - b.left) / b.width - 0.5, '--py': leave ? 0 : (e.clientY - b.top) / b.height - 0.5, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    };
    el.addEventListener('pointermove', lean);
    el.addEventListener('pointerleave', lean);
    return () => { fit.disconnect(); el.removeEventListener('pointermove', lean); el.removeEventListener('pointerleave', lean); };
  }, [ref]);
}

export function Turntable({ block, product }: BlockProps<'turntable'>) {
  const root = useRef<HTMLElement>(null), wall = useRef<HTMLDivElement>(null);
  const id = useId();
  const items = block.items, n = items.length;
  const r = useRotate(root, { count: n, hold: HOLD, setup: arrive });
  const [drag, setDrag] = useState(false);
  const hand = useWall(wall, r, n, setDrag);
  useLean(wall);
  const seen = useOnScreen(wall, 0.6);
  // the parts of the front screen, the two beside it, and the one just left, which has to fold itself up
  const [[left, front], setFront] = useState([0, 0]);
  if (front !== r.index) setFront([front, r.index]);
  const apart = new Set([left, r.index, stepIndex(r.index, n, 'next'), stepIndex(r.index, n, 'prev')]);
  // picking a name stops the clock but not the screen it picked; the Pause button stops both
  const [stopped, setStopped] = useState(false);
  const pause = { ...r, toggle: () => { setStopped(!r.paused); r.toggle(); } };
  usePreload(root);
  useTabInView(id, r.index);
  const it = items[r.index];

  return (
    <RotRoot r={r} root={root} className="dt-block dt-sec pp-wrap bs-turn" aria-labelledby={id} data-rot-state={r.rotating ? 'run' : 'off'}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-top">
        <div>
          <p className="bs-head pp-lede">{bare(block.head)}</p>
          {block.body && <p className="bs-body">{block.body}</p>}
        </div>
        {/* the bar stays (the scroll carries it in); what is in it is new for each screen */}
        {it.ask && <div className="bs-turn-ask"><AskBar key={it.ask} text={it.ask} lead={block.lead} className="bs-turn-bar" /></div>}
      </div>
      <div ref={wall} className="bs-turn-wall" id={`${id}-p`} role="tabpanel" aria-labelledby={`${id}-t${r.index}`} {...hand}>
        {items.map((x, i) => {
          const { 'z-index': zIndex, ...at } = hang(i, 0, n);
          return (
            // placed for the first screen here; from then on useWall moves it
            <div key={x.name} className="bs-turn-card" inert={i !== r.index} style={{ ...at, zIndex } as CSSProperties}>
              <div className="bs-turn-tilt" data-run={(i === r.index && seen && !stopped) || undefined}>
                <div className="bs-turn-face"><Shot media={x.media} kind={product.kind} active={i === r.index && r.inView} sizes="(min-width: 900px) 45vw, 72vw" /></div>
                {x.lifts && r.inView && apart.has(i) && (
                  <TurnParts lifts={x.lifts} open={i === r.index && seen && !drag} run={!stopped} />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="bs-turn-foot">
        <PauseButton r={pause} />
        <TabsList className="bs-turn-names">
          {items.map((x, i) => (
            <TabsTab key={x.name} value={String(i)} id={`${id}-t${i}`} aria-controls={`${id}-p`} className="bs-turn-name" data-rot={i} data-on={i === r.index || undefined} onClick={() => r.go(i)}>
              {x.name}
              <span className="bv-rot-fill" aria-hidden="true" />
            </TabsTab>
          ))}
        </TabsList>
        {it.note && <p className="bs-turn-note pp-cap">{bare(it.note)}</p>}
      </div>
    </RotRoot>
  );
}
