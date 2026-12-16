// The honest small print: limits and things to know before installing, as rows. Only a warning is marked, in the product's colour.
import { useId, useRef } from 'react';
import { gsap } from '../../motion';
import { Label, useBlockMotion, type BlockProps } from './shared';
import '../../styles/blocks-content.css';

export function Notes({ block }: BlockProps<'notes'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();

  useBlockMotion(root, ({ q, qa, enter }) => {
    const list = q('.bc-notes');
    if (list) gsap.from(qa('.bc-note-item'), { y: 28, autoAlpha: 0, duration: 0.5, stagger: 0.05, scrollTrigger: enter(list) });
  });

  return (
    <section className="dt-block dt-sec pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <ul className="bc-notes">
        {block.items.map(it => (
          <li key={it.title} className="bc-note-item" data-warn={it.warn ? '' : undefined}>
            {/* the left column, as in the specs; empty unless the row is a warning */}
            <p className="bc-note-kind pp-meta">{it.warn && 'Heads up'}</p>
            <div className="bc-note-text">
              <h3 className="bc-note-title pp-lede">{it.title}</h3>
              <p className="bc-note-body">{it.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
