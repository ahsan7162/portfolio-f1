import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { DialogProps } from '@/components/dialogs/DialogFrame';
import { useDialogIn } from '@/components/dialogs/useDialogIn';
import { projects, type Breakdown } from '@/content/data';
import { teardownOf } from '@/content/teardown';
import { trapTab } from '@/lib/focus';
import { gsap } from '@/motion/gsap';
import { playOnceDrawn } from '@/motion/playOnceDrawn';
import { motionEnabled } from '@/motion/prefs';
import { DUR, EASE } from '@/motion/tokens';
import { ProjectPage, type PageEls } from './ProjectPage';

const N = projects.length;
const at = (i: number) => teardownOf(projects[(i + N) % N].id);

/**
 * A flagship project's page, over the home page: it wipes in from the click like the other
 * dialogs (App closes it with the wipe too), and Previous and Next walk the three flagships.
 * Its own code chunk: App loads it on the first open.
 */
export default function ProjectDialog({ sel, ...frame }: DialogProps & { sel: Breakdown }) {
  const [i, setI] = useState(() => Math.max(0, projects.findIndex(p => p.company === sel.company)));
  // The card's title doesn't fly here: the page's heading is the short name, not the card's text.
  const origin = useMemo(() => frame.origin && { x: frame.origin.x, y: frame.origin.y }, [frame.origin]);
  useDialogIn(frame.dref, origin, frame.wipe);
  const bar = useRef<HTMLDivElement>(null), big = useRef<HTMLDivElement>(null), info = useRef<HTMLDivElement>(null);
  const els: PageEls = { pane: frame.dref, bar, big, info };
  const busy = useRef(false);

  /** The next or previous flagship: out on ease-in, back to the top, in on expo-out. */
  const step = (d: 1 | -1) => {
    if (busy.current) return;
    const top = () => frame.dref.current?.scrollTo({ top: 0 });
    if (!motionEnabled()) { setI(v => (v + d + N) % N); top(); return; }
    busy.current = true;
    gsap.to([big.current, info.current], { x: -40 * d, opacity: 0, duration: 0.2, ease: EASE.in, onComplete: () => {
      flushSync(() => setI(v => (v + d + N) % N));
      top();
      playOnceDrawn(gsap.fromTo([big.current, info.current], { x: 60 * d, opacity: 0 }, {
        x: 0, opacity: 1, duration: DUR.split, ease: EASE.out, stagger: 0.05, clearProps: 'transform,opacity', paused: true,
        onComplete: () => { busy.current = false; },
      }));
    } });
  };
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; });
  // ← and → step (Escape is App's: it closes with the wipe). With a modifier they are the browser's.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault();
      stepRef.current(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const t = at(i);
  return (
    <ProjectPage t={t} next={at(i + 1)} prev={at(i - 1)} pos={i + 1} total={N} onClose={frame.onClose} onStep={step}
      autoplay={DUR.open} els={els} closeLabel="Close" className="isolate z-[75]"
      pane={{ role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'projTitle', onKeyDown: e => trapTab(e, e.currentTarget) }} />
  );
}
