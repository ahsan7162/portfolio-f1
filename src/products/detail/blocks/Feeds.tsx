// Sources and what they keep current, each pair one shape: a ribbon with the source written on its left end and its
// live number on its right. A light runs along each ribbon in turn, and as it lands the number moves on. Point at a
// ribbon and it is the one that refreshes, at once and for as long as the pointer stays.
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { reducedMotion } from '../../motion';
import { bare } from '../../stop';
import { useOnScreen } from './diagramDraw';
import { Label, useBlockMotion, type BlockProps } from './shared';
import { headIn, travel } from './storyMotion';
import '../../styles/blocks-story.css';

const EVERY = 1700, RUN = 1000;
/** A trend starts from a short past ending at its value. */
const PAST = [-5, -3, -4, -1, -2, 1, 0, 2, 1, 3];
const fmt = (v: number) => v.toLocaleString('en-US');

/** Every size below is in em of the stage, 75 wide: the ends' heights, the room between the right ends, and where a ribbon bends. */
const W = 75, SRC = 5.6, BIG = 10, TILE = 6.6, GAP = 0.8, BEND = [20, 46], R = 0.9;
/** Where each ribbon's two ends sit. The first feed's right end is the big one. */
function ends(n: number) {
  const tall = BIG + (n - 1) * (TILE + GAP), step = n > 1 ? (tall - SRC) / (n - 1) : 0;
  return { tall, at: Array.from({ length: n }, (_, i) => ({ src: i * step, tile: i ? BIG + GAP + (i - 1) * (TILE + GAP) : 0, h: i ? TILE : BIG })) };
}
function ribbon({ src, tile, h }: { src: number; tile: number; h: number }) {
  const [a, b] = BEND, m = (a + b) / 2, foot = src + SRC, base = tile + h;
  return `M${R} ${src}H${a}C${m} ${src} ${m} ${tile} ${b} ${tile}H${W - R}Q${W} ${tile} ${W} ${tile + R}V${base - R}Q${W} ${base} ${W - R} ${base}H${b}C${m} ${base} ${m} ${foot} ${a} ${foot}H${R}Q0 ${foot} 0 ${foot - R}V${src + R}Q0 ${src} ${R} ${src}Z`;
}

export function Feeds({ block }: BlockProps<'feeds'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const on = useOnScreen(root);
  const [vals, setVals] = useState(() => block.feeds.map(f => (f.trend ? PAST.map(p => Math.max(1, f.value + p)) : [f.value])));
  const [lit, setLit] = useState(-1);
  const { tall, at } = ends(block.feeds.length);
  const held = useRef(-1), beat = useRef(() => {});

  useEffect(() => {
    if (!on || reducedMotion()) return;
    let turn = 0, land = 0, tick = 0;
    const run = () => {
      const i = held.current < 0 ? turn++ % block.feeds.length : held.current, f = block.feeds[i];
      setLit(i);
      land = window.setTimeout(() => {
        setLit(-1);
        const [lo, hi] = f.by ?? [1, 1], add = lo + Math.round(Math.random() * (hi - lo));
        setVals(v => v.map((vs, n) => { if (n !== i) return vs; // a page left open must not count for ever: past twice where it began, a value starts again
          const up = Math.max(1, vs[vs.length - 1] + add), next = up > Math.max(10, f.value * 2) ? f.value : up; return f.trend ? [...vs.slice(1 - PAST.length), next] : [next]; }));
      }, RUN);
    };
    const start = () => { tick = window.setInterval(run, EVERY); };
    beat.current = () => { clearInterval(tick); clearTimeout(land); run(); start(); };
    start();
    return () => { beat.current = () => {}; clearInterval(tick); clearTimeout(land); setLit(-1); };
  }, [on, block.feeds]);

  useBlockMotion(root, (m) => {
    const { q, qa } = m, flow = q('.bs-feeds-flow');
    if (!flow) return;
    const undo = headIn(m);
    // scrolling in: each ribbon runs out of its source and across to its number
    const paths = qa('.bs-feeds-rib');
    if (paths[0]?.getClientRects().length) travel(flow, paths, { clipPath: 'inset(0% 100% 0% 0% round 0em)' }, { each: 0.18 });
    travel(flow, qa('.bs-feeds-src'), { x: -40, opacity: 0 }, { each: 0.18 });
    travel(flow, qa('.bs-feeds-tile'), { x: 60, opacity: 0 }, { each: 0.18 });
    return undo;
  });

  return (
    <section className="dt-block dt-sec pp-wrap bs-feeds" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-top">
        <div>
          <p className="bs-head pp-lede">{bare(block.head)}</p>
          {block.body && <p className="bs-body">{block.body}</p>}
        </div>
        <p className="bs-feeds-title"><b>{block.title}</b>{block.tag && <small>{block.tag}</small>}</p>
      </div>
      <div className="bs-stage"><div className="bs-in">
        <ul className="bs-feeds-flow" style={{ '--tall': `${tall}em` } as CSSProperties}>
          {block.feeds.map((f, i) => (
            <li key={f.source} data-on={lit === i || undefined} onPointerEnter={e => { if (e.pointerType === 'mouse') { held.current = i; beat.current(); } }} onPointerLeave={() => { held.current = -1; }} style={{ '--src': `${at[i].src}em`, '--tile': `${at[i].tile}em`, '--h': `${at[i].h}em` } as CSSProperties}>
              <svg className="bs-feeds-rib" viewBox={`0 0 ${W} ${tall}`} aria-hidden="true"><path d={ribbon(at[i])} /><path className="bs-feeds-run" d={ribbon(at[i])} /></svg>
              <p className="bs-feeds-src"><b>{f.source}</b><span>{f.note}</span></p>
              <p className="bs-feeds-tile" aria-live="off">
                <span>{f.tile}</span>
                {f.trend
                  // oxlint-disable-next-line react/no-array-index-key -- the bars, by their place
                  ? <span className="bs-feeds-past" aria-hidden="true">{vals[i].map((n, k) => <i key={k} style={{ '--n': n / Math.max(...vals[i]) } as CSSProperties} />)}</span>
                  : <b key={vals[i][0]} className="pp-display">{fmt(vals[i][0])}</b>}
              </p>
            </li>
          ))}
        </ul>
      </div></div>
    </section>
  );
}
