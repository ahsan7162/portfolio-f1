// Everything that can hold a pull request up, as stickers slapped onto one: peel them off and it clears. The drawing, the
// rule and the dragging are the product's (stage/PrStickers.tsx); this block owns the words and the slap as it arrives.
import { lazy, Suspense, useId, useRef } from 'react';
import { gsap } from '../../motion';
import { Accented, useBlockMotion, type BlockProps } from './shared';
import { bare } from '../../stop';
import '../../styles/blocks-visual.css';

const Drawing = lazy(() => import('../../stage/PrStickers').then(m => ({ default: m.Stickers })));

export function Stickers({ block }: BlockProps<'stickers'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();

  useBlockMotion(root, ({ q }) => {
    const stage = q('.bv-stk-stage');
    if (!stage) return;
    // the line slides in against the scroll, and the pull request tips up to face the reader
    gsap.fromTo(q('.bv-stk-head'), { xPercent: 18 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'top 12%', scrub: 0.6 } });
    gsap.fromTo(stage, { rotationX: 34, scale: 0.8, transformPerspective: 1600, transformOrigin: '50% 0%' }, { rotationX: 0, scale: 1, ease: 'power1.out', clearProps: 'transform', scrollTrigger: { trigger: stage, start: 'top bottom', end: 'top 40%', scrub: 0.6 } });
    // CSS slaps them on one by one: they load after this runs, so a class on the stage starts it
    stage.dataset.wait = '';
    gsap.to(stage, { duration: 0.01, scrollTrigger: { trigger: stage, start: 'top 52%', once: true }, onStart: () => { delete stage.dataset.wait; stage.dataset.slap = ''; } });
    return () => { delete stage.dataset.wait; delete stage.dataset.slap; };
  });

  return (
    <section className="dt-block dt-sec pp-wrap bv-stk" ref={root} aria-labelledby={id}>
      <h2 id={id} className="pp-sr">{block.label}</h2>
      <p className="bv-stk-head pp-display">{bare(block.head)}</p>
      <p className="bv-stk-body"><Accented text={block.body} /></p>
      <div className="bv-stk-stage"><Suspense fallback={null}><Drawing /></Suspense></div>
    </section>
  );
}
