// Two versions of one screen, overlapped, and what changed between them: each change lights its place on both.
import { useId, useRef, useState, type CSSProperties } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { reducedMotion } from '../../motion';
import { Shot } from '../../stage/Frames';
import { bare } from '../../stop';
import type { Box, Media } from '../../types';
import { PauseButton } from './Cases';
import { useRotate } from './rotate';
import { Label, usePreload, type BlockProps } from './shared';
import '../../styles/blocks-story.css';

const HOLD = 2.4;
const MARK = { add: '+', change: '~', remove: '-' } as const;
const WORD = { add: 'Added', change: 'Changed', remove: 'Removed' } as const;
const pct = (n: number) => `${(n * 100).toFixed(2)}%`;
const at = (b: Box): CSSProperties => ({ left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h) });
const ratio = (m: Media) => ('width' in m && m.width && m.height ? `${m.width} / ${m.height}` : '16 / 10');

export function Changes({ block, product }: BlockProps<'changes'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const n = block.changes.length;
  const r = useRotate(root, { count: n + (block.out ? 1 : 0), hold: HOLD });
  usePreload(root);
  const [hover, setHover] = useState<number | null>(null);
  // the reader's own press of the out key, until the clock moves on
  const [sent, setSent] = useState<{ at: number; on: boolean } | null>(null);
  if (sent && sent.at !== r.index) setSent(null);
  const lit = hover ?? (r.index < n ? r.index : -1);
  const out = sent?.on ?? (r.index === n || reducedMotion());
  const now = block.changes[lit] as (typeof block.changes)[number] | undefined;

  const sheet = (side: 'old' | 'new', v: { tag: string; media: Media }) => (
    <div className={`bs-chg-sheet bs-chg-sheet--${side}`}>
      <p className="bs-chg-tag pp-mono">{v.tag}</p>
      <div className="bs-chg-shot" style={{ aspectRatio: ratio(v.media) }}>
        <div className="bs-pic"><Shot media={v.media} kind={product.kind} /></div>
        {block.changes.map((c, i) => {
          const box = side === 'old' ? c.was : c.now;
          return box && <i key={c.text} className="bs-chg-box" data-kind={c.kind} data-on={i === lit || undefined} style={at(box)} aria-hidden="true" />;
        })}
      </div>
    </div>
  );

  return (
    <section className="dt-block dt-sec pp-wrap bs-chg" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-chg-grid">
        <div className="bs-chg-words">
          <p className="bs-head pp-lede">{bare(block.head)}</p>
          {block.body && <p className="bs-body">{block.body}</p>}
          <ul className="bs-chg-list">
            {block.changes.map((c, i) => (
              <li key={c.text}>
                <button
                  type="button" className="bs-chg-row" data-rot={i} data-on={i === lit || undefined} aria-pressed={i === lit}
                  onClick={() => r.go(i)} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                >
                  <span className="bv-rot-fill" aria-hidden="true" />
                  <b aria-hidden="true">{MARK[c.kind]}</b><span className="pp-sr">{WORD[c.kind]}: </span><span>{c.text}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="bs-chg-out">
            {block.out && (
              <>
                <Toggle className="bs-key bs-rot-key" data-rot={n} pressed={out} onPressedChange={() => { setSent({ at: n, on: !out }); r.go(n); }}>
                  <span className="bv-rot-fill" aria-hidden="true" />{block.out.label}
                </Toggle>
                <span className="bs-chg-file pp-meta" data-on={out || undefined} aria-hidden={!out}>{block.out.file}</span>
              </>
            )}
            <PauseButton r={r} />
          </div>
        </div>
        <div className="bs-stage bs-chg-stage">
          <div className="bs-chg-vers" data-front={now?.was && !now.now ? 'old' : undefined}>
            {sheet('old', block.from)}
            {sheet('new', block.to)}
          </div>
        </div>
      </div>
    </section>
  );
}
