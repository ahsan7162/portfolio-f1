// Point at cells and ask: a small sheet to drag over, the plugin's own Ask bar under it with the exact address of what is
// picked, and the chat beside it. The question goes over with the address on it, and the agent does it to those cells and no
// others: the numbers turn, and the formulas beside them follow. It plays once by itself, then holds over the sheet: your
// turn. Whatever is dragged over is what the agent gets; the arrow keys pick too (with Shift, more than one).
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Flip, gsap, reducedMotion } from '../../motion';
import { FileTile } from './fileTiles';
import { Label, useBlockMotion, Words, type BlockProps } from './shared';
import { ShowHand, ShowPause, useShow } from './show';
import { cellsOf, inPick, money, placeOf, roundIn, span, type Pick } from './sheet';
import '../../styles/together.css';

const col = (c: number) => String.fromCharCode(65 + c);
/** How long the agent takes, in seconds. */
const WORK = 1.1;

export function Ask({ block }: BlockProps<'ask'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const { sheet, start, file } = block;
  const [rows, setRows] = useState(block.rows);
  const [pick, setPick] = useState<Pick>(start);
  const [sent, setSent] = useState<{ place: string; pick: Pick } | null>(null);
  const [reply, setReply] = useState<{ say: string; cells: string[] } | null>(null);
  const drag = useRef(false), touch = useRef(false), grid = useRef<HTMLDivElement>(null);

  const b = span(pick), place = `${sheet}!${placeOf(pick)}`;
  const cells = cellsOf(rows, pick), numbers = cells.filter(v => /^-?\$/.test(v)).map(v => Number(v.replace(/[$,]/g, '')));
  const sum = numbers.reduce((a, n) => a + n, 0);

  const fresh = () => { setRows(block.rows); setSent(null); setReply(null); };
  const choose = (p: Pick) => { if (sent) fresh(); setPick(p); };
  const onKey = (e: KeyboardEvent) => {
    const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (!by) return;
    e.preventDefault();
    const r = Math.min(rows.length - 1, Math.max(1, pick[2] + by[0])), c = Math.min(rows[0].length - 1, Math.max(0, pick[3] + by[1]));
    choose(e.shiftKey ? [pick[0], pick[1], r, c] : [r, c, r, c]);
  };

  // with touch a cell is picked by a tap: a finger that comes down on the sheet may be scrolling the page
  const onTap = (e: MouseEvent) => {
    const at = touch.current ? (e.target as Element).closest<HTMLElement>('[data-cell]')?.dataset.cell?.split('-').map(Number) : null;
    if (at && at[0] > 0) choose([at[0], at[1], at[0], at[1]]);
  };

  /** The address leaves the bar and lands in the chat, with the question. */
  const send = () => {
    const chip = root.current?.querySelector('.ak-bar .ak-place'), from = chip && !reducedMotion() ? Flip.getState(chip) : null;
    flushSync(() => { setSent({ place, pick }); setReply(null); });
    const to = root.current?.querySelector('.ak-chat .ak-msg .ak-place');
    if (from && to) Flip.from(from, { targets: to, duration: 0.7, ease: 'power3.inOut', scale: true, zIndex: 5 });
  };
  // and the agent does it, there and nowhere else
  useEffect(() => {
    if (!sent || reply) return;
    const t = window.setTimeout(() => {
      const next = roundIn(block.rows, sent.pick), where = placeOf(sent.pick);
      setRows(next.rows);
      setReply({ cells: next.changed, say: next.changed.length ? `Done. I rounded ${next.changed.length} ${next.changed.length === 1 ? 'cell' : 'cells'} in ${where}, and the formulas followed.` : next.formulas ? `${where} is worked out from Planned and Spent, so I left it alone.` : `There is nothing to round in ${where}.` });
    }, WORK * 1000);
    return () => clearTimeout(t);
  }, [sent, reply, block.rows]);

  /** The question written out, or not yet. */
  const letters = (on: boolean) => { gsap.set(root.current?.querySelectorAll('.ak-said i') ?? [], { opacity: on ? 1 : 0 }); };
  const last = useRef({ send, fresh });
  useEffect(() => { last.current = { send, fresh }; });

  const show = useShow(root, (tl, hand, el) => {
    const [r, c, r2, c2] = start, cell = (y: number, x: number) => `[data-cell="${y}-${x}"]`;
    tl.call(() => { last.current.fresh(); setPick([r, c, r, c]); letters(false); }, undefined, 0.01);
    hand.enter(cell(r, c), 0.4); hand.press(cell(r, c), 1.3, () => {}, 0.7);
    hand.move(cell(r2, c2), 1.5, 0.9);
    for (let k = r + 1; k <= r2; k++) tl.call(() => setPick([r, c, k, c2]), undefined, 1.5 + ((k - r) / (r2 - r)) * 0.66);
    tl.fromTo(el.querySelectorAll('.ak-said i'), { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.03, immediateRender: false }, 2.7);
    const typed = 2.7 + block.question.length * 0.03;
    hand.press('.ak-field button', typed + 0.7, () => last.current.send(), 0.7);
    // now it is yours: the pointer drags in the air over other cells
    const free = typed + 0.7 + WORK + 2.4;
    hand.move(cell(3, 0), free, 0.8); hand.offer(cell(3, 0), free + 0.8, 6.4); hand.leave(free + 7.4);
    tl.to({}, { duration: 0.6 }, free + 7.6);
  }, { area: '.ak-stage', idle: 14, take: () => letters(true), back: () => last.current.fresh() });

  useBlockMotion(root, ({ qa, q, enter }) => {
    const box = q('.ak-win');
    if (box) gsap.from(qa('.ak-row'), { opacity: 0, y: 10, duration: 0.45, ease: 'expo.out', stagger: 0.03, scrollTrigger: enter(box, 'top 78%') });
  });

  return (
    <section className="dt-block dt-sec tg ak pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="tg-top"><Words className="tg-head pp-lede" text={block.head} /><ShowPause show={show} /></div>
      <div className="ak-stage">
        <div className="ak-win">
          <p className="tg-file"><FileTile kind="sheet" />{file}</p>
          {/* one Tab stop, then the arrow keys, as in a sheet */}
          <div className="ak-grid" ref={grid} style={{ '--ak-n': rows[0].length - 2 } as CSSProperties} role="grid" tabIndex={0} data-cursor="Drag" aria-label={`${file}, picked: ${place}`} onKeyDown={onKey} onClick={onTap} onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; }}>
            <div className="ak-row ak-cols" aria-hidden="true"><i />{rows[0].map((_, c) => <i key={col(c)} data-on={(c >= b.left && c <= b.right) || undefined}>{col(c)}</i>)}</div>
            {rows.map((row, r) => (
              <div className="ak-row" role="row" key={row[0]} data-head={r === 0 || undefined}>
                <i aria-hidden="true" data-on={(r >= b.top && r <= b.bottom) || undefined}>{r + 1}</i>
                {row.map((v, c) => {
                  const on = inPick(pick, r, c), edge = on ? `${r === b.top ? 't' : ''}${r === b.bottom ? 'b' : ''}${c === b.left ? 'l' : ''}${c === b.right ? 'r' : ''}` : undefined;
                  const used = v.endsWith('%') ? Math.min(100, parseInt(v, 10)) : undefined, was = block.rows[r][c];
                  return (
                    <span key={col(c)} role="gridcell" aria-selected={on} data-cell={`${r}-${c}`} data-edge={edge} data-num={/^-?\$|%$/.test(v) || undefined} data-new={reply?.cells.includes(`${r}-${c}`) || undefined} style={used === undefined ? undefined : { background: used < 50 ? `color-mix(in oklab, var(--ak-low), var(--ak-mid) ${used * 2}%)` : `color-mix(in oklab, var(--ak-mid), var(--ak-high) ${(used - 50) * 2}%)` }}
                      onPointerDown={e => { touch.current = e.pointerType === 'touch'; if (r === 0 || touch.current) return; drag.current = true; choose(e.shiftKey ? [pick[0], pick[1], r, c] : [r, c, r, c]); }}
                      onPointerEnter={() => { if (drag.current && r > 0) setPick(p => [p[0], p[1], r, c]); }}>{v === was ? v : <b key={v} className="ak-turned"><s>{was}</s><span>{v}</span></b>}</span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="ak-bar">
            <p className="ak-at"><Star />{!sent && <span className="ak-place" data-flip-id="place">{place}</span>}<span className="ak-sums">{numbers.length > 1 && <>Sum <b>{money(sum)}</b></>}</span></p>
            <div className="ak-field">
              <p className="ak-said" aria-label={block.question}><span aria-hidden="true">{[...new Intl.Segmenter().segment(block.question)].map(({ segment, index }) => <i key={index}>{segment}</i>)}</span></p>
              <button type="button" data-cursor="" onClick={send} disabled={!!sent}>{sent ? 'Sent' : 'Put in chat'}</button>
            </div>
          </div>
        </div>
        <div className="ak-chat" data-sent={!!sent || undefined}>
          <p className="ak-you">{block.before[0]}</p>
          <p className="ak-says">{block.before[1]}</p>
          {sent && <div className="ak-msg ak-you"><span className="ak-place" data-flip-id="place">{sent.place}</span> {block.question}</div>}
          {sent && <p className="ak-says" data-is={reply ? undefined : 'now'} role={show.mine ? 'status' : undefined}>{reply ? reply.say : 'Working on it'}</p>}
        </div>
      </div>
      <ShowHand turn={matchMedia('(pointer: coarse)').matches ? 'Your turn: tap a cell' : 'Your turn: drag over cells'} />
    </section>
  );
}

const Star = () => <svg className="ak-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 3l1.9 5.6L18.5 10.5l-5.6 1.9L11 18l-1.9-5.6L3.5 10.5l5.6-1.9zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" /></svg>;
