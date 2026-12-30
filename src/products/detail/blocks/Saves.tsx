// What one small edit does to a file, with git counting: saved by the product, one line lights and the rest of the file
// stands still; saved by writing the whole file out again, line after line turns over and the count runs up. Both files
// come from the plugin's own code (stage/mwData.gen.ts), and the count from the page's line diff (lineDiff.ts).
import { useId, useRef, useState } from 'react';
import { changed, diffRows } from '../../lineDiff';
import { gsap, reducedMotion, ScrollTrigger, useGSAP } from '../../motion';
import { Coded, Label, Slide, useBlockMotion, type BlockProps } from './shared';
import { bare } from '../../stop';
import '../../styles/together.css';

export function Saves({ block }: BlockProps<'saves'>) {
  const root = useRef<HTMLElement>(null);
  const count = useRef<HTMLElement>(null);
  const was = useRef(0);
  const id = useId();
  const [way, setWay] = useState(0);
  const ways = block.ways.map(w => { const rows = diffRows(block.before, w.after); return { ...w, rows, n: changed(rows) }; });
  const { rows, n } = ways[way];

  // a way is picked: its changed lines turn over from the top down, and the count runs with them
  useGSAP(() => {
    const el = count.current, marked = root.current?.querySelectorAll('.sv-line:not([data-op="eq"])');
    if (!el || !marked) return;
    const from = was.current, to = { v: from };
    was.current = n;
    if (from === n || reducedMotion()) { el.textContent = String(n); return; }
    const all = Math.min(1.5, 0.35 + marked.length * 0.05);
    gsap.to(to, { v: n, duration: all, ease: 'none', onUpdate: () => { el.textContent = String(Math.round(to.v)); } });
    gsap.from(marked, { opacity: 0, x: -14, duration: 0.35, ease: 'power3.out', stagger: marked.length > 1 ? (all - 0.35) / marked.length : 0 });
  }, { scope: root, dependencies: [way] });

  useBlockMotion(root, ({ q }) => {
    const file = q('.sv-file');
    if (!file || block.ways.length < 2) return;
    // it shows the other way once by itself, then comes back to the product's
    const tl = gsap.timeline({ paused: true }).call(() => setWay(1), undefined, 1.2).call(() => setWay(0), undefined, 4.6);
    const stop = () => tl.kill();
    const st = ScrollTrigger.create({ trigger: file, start: 'top 62%', once: true, onEnter: () => tl.play() });
    const keys = q('.sv-ways');
    keys?.addEventListener('pointerdown', stop); keys?.addEventListener('keydown', stop);
    return () => { st.kill(); tl.kill(); keys?.removeEventListener('pointerdown', stop); keys?.removeEventListener('keydown', stop); setWay(0); };
  });

  return (
    <section className="dt-block dt-sec tg sv pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="sv-stage">
        <div className="sv-say">
          <h3 className="tg-head pp-lede">{bare(block.head)}</h3>
          <p className="tg-body"><Coded text={block.body} /></p>
          <p className="sv-count pp-display" data-way={way} aria-hidden="true"><b ref={count}>{ways[0].n}</b><span className="pp-meta">{n === 1 ? 'line changed' : 'lines changed'}</span></p>
          <p className="pp-sr" role="status">{ways[way].name}: {n} {n === 1 ? 'line' : 'lines'} changed</p>
          <div className="sv-ways" role="group" aria-label="How the file is saved">
            <Slide />
            {ways.map((w, i) => <button key={w.name} type="button" aria-pressed={i === way} onClick={() => setWay(i)}>{w.name}</button>)}
          </div>
        </div>
        <pre className="sv-file" data-way={way} aria-label={`${block.file}, as git sees it`}>
          {/* oxlint-disable-next-line react/no-array-index-key -- lines of a diff, by position */}
          {rows.map((r, i) => <span className="sv-line" data-op={r.op} key={`${way}-${i}`}><i aria-hidden="true">{r.op === 'add' ? '+' : r.op === 'del' ? '−' : ''}</i>{r.text || ' '}</span>)}
        </pre>
      </div>
      {block.note && <p className="tg-note pp-cap"><Coded text={block.note} /></p>}
    </section>
  );
}
