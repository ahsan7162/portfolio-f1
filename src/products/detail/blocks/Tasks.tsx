// A plan whose open tasks each have the plugin's paper plane: it flies to the chat, the agent does that task and ticks its
// box, and the plan's own count moves on. The drawn pointer sends the first one, then holds over the next: your turn. Left
// alone it sends the rest too, and starts again. Planes sent while the agent is busy wait their turn, as they do in the
// plugin, and the last tick gets the plugin's small confetti.
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { gsap, reducedMotion } from '../../motion';
import { bare } from '../../stop';
import { FileTile } from './fileTiles';
import { Label, useBlockMotion, type BlockProps } from './shared';
import { ShowHand, ShowPause, useShow } from './show';
import '../../styles/together.css';

/** How long the agent takes over a task, in seconds. */
const WORK = 1.9;

export function Tasks({ block }: BlockProps<'tasks'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const { items, file } = block;
  const [sent, setSent] = useState<number[]>([]);
  const [finished, setFinished] = useState(0);
  const done = (i: number) => items[i].done || sent.indexOf(i) >= 0 && sent.indexOf(i) < finished;
  const total = items.filter((_, i) => done(i)).length, all = total === items.length;

  // the agent takes the tasks in the order they were sent, one at a time
  useEffect(() => {
    if (finished >= sent.length) return;
    const t = window.setTimeout(() => setFinished(f => f + 1), WORK * 1000);
    return () => clearTimeout(t);
  }, [finished, sent.length]);

  const send = (i: number) => {
    const chat = root.current?.querySelector<HTMLElement>('.tk-chat'), plane = root.current?.querySelector(`[data-task="${i}"] button svg`);
    setSent(s => (s.includes(i) ? s : [...s, i]));
    if (!chat || !plane || reducedMotion() || !root.current) return;
    // the plane itself leaves: up in an arc, over to the chat, and gone as it lands
    const a = plane.getBoundingClientRect(), b = chat.getBoundingClientRect(), home = root.current.getBoundingClientRect();
    const fly = plane.cloneNode(true) as SVGElement;
    fly.setAttribute('class', 'tk-fly');
    root.current.append(fly);
    const x = b.right - home.left - 60, y = Math.min(b.bottom, innerHeight) - home.top - 70;
    gsap.timeline({ onComplete: () => fly.remove() })
      .set(fly, { x: a.left - home.left, y: a.top - home.top })
      .to(fly, { x, duration: 0.85, ease: 'power1.inOut' }, 0)
      .to(fly, { y: Math.min(a.top - home.top, y) - 90, rotation: -24, duration: 0.42, ease: 'power2.out' }, 0)
      .to(fly, { y, rotation: 34, duration: 0.43, ease: 'power2.in' }, 0.42)
      .to(fly, { scale: 0.3, opacity: 0, duration: 0.16 }, 0.76);
  };
  const clear = () => { setSent([]); setFinished(0); };

  const show = useShow(root, (tl, hand) => {
    const open = items.flatMap((it, i) => (it.done ? [] : [i])), key = (i: number) => `[data-task="${i}"] button`;
    let t = 0.4;
    tl.call(clear, undefined, 0.01);
    open.forEach((i, k) => {
      hand.enter(key(i), t); hand.move(key(i), t + 0.05, 0.8);
      // the first is shown; the second is left to you for a while
      if (k === 1) { hand.offer(key(i), t + 0.9, 5.8); t += 5.9; }
      hand.press(key(i), t + 1, () => send(i), 0.3);
      hand.leave(t + 1.5);
      t += 1 + 0.9 + WORK + 0.8;
    });
    tl.to({}, { duration: 2.6 }, t);
  }, { back: clear, idle: 12 });

  useBlockMotion(root, ({ qa, enter }) => {
    const rows = qa('.tk-item');
    if (rows[0]) gsap.from(rows, { opacity: 0, x: -28, duration: 0.55, ease: 'expo.out', stagger: 0.07, scrollTrigger: enter(rows[0], 'top 82%') });
  });

  return (
    <section className="dt-block dt-sec tg tk pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="tg-top"><h3 className="tg-head pp-lede">{bare(block.head)}</h3><ShowPause show={show} /></div>
      <div className="tk-stage">
        <div className="tk-plan">
          <p className="tg-file"><FileTile kind="markdown" />{file}<span className="tk-count"><span className="tk-bar"><i style={{ transform: `scaleX(${total / items.length})` }} /></span>{total} of {items.length} done{all && <span className="tk-yay" aria-hidden="true">{Array.from({ length: 20 }, (_, k) => <i key={k} style={{ '--k': k } as CSSProperties} />)}</span>}</span></p>
          <ul>
            {items.map((it, i) => {
              const is = done(i) ? 'done' : sent.includes(i) ? (sent.indexOf(i) === finished ? 'now' : 'next') : 'open';
              return (
                <li className="tk-item" key={it.text} data-is={is} data-task={i}>
                  <span className="tk-box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 5" /></svg></span>
                  <span className="tk-text"><span>{it.text}</span><span className="pp-sr">{is === 'done' ? ', done' : is === 'now' ? ', the agent is on it' : is === 'next' ? ', waiting for its turn' : ''}</span></span>
                  {is === 'open' && <button type="button" aria-label={`Send “${it.text}” to the agent`} data-cursor="Send" onClick={() => send(i)}><Plane /></button>}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="tk-chat" role="log" aria-live={show.mine ? 'polite' : 'off'} aria-label="Chat">
          {sent.map((i, k) => (
            <div className="tk-turn" key={i} data-late={reducedMotion() ? undefined : ''}>
              <div>
              <p className="tk-you">Do this task from <code>{file}</code>: <b>{items[i].text}</b></p>
              <p className="tk-agent" data-is={k < finished ? 'done' : 'now'}><i aria-hidden="true" />{k < finished ? items[i].reply : k === finished ? 'Working on it' : 'Next, after this one'}</p>
              </div>
            </div>
          ))}
          {all && show.mine && <button type="button" className="tk-again" onClick={clear}>Once more</button>}
        </div>
      </div>
      <ShowHand turn="Your turn: send it" left />
    </section>
  );
}

const Plane = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 2.5 2.5 7zM21 3 10 13" /></svg>;
