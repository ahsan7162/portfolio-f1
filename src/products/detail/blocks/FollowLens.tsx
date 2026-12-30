// The first screen: the date, as large as it can be, in one real file after another. You ask for a new date; your agent's
// hand goes into the plan, the budget, the press release and the last slide and turns it over; then the plan shows the old
// line and the new one, and it waits for you: Keep or Undo. The pictures are photographs of the plugin, before and after,
// set so the date is always in the same place, and only its own piece of each picture rolls. The scroll takes it from
// here: it fades into the plan's whole window at the same size (Follow.tsx).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { onReveal } from '../../arrive';
import { gsap, reducedMotion, useGSAP } from '../../motion';
import type { BlockOf } from '../../types';
import { FileTile } from './fileTiles';
import { ShowHand, ShowPause, useShow } from './show';
import '../../styles/follow-lens.css';

type Near = NonNullable<BlockOf<'follow'>['near']>;

/** The changed plan's strips, in its picture's own pixels: above the change, the old line, the new one, the rest. */
const STRIPS = [['top', 0, 117], ['old', 117, 178], ['new', 178, 238], ['low', 238, 371]] as const;
/** What is above comes down by this much once one of the two lines is gone, and the old line by this much to its own place. */
const DOWN = 98.25, BACK = 61.6;
/** Seconds: a file comes in, and its date turns over. */
const COME = 0.95, ROLL = 0.55;

