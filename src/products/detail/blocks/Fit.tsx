// The product at the sizes it can take inside its host's window: a key per size moves its edge across.
import { useId, useRef, type CSSProperties } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { Shot } from '../../stage/Frames';
import { bare } from '../../stop';
import { PauseButton } from './Cases';
import { useRotate } from './rotate';
import { Label, usePreload, type BlockProps } from './shared';
import '../../styles/blocks-story.css';

const HOLD = 4.2;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

export function Fit({ block, product }: BlockProps<'fit'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const r = useRotate(root, { count: block.sizes.length, hold: HOLD });
  usePreload(root);
  const now = block.sizes[r.index];

  return (
    <section className="dt-block dt-sec pp-wrap bs-fit" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-top">
        <div>
          <p className="bs-head pp-lede">{bare(block.head)}</p>
          {block.body && <p className="bs-body">{block.body}</p>}
        </div>
        <div className="bs-fit-keys">
          <div className="bs-keys" role="group" aria-label="Size">
            {block.sizes.map((s, i) => (
              <Toggle key={s.name} className="bs-key bs-rot-key" data-rot={i} pressed={i === r.index} onPressedChange={() => r.go(i)}>
                <span className="bv-rot-fill" aria-hidden="true" />{s.name}
              </Toggle>
            ))}
          </div>
          <PauseButton r={r} />
        </div>
      </div>
      <div className="bs-stage">
        <div className="bs-in bs-surface bs-fit-shell">
          <div className="bs-fit-host" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
          {block.sizes.map((s, i) => {
            const on = i === r.index;
            // a size before this one stays open while this one covers it, so only the edge is seen to move
            const open = on || (i < r.index && s.span <= now.span);
            const total = s.panes?.reduce((n, p) => n + p.share, 0) ?? 1;
            let before = 0;
            return (
              <div key={s.name} className="bs-fit-lay" data-open={open || undefined} aria-hidden={!on} style={{ left: pct(1 - s.span), gridTemplateColumns: s.panes?.map(p => `${p.share}fr`).join(' ') }}>
                {s.panes ? s.panes.map((p, k) => {
                  const style = { width: pct(total / p.share), left: pct(-before / p.share) } as CSSProperties;
                  before += p.share;
                  return (
                    <div key={`${p.tag}-${before}`} className="bs-fit-pane">
                      <div className="bs-fit-slice" data-scrolls={p.scrolls || undefined} style={style}>
                        <Shot media={'alt' in s.media && k ? { ...s.media, alt: '' } : s.media} kind={product.kind} />
                      </div>
                      <b className="bs-fit-tag">{p.tag}</b>
                    </div>
                  );
                }) : <div className="bs-pic"><Shot media={s.media} kind={product.kind} /></div>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
