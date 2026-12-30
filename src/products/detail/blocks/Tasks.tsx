// A plan whose open tasks each have the plugin's paper plane: press one and it flies to the chat, the agent does that task
// and ticks its box, and the plan's own count moves on. Planes sent while the agent is busy wait their turn, as they do in
// the plugin. The last tick gets the plugin's small confetti, once.
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { gsap, reducedMotion, ScrollTrigger } from '../../motion';
import { Coded, Label, useBlockMotion, type BlockProps } from './shared';
import { bare } from '../../stop';
import '../../styles/together.css';

/** How long the agent takes over a task, in seconds. */
const WORK = 1.9;

export function Tasks({ block }: BlockProps<'tasks'>) {
  const root = useRef<HTMLElement>(null);
  const first = useRef<gsap.core.Tween | null>(null), pressed = useRef(false);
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

  const send = (i: number, from: HTMLElement) => {
    const chat = root.current?.querySelector<HTMLElement>('.tk-chat'), plane = from.querySelector('svg');
    first.current?.kill();
    pressed.current = true;
    setSent(s => [...s, i]);
    if (!chat || !plane || reducedMotion() || !root.current) return;
    // the plane itself leaves: up in an arc, over to the chat, and gone as it lands
    const a = plane.getBoundingClientRect(), b = chat.getBoundingClientRect(), home = root.current.getBoundingClientRect();
    const fly = plane.cloneNode(true) as SVGElement;
    fly.setAttribute('class', 'tk-fly');
    root.current.append(fly);
    gsap.set(fly, { x: a.left - home.left, y: a.top - home.top });
    const x = b.left - home.left + Math.min(b.width * 0.4, 160), y = b.top - home.top + 40;
    gsap.timeline({ onComplete: () => fly.remove() })
      .to(fly, { x, duration: 0.85, ease: 'power2.in' }, 0)
      .to(fly, { y: Math.min(a.top - home.top, y) - 90, rotation: -24, duration: 0.42, ease: 'power2.out' }, 0)
      .to(fly, { y, rotation: 34, duration: 0.43, ease: 'power2.in' }, 0.42)
      .to(fly, { scale: 0.3, opacity: 0, duration: 0.16 }, 0.76);
  };

  useBlockMotion(root, ({ q, qa, enter }) => {
    const rows = qa('.tk-item'), plan = q('.tk-plan');
    if (!rows[0] || !plan) return;
    gsap.from(rows, { opacity: 0, x: -28, duration: 0.55, ease: 'expo.out', stagger: 0.07, scrollTrigger: enter(rows[0], 'top 82%') });
    // the first plane goes by itself, unless the visitor has pressed one
    const st = ScrollTrigger.create({ trigger: plan, start: 'top 45%', once: true, onEnter: () => { if (!pressed.current) first.current = gsap.delayedCall(1, () => plan.querySelector<HTMLElement>('button')?.click()); } });
    return () => { st.kill(); first.current?.kill(); };
  });

  return (
    <section className="dt-block dt-sec tg tk pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id} aside="Press a paper plane">{block.label}</Label>
      <div className="tg-top">
        <h3 className="tg-head pp-lede">{bare(block.head)}</h3>
        <p className="tg-body"><Coded text={block.body} /></p>
      </div>
      <div className="tk-stage">
        <div className="tk-plan">
          <p className="tk-count"><span className="tk-bar"><i style={{ transform: `scaleX(${total / items.length})` }} /></span>{total} of {items.length} done{all && <span className="tk-yay" aria-hidden="true">{Array.from({ length: 20 }, (_, k) => <i key={k} style={{ '--k': k } as CSSProperties} />)}</span>}</p>
          <ul>
            {items.map((it, i) => {
              const is = done(i) ? 'done' : sent.includes(i) ? (sent.indexOf(i) === finished ? 'now' : 'next') : 'open';
              return (
                <li className="tk-item" key={it.text} data-is={is}>
                  <span className="tk-box" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 5" /></svg></span>
                  <span className="tk-text">{it.text}<span className="pp-sr">{is === 'done' ? ', done' : is === 'now' ? ', the agent is on it' : is === 'next' ? ', waiting for its turn' : ''}</span></span>
                  {is === 'open' && <button type="button" aria-label={`Send “${it.text}” to the agent`} data-tip="Send to the agent" onClick={e => send(i, e.currentTarget)}><Plane /></button>}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="tk-chat" role="log" aria-label="Chat">
          {sent.length === 0 && <p className="tk-empty">{block.empty}</p>}
          {sent.map((i, k) => (
            <div className="tk-turn" key={i} data-late={reducedMotion() ? undefined : ''}>
              <p className="tk-you">Do this task from <code>{file}</code>: <b>{items[i].text}</b></p>
              <p className="tk-agent" data-is={k < finished ? 'done' : 'now'}>{k < finished ? items[i].reply : k === finished ? 'Working on it' : 'Next, after this one'}</p>
            </div>
          ))}
          {all && <button type="button" className="tk-again" onClick={() => { setSent([]); setFinished(0); }}>Once more</button>}
        </div>
      </div>
    </section>
  );
}

const Plane = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 2.5 2.5 7zM21 3 10 13" /></svg>;
