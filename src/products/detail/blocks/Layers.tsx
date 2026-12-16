// Markwright's editor taken apart by the scroll (the moodboard's exploded view): the editor tilts back and the layers
// it is really made of come away from one another, top down, each named beside the stack as it lifts: the toolbar, the
// page, the ProseMirror tree and the Markdown it saves (stage/MdLayers.tsx draws them). Pinned on desktop with a
// mouse, a layer a push of the wheel (stops.ts), and scrolling back up closes it the same way. Elsewhere it opens as
// it passes. With reduced motion (and before any script runs) it is open, every layer named.
import { lazy, Suspense, useId, useRef, useState } from 'react';
import { pad } from '../../format';
import { gsap, ScrollTrigger } from '../../motion';
import type { LayerId } from '../../stage/MdLayers';
import { Label, SAMPLE, useBlockMotion, type BlockProps } from './shared';
import { holdStops, underBar } from './stops';
import '../../styles/blocks-visual.css';

// the drawing is Markwright's own: it loads only on the page that shows it
const MdLayer = lazy(() => import('../../stage/MdLayers'));
/** The layers, top down, and where each comes to rest: a share of the stack's width above (+) or below (−) the page. */
const IDS: LayerId[] = ['bar', 'page', 'tree', 'md'];
const Z = [0.55, 0.18, -0.18, -0.55];
/** How far below a lifting layer the ones still together under it follow. */
const UNDER = 0.04;

export function Layers({ block }: BlockProps<'layers'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const n = IDS.length;
  // how many layers have come away: all of them where nothing plays
  const [at, setAt] = useState(n);

  useBlockMotion(root, ({ pin, q, qa }) => {
    const box = q('.bv-ly-pin'), stack = q('.bv-ly-stack'), ls = qa('.bv-ly-layer');
    if (!box || !stack || ls.length !== n) return;
    const w = () => stack.offsetWidth;
    // closed: the editor as you see it, flat, its layers a hair apart so each keeps its place
    gsap.set(stack, { rotationX: 0, rotationZ: 0 });
    gsap.set(ls, { z: i => (n - i) * 0.5 });
    setAt(0);
    // Stop k lifts layer k to its place; the layers still together under it follow just below. The first also tilts
    // the stack back, so the layers are seen from the side as they part.
    const tl = gsap.timeline({ defaults: { duration: 1, ease: 'power1.inOut' } });
    tl.to(stack, { rotationX: 56, rotationZ: -24 }, 0).to(ls[0], { z: () => Z[0] * w() }, 0);
    for (let k = 1; k < n; k++) {
      tl.to(ls[k], { z: () => Z[k] * w() }, k);
      for (let j = k + 1; j < n; j++) tl.to(ls[j], { z: () => (Z[k] - UNDER * (j - k)) * w() }, k);
    }
    let shown = 0;
    tl.eventCallback('onUpdate', () => {
      const i = Math.round(tl.progress() * n);
      if (i !== shown) { shown = i; setAt(i); }
    });
    const st = pin
      ? { trigger: box, pin: box, start: underBar(box), end: () => `+=${window.innerHeight * 0.5 * n}` }
      : { trigger: box, start: 'top 75%', end: 'bottom 30%' };
    const stops = pin ? holdStops(n + 1) : null;
    const trig = ScrollTrigger.create({ ...st, scrub: true, invalidateOnRefresh: true, animation: tl, onUpdate: stops?.moved });
    stops?.hold(trig);
    // the trigger places the timeline without its update (a page opened already past the block): name what it shows
    shown = Math.round(tl.progress() * n);
    setAt(shown);
    return () => { trig.kill(); stops?.kill(); setAt(n); };
  });

  return (
    <section className="dt-block dt-sec bv-ly pp-wrap" ref={root} aria-labelledby={id}>
      <div className="bv-ly-pin">
        <Label id={id} aside={SAMPLE}>{block.label}</Label>
        {block.head && <h3 className="bv-ly-head pp-lede">{block.head}</h3>}
        <div className="bv-ly-stage">
          <div className="bv-ly-stack">
            {IDS.map(l => (
              <div key={l} className="bv-ly-layer" data-layer={l}>
                <Suspense fallback={<div className="bv-ly-hold" />}><MdLayer layer={l} /></Suspense>
              </div>
            ))}
          </div>
        </div>
        <ol className="bv-ly-legend">
          {block.layers.map((l, i) => (
            <li key={l.name} data-on={i < at || undefined} data-now={i === at - 1 || undefined}>
              <span className="pp-mono">{pad(i + 1)}</span>
              <h4>{l.name}</h4>
              <p>{l.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
