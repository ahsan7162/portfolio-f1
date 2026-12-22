// What the Lift block draws for bb Dashboards: a chat thread that answers the same question each day with a chart, and
// the saved board one of those charts belongs to, with its channel filters. Both are drawn by the dashboard kit, so the
// chart that leaves the thread is the board's own.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { gsap, reducedMotion, useGSAP } from '../motion';
import { CHANNEL_NAMES, CHANNELS, salesDash, type Channel, type Dash } from './dash';
import { build, DashBody, Head, retween, snapshot, useSeen } from './DashView';

const BOARD = salesDash('all');
const CHART: Dash = { title: '', areas: ['t'], parts: BOARD.parts.filter(p => p.id === 't') };
/** The filters it presses by itself, the first time it is asked to answer. */
const PRESS: Channel[] = ['online', 'shop'];

export default function DashLift({ ask, days, answers, onReady }: { ask: string; days: string[]; answers: boolean; onReady: () => void }) {
  const thread = useRef<HTMLDivElement>(null), board = useRef<HTMLDivElement>(null);
  const [channel, setChannel] = useState<Channel>('all');
  const before = useRef<Map<string, number> | null>(null);
  const taken = useRef(false);
  const seen = useSeen(thread), built = useRef(false);

  const press = (c: Channel) => {
    if (board.current && !reducedMotion()) before.current = snapshot(board.current);
    setChannel(c);
  };

  useLayoutEffect(onReady, [onReady]);
  // the first answer in the thread is drawn as it comes on screen, as a reply is
  useEffect(() => {
    const chart = thread.current?.querySelector('.dsd-card');
    if (!seen || built.current || !chart || reducedMotion()) return;
    built.current = true;
    const tl = build(chart);
    return () => { tl.progress(1).kill(); };
  }, [seen]);
  useGSAP(() => {
    if (!before.current || !board.current) return;
    const tl = retween(board.current, before.current);
    before.current = null;
    return () => { tl.progress(1).kill(); };
  }, { dependencies: [channel], revertOnUpdate: true });
  // it answers two filters on its own, then waits for the visitor; a press of theirs ends that for good
  useGSAP(() => {
    if (!answers || taken.current || reducedMotion()) return;
    PRESS.forEach((c, i) => gsap.delayedCall(0.5 + i * 1.5, () => { if (!taken.current) press(c); }));
    return () => { if (!taken.current) press('all'); };
  }, { dependencies: [answers], revertOnUpdate: true });

  return (
    <>
      <div className="bs-lift-thread" ref={thread} aria-hidden="true">
        <ol className="bs-lift-log">
          {days.map(d => (
            <li key={d}>
              <p className="bs-lift-ask"><small>{d}</small>{ask}</p>
              <div className="dsd bs-lift-slot"><DashBody dash={CHART} /></div>
            </li>
          ))}
        </ol>
      </div>
      <div className="dsd bs-lift-board" ref={board}>
        <i className="bs-lift-frame" aria-hidden="true" />
        <div className="bs-lift-bar">
          <Head title={BOARD.title} mode={BOARD.mode}>
            <div className="dsd-chips" role="group" aria-label="Channel">
              {CHANNELS.map(c => <Toggle key={c} className="dsd-chip" pressed={channel === c} onPressedChange={() => { taken.current = true; press(c); }}>{CHANNEL_NAMES[c]}</Toggle>)}
            </div>
          </Head>
        </div>
        <DashBody dash={channel === 'all' ? BOARD : salesDash(channel)} />
      </div>
    </>
  );
}
