// A stretch of time replayed fast: events arrive on one side, and the product's own surfaces show what reached
// you on the other. Flip a setting and it replays with what the product makes of the events then (`runs`).
// It plays once as it enters; Replay plays it again. With reduced motion it shows the end.
import { useId, useRef, useState } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { Radio, RadioGroup } from '@ui-sdk/react/radio';
import { gsap, reducedMotion, useGSAP, ScrollTrigger } from '../../motion';
import { SURFACES } from '../../stage/pieces';
import { IconCopy, IconReplay, spin } from './icons';
import { Accented, CopyStatus, Label, Slide, useBlockMotion, useCopy, type BlockProps } from './shared';
import '../../styles/blocks-visual.css';
import { bare } from '../../stop';

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;
/** How long the whole stretch takes to play. */
const PLAY = 9;

export function Replay({ block }: BlockProps<'replay'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const [from, to] = [minutes(block.from), minutes(block.to)];
  const [now, setNow] = useState(() => (reducedMotion() ? to : from));
  const [on, setOn] = useState<Record<string, string>>(() => Object.fromEntries(block.settings.map(s => [s.id, s.now])));
  const [last, setLast] = useState(block.settings[0].id);
  const run = block.runs[block.settings.filter(s => s.run).map(s => on[s.id]).join('|')];
  const fired = run.checks.filter(c => minutes(c.at) <= now && c.alerts.length);
  const tl = useRef<gsap.core.Tween | null>(null);
  const [copied, copy] = useCopy();
  const { contextSafe } = useGSAP({ scope: root });

  const play = () => contextSafe(() => {
    tl.current?.kill();
    if (reducedMotion()) { setNow(to); return; }
    const t = { m: from };
    tl.current = gsap.to(t, { m: to, duration: PLAY, ease: 'none', onUpdate: () => setNow(Math.floor(t.m)) });
  })();
  useBlockMotion(root, ({ q, qa, enter }) => {
    const rep = q('.bv-rep');
    if (!rep) return;
    // its columns close in with the scroll, the last of them, the phone, swinging up; then the morning plays
    qa('.bv-rep > *').forEach((el, i, all) => gsap.fromTo(el, i === all.length - 1 ? { y: 220, rotation: 9 } : { x: i ? 0 : -140, y: i ? 160 : 0, opacity: 0 }, { x: 0, y: 0, rotation: 0, opacity: 1, ease: 'power2.out', clearProps: 'transform', scrollTrigger: { trigger: rep, start: 'top 100%', end: 'top 45%', scrub: 0.5 } }));
    ScrollTrigger.create({ ...enter(rep, 'top 60%'), onEnter: () => play() });
  });

  const set = (sid: string, v: string) => { setOn(o => ({ ...o, [sid]: v })); setLast(sid); play(); };
  const lastSet = block.settings.find(s => s.id === last)!;
  const v = on[last];
  const line = lastSet.line.replace('{}', v === 'On' ? 'true' : v === 'Off' ? 'false' : v || '""');
  const checksSoFar = run.checks.filter(c => minutes(c.at) <= now).length;

  return (
    <section className="dt-block dt-sec pp-wrap bv-replay" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      {block.head && <p className="bv-line pp-lede"><Accented text={bare(block.head)} /></p>}
      <div className="bv-rep">
        <ol className="bv-rep-feed" aria-label="What happens">
          <li className="bv-rep-ev" data-on=""><span className="pp-mono">{block.from}</span><span><b>First check:</b> where things stand is recorded, nothing alerts</span></li>
          {block.events.map((e, i) => {
            const shown = minutes(e.at) <= now;
            const checked = run.checks.some(c => minutes(c.at) >= minutes(e.at) && minutes(c.at) <= now);
            const why = run.skipped[i], skip = checked && why;
            return (
              <li key={e.at} className="bv-rep-ev" data-on={shown || undefined} data-skip={skip ? '' : undefined}>
                <span className="pp-mono">{e.at}</span>
                <span><b>{e.who}</b> {e.what}{why && <em className="pp-mono" style={skip ? undefined : { visibility: 'hidden' }}>skipped · {why}</em>}</span>
              </li>
            );
          })}
        </ol>
        <div className="bv-rep-clock" aria-hidden="true">
          <b className="pp-display">{hhmm(now)}</b>
          <span className="pp-meta">{checksSoFar} {checksSoFar === 1 ? 'check' : 'checks'} · {fired.reduce((k, c) => k + c.alerts.length, 0)} alerts</span>
        </div>
        <div className="bv-rep-reach">
          {/* the end of it, unseen, keeps the place: what is under the block must not move while this plays */}
          <div aria-hidden="true" inert>{SURFACES[block.surfaces]({ fired: run.checks.filter(c => c.alerts.length), on, clock: block.to })}</div>
          <div>{SURFACES[block.surfaces]({ fired, on, clock: hhmm(now) })}</div>
        </div>
      </div>
      <div className="bv-rep-sets">
        {block.settings.map(s => (s.options.length === 2 && s.options[0] === 'Off' ? (
          <Toggle key={s.id} className="bv-rep-set" pressed={on[s.id] === 'On'} onPressedChange={() => set(s.id, on[s.id] === 'On' ? 'Off' : 'On')}><i />{s.label}</Toggle>
        ) : (
          <RadioGroup key={s.id} render={<span />} className="bv-rep-set bv-rep-set--seg" aria-label={s.label} value={String(s.options.indexOf(on[s.id]))} onValueChange={(k) => set(s.id, s.options[Number(k)])}>
            {/* onClick too: choosing the option already on replays the notification, and onValueChange skips it */}
            <Slide />{s.label}{s.options.map((o, k) => <Radio key={o} value={String(k)} onClick={() => set(s.id, o)}>{o || 'none'}</Radio>)}
          </RadioGroup>
        )))}
        <button type="button" className="pp-btn pp-btn--ghost pp-ib bv-rep-again" aria-label="Replay" data-tip="Replay" onClick={(e) => { spin(e.currentTarget); play(); }}><IconReplay /></button>
      </div>
      <p className="bv-rep-cmd pp-mono"><code>{line}</code><button type="button" className="pp-ib" aria-label="Copy the command" data-tip={copied ? 'Copied' : 'Copy'} onClick={() => copy(line)}><IconCopy done={copied} /></button></p>
      <CopyStatus copied={copied} text="Command copied" />
      {block.note && <p className="bc-note bv-line-note">{block.note}</p>}
    </section>
  );
}
