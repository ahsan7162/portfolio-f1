// A piece of code with Copy, set large, and beside it the screen it produces or (`parts`) its parts as frames inside
// frames. The names before a bracket are solid blocks, filled in by the scroll, and each part's frame opens with its
// name. Nothing is run.
import { Fragment, useId, useRef } from 'react';
import { gsap } from '../../motion';
import { nested, type Part } from '../nested';
import { marked } from './Build';
import { MediaView } from './MediaView';
import { IconCopy } from './icons';
import { Coded, CopyStatus, Label, useBlockMotion, useCopy, type BlockProps } from './shared';
import '../../styles/blocks-content.css';

const Nest = ({ part }: { part: Part }) => (part.name === '@Each'
  ? Array.from({ length: part.times }, (_, k) => part.parts.map(p => <Nest key={`${k} ${p.i}`} part={p} />))
  : <div className="bc-part" data-i={part.i} data-leaf={!part.parts.length || undefined}><span>{part.name}</span>{part.parts.length > 0 && <div>{part.parts.map(p => <Nest key={p.i} part={p} />)}</div>}</div>);

export function Code({ block, product }: BlockProps<'code'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const [copied, copy] = useCopy();
  const drawn = block.parts ? nested(block.code) : undefined;

  useBlockMotion(root, ({ q, qa, enter }) => {
    const pair = q('.bc-code');
    if (!pair) return;
    gsap.from(qa('.bc-code > *'), { y: 32, autoAlpha: 0, duration: 0.55, stagger: 0.1, scrollTrigger: enter(pair) });
    const lit = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: pair, start: 'top 80%', end: 'top 22%', scrub: true } });
    lit.fromTo(qa('.bc-code-pre b'), { '--on': 0 }, { '--on': 1, stagger: 0.35 }, 0);
    if (drawn) lit.fromTo(qa('.bc-part'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', stagger: (_, el: HTMLElement) => Number(el.dataset.i) * 0.35 }, 0);
  });

  return (
    <section className="dt-block dt-sec pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      {block.note && <p className="bc-note">{block.note}</p>}
      <div className="bc-code" data-pair={block.result ? '' : undefined} data-parts={drawn ? '' : undefined}>
        <figure className="bc-code-panel">
          <figcaption className="bc-code-bar pp-mono">
            <span>{block.title}</span>
            <button type="button" className="bc-code-copy pp-ib" aria-label="Copy the code" data-tip={copied ? 'Copied' : 'Copy'} onClick={() => copy(block.code)}><IconCopy done={copied} /></button>
          </figcaption>
          <pre className="bc-code-pre"><code>{block.code.split('\n').map((l, i, all) => <Fragment key={all.slice(0, i + 1).join('\n')}>{marked(l)}{'\n'}</Fragment>)}</code></pre>
        </figure>
        {drawn && <div className="bc-parts" aria-hidden="true"><Nest part={drawn} /></div>}
        {block.result && (
          <figure className="bc-code-result">
            <MediaView media={block.result} product={product} />
            {block.caption && <figcaption className="bc-code-cap pp-cap"><Coded text={block.caption} /></figcaption>}
          </figure>
        )}
      </div>
      <CopyStatus copied={copied} text="Code copied" />
    </section>
  );
}
