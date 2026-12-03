// One big sentence that lights up word by word with the scroll, a paragraph beside it, and short points. The
// sentence can carry live chips (stage/headChips.tsx): the product's own small pieces, working where its words name
// them, set with {0}, {1} and played by one loop while the sentence is on screen.
import { useId, useRef, type CSSProperties } from 'react';
import { gsap, ScrollTrigger } from '../../motion';
import { HEAD_CHIPS } from '../../stage/headChips';
import { Label, useBlockMotion, type BlockProps } from './shared';

/** Three or four columns, whichever leaves the fuller last row: six points sit 3 + 3, not 4 + 2. */
const cols = (n: number) => { const full = (c: number) => (n % c || c) / c; return full(4) >= full(3) ? 4 : 3; };

/**
 * The sentence as words; `*starred*` runs (even mid-word, e.g. "*fast*,") are marked for the accent. A `{0}` token
 * is a chip, kept on the word before it (and any stop after it follows the chip), so it never starts a line alone.
 */
function words(head: string) {
  let acc = false;
  const out: { id: string; parts: { text: string; acc: boolean; id: string }[]; chip?: number; after?: string }[] = [];
  head.split(/\s+/).filter(Boolean).forEach((tok, i) => {
    const marker = /^\{(\d+)\}(.*)$/.exec(tok);
    const prev = out[out.length - 1];
    if (marker && prev) { prev.chip = Number(marker[1]); prev.after = marker[2]; return; }
    out.push({
      id: `${i}${tok}`,
      parts: tok.split('*').map((text, j) => {
        if (j > 0) acc = !acc;
        return { text, acc, id: `${j}` };
      }).filter(p => p.text),
    });
  });
  return out;
}

export function Statement({ block }: BlockProps<'statement'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const chips = block.chips ? HEAD_CHIPS[block.chips] : null;

  useBlockMotion(root, ({ q, qa, enter }) => {
    const head = q('.dt-why-head');
    if (head) {
      gsap.fromTo(qa('.dt-w'), { opacity: 0.14 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: head, start: 'top 82%', end: 'bottom 48%', scrub: true },
      });
    }
    const body = q('.dt-why-body');
    if (body) gsap.from(body, { y: 24, autoAlpha: 0, duration: 0.5, scrollTrigger: enter(body) });
    const points = qa('.dt-point');
    if (points[0]) gsap.from(points, { y: 14, autoAlpha: 0, duration: 0.4, stagger: 0.025, scrollTrigger: enter(points[0], 'top 94%') });
    // the chips work only while the sentence is on screen
    if (head && chips) {
      const loop = chips.loop(q, qa);
      ScrollTrigger.create({ trigger: head, start: 'top bottom', end: 'bottom top', onToggle: s => { if (s.isActive) loop.play(); else loop.pause(); } });
    }
  });

  return (
    <section className="dt-block dt-sec pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="dt-why">
        <p className="dt-why-head pp-lede">
          {words(block.head).map(w => (
            <span key={w.id}>
              <span className="dt-w" data-chip={w.chip !== undefined ? '' : undefined}>
                {w.parts.map(p => (p.acc ? <em key={p.id}>{p.text}</em> : <span key={p.id}>{p.text}</span>))}
                {w.chip !== undefined && <><span aria-hidden="true"> <span className="dt-chip-at">{chips?.chips[w.chip]}</span></span>{w.after}</>}
              </span>{' '}
            </span>
          ))}
        </p>
        <p className="dt-why-body">{block.body}</p>
      </div>
      {block.points && block.points.length > 0 && (
        <ul className="dt-points" style={{ '--cols': cols(block.points.length) } as CSSProperties}>{block.points.map(p => <li className="dt-point" key={p}>{p}</li>)}</ul>
      )}
    </section>
  );
}
