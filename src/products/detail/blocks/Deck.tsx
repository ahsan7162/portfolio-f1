// A hand of cards to pick from: templates, themes, presets. On a wide screen the hand fans out as it enters and a
// card lifts under the pointer or focus; on a narrow one the cards sit in a row you swipe. Picking a card flies it
// into a dialog at full size, where a card with `source` can also show the text behind it.
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { Toggle } from '@ui-sdk/react/toggle';
import { Shot } from '../../stage/Frames';
import { gsap, reducedMotion, useGSAP } from '../../motion';
import { holdScroll } from '../../scroll';
import { IconClose } from './icons';
import { Label, Slide, useBlockMotion, Words, type BlockProps } from './shared';
import '../../styles/blocks-visual.css';
import { bare } from '../../stop';
import { ShowHand, ShowPause, useShow } from './show';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

/** Moves the dialog's panel from the card's box to its own, or back: the card seems to fly. */
function fly(panel: HTMLElement, card: HTMLElement, back: boolean) {
  const [p, c] = [panel.getBoundingClientRect(), card.getBoundingClientRect()];
  const from = { x: c.left - p.left, y: c.top - p.top, scaleX: c.width / p.width, scaleY: c.height / p.height, borderRadius: '14px' };
  const to = { x: 0, y: 0, scaleX: 1, scaleY: 1 };
  return back
    ? gsap.to(panel, { ...from, duration: 0.42, ease: 'power3.in', transformOrigin: '0 0' })
    : gsap.fromTo(panel, { ...from, transformOrigin: '0 0' }, { ...to, duration: 0.6, ease: 'expo.out', clearProps: 'transform,borderRadius' });
}

/** The card under a mouse leans to it, and a soft light in the product's colour follows. */
function lean(e: PointerEvent<HTMLElement>) {
  const face = e.pointerType === 'mouse' && !reducedMotion() ? (e.target as Element).closest('.bv-deck-card')?.querySelector<HTMLElement>('.bv-deck-face') : null;
  if (!face) return;
  const b = face.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
  face.style.cssText = `--rx: ${((0.5 - y) * 14).toFixed(1)}deg; --ry: ${((x - 0.5) * 18).toFixed(1)}deg; --mx: ${(x * 100).toFixed(0)}%; --my: ${(y * 100).toFixed(0)}%`;
}

