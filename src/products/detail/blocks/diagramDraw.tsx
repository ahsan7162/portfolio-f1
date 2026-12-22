// The drawings a diagrams tile can hold: chart glyphs by name, drawn to fill their tile, and five ideas acted out with
// their own words. Loops are CSS, declared only where motion is allowed and running only while the block is on screen
// ([data-run]); an idea that goes through steps keeps its step in state and lets CSS move it there.
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { reducedMotion } from '../../motion';
import { srcSet } from '../../paths';
import type { Diagram } from '../../types';

/** True while at least `share` of `ref` is on screen. */
export function useOnScreen(ref: RefObject<HTMLElement | null>, share = 0.2) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(es => setOn(es[es.length - 1].isIntersecting), { threshold: share });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, share]);
  return on;
}

const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const two = (n: number) => String(n).padStart(2, '0');
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Steps through `n` states while `run`, holding each for `hold` ms, and on to the next at once each time `again` goes up; `rest` is the one to show where nothing moves. */
function useSteps(n: number, hold: number, run: boolean, again: number, rest = 0) {
  const [at, setAt] = useState(rest), [was, setWas] = useState(again);
  if (was !== again) { setWas(again); if (!reducedMotion()) setAt((at + 1) % n); }
  useEffect(() => {
    if (!run || reducedMotion()) return;
    const t = window.setTimeout(() => setAt((at + 1) % n), hold);
    return () => clearTimeout(t);
  }, [n, hold, run, at]);
  return at;
}

/* ---- charts ---- */

/** A dial of twelve wedges: the needle swings over them and they light behind it. */
const Gauge = () => {
  const at = (r: number, deg: number) => { const a = ((180 + deg) * Math.PI) / 180; return `${(130 + Math.cos(a) * r).toFixed(1)} ${(150 + Math.sin(a) * r).toFixed(1)}`; };
  return (
    <svg viewBox="0 0 260 172">
      {range(12).map(i => <path key={i} className="bs-dg-wedge" style={v({ '--i': i })} data-on={i < 9 || undefined} d={`M${at(118, i * 15 + 1)}A118 118 0 0 1 ${at(118, i * 15 + 14)}L${at(70, i * 15 + 13)}A70 70 0 0 0 ${at(70, i * 15 + 2)}Z`} />)}
      <path className="bs-dg-needle" d="M126 150L130 46L134 150Z" />
      <circle className="bs-dg-hub" cx="130" cy="150" r="9" />
      <text className="bs-dg-end" fontSize="8" x="12" y="168">0</text><text className="bs-dg-end" fontSize="8" x="248" y="168" textAnchor="end">100</text>
    </svg>
  );
};

const RINGS = [[46, 0.78], [31, 0.56], [16, 0.86]];
const Rings = () => (
  <svg viewBox="0 0 120 90" preserveAspectRatio="xMaxYMax slice">
    {RINGS.map(([r, to], i) => {
      const c = 2 * Math.PI * r;
      return (
        <g key={r} transform="rotate(-90 82 62)">
          <circle className="bs-dg-ring-bg" cx="82" cy="62" r={r} />
          <circle className="bs-dg-ring" style={v({ '--c': c, '--v': to, '--i': i })} cx="82" cy="62" r={r} />
        </g>
      );
    })}
  </svg>
);

/** A waffle that fills its tile: fifty squares, thirty-four of them on. */
const Waffle = () => <div className="bs-dg-waf" aria-hidden="true">{range(50).map(i => <i key={i} style={v({ '--i': i })} data-on={i < 34 || undefined} />)}</div>;

const TASKS = [['Design', 0, 38], ['Build', 24, 46], ['Test', 56, 26], ['Ship', 80, 20]] as const;
const Gantt = () => (
  <div className="bs-dg-gantt" aria-hidden="true">
    {TASKS.map(([name, x, w], i) => <span key={name} style={v({ '--x': `${x}%`, '--w': `${w}%`, '--i': i })}>{name}</span>)}
    <i />
  </div>
);

