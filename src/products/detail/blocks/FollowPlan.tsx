// The plan an agent has just changed, with the plugin's own Keep and Undo to press. The picture is three photographs of
// the same window (before, changed, kept); the changed one is cut into four strips, so the old line folds away and the
// rest closes up behind it, as it does in the plugin. With reduced motion the pictures simply trade places.
import { useRef, useState } from 'react';
import { gsap, reducedMotion, useGSAP } from '../../motion';

/** The changed photograph's strips, as shares of its height: above the change, the old line, the new one, the rest. */
const STRIPS = [['top', 0, 0.475], ['old', 0.475, 0.622], ['new', 0.622, 0.745], ['low', 0.745, 1]] as const;
/** How far each strip rises once the other line is gone. */
const RISE = { old: -3.4, new: -13.78, low: -13.55 };
const SAYS = { kept: 'Kept. The marks are gone, and the plan says March 21.', undone: 'Undone. March 14 is back in the file.' };

export type PlanState = 'changed' | 'kept' | 'undone';

/** `is` is what the window shows (Follow.tsx plays it); `onPick` is the visitor's own press. */
export function FollowPlan({ src, alt, is: show, onPick }: { src: string; alt: string; is: PlanState; onPick: (to: PlanState) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const was = useRef<PlanState>('changed');
  const [pressed, setPressed] = useState(false); // only a press of the visitor's own is read out
  const base = src.replace(/\.avif$/, '');

  useGSAP(() => {
    const q = (s: string) => root.current?.querySelector<HTMLElement>(s) ?? null;
    const old = q('[data-strip="old"]'), fresh = q('[data-strip="new"]'), low = q('[data-strip="low"]'), kept = q('[data-shot="kept"]'), undone = q('[data-shot="undone"]');
    const keys = root.current?.querySelectorAll('button.fl-keep, button.fl-undo') ?? [];
    const d = reducedMotion() ? 0 : 1;
    /** The agent's line arrives in the plan as it was: the old one slides down a little, struck through, and the new one opens under it. */
    const arrive = (from: HTMLElement | null) => gsap.timeline()
      .set([kept, undone], { opacity: i => (from === [kept, undone][i] ? 1 : 0) }, 0)
      .to(from, { opacity: 0, duration: 0.25 * d, ease: 'none' }, 0)
      .fromTo(old, { yPercent: RISE.old, opacity: 1 }, { yPercent: 0, duration: 0.7 * d, ease: 'expo.out' }, 0)
      .fromTo(low, { yPercent: RISE.low }, { yPercent: 0, duration: 0.7 * d, ease: 'expo.out' }, 0)
      .fromTo(fresh, { yPercent: RISE.new * 0.4, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7 * d, ease: 'expo.out' }, 0.12 * d)
      // the two keys come with the change: before it there is nothing to decide
      .fromTo(keys, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 * d, clearProps: 'opacity,visibility' }, 0.5 * d);
    const before = was.current;
    was.current = show;
    if (before === show) return;
    if (show === 'changed') { arrive(before === 'kept' ? kept : undone); return; }
    const keep = show === 'kept', stays = keep ? fresh : old;
    gsap.timeline()
      .set(undone, { opacity: 0 }, 0)
      .to(keep ? old : fresh, { opacity: 0, duration: 0.2 * d, ease: 'none' }, 0)
      .fromTo(stays, { yPercent: 0, opacity: 1 }, { yPercent: keep ? RISE.new : RISE.old, duration: 0.6 * d, ease: 'expo.out' }, 0.05 * d)
      .fromTo(low, { yPercent: 0 }, { yPercent: RISE.low, duration: 0.6 * d, ease: 'expo.out' }, 0.05 * d)
      .to(keep ? kept : undone, { opacity: 1, duration: 0.25 * d, ease: 'none' }, 0.4 * d);
  }, { scope: root, dependencies: [show] });

  return (
    <div className="fl-held" ref={root}>
      <div className="fl-plan">
        {STRIPS.map(([name, a, b]) => <img key={name} data-strip={name} src={src} alt={name === 'top' ? alt : ''} width={1920} height={1200} style={{ clipPath: `inset(${a * 100}% 0 ${(1 - b) * 100}% 0)` }} decoding="async" />)}
        <img data-shot="kept" src={`${base}-kept.avif`} alt="" width={1920} height={1200} decoding="async" />
        <img data-shot="undone" src={`${base}-undone.avif`} alt="" width={1920} height={1200} decoding="async" />
      </div>
      <button type="button" className="fl-keep" aria-label="Keep the agent’s change" disabled={show !== 'changed'} onClick={() => { setPressed(true); onPick('kept'); }} />
      <button type="button" className="fl-undo" aria-label="Undo the agent’s change" disabled={show !== 'changed'} onClick={() => { setPressed(true); onPick('undone'); }} />
      <p className="pp-sr" role="status">{pressed && show !== 'changed' ? SAYS[show] : ''}</p>
    </div>
  );
}