export function Deck({ block, product }: BlockProps<'deck'>) {
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);
  const [view, setView] = useState(0);
  const views = block.views ?? ['Preview', 'Source'];
  const count = block.cards.length;
  const { contextSafe } = useGSAP({ scope: root });

  useBlockMotion(root, ({ q, qa, enter }) => {
    const hand = q('.bv-deck-hand');
    if (!hand) return;
    // the hand is dealt: every card starts stacked in the middle, then fans to its place
    gsap.from(qa('.bv-deck-card'), {
      '--k': 0, y: 60, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: { each: 0.035, from: 'center' },
      scrollTrigger: enter(hand, 'top 80%'), clearProps: '--k',
    });
  });

  const cardEl = (i: number) => root.current?.querySelector<HTMLElement>(`.bv-deck-card[data-i="${i}"]`) ?? null;

  const show = (i: number) => {
    // the panel must be drawn before the dialog opens, so it can be measured and flown in
    flushSync(() => { setOpen(i); setView(0); });
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    holdScroll(true);
    const [p, c] = [panel.current, cardEl(i)];
    if (p && c && !reducedMotion()) contextSafe(() => fly(p, c, false))();
  };

  const hide = () => {
    const [d, p, c] = [dialog.current, panel.current, open === null ? null : cardEl(open)];
    const done = () => { d?.close(); holdScroll(false); setOpen(null); c?.focus({ preventScroll: true }); };
    if (!d || !p || !c || reducedMotion()) { done(); return; }
    contextSafe(() => { void fly(p, c, true).then(done); })();
  };

  /** Arrow keys walk the hand; Home and End jump to its ends. */
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, at: number) => {
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: count - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    cardEl(Math.max(0, Math.min(count - 1, next)))?.focus();
  };

  const card = open === null ? null : block.cards[open];

  return (
    <section className="dt-block dt-sec pp-wrap bv-deck" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      {block.head && (product.plain ? <DeckHead head={block.head} count={count} /> : <p className="bv-deck-head pp-lede">{bare(block.head)}</p>)}
      {block.note && <p className="bv-rot-note">{block.note}</p>}
      <ul className="bv-deck-hand" onPointerMove={lean} style={{ '--n': count } as Vars}>
        {block.cards.map((c, i) => (
          <li key={c.title} className="bv-deck-slot" style={{ '--k': i - (count - 1) / 2 } as Vars}>
            <button type="button" className="bv-deck-card" data-i={i} data-mark={c.mark || undefined} aria-haspopup="dialog" onClick={() => show(i)} onKeyDown={(e) => onKey(e, i)} data-cursor={product.plain ? '' : 'Open'}>
              <span className="bv-deck-face"><Shot media={c.media} kind={product.kind} active={false} /><span className="bv-deck-tag pp-mono" aria-hidden="true">{c.title}</span></span>
              <span className="bv-deck-title">{c.title}</span>
              <span className="bv-deck-body pp-dim">{c.body}</span>
            </button>
          </li>
        ))}
      </ul>
      {/* A click on the backdrop closes it, for the mouse; Escape (cancel) and Close do the same by keyboard. */}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <dialog className="bv-deck-dialog" ref={dialog} aria-labelledby={`${id}-t`} onCancel={(e) => { e.preventDefault(); hide(); }}
        onClick={(e) => { if (e.target === e.currentTarget) hide(); }}>
        {card && (
          <div className="bv-deck-open" ref={panel}>
            <div className="bv-deck-page" data-lenis-prevent="">
              {view === 1 && card.source
                ? <pre className="bv-deck-src">{card.source}</pre>
                : <span className="bv-deck-face bv-deck-face--big"><Shot media={card.media} kind={product.kind} active /></span>}
            </div>
            <div className="bv-deck-side">
              {/* the close sits where a dialog's always does, top right */}
              <p className="bv-deck-top">
                <span className="pp-mono pp-dim">{(open ?? 0) + 1} of {count}</span>
                <button type="button" className="bv-deck-close pp-ib" aria-label="Close" onClick={hide}><IconClose /></button>
              </p>
              <h3 className="bv-deck-open-t pp-lede" id={`${id}-t`}>{card.title}</h3>
              <p className="pp-dim">{card.body}</p>
              {card.source && (
                <div className="bv-deck-views" role="group" aria-label="View">
                  <Slide />
                  {views.map((v, i) => <Toggle key={v} className="pp-mono" pressed={view === i} onPressedChange={() => setView(i)}>{v}</Toggle>)}
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}

/** On a page of headlines and scenes, the drawn pointer runs along the hand, lifting each card, and waits on one to be opened. */
function DeckHead({ head, count }: { head: string; count: number }) {
  // the section's own ref is not set yet when this runs: a child's effects come before its parent's ref
  const own = useRef<HTMLElement>(null);
  const show = useShow(own, (tl, hand, el) => {
    const at = (i: number) => `.bv-deck-card[data-i="${i}"] .bv-deck-face`, lift = (i: number | null) => { for (const c of el.querySelectorAll<HTMLElement>('.bv-deck-card')) c.toggleAttribute('data-lift', i !== null && c.dataset.i === String(i)); };
    const row = el.querySelector<HTMLElement>('.bv-deck-hand');
    // on a phone the cards are a row to swipe: it moves along by itself, a card at a time, and stops on one
    if (row && row.scrollWidth > row.clientWidth + 40) {
      const stops = 4, x = (k: number) => () => (row.querySelectorAll<HTMLElement>('.bv-deck-slot')[k]?.offsetLeft ?? 0) - (row.querySelector<HTMLElement>('.bv-deck-slot')?.offsetLeft ?? 0);
      tl.set(row, { scrollSnapType: 'none' }, 0.6);
      for (let k = 1; k <= stops; k++) tl.to(row, { scrollLeft: x(k), duration: 0.8, ease: 'power3.inOut' }, k * 1.5 - 0.7);
      const t = stops * 1.5 + 0.8;
      hand.enter(at(stops), t); hand.move(at(stops), t + 0.05, 0.7); hand.offer(at(stops), t + 0.8, 5.6); hand.leave(t + 6.4);
      tl.to(row, { scrollLeft: 0, duration: 1.2, ease: 'power3.inOut' }, t + 6.8).set(row, { clearProps: 'scrollSnapType' }).to({}, { duration: 1 });
      return () => { row.style.scrollSnapType = ''; };
    }
    const from = Math.round(count * 0.12), to = Math.round(count * 0.88), rest = Math.round(count * 0.62);
    const run = Array.from({ length: to - from + 1 }, (_, k) => from + k), each = 0.32;
    hand.enter(at(from), 0.6); hand.move(at(from), 0.65, 0.5); hand.glide(run.slice(1).map(at), 1.2, each);
    run.forEach((i, k) => tl.call(() => lift(i), undefined, 1 + k * each));
    const t = 1.2 + run.length * each;
    hand.move(at(rest), t, 0.9);
    tl.call(() => lift(rest), undefined, t + 0.6);
    hand.offer(at(rest), t + 1.1, 5.8); hand.leave(t + 6.9);
    tl.call(() => lift(null), undefined, t + 7.2).to({}, { duration: 1.4 }, t + 7.3);
    return () => lift(null);
  }, { area: '.bv-deck-hand', drawn: true, take: () => { for (const c of own.current?.querySelectorAll('.bv-deck-card') ?? []) c.removeAttribute('data-lift'); own.current?.querySelector<HTMLElement>('.bv-deck-hand')?.style.removeProperty('scroll-snap-type'); } });
  return <><div className="tg-top"><Words className="bv-deck-head pp-lede" text={head} own={n => { own.current = n?.closest('section') ?? null; }} /><ShowPause show={show} /></div><ShowHand turn="Your turn: open one" /></>;
}
