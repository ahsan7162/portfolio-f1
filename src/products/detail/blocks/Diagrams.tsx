// Facts as tiles, each with one small looping drawing. With a count: a bento around one big number, the rest of the
// names as a band under it. Without: larger tiles, each a drawing over its name and a line.
import { useId, useRef } from 'react';
import { bare } from '../../stop';
import { Draw, useOnScreen } from './diagramDraw';
import { countUp, Label, useBlockMotion, type BlockProps } from './shared';
import { headIn, travel } from './storyMotion';
import '../../styles/blocks-story.css';

export function Diagrams({ block }: BlockProps<'diagrams'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const run = useOnScreen(root);
  const { count, names } = block;

  useBlockMotion(root, (m) => {
    const { q, qa, enter } = m, grid = q('.bs-dg-grid');
    if (!grid) return;
    const undoHead = headIn(m);
    // scrolling in: the tiles come up from below, tilted and small, and settle into the grid one after another
    travel(grid, qa('.bs-dg-tile'), { y: (i: number) => 90 + i * 22, scale: 0.84, rotation: (i: number) => (i % 2 ? 5 : -5), autoAlpha: 0 }, { each: 0.07 });
    const n = q('[data-count]');
    const undoCount = n && countUp(n, { scrollTrigger: enter(grid) });
    return () => { undoHead(); if (undoCount) undoCount(); };
  });

  return (
    <section className="dt-block dt-sec pp-wrap bs-dg" ref={root} aria-labelledby={id} data-run={run || undefined}>
      <Label id={id}>{block.label}</Label>
      <p className="bs-head pp-lede">{bare(block.head)}</p>
      {block.body && <p className="bs-body">{block.body}</p>}
      <div className="bs-stage"><div className="bs-in">
        <ul className="bs-dg-grid" data-bento={count ? '' : undefined}>
          {count && <li className="bs-dg-tile bs-dg-count"><b className="pp-display" data-count>{count.value}</b><span>{count.label}</span></li>}
          {block.tiles.map(t => (
            <li key={t.name} className="bs-dg-tile" data-wide={t.wide || undefined}>
              <div className="bs-dg-pic" data-kind={t.draw.kind}><Draw d={t.draw} run={run} /></div>
              <h3 className="bs-dg-name">{t.name}</h3>
              {t.body && <p className="bs-dg-body">{t.body}</p>}
            </li>
          ))}
        </ul>
        {names && (
          <>
            <ul className="pp-sr">{names.map(n => <li key={n}>{n}</li>)}</ul>
            <div className="bs-dg-names" aria-hidden="true"><div>{names.map(n => <span key={n}>{n}</span>)}{names.map(n => <span key={`${n} again`}>{n}</span>)}</div></div>
          </>
        )}
      </div></div>
    </section>
  );
}
