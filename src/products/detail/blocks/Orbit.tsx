// One example large, in a window with what was asked typed under it; the others float around it as cards in the
// product's colour. The headline's words are the tabs: picking one (a word, or a card), or the clock, flies its card
// into the middle and the one there out to the card's place.
import { useId, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { Flip, reducedMotion } from '../../motion';
import { Shot } from '../../stage/Frames';
import { HOLD, PauseButton, RotRoot, useCaseMotion } from './Cases';
import { Coded, Label, useShowcaseFit, type BlockProps } from './shared';
import { useRotate } from './rotate';
import '../../styles/blocks-visual.css';

/** Where the cards float, in the order they are filled: left top, right top, left low, right low. */
const SLOTS = ['l1', 'r1', 'l2', 'r2'];
/** A phone has room for the middle only: no cards around it, so nothing to fly. */
const NARROW = '(max-width: 760px)';

type Vars = CSSProperties & Record<`--${string}`, string | number>;

export function Orbit({ block, product }: BlockProps<'orbit'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const ex = block.examples;
  const r = useRotate(root, { count: ex.length, hold: HOLD });
  useCaseMotion(root, r);
  useShowcaseFit(root, { stage: '.bv-orb-stage', top: '.bv-orb-head', end: '.bv-orb-bar' });
  /** Each example's place: `c` is the middle. Changed by hand below, so the move can be measured from where it was. */
  const where = useRef(ex.map((_, i) => (i ? SLOTS[i - 1] : 'c')));
  const shown = useRef(r.index);
  const flight = useRef<ReturnType<typeof Flip.from> | null>(null);

  useLayoutEffect(() => {
    const [was, to] = [shown.current, r.index];
    const el = root.current;
    if (was === to || !el) return;
    shown.current = to;
    const w = where.current;
    [w[was], w[to]] = [w[to], w[was]];
    const items = [...el.querySelectorAll<HTMLElement>('.bv-orb-item')];
    flight.current?.progress(1);
    const state = Flip.getState(items);
    items.forEach((it, i) => { it.dataset.slot = w[i]; });
    if (reducedMotion() || matchMedia(NARROW).matches) return;
    const incoming = items[to];
    incoming.style.zIndex = '6';
    flight.current = Flip.from(state, {
      duration: 0.95, ease: 'power3.inOut', scale: true,
      onComplete: () => { incoming.style.zIndex = ''; },
    });
  }, [r.index]);

  const at = ex[r.index];
  const sentence = `${block.head} ${ex.map((e) => e.word).join(', ').replace(/, ([^,]*)$/, ' or $1')}.`;

  return (
    <RotRoot r={r} root={root} className="dt-block dt-sec pp-wrap bv-orb" aria-labelledby={id} data-rot-state={r.rotating ? 'run' : 'off'}>
      <Label id={id} aside="Redrawn · sample data">{block.label}</Label>
      <div className="bv-orb-head pp-lede">
        <p className="pp-sr">{sentence}</p>
        <span aria-hidden="true">{block.head} </span>
        <TabsList className="bv-orb-words">
          {ex.map((e, i) => (
            <TabsTab
              key={e.word} value={String(i)} id={`${id}-t${i}`} aria-controls={`${id}-p`}
              className="bv-orb-word" data-rot={i} data-on={i === r.index || undefined}
              onClick={() => r.go(i)}
            >
              <span className="bv-orb-word-t">{e.word}<span className="bv-rot-fill" aria-hidden="true" /></span>
            </TabsTab>
          ))}
        </TabsList>
      </div>
      {block.note && <p className="bv-rot-note">{block.note}</p>}
      <div className="bv-orb-stage" role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${r.index}`}>
        {ex.map((e, i) => {
          const on = i === r.index;
          const look: Vars = { '--hx': `${(i * 37 + 20) % 100}%`, '--hy': `${40 + ((i * 53) % 60)}%`, '--mix': `${34 + ((i * 23) % 36)}%` };
          return (
            // a card is a picture to click; the words above are the way in for a keyboard
            <div
              key={e.word} className="bv-orb-item" data-slot={where.current[i]} style={look}
              aria-hidden={on ? undefined : true} onClick={on ? undefined : () => r.go(i)}
            >
              <div className="bv-orb-tint bv-tint" aria-hidden="true" />
              <div className="bv-orb-top" aria-hidden="true">
                <span className="bv-orb-dots"><i /><i /><i /></span>
                <span className="bv-orb-name">{product.name}</span>
                <span className="bv-orb-title">{e.title}</span>
              </div>
              <div className="bv-orb-screen"><Shot media={e.media} kind={product.kind} active={on && r.inView} /></div>
            </div>
          );
        })}
        {at.ask && (
          <div className="bv-orb-ask" key={r.index} data-case={r.index}>
            <p>
              <span className="pp-sr">{at.ask}</span>
              <span className="bv-rot-ask-t" aria-hidden="true">{at.ask}</span>
            </p>
            <i className="bv-orb-send" aria-hidden="true" />
          </div>
        )}
      </div>
      <div className="bv-orb-bar">
        <PauseButton r={r} />
        <p className="bv-orb-cap pp-cap" aria-live="polite">{at.caption && <Coded text={at.caption} />}</p>
      </div>
    </RotRoot>
  );
}