export function FollowLens({ near, ask, off }: { near: Near; ask: string; off: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState<'keep' | 'undo' | null>(null);
  const [all, setAll] = useState(false);
  const settle = useRef<(keep: boolean | null, now?: boolean) => void>(() => {});
  const { files, marks } = near, plan = files[0], last = files.length;

  // the first picture is the page's; the rest come once it is up
  useEffect(() => onReveal(() => setAll(true)), []);

  useGSAP((_, contextSafe) => {
    const q = (s: string) => root.current?.querySelector<HTMLElement>(s) ?? null, h = plan.h;
    const top = q('[data-strip="top"]'), old = q('[data-strip="old"]'), fresh = q('[data-strip="new"]'), low = q('[data-strip="low"]'), kept = q('[data-shot="keep"]'), undone = q('[data-shot="undo"]');
    settle.current = contextSafe?.((keep: boolean | null, now = false) => {
      const d = now || reducedMotion() ? 0 : 1;
      const tl = gsap.timeline({ defaults: { duration: 0.6 * d, ease: 'expo.out' } });
      if (keep === null) { tl.set([top, old, fresh, low], { yPercent: 0, opacity: 1 }).set([kept, undone], { opacity: 0 }); return; }
      tl.to(keep ? old : fresh, { opacity: 0, duration: 0.2 * d, ease: 'none' }, 0)
        .to(top, { yPercent: (DOWN / h) * 100 }, 0.06 * d);
      if (!keep) tl.to(old, { yPercent: (BACK / h) * 100 }, 0.06 * d);
      tl.to(keep ? kept : undone, { opacity: 1, duration: 0.25 * d, ease: 'none' }, 0.36 * d);
    }) ?? (() => {});
  }, { scope: root });

  const show = useShow(root, (tl, hand, el) => {
    const q = (s: string) => el.querySelector<HTMLElement>(s)!, qa = (s: string) => [...el.querySelectorAll<HTMLElement>(s)];
    const reel = q('.ln-reel'), names = q('.ln-names'), bubble = q('.ln-ask'), letters = qa('.ln-ask i'), keys = qa('.ln-keys button'), saved = q('.ln-saved'), view = q('.ln-view');
    const go = (i: number, t: number) => tl.to([reel, names], { yPercent: -100 * i, duration: COME, ease: 'power3.inOut' }, t);
    // by hand it rests on the last picture; played, the reel is moved from the first
    el.style.setProperty('--rest', '0');
    gsap.set([reel, names], { yPercent: 0 });
    // the plan as it is, and what you ask
    tl.call(() => { settle.current(null); setSaid(null); }, undefined, 0.01)
      .fromTo(view, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.out' }, 0.02)
      .fromTo(bubble, { autoAlpha: 0, scale: 0.7, y: 14 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.8)' }, 0.5)
      .fromTo(letters, { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.032 }, 0.75)
      .fromTo(keys, { autoAlpha: 0, y: 26, scale: 0.8 }, { autoAlpha: 0, duration: 0.01 }, 0.02)
      .fromTo(saved, { autoAlpha: 1 }, { autoAlpha: 1, duration: 0.01 }, 0.02);
    let t = 0.75 + letters.length * 0.032 + 0.45;
    // one file after another, each from the old date to the new one
    for (const i of files.keys()) {
      if (i > 0) { go(i, t); t += COME - 0.12; }
      const [was, is] = qa(`.ln-cell[data-i="${i}"] .ln-dig > *`);
      const flag = q(`.ln-cell[data-i="${i}"] .ln-flag`);
      tl.fromTo(flag, { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 0, duration: 0.01 }, 0.02)
        .to(flag, { autoAlpha: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' }, t)
        .fromTo(was, { yPercent: 0 }, { yPercent: -100, duration: ROLL, ease: 'power3.inOut', immediateRender: i > 0 }, t + 0.22)
        .fromTo(is, { yPercent: 100 }, { yPercent: 0, duration: ROLL, ease: 'power3.inOut' }, t + 0.22)
        .fromTo(q(`.ln-cell[data-i="${i}"] .ln-after`), { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'none' }, t + 0.22 + ROLL)
        .fromTo(saved, { scale: 1 }, { scale: 1.14, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }, t + 0.3 + ROLL);
      t += ROLL + (i === last - 1 ? 1.15 : 0.85);
      tl.to(flag, { autoAlpha: 0, scale: 0.4, duration: 0.2, ease: 'power2.in' }, t - 0.25);
    }
    // back in the plan, with both lines, and the two keys: this part is the visitor's
    go(last, t);
    t += COME - 0.1;
    tl.to(keys, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.7)', stagger: 0.08 }, t);
    hand.enter('.ln-aim', t + 0.7);
    hand.move('.ln-aim', t + 0.75, 0.8);
    hand.offer('.ln-aim', t + 1.5, 6);
    hand.press('.ln-aim', t + 7.7, () => { settle.current(true); setSaid('keep'); }, 0.2);
    hand.leave(t + 8.5);
    t += 10;
    // it goes dark, and starts again
    tl.to(keys, { autoAlpha: 0, duration: 0.3 }, t).to(bubble, { autoAlpha: 0, y: -14, duration: 0.3, ease: 'power2.in' }, t);
    tl.to(view, { opacity: 0, duration: 0.35, ease: 'power1.in' }, t + 0.1);
    return () => { el.style.setProperty('--rest', String(last)); settle.current(null, true); };
  }, { area: '.ln-keys', idle: 5, off });

  const decide = (keep: boolean) => { settle.current(keep); setSaid(keep ? 'keep' : 'undo'); };
  const src = (s: string, first = false) => (all || first ? s : undefined);
  const size = (f: (typeof files)[number]) => ({ '--w': f.w, '--h': f.h, '--x': f.x, '--y': f.y, '--dw': f.digits[0], '--dh': f.digits[1] }) as CSSProperties;

  return (
    <div className="ln" ref={root} style={{ '--rest': last } as CSSProperties}
      onPointerMove={e => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', `${e.clientX - b.left}px`); e.currentTarget.style.setProperty('--my', `${e.clientY - b.top}px`); }}>
      <div className="ln-win">
        <div className="ln-bar">
          <div className="ln-roll"><div className="ln-names">{[...files, plan].map((f, i) => <p key={i === last ? 'again' : f.file}><FileTile kind={f.kind} />{f.file}</p>)}</div></div>
          <span className="ln-saved"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg>Saved</span>
        </div>
        <div className="ln-view">
          <div className="ln-reel">
            {files.map((f, i) => (
              <div className="ln-cell" data-i={i} data-kind={f.kind} key={f.file} style={size(f)} aria-hidden="true">
                <img src={src(f.src[0], i === 0)} alt="" width={f.w} height={f.h} decoding="async" />
                <img className="ln-after" src={src(f.src[1])} alt="" width={f.w} height={f.h} decoding="async" />
                <span className="ln-dig">{f.src.map(s => <i key={s} style={{ backgroundImage: all ? `url(${s})` : undefined }} />)}</span>
                <span className="ln-flag"><b>Your agent</b></span>
              </div>
            ))}
            <div className="ln-cell" data-i={last} style={size(plan)}>
              {STRIPS.map(([name, a, b]) => <img key={name} data-strip={name} src={src(marks.src, true)} alt={name === 'top' ? marks.alt : ''} width={plan.w} height={plan.h} style={{ clipPath: `inset(${(a / plan.h) * 100}% 0 ${(1 - b / plan.h) * 100}% 0)` }} decoding="async" />)}
              <img data-shot="keep" src={src(plan.src[1])} alt="" width={plan.w} height={plan.h} decoding="async" />
              <img data-shot="undo" src={src(plan.src[0], true)} alt="" width={plan.w} height={plan.h} decoding="async" />
            </div>
          </div>
        </div>
      </div>
      <p className="ln-ask" aria-label={`You: ${ask}`}><span aria-hidden="true">{[...new Intl.Segmenter().segment(ask)].map(({ segment, index }) => <i key={index}>{segment}</i>)}</span></p>
      <div className="ln-keys" data-said={said ?? undefined}>
        <button type="button" className="ln-keep" disabled={!!said} onClick={() => decide(true)}>{said === 'keep' ? <Tick /> : null}{said === 'keep' ? 'Kept' : 'Keep'}<i className="ln-aim" aria-hidden="true" /></button>
        <button type="button" className="ln-undo" disabled={!!said} onClick={() => decide(false)}>{said === 'undo' ? 'Undone' : 'Undo'}</button>
        <span className="pp-sr" role="status">{said && show.mine ? (said === 'keep' ? 'Kept: March 21' : 'Undone: March 14') : ''}</span>
      </div>
      <ShowPause show={show} className="ln-pause" />
      <ShowHand />
    </div>
  );
}

const Tick = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg>;
