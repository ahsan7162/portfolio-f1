// bb Dashboards: a part the agent built from Box and Text. Four courts seen from above, each filled as far as it is
// booked; picking one writes $picked, and the hours under them read it. Inside the build block it is drawn as far as
// the code beside it is lit (its data-lit, read in dash-demo.css); anywhere else it is whole.
import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../motion';
import type { LiveProps } from '../types';
import '../styles/dash-demo.css';

const COURTS: [string, number][] = [['Court 1', 92], ['Court 2', 64], ['Court 3', 31], ['Court 4', 78]];
/** How full each court is, hour by hour (0 to 1). */
const HOURS = [
  [0.5, 0.9, 1, 1, 0.9, 1, 1, 0.8, 1, 1, 0.9, 0.9],
  [0.2, 0.5, 0.9, 1, 0.4, 0.3, 0.8, 1, 1, 0.6, 0.5, 0.3],
  [0.1, 0.2, 0.3, 0.2, 0.1, 0.5, 0.6, 0.4, 0.3, 0.5, 0.2, 0.1],
  [0.4, 0.6, 1, 0.9, 0.8, 0.7, 0.9, 1, 0.6, 0.9, 0.8, 0.7],
];
const TOUR = [1, 3, 0, 2];

export function DashCourts({ active, alt }: LiveProps) {
  const [picked, setPicked] = useState(() => (reducedMotion() ? 1 : -1));
  const taken = useRef(false);

  useEffect(() => {
    if (!active || reducedMotion()) return;
    taken.current = false;
    let n = 0;
    // it picks each court once, then waits
    const tick = window.setInterval(() => { if (taken.current || n === TOUR.length) clearInterval(tick); else setPicked(TOUR[n++]); }, 1600);
    return () => clearInterval(tick);
  }, [active]);

  return (
    <div className="dsd dsd-live dsd-courts" role="group" aria-label={alt}>
      <div className="dsd-courts-in">
        <h4 className="dsd-courts-head">Booked today <small>Pick a court</small></h4>
        <div className="dsd-courts-grid">
          {COURTS.map(([name, pct], i) => (
            <button key={name} type="button" className="dsd-court" aria-pressed={picked === i} onClick={() => { taken.current = true; setPicked(i); }}>
              <span className="dsd-court-fill" aria-hidden="true" style={{ '--h': pct / 100 } as React.CSSProperties} />
              <span className="dsd-court-name">{name}</span>
              <span className="dsd-court-pct pp-display">{pct}%</span>
            </button>
          ))}
        </div>
        <p className="dsd-courts-var">$picked = <b>{picked < 0 ? 'null' : `"${COURTS[picked][0]}"`}</b></p>
        <div className="dsd-courts-hours" aria-hidden="true">
          {[...HOURS[0].keys()].map(k => <i key={k} style={{ '--h': picked < 0 ? 0.12 : HOURS[picked][k] } as React.CSSProperties} />)}
        </div>
      </div>
    </div>
  );
}