const CANDLES = [[58, 28, 14, 14], [50, 26, 10, 12], [58, 20, 16, 10], [40, 30, 8, 14], [28, 24, 12, 10], [38, 22, 10, 18], [24, 26, 14, 8], [12, 28, 8, 12], [22, 20, 12, 14], [8, 26, 6, 10], [18, 18, 10, 12], [4, 26, 4, 12]];
const Candles = () => (
  <svg viewBox="0 0 240 110" preserveAspectRatio="none">
    {CANDLES.map(([y, h, up, down], i) => (
      // oxlint-disable-next-line react/no-array-index-key -- a fixed drawing, by place
      <g key={i} className="bs-dg-candle" data-down={i % 3 === 1 || undefined} style={v({ '--i': i })}>
        <rect x={i * 20 + 9} y={y - up + 6} width="2" height={h + up + down} /><rect x={i * 20 + 3} y={y + 6} width="14" height={h} rx="2" />
      </g>
    ))}
  </svg>
);

const BUMPS = ['M-10 84C50 84 60 20 120 20S190 52 260 52', 'M-10 20C40 20 70 84 130 84S200 20 260 20', 'M-10 52C60 52 60 52 120 52S200 84 260 84'];
const Bump = () => <svg viewBox="0 0 250 104" preserveAspectRatio="none">{BUMPS.map((d, i) => <path key={d} className="bs-dg-bump" style={v({ '--i': i })} d={d} pathLength={1} />)}</svg>;

/** A clock counting down, a second at a time, while it is on screen. */
function Countdown({ run }: { run: boolean }) {
  const [s, setS] = useState(2 * 3600 + 14 * 60 + 9);
  useEffect(() => {
    if (!run || reducedMotion()) return;
    const t = window.setInterval(() => setS(x => (x > 0 ? x - 1 : 8049)), 1000);
    return () => clearInterval(t);
  }, [run]);
  return (
    <p className="bs-dg-cd pp-display">
      {[['hours', Math.floor(s / 3600)], ['min', Math.floor(s / 60) % 60], ['sec', s % 60]].map(([unit, n]) => <span key={unit}><b>{two(Number(n))}</b><small>{unit}</small></span>)}
    </p>
  );
}

/* ---- ideas ---- */

/** A small screen whose picks change its number and bars at once. It steps by itself until a pick is pressed. */
function Filter({ d, run }: { d: Extract<Diagram, { kind: 'filter' }>; run: boolean }) {
  const [at, setAt] = useState(0);
  const taken = useRef(false);
  useEffect(() => {
    if (!run || reducedMotion()) return;
    const t = window.setInterval(() => { if (!taken.current) setAt(i => (i + 1) % d.picks.length); }, 3000);
    return () => clearInterval(t);
  }, [run, d.picks.length]);
  const p = d.picks[at];
  return (
    <div className="bs-dg-mini">
      <div className="bs-dg-mini-picks" role="group" aria-label="Filter">
        {d.picks.map((x, i) => <Toggle key={x.name} className="bs-dg-mini-pick" pressed={i === at} onPressedChange={() => { taken.current = true; setAt(i); }}>{x.name}</Toggle>)}
      </div>
      <p className="bs-dg-mini-n"><b>{p.value}</b>{d.tag && <span>{d.tag}</span>}</p>
      <div className="bs-dg-mini-bars" aria-hidden="true">{[...p.bars.entries()].map(([i, h]) => <i key={i} style={v({ '--h': h })} />)}</div>
    </div>
  );
}

const FAN_BARS = [0.36, 0.52, 0.44, 0.66, 0.58, 0.8, 0.72, 1];
// oxlint-disable-next-line react/no-array-index-key -- a fixed drawing, by place
const bars = FAN_BARS.map((h, i) => <i key={i} style={v({ '--h': h, '--i': i })} />);
/** The names roll, one at a time, and whichever is up draws the same thing again. */
function Fan({ d, run, again }: { d: Extract<Diagram, { kind: 'fan' }>; run: boolean; again: number }) {
  const at = useSteps(d.to.length, 2200, run, again);
  return (
    <div className="bs-dg-fan">
      <ul className="bs-dg-fan-names pp-display">
        {d.to.map((t, i) => {
          // the ring of names, turned so the one on is in the middle: the one before it above, the one after below
          const off = ((i - at + d.to.length + Math.floor(d.to.length / 2)) % d.to.length) - Math.floor(d.to.length / 2);
          return <li key={t.name} data-on={i === at || undefined} style={v({ transform: `translateY(${off * 100}%)` })}>{t.name}</li>;
        })}
      </ul>
      <div className="bs-dg-fan-made" aria-hidden="true">
        <p><b>{d.from}</b><small>{d.to[at].note}</small></p>
        <div key={at} className="bs-dg-fan-bars">{bars}</div>
      </div>
    </div>
  );
}

