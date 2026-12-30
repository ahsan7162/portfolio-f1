// What one small edit does to a file, with git counting: saved by the product, one line lights and the rest of the file
// stands still; saved by writing the whole file out again, line after line turns over and the count runs up. The drawn
// pointer goes from one to the other by itself. Both files come from the plugin's own code (stage/mwData.gen.ts), and the count from the page's line diff (lineDiff.ts).
import { useId, useRef, useState } from 'react';
import { changed, diffRows } from '../../lineDiff';
import { gsap, reducedMotion, useGSAP } from '../../motion';
import { FileTile } from './fileTiles';
import { Label, Slide, useBlockMotion, Words, type BlockProps } from './shared';
import { ShowHand, ShowPause, useShow } from './show';
import '../../styles/together.css';

const lines = (n: number) => (n === 1 ? 'line changed' : 'lines changed');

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
    // the file rolls to where something happened: to the one line, or along all of them as they turn
    const roll = root.current?.querySelector<HTMLElement>('.sv-roll'), room = roll?.parentElement?.clientHeight ?? 0, one = marked[0] as HTMLElement | undefined;
    const long = roll ? Math.max(0, roll.offsetHeight - room + 40) : 0, y = marked.length > 2 ? -long : one ? -Math.max(0, Math.min(long, one.offsetTop - room * 0.42)) : 0;
    const from = was.current, to = { v: from };
    was.current = n;
    if (from === n || reducedMotion()) { el.textContent = String(n); gsap.set(roll ?? null, { y: marked.length > 2 ? 0 : y }); return; }
    const all = Math.min(1.5, 0.35 + marked.length * 0.05);
    gsap.fromTo(el, { scale: 0.86 }, { scale: 1, duration: 0.7, ease: 'back.out(2.6)', transformOrigin: '0 100%', delay: all - 0.25 });
    if (roll) gsap.fromTo(roll, { y: marked.length > 2 ? 0 : y - 40 }, { y, duration: marked.length > 2 ? all + 0.9 : 0.6, ease: marked.length > 2 ? 'power1.inOut' : 'expo.out', delay: marked.length > 2 ? 0.25 : 0 });
    gsap.to(to, { v: n, duration: all, ease: 'none', onUpdate: () => { const v = Math.round(to.v); el.textContent = String(v); if (el.nextSibling) el.nextSibling.textContent = lines(v); } });
    gsap.from(marked, { opacity: 0, x: -14, duration: 0.35, ease: 'power3.out', stagger: marked.length > 1 ? (all - 0.35) / marked.length : 0 });
  }, { scope: root, dependencies: [way] });

  const show = useShow(root, (tl, hand) => {
    const key = (i: number) => `.sv-ways button:nth-of-type(${i + 1})`;
    tl.call(() => setWay(0), undefined, 0.01);
    hand.enter(key(1), 1.4); hand.press(key(1), 2.4, () => setWay(1), 0.9); hand.leave(3.4);
    hand.enter(key(0), 6); hand.press(key(0), 7, () => setWay(0), 0.9); hand.leave(8);
    tl.to({}, { duration: 1.6 }, 8.4);
  }, { area: '.sv-stage' });
  useBlockMotion(root);

  return (
    <section className="dt-block dt-sec tg sv pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="sv-stage">
        <div className="sv-say">
          <Words className="tg-head pp-lede" text={block.head} />
          <p className="sv-count pp-display" data-way={way} aria-hidden="true"><b ref={count}>{ways[0].n}</b><span>{lines(n)}</span></p>
          <p className="pp-sr" role="status">{ways[way].name}: {n} {lines(n)}</p>
          <div className="sv-ways" role="group" aria-label="How the file is saved">
            <Slide />
            {ways.map((w, i) => <button key={w.name} type="button" aria-pressed={i === way} onClick={() => setWay(i)}>{w.name}</button>)}
          </div>
        </div>
        <div className="sv-doc"><p className="tg-file"><FileTile kind="markdown" />{block.file}<ShowPause show={show} /></p>
        <pre className="sv-file" data-way={way} aria-label={`${block.file}, as git sees it`}>
          {/* oxlint-disable-next-line react/no-array-index-key -- lines of a diff, by position */}
          <span className="sv-roll">{rows.map((r, i) => <span className="sv-line" data-op={r.op} key={`${way}-${i}`}><i aria-hidden="true">{r.op === 'add' ? '+' : r.op === 'del' ? '−' : ''}</i>{r.text || ' '}</span>)}</span>
        </pre></div>
      </div>
      <ShowHand />
    </section>
  );
}
