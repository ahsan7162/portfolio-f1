// Point at cells and ask about them: a small sheet to drag over, and the plugin's own Ask bar under it with the exact
// address of what is picked. Put in chat carries the address over to the chat box. It picks three cells by itself as it
// comes into view and hands over at the first press; the arrow keys pick too (with Shift, more than one).
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Flip, gsap, reducedMotion, ScrollTrigger } from '../../motion';
import { flushSync } from 'react-dom';
import { FileTile } from './fileTiles';
import { Coded, Label, useBlockMotion, type BlockProps } from './shared';
import { bare } from '../../stop';
import '../../styles/together.css';

type Pick = { r: number; c: number; r2: number; c2: number };
const col = (c: number) => String.fromCharCode(65 + c);
const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const box = (p: Pick) => ({ top: Math.min(p.r, p.r2), bottom: Math.max(p.r, p.r2), left: Math.min(p.c, p.c2), right: Math.max(p.c, p.c2) });

export function Ask({ block }: BlockProps<'ask'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const { sheet, rows, start, file } = block;
  const [pick, setPick] = useState<Pick>({ r: start[0], c: start[1], r2: start[2], c2: start[3] });
  const [sent, setSent] = useState<{ place: string; cells: string } | null>(null);
  const drag = useRef(false), film = useRef<gsap.core.Timeline | null>(null);

  const b = box(pick);
  const place = `${sheet}!${col(b.left)}${b.top + 1}${b.top === b.bottom && b.left === b.right ? '' : `:${col(b.right)}${b.bottom + 1}`}`;
  const cells = rows.slice(b.top, b.bottom + 1).flatMap(r => r.slice(b.left, b.right + 1));
  const numbers = cells.filter(v => /^-?\$/.test(v)).map(v => Number(v.replace(/[$,]/g, '')));
  const sum = numbers.reduce((a, n) => a + n, 0);

  const take = () => { film.current?.progress(1).kill(); film.current = null; };
  const choose = (p: Pick) => { setPick(p); setSent(null); };
  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault(); take();
    const r2 = Math.min(rows.length - 1, Math.max(1, pick.r2 + by[0])), c2 = Math.min(rows[0].length - 1, Math.max(0, pick.c2 + by[1]));
    choose(e.shiftKey ? { ...pick, r2, c2 } : { r: r2, c: c2, r2, c2 });
  };

  /** The address leaves the bar and lands in the chat box. */
  const send = () => {
    take();
    const chip = root.current?.querySelector('.ak-bar .ak-place');
    const from = chip && !reducedMotion() ? Flip.getState(chip) : null;
    flushSync(() => setSent({ place, cells: cells.join(' ') }));
    const to = root.current?.querySelector('.ak-chat .ak-place');
    if (from && to) Flip.from(from, { targets: to, duration: 0.75, ease: 'power3.inOut', scale: true, zIndex: 5 });
  };

  useBlockMotion(root, ({ q, qa }) => {
    const grid = q('.ak-grid'), said = q('.ak-said');
    if (!grid || !said) return;
    const letters = [...said.querySelectorAll('span')];
    const [r, c, r2, c2] = start;
    const tl = gsap.timeline({ paused: true });
    setPick({ r, c, r2: r, c2: c });
    tl.from(qa('.ak-row'), { opacity: 0, y: 10, duration: 0.45, ease: 'expo.out', stagger: 0.03 }, 0);
    for (let k = c + 1; k <= c2; k++) tl.call(() => setPick({ r, c, r2, c2: k }), undefined, 0.9 + (k - c) * 0.22);
    tl.from(letters, { opacity: 0, duration: 0.01, stagger: 0.028 }, 1.8);
    film.current = tl;
    const st = ScrollTrigger.create({ trigger: grid, start: 'top 70%', once: true, onEnter: () => tl.play() });
    return () => { st.kill(); tl.progress(1).kill(); film.current = null; setPick({ r, c, r2, c2 }); };
  });

  return (
    <section className="dt-block dt-sec tg ak pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id} aside="Drag over cells">{block.label}</Label>
      <div className="tg-top">
        <h3 className="tg-head pp-lede">{bare(block.head)}</h3>
        <p className="tg-body"><Coded text={block.body} /></p>
      </div>
      <div className="ak-stage">
        <div className="ak-win">
          <p className="ak-file"><FileTile kind="sheet" />{file}</p>
          {/* one Tab stop, then the arrow keys, as in a sheet */}
          <div className="ak-grid" style={{ '--ak-n': rows[0].length - 2 } as CSSProperties} role="grid" tabIndex={0} aria-label={`${file}, picked: ${place}`} onKeyDown={onKey} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
            <div className="ak-row ak-cols" aria-hidden="true"><i />{rows[0].map((_, c) => <i key={col(c)} data-on={(c >= b.left && c <= b.right) || undefined}>{col(c)}</i>)}</div>
            {rows.map((row, r) => (
              <div className="ak-row" role="row" key={row[0]} data-head={r === 0 || undefined}>
                <i aria-hidden="true" data-on={(r >= b.top && r <= b.bottom) || undefined}>{r + 1}</i>
                {row.map((v, c) => {
                  const on = r >= b.top && r <= b.bottom && c >= b.left && c <= b.right;
                  const edge = on ? `${r === b.top ? 't' : ''}${r === b.bottom ? 'b' : ''}${c === b.left ? 'l' : ''}${c === b.right ? 'r' : ''}` : undefined;
                  const used = v.endsWith('%') ? Math.min(100, parseInt(v, 10)) : undefined;
                  return (
                    <span key={col(c)} role="gridcell" aria-selected={on} data-edge={edge} data-num={/^-?\$|%$/.test(v) || undefined} style={used === undefined ? undefined : { background: used < 50 ? `color-mix(in oklab, var(--ak-low), var(--ak-mid) ${used * 2}%)` : `color-mix(in oklab, var(--ak-mid), var(--ak-high) ${(used - 50) * 2}%)` }}
                      onPointerDown={e => { if (r === 0) return; if (e.pointerType === 'mouse') drag.current = true; take(); choose(e.shiftKey ? { ...pick, r2: r, c2: c } : { r, c, r2: r, c2: c }); }}
                      onPointerEnter={() => { if (drag.current && r > 0) setPick(p => ({ ...p, r2: r, c2: c })); }}>{v}</span>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="ak-sums">{numbers.length > 1 && <><span>Sum: <b>{money(sum)}</b></span><span>Average: <b>{money(sum / numbers.length)}</b></span></>}<span>Count: <b>{cells.length}</b></span></p>
          <div className="ak-bar">
            <p className="ak-at"><Star />{!sent && <span className="ak-place" data-flip-id="place">{place}</span>}<span className="ak-vals">{cells.slice(0, 6).join(' ')}{cells.length > 6 ? ' …' : ''}</span></p>
            <div className="ak-field">
              <p className="ak-said" aria-label={block.question}>{[...new Intl.Segmenter().segment(block.question)].map(({ segment, index }) => <span key={index} aria-hidden="true">{segment}</span>)}</p>
              <button type="button" onClick={send} disabled={!!sent}>Put in chat</button>
            </div>
          </div>
        </div>
        <div className="ak-chat" data-has={sent ? '' : undefined}>
          <div className="ak-old">
            <p className="ak-you">{block.before[0]}</p>
            <p>{block.before[1]}</p>
          </div>
          <div className="ak-box" role="status">
            {sent ? (
              <div className="ak-msg">
                <p><span className="ak-place" data-flip-id="place">{sent.place}</span> <span className="ak-vals">in {file}</span></p>
                <p>{block.question}</p>
              </div>
            ) : <p className="ak-empty">{block.empty}</p>}
            <p className="ak-foot">{sent ? 'Nothing is sent until you send it' : ''}<Up /></p>
          </div>
        </div>
      </div>
    </section>
  );
}

const Star = () => <svg className="ak-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.6L18.5 10.5l-5.6 1.9L11 18l-1.9-5.6L3.5 10.5l5.6-1.9zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" /></svg>;
const Up = () => <svg className="ak-up" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 18V6M6.5 11.5 12 6l5.5 5.5" /></svg>;