/** Lines meet a gate: one is wrong and turned back with the reason, then put right, and what they make appears past it. */
function Gate({ d, run, again }: { d: Extract<Diagram, { kind: 'gate' }>; run: boolean; again: number }) {
  // 0 written, 1 refused, 2 put right, 3 through; at rest it is through
  const at = useSteps(4, 1700, run, again, 3);
  return (
    <div className="bs-dg-gate" data-at={at}>
      <pre className="bs-dg-gate-code">{d.lines.map((l, i) => {
        const wrong = i === d.wrong.line;
        return <span key={l} data-wrong={(wrong && at < 2) || undefined} data-right={(wrong && at >= 2) || undefined}>{wrong && at < 2 ? d.wrong.text : l}</span>;
      })}</pre>
      <p className="bs-dg-gate-why" aria-hidden={at !== 1}>{d.wrong.why}</p>
      <div className="bs-dg-gate-post"><b>{d.gate}</b></div>
      <div className="bs-dg-gate-made" aria-hidden="true"><b>{d.after}</b><div>{bars}</div></div>
    </div>
  );
}

/** Lanes into the product: a count of 1 is open and things run along it; 0 has no lane at all. */
const Tally = ({ d }: { d: Extract<Diagram, { kind: 'tally' }> }) => (
  <ul className="bs-dg-tally">
    {d.rows.map((r, i) => <li key={r.name} data-no={r.count === 0 || undefined} style={v({ '--i': i })}><span>{r.name}</span><b className="pp-display">{r.count}</b></li>)}
  </ul>
);

/** A host's window with one panel in it: the panel's look changes, and nothing outside it does. */
function Contain({ d, run, again }: { d: Extract<Diagram, { kind: 'contain' }>; run: boolean; again: number }) {
  const looks = d.looks ?? [], at = useSteps(Math.max(1, looks.length), 2400, run, again);
  const [was, setWas] = useState(at), [now, setNow] = useState(at);
  if (now !== at) { setWas(now); setNow(at); }
  return (
    <div className="bs-dg-scope">
      <div className="bs-dg-scope-host" aria-hidden="true"><b>{d.outer}</b>{range(6).map(i => <i key={i} />)}</div>
      <div className="bs-dg-scope-in">
        {looks.map((m, i) => <img key={m.src} src={m.src} srcSet={srcSet(m.src)} sizes="480px" alt="" loading="lazy" decoding="async" data-on={i === at || undefined} data-was={(i === was && was !== at) || undefined} />)}
        <span>{d.inner}</span>
      </div>
    </div>
  );
}

/** One drawing. `run` is true while its block is on screen; each time `again` goes up it plays again, or goes on to its next step. */
export function Draw({ d, run, again }: { d: Diagram; run: boolean; again: number }) {
  switch (d.kind) {
    case 'gauge': return <Gauge key={again} />;
    case 'rings': return <Rings key={again} />;
    case 'waffle': return <Waffle key={again} />;
    case 'countdown': return <Countdown run={run} />;
    case 'gantt': return <Gantt key={again} />;
    case 'candles': return <Candles key={again} />;
    case 'bump': return <Bump key={again} />;
    case 'fan': return <Fan d={d} run={run} again={again} />;
    case 'filter': return <Filter d={d} run={run} />;
    case 'gate': return <Gate d={d} run={run} again={again} />;
    case 'tally': return <Tally key={again} d={d} />;
    case 'contain': return <Contain d={d} run={run} again={again} />;
  }
}
