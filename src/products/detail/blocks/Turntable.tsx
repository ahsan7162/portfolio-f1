// Several unlike screens on a turning table: the front one in colour, what was asked for it typed in a prompt bar,
// the names along the rim as tabs. The table turns one place at a time, the short way round, on a clock.
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { reducedMotion } from '../../motion';
import { Shot } from '../../stage/Frames';
import { bare } from '../../stop';
import { PauseButton, RotRoot } from './Cases';
import { useRotate } from './rotate';
import { Label, usePreload, type BlockProps, type Motion } from './shared';
import { headIn, travel } from './storyMotion';
import '../../styles/blocks-story.css';

const HOLD = 4.5;
const TYPE_MS = 26;
/** The table's radius and the rim's two radii, in em of the stage. */
const R = 24, RIM_X = 25, RIM_Y = 2.6;

/** How many places to turn from `from` to `to` on a table of `n`, the short way: negative is backwards. */
export function shortTurn(from: number, to: number, n: number) {
  const d = (((to - from) % n) + n) % n;
  return d > n / 2 ? d - n : d;
}

/** Scrolling in: the table rises, its cards come out from the middle and it turns into place. */
function arrive(m: Motion) {
  const undo = headIn(m), table = m.q('.bs-turn-table'), ask = m.q('.bs-turn-ask');
  if (table) travel(table, table, { '--open': 0, y: 90, scale: 0.86 });
  if (ask) travel(ask, ask, { x: 70, autoAlpha: 0 });
  return undo;
}

/** `text` typing itself each time it changes; whole with reduced motion. */
function useTyped(text: string) {
  const [t, setT] = useState({ text, n: reducedMotion() ? text.length : 0 });
  useEffect(() => {
    if (reducedMotion()) return;
    let n = 0;
    const timer = setInterval(() => { n++; setT({ text, n }); if (n >= text.length) clearInterval(timer); }, TYPE_MS);
    return () => clearInterval(timer);
  }, [text]);
  return reducedMotion() ? text : text.slice(0, t.text === text ? t.n : 0);
}

export function Turntable({ block, product }: BlockProps<'turntable'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const items = block.items, n = items.length, step = 360 / n;
  const r = useRotate(root, { count: n, hold: HOLD, setup: arrive });
  usePreload(root);
  // the places turned so far, so the table never unwinds the long way
  const [spin, setSpin] = useState({ at: 0, turn: 0 });
  if (spin.at !== r.index) setSpin({ at: r.index, turn: spin.turn + shortTurn(spin.at, r.index, n) });
  const it = items[r.index];
  const typed = useTyped(it.ask ?? '');

  return (
    <RotRoot r={r} root={root} className="dt-block dt-sec pp-wrap bs-turn" aria-labelledby={id} data-rot-state={r.rotating ? 'run' : 'off'}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-top">
        <div>
          <p className="bs-head pp-lede">{bare(block.head)}</p>
          {block.body && <p className="bs-body">{block.body}</p>}
        </div>
        {it.ask && (
          <p className="bs-turn-ask">
            {block.lead && <small className="pp-meta">{block.lead}</small>}
            <span className="pp-sr">{it.ask}</span>
            <b aria-hidden="true">{typed}<i /></b>
            <span className="bs-turn-send" aria-hidden="true">↑</span>
          </p>
        )}
      </div>
      <div className="bs-stage">
        <div className="bs-in bs-turn-table" id={`${id}-p`} role="tabpanel" aria-labelledby={`${id}-t${r.index}`}>
          <div className="bs-turn-spin">
          <div className="bs-turn-ring" style={{ transform: `translateZ(${-R}em) rotateY(${-spin.turn * step}deg)` }}>
            {items.map((x, i) => {
              const off = Math.abs(shortTurn(r.index, i, n));
              return (
                <div key={x.name} className="bs-turn-card" data-d={Math.min(off, 3)} inert={off !== 0} style={{ transform: `rotateY(${i * step}deg) translateZ(calc(var(--open, 1) * ${R}em))` }}>
                  <Shot media={x.media} kind={product.kind} active={off === 0 && r.inView} />
                </div>
              );
            })}
          </div>
          </div>
          <div className="bs-turn-floor" aria-hidden="true" />
          <TabsList className="bs-turn-rim">
            {items.map((x, i) => {
              const a = (shortTurn(r.index, i, n) * step * Math.PI) / 180, front = Math.cos(a);
              const style = { '--x': `${Math.sin(a) * RIM_X}em`, '--y': `${front * RIM_Y}em`, '--s': 0.82 + (0.18 * (front + 1)) / 2, opacity: front < -0.6 ? 0 : 1 } as CSSProperties;
              return (
                <TabsTab key={x.name} value={String(i)} id={`${id}-t${i}`} aria-controls={`${id}-p`} className="bs-turn-name" data-rot={i} data-on={i === r.index || undefined} style={style} onClick={() => r.go(i)}>
                  {x.name}
                  <span className="bv-rot-fill" aria-hidden="true" />
                </TabsTab>
              );
            })}
          </TabsList>
          {it.note && <p className="bs-turn-note pp-cap">{bare(it.note)}</p>}
        </div>
      </div>
      <div className="bs-turn-bar"><PauseButton r={r} /></div>
    </RotRoot>
  );
}
