// Strike and rewrite: a sentence that states the old way, strikes it and writes the product's way in its place, set
// wide and in the product's colour. The old way is drawn as it really looks: a code snippet, the typed reply a click
// replaces, the browser tabs, GitHub's state badge. The swap gets its own line under the sentence's lead, so the
// long old way and the short new one never rewrap the sentence. It plays once as it comes into view; with reduced
// motion (and before any script) the old way stays beside the new one, struck.
import { useId, useRef } from 'react';
import { gsap, ScrollTrigger } from '../../motion';
import { G } from '../../stage/PrView';
import { Label, useBlockMotion, type BlockProps } from './shared';
import '../../styles/blocks-visual.css';

function Was({ block }: { block: BlockProps<'strike'>['block'] }) {
  const was = Array.isArray(block.was) ? block.was : [block.was];
  switch (block.as) {
    case 'code': return <code className="bv-st-code">{was[0]}</code>;
    case 'typed': return <span className="bv-st-typed">{[...new Intl.Segmenter().segment(was[0])].map(({ segment, index }) => <span key={index}>{segment}</span>)}<i /></span>;
    case 'badge': return <span className="bv-st-badge"><G n="pr" />{was[0]}</span>;
    case 'tabs': return (
      <span className="bv-st-tabs">{was.map(t => <span className="bv-st-tab" key={t}><i />{t}</span>)}{block.more ? <span className="bv-st-more">+{block.more}</span> : null}</span>
    );
    default: return <span className="bv-st-words">{was.join(', ')}</span>;
  }
}

export function Strike({ block }: BlockProps<'strike'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();

  useBlockMotion(root, ({ q, qa }) => {
    const sec = root.current, line = q('.bv-st-line'), was = q('.bv-st-was'), now = q('.bv-st-now'), cut = q('.bv-st-was s');
    if (!sec || !line || !was || !now || !cut) return;
    // the swap stacks in one place only while it can play: the still page keeps both, side by side
    sec.dataset.live = '';
    requestAnimationFrame(() => ScrollTrigger.refresh());
    const typed = qa('.bv-st-typed > span'), tabs = qa('.bv-st-tab, .bv-st-more'), caret = q('.bv-st-typed i');
    // where it starts, set now, so nothing shows ahead of its turn
    gsap.set(cut, { scaleX: 0 });
    gsap.set(now, { yPercent: 110, autoAlpha: 0 });
    gsap.set(typed, { autoAlpha: 0 });
    gsap.set(caret, { autoAlpha: 1 });
    gsap.set(tabs, { y: '0.6em', autoAlpha: 0 });
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    let t = 0.3;
    // the old way arrives as it does: typed out, or one tab after another
    if (typed.length) {
      typed.forEach((c, i) => tl.set(c, { autoAlpha: 1 }, t + i * 0.045));
      t += typed.length * 0.045 + 0.35;
    } else if (tabs.length) {
      tl.to(tabs, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.08 }, t);
      t += tabs.length * 0.08 + 0.5;
    } else t += 0.4;
    tl.to(cut, { scaleX: 1, duration: 0.45, ease: 'power3.inOut' }, t)
      .to(caret, { autoAlpha: 0, duration: 0.1 }, t)
      .to(was, { yPercent: -110, autoAlpha: 0, duration: 0.5, ease: 'power3.in' }, t + 0.75)
      .fromTo(now, { yPercent: 110, autoAlpha: 0, '--wdth': 92 }, { yPercent: 0, autoAlpha: 1, '--wdth': 125, duration: 0.8, immediateRender: false }, t + 1.1);
    const st = ScrollTrigger.create({ trigger: line, start: 'top 72%', once: true, onEnter: () => tl.play() });
    return () => { st.kill(); delete sec.dataset.live; };
  });

  return (
    <section className="dt-block dt-sec bv-st pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <p className="pp-sr">{block.lead} {block.now}</p>
      <p className="bv-st-line pp-lede" aria-hidden="true">
        <span className="bv-st-lead">{block.lead}</span>
        <span className="bv-st-slot">
          <span className="bv-st-was"><Was block={block} /><s /></span>
          <b className="bv-st-now">{block.now}</b>
        </span>
      </p>
    </section>
  );
}
