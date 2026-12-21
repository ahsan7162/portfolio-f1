// One screen under several named looks: a key per look, and each pick wipes the next one in over the last.
import { useId, useRef, useState } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { Shot } from '../../stage/Frames';
import { bare } from '../../stop';
import { PauseButton } from './Cases';
import { useRotate } from './rotate';
import { Label, usePreload, type BlockProps } from './shared';
import '../../styles/blocks-story.css';

const HOLD = 3.5;

export function Looks({ block, product }: BlockProps<'looks'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const r = useRotate(root, { count: block.looks.length, hold: HOLD });
  usePreload(root);
  // the look before this one stays under it while this one wipes in
  const [shown, setShown] = useState({ at: 0, was: 0 });
  if (shown.at !== r.index) setShown({ at: r.index, was: shown.at });

  return (
    <section className="dt-block dt-sec pp-wrap bs-looks" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-top">
        <div>
          <p className="bs-head pp-lede">{bare(block.head)}</p>
          {block.body && <p className="bs-body">{block.body}</p>}
        </div>
        <div className="bs-looks-keys">
          <div className="bs-keys" role="group" aria-label="Look">
            {block.looks.map((l, i) => (
              <Toggle key={l.name} className="bs-key bs-rot-key" data-rot={i} pressed={i === r.index} onPressedChange={() => r.go(i)}>
                <span className="bv-rot-fill" aria-hidden="true" />{l.name}
              </Toggle>
            ))}
          </div>
          <PauseButton r={r} />
        </div>
      </div>
      <div className="bs-stage">
        <div className="bs-in bs-looks-in">
          <div className="bs-surface bs-looks-win">
            {block.looks.map((l, i) => (
              <div key={l.name} className="bs-pic bs-looks-lay" data-on={i === shown.at || undefined} data-was={(i === shown.was && i !== shown.at) || undefined} aria-hidden={i !== shown.at}>
                <Shot media={l.media} kind={product.kind} />
              </div>
            ))}
          </div>
          {block.sets && (
            <div className="bs-looks-rail">
              {block.sets.map(s => (
                <div key={s.name}>
                  <h3 className="bs-looks-set">{s.name}</h3>
                  <ul className="bs-looks-items">{s.items.map(x => <li key={x}>{x}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
