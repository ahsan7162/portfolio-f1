// One document, two hands: you and an agent type in it at the same time, line after line, by themselves. Then both have
// changed the same line, and it asks which to keep, in the plugin's own colours (yours blue, theirs green). Your line really
// is yours: click it and type, and the agent goes on in its own. With reduced motion the lines simply stand there.
import { useId, useRef, useState } from 'react';
import { bare } from '../../stop';
import { FileTile } from './fileTiles';
import { Label, useBlockMotion, type BlockProps } from './shared';
import { ShowHand, ShowPause, useShow } from './show';
import '../../styles/together.css';

type Pick = 'mine' | 'theirs' | null;

export function Duet({ block }: BlockProps<'duet'>) {
  const root = useRef<HTMLElement>(null);
  const mine = useRef<HTMLSpanElement>(null), theirs = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [pick, setPick] = useState<Pick>(null);
  const [round, setRound] = useState(0);
  const [clash, setClash] = useState(true);
  const [saved, setSaved] = useState(true);
  const at = useRef(0);
  const { rounds, file } = block, [first] = rounds;

  const show = useShow(root, (tl, hand) => {
    const you = mine.current, agent = theirs.current;
    if (!you || !agent) return;
    /** Types `text` into `el`, or takes back what is there. */
    const write = (el: HTMLElement, text: string, t: number, seconds: number, back = false) => {
      const n = { at: back ? text.length : 0 };
      tl.fromTo(n, { at: back ? text.length : 0 }, { at: back ? 0 : text.length, duration: seconds, ease: 'none', immediateRender: false, onUpdate: () => { el.textContent = text.slice(0, Math.round(n.at)); } }, t);
    };
    you.textContent = ''; agent.textContent = '';
    setClash(false); setSaved(false);
    let t = 0.3;
    rounds.forEach((r, i) => {
      tl.call(() => { at.current = i; setRound(i); setPick(null); setClash(false); setSaved(false); }, undefined, t - 0.05);
      const long = Math.max(r.mine.length, r.theirs.length) * 0.045;
      write(you, r.mine, t, r.mine.length * 0.045);
      write(agent, r.theirs, t + 0.35, r.theirs.length * 0.045);
      t += long + 0.6;
      tl.call(() => setSaved(true), undefined, t);
      t += 1.1;
      // the same line, changed by both
      tl.call(() => setClash(true), undefined, t);
      const key = `.du-both [data-who="${i % 2 ? 'theirs' : 'mine'}"] button`;
      hand.enter(key, t + 0.8);
      hand.press(key, t + 1.9, () => setPick(i % 2 ? 'theirs' : 'mine'), 0.9);
      hand.leave(t + 2.6);
      t += 4.2;
      // your line is offered to you before it goes on
      if (i === rounds.length - 1) {
        hand.enter('.du-mine', t); hand.move('.du-mine', t + 0.05, 0.6); hand.offer('.du-mine', t + 0.7, 4.4); hand.leave(t + 5.1);
        t += 5.4;
      }
      write(you, r.mine, t, 0.5, true); write(agent, r.theirs, t, 0.5, true);
      t += 0.7;
    });
    return () => { you.textContent = first.mine; agent.textContent = first.theirs; setRound(0); setPick(null); setClash(true); setSaved(true); };
  }, { area: '.du-doc', take: () => {
    // a press while it types: both lines are finished at once, so there is something to work with
    if (mine.current) mine.current.textContent = rounds[at.current].mine;
    if (theirs.current) theirs.current.textContent = rounds[at.current].theirs;
    setClash(true); setSaved(true);
  }, back: () => { if (mine.current && theirs.current) mine.current.textContent = theirs.current.textContent = ''; } });

  useBlockMotion(root);

  return (
    <section className="dt-block dt-sec tg du pp-wrap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="tg-top"><h3 className="tg-head pp-lede">{bare(block.head)}</h3><ShowPause show={show} /></div>
      <div className="du-doc">
        <p className="tg-file"><FileTile kind="markdown" />{file}<span className="du-saved" data-on={saved || undefined}><Tick />Saved: 2 lines changed</span></p>
        <p className="du-line" data-who="mine">
          <span ref={mine} className="du-mine" contentEditable="plaintext-only" suppressContentEditableWarning role="textbox" aria-label="Your line. Type in it" data-cursor="Type" spellCheck={false}>{first.mine}</span>
          <i className="du-flag" data-name="You" aria-hidden="true" />
        </p>
        <p className="du-line" data-who="theirs"><span ref={theirs} className="du-agent">{first.theirs}</span><i className="du-flag" data-name="Your agent" aria-hidden="true" /></p>
        <div className="du-same">
        <p className="du-line du-was" data-on={!clash || undefined} aria-hidden={clash}>{rounds[round].both.was}</p>
        <div className="du-both" data-pick={pick ?? undefined} data-on={clash || undefined} inert={!clash}>
          <p className="du-why">You both changed this line. Which one stays?</p>
          <p className="du-line" data-who="mine" data-out={pick === 'theirs' || undefined}><span>{rounds[round].both.mine}</span><button type="button" onClick={() => setPick('mine')} disabled={!!pick}>{pick === 'mine' ? 'Kept' : 'Keep mine'}</button></p>
          <p className="du-line" data-who="theirs" data-out={pick === 'mine' || undefined}><span>{rounds[round].both.theirs}</span><button type="button" onClick={() => setPick('theirs')} disabled={!!pick}>{pick === 'theirs' ? 'Kept' : 'Use theirs'}</button></p>
        </div>
        </div>
      </div>
      <ShowHand turn="Your turn: type here" />
    </section>
  );
}

const Tick = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg>;
