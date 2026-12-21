// Sources wired to the tiles they feed: a pulse runs each wire in turn and its tile moves on.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../motion';
import { bare } from '../../stop';
import { useOnScreen } from './diagramDraw';
import { Label, useBlockMotion, type BlockProps } from './shared';
import { headIn, travel } from './storyMotion';
import '../../styles/blocks-story.css';

const EVERY = 1500, RUN = 900, GLOW = 700;
/** A trend tile starts from a short past ending at its value. */
const PAST = [-4, -2, -3, 1, 0, 3];
const fmt = (v: number) => v.toLocaleString('en-US');
const line = (vs: number[]) => {
  const max = Math.max(...vs), min = Math.min(...vs);
  return vs.map((v, i) => `${(i * 120) / (vs.length - 1)},${28 - ((v - min) / (max - min || 1)) * 24}`).join(' ');
};

export function Feeds({ block }: BlockProps<'feeds'>) {
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const id = useId();
  const on = useOnScreen(root);
  const [wires, setWires] = useState<{ box: string; d: string[] }>({ box: '0 0 1 1', d: [] });
  const [vals, setVals] = useState(() => block.feeds.map(f => (f.trend ? PAST.map(p => f.value + p) : [f.value])));
  const [lit, setLit] = useState<{ i: number; at: 'source' | 'tile' } | null>(null);

  // Each wire runs from the middle of its source to the middle of its tile, measured, so it holds at any size.
  useLayoutEffect(() => {
    const el = svg.current, box = root.current;
    if (!el || !box) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const mid = (q: string, i: number) => { const b = box.querySelectorAll(q)[i].getBoundingClientRect(); return b.top + b.height / 2 - r.top; };
      setWires({ box: `0 0 ${r.width} ${r.height}`, d: block.feeds.map((_, i) => { const a = mid('.bs-feeds-src', i), b = mid('.bs-feeds-tile', i), h = r.width / 2; return `M0 ${a}C${h} ${a} ${h} ${b} ${r.width} ${b}`; }) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    void document.fonts.ready.then(measure);
    return () => ro.disconnect();
  }, [block.feeds]);

  useEffect(() => {
    if (!on || reducedMotion()) return;
    let turn = 0, raf = 0, glow = 0;
    const el = svg.current;
    const tick = window.setInterval(() => {
      const i = turn++ % block.feeds.length, f = block.feeds[i];
      const path = el?.querySelectorAll('path')[i], dot = el?.querySelector('circle');
      if (!path || !dot) return;
      const land = () => {
        dot.setAttribute('opacity', '0');
        setLit({ i, at: 'tile' });
        glow = window.setTimeout(() => setLit(null), GLOW);
        const [lo, hi] = f.by ?? [1, 1];
        const add = lo + Math.round(Math.random() * (hi - lo));
        setVals(v => v.map((vs, n) => { if (n !== i) return vs; // a page left open must not count for ever: past twice where it began, a value starts again
          const up = Math.max(0, vs[vs.length - 1] + add), next = up > Math.max(10, f.value * 2) ? f.value : up; return f.trend ? [...vs.slice(-9), next] : [next]; }));
      };
      setLit({ i, at: 'source' });
      // on a phone the wires are not drawn: the source lights, then its tile
      const len = el?.clientWidth ? path.getTotalLength() : 0, t0 = performance.now();
      if (!len) { glow = window.setTimeout(land, RUN); return; }
      dot.setAttribute('opacity', '1');
      raf = requestAnimationFrame(function step(now) {
        const k = Math.min(1, (now - t0) / RUN), p = path.getPointAtLength(len * k);
        dot.setAttribute('cx', String(p.x)); dot.setAttribute('cy', String(p.y));
        if (k < 1) raf = requestAnimationFrame(step); else land();
      });
    }, EVERY);
    return () => { clearInterval(tick); cancelAnimationFrame(raf); clearTimeout(glow); el?.querySelector('circle')?.setAttribute('opacity', '0'); setLit(null); };
  }, [on, block.feeds]);

  useBlockMotion(root, (m) => {
    const { q, qa } = m, flow = q('.bs-feeds-flow');
    if (!flow) return;
    const undo = headIn(m);
    // scrolling in: the sources come from the left, the screen from the right, and the wires run across between them
    travel(flow, qa('.bs-feeds-src'), { x: -90, autoAlpha: 0 }, { each: 0.12 });
    travel(flow, qa('.bs-feeds-card'), { x: 110, autoAlpha: 0 });
    travel(flow, qa('.bs-feeds-wires'), { clipPath: 'inset(0% 100% 0% 0% round 0em)' });
    return undo;
  });

  return (
    <section className="dt-block dt-sec pp-wrap bs-feeds" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <p className="bs-head pp-lede">{bare(block.head)}</p>
      {block.body && <p className="bs-body">{block.body}</p>}
      <div className="bs-stage"><div className="bs-in bs-feeds-flow">
        <ul className="bs-feeds-srcs">
          {block.feeds.map((f, i) => (
            <li key={f.source} className="bs-feeds-src" data-on={(lit?.i === i && lit.at === 'source') || undefined}><b>{f.source}</b><span>{f.note}</span></li>
          ))}
        </ul>
        <svg className="bs-feeds-wires" ref={svg} viewBox={wires.box} aria-hidden="true">
          {block.feeds.map((f, i) => <path key={f.source} d={wires.d[i]} />)}
          <circle r="5" opacity="0" />
        </svg>
        <div className="bs-feeds-card" aria-live="off">
          <p className="bs-feeds-title"><b>{block.title}</b>{block.tag && <small>{block.tag}</small>}</p>
          {block.feeds.map((f, i) => (
            <div key={f.tile} className="bs-feeds-tile" data-on={(lit?.i === i && lit.at === 'tile') || undefined}>
              <span>{f.tile}</span>
              {f.trend
                ? <svg viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden="true"><polyline points={line(vals[i])} /></svg>
                : <b>{fmt(vals[i][0])}</b>}
            </div>
          ))}
        </div>
      </div></div>
    </section>
  );
}
