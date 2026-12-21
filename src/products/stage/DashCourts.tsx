// bb Dashboards: a part the agent built from Box and Text. Four court tiles; picking one writes $picked, and the
// hours chart under them reads it. Unbuilt, the tiles are the bare Boxes; it builds when it is shown.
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
  const [s, setS] = useState(() => (reducedMotion() ? { built: true, picked: 1 } : { built: false, picked: -1 }));
  const taken = useRef(false);

  useEffect(() => {
    if (!active || reducedMotion()) return;
    taken.current = false;
    let n = 0;
    const timers = [
      window.setTimeout(() => setS({ built: false, picked: -1 }), 0),
      window.setTimeout(() => setS({ built: true, picked: -1 }), 500),
    ];
    const tick = window.setInterval(() => { if (!taken.current) setS({ built: true, picked: TOUR[n++ % TOUR.length] }); }, 2000);
    return () => { for (const t of timers) clearTimeout(t); clearInterval(tick); };
  }, [active]);

  return (
    <div className="dsd dsd-live dsd-courts" role="group" aria-label={alt} data-built={s.built || undefined}>
      <div className="dsd-courts-in">
        <h4 className="dsd-courts-head">Booked today <small>Pick a court</small></h4>
        <div className="dsd-courts-grid">
          {COURTS.map(([name, pct], i) => (
            <button key={name} type="button" className="dsd-court" aria-pressed={s.picked === i} onClick={() => { taken.current = true; setS({ built: true, picked: i }); }}>
              <span className="dsd-court-tag" aria-hidden="true">Box</span>
              <span className="dsd-court-name">{name}</span>
              <span className="dsd-court-pct">{pct}%</span>
              <span className="dsd-court-track" aria-hidden="true"><span className="dsd-court-fill" style={{ '--w': pct / 100 } as React.CSSProperties} /></span>
            </button>
          ))}
        </div>
        <p className="dsd-courts-var">$picked = <b>{s.picked < 0 ? 'null' : `"${COURTS[s.picked][0]}"`}</b></p>
        <div className="dsd-courts-hours" aria-hidden="true">
          {[...HOURS[0].keys()].map(k => <i key={k} style={{ '--h': s.picked < 0 ? 0.2 : HOURS[s.picked][k] } as React.CSSProperties} />)}
        </div>
      </div>
    </div>
  );
}
