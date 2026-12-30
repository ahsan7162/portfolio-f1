// One document, two hands: you and an agent type in it at the same time. Your line really is yours: click it and type,
// and the agent goes on in its own. Then both have changed the same line, and it asks, in the plugin's own words and
// colours (yours blue, theirs green). It plays once as it comes into view; with reduced motion the lines stand there.
import { useId, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../motion';
import { Coded, Label, useBlockMotion, type BlockProps } from './shared';
import { bare } from '../../stop';
import '../../styles/together.css';

export function Duet({ block }: BlockProps<'duet'>) {
  const root = useRef<HTMLElement>(null);
  const mine = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [pick, setPick] = useState<'mine' | 'theirs' | null>(null);
  const { both } = block;

  useBlockMotion(root, ({ q, enter }) => {
    const doc = q('.du-doc'), you = mine.current, agent = q('.du-agent'), ask = q('.du-both'), saved = q('.du-saved');
    if (!doc || !you || !agent || !ask || !saved) return;
    const write = (el: HTMLElement, text: string, at: number, seconds: number) => {
      const n = { at: 0 };
      el.textContent = '';
      tl.to(n, { at: text.length, duration: seconds, ease: 'none', onUpdate: () => { el.textContent = text.slice(0, Math.round(n.at)); } }, at);
      return n;
    };
    const tl = gsap.timeline({ paused: true });
    const typing = write(you, block.mine, 0.3, 2);
    write(agent, block.theirs, 0.7, 2.3);
    tl.from(saved, { opacity: 0, x: -10, duration: 0.4, ease: 'expo.out' }, 3.2)
      .from(ask, { opacity: 0, y: 24, duration: 0.6, ease: 'expo.out' }, 3.5);
    // the line is the visitor's from the first click: what was typed for them stops where it is
    const take = () => { gsap.killTweensOf(typing); };
    you.addEventListener('focus', take);
    const st = ScrollTrigger.create({ ...enter(doc, 'top 74%'), animation: undefined, onEnter: () => tl.play(), onLeave: undefined, onEnterBack: undefined });
    return () => { you.removeEventListener('focus', take); st.kill(); tl.kill(); you.textContent = block.mine; agent.textContent = block.theirs; };
  });

  return (
    <section className="dt-block dt-sec tg du pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id} aside="Type in it">{block.label}</Label>
      <div className="tg-top">
        <h3 className="tg-head pp-lede">{bare(block.head)}</h3>
        <p className="tg-body"><Coded text={block.body} /></p>
      </div>
      <div className="du-doc">
        <p className="du-line" data-who="mine">
          <span ref={mine} className="du-mine" contentEditable="plaintext-only" suppressContentEditableWarning role="textbox" aria-label="Your line. Type in it" spellCheck={false}>{block.mine}</span>
          <i className="du-flag" data-name="You" aria-hidden="true" />
        </p>
        <p className="du-line" data-who="theirs"><span className="du-agent">{block.theirs}</span><i className="du-flag" data-name="Claude" aria-hidden="true" /></p>
        <p className="du-saved pp-meta"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg>Saved: 2 lines changed</p>
        <div className="du-both" data-pick={pick ?? undefined}>
          <p className="du-line" data-who="mine" data-out={pick === 'theirs' || undefined}><span>{both.mine}</span><button type="button" onClick={() => setPick('mine')} disabled={!!pick}>Keep mine</button></p>
          <p className="du-line" data-who="theirs" data-out={pick === 'mine' || undefined}><span>{both.theirs}</span><button type="button" onClick={() => setPick('theirs')} disabled={!!pick}>Use theirs</button></p>
          <p className="du-why pp-cap" role="status">{pick ? <>Settled. <button type="button" onClick={() => setPick(null)}>Once more</button></> : both.why}</p>
        </div>
      </div>
    </section>
  );
}
