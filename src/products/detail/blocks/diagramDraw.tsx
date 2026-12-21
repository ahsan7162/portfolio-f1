// The small looping drawings a diagrams tile can hold: chart glyphs by name, and five idea drawings with their words.
// Every loop is CSS, declared only where motion is allowed and running only while its block is on screen ([data-run]).
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { reducedMotion } from '../../motion';
import type { Diagram } from '../../types';

/** True while `ref` is on screen. */
export function useOnScreen(ref: RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(es => setOn(es[es.length - 1].isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const two = (n: number) => String(n).padStart(2, '0');
const Chev = () => <span className="bs-dg-chev" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <i key={i} style={v({ '--i': i })}>›</i>)}</span>;

const SQUARES = Array.from({ length: 18 }, (_, k) => k);
const CANDLES = [[8, 30, 10, 44], [30, 22, 14, 40], [52, 26, 6, 34], [74, 12, 8, 36], [96, 18, 18, 42], [118, 8, 6, 30], [140, 14, 12, 34], [162, 4, 6, 24], [184, 10, 10, 28]];

/** A clock counting down, a second at a time, while it is on screen. */
function Countdown({ run }: { run: boolean }) {
  const [s, setS] = useState(2 * 3600 + 14 * 60 + 9);
  useEffect(() => {
    if (!run || reducedMotion()) return;
    const t = window.setInterval(() => setS(x => (x > 0 ? x - 1 : 8049)), 1000);
    return () => clearInterval(t);
  }, [run]);
  return <b className="bs-dg-cd">{two(Math.floor(s / 3600))}:{two(Math.floor(s / 60) % 60)}:{two(s % 60)}</b>;
}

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

/** One drawing. `run` is true while its block is on screen. */
export function Draw({ d, run }: { d: Diagram; run: boolean }) {
  switch (d.kind) {
    case 'gauge': return <svg viewBox="0 0 120 64"><path className="bs-dg-gh" d="M12 58a48 48 0 0 1 96 0" /><path className="bs-dg-st" d="M12 58a48 48 0 0 1 72-41" /><line className="bs-dg-needle" x1="60" y1="58" x2="60" y2="20" /></svg>;
    case 'rings': return (
      <svg viewBox="0 0 100 100">
        <circle className="bs-dg-gh" cx="50" cy="50" r="38" /><circle className="bs-dg-st bs-dg-ring" style={v({ '--c': 239, '--v': 0.78 })} cx="50" cy="50" r="38" transform="rotate(-90 50 50)" />
        <circle className="bs-dg-gh" cx="50" cy="50" r="24" /><circle className="bs-dg-st bs-dg-ring bs-dg-ink" style={v({ '--c': 151, '--v': 0.52 })} cx="50" cy="50" r="24" transform="rotate(-90 50 50)" />
      </svg>
    );
    case 'radar': return <svg viewBox="0 0 100 100"><polygon className="bs-dg-web" points="50,8 90,36 76,86 24,86 10,36" /><polygon className="bs-dg-web" points="50,28 70,42 64,68 36,68 30,42" /><polygon className="bs-dg-radar" points="50,14 82,40 66,78 30,70 22,38" /></svg>;
    case 'waffle': return <svg className="bs-dg-waf" viewBox="0 0 100 100">{Array.from({ length: 25 }, (_, i) => <rect key={i} style={v({ '--i': i })} data-on={i < 17 || undefined} x={6 + (i % 5) * 18} y={6 + Math.floor(i / 5) * 18} width="14" height="14" rx="3" />)}</svg>;
    case 'countdown': return <Countdown run={run} />;
    case 'podium': return <svg className="bs-dg-pod" viewBox="0 0 100 70"><rect style={v({ '--i': 1 })} x="6" y="30" width="26" height="40" rx="3" opacity=".6" /><rect style={v({ '--i': 0 })} x="37" y="8" width="26" height="62" rx="3" /><rect style={v({ '--i': 2 })} x="68" y="42" width="26" height="28" rx="3" opacity=".4" /></svg>;
    case 'sunburst': return <svg viewBox="0 0 100 100"><g className="bs-dg-spin"><circle className="bs-dg-arc" cx="50" cy="50" r="38" strokeDasharray="70 8 40 8 60 8 37 8" /><circle className="bs-dg-arc bs-dg-ink" cx="50" cy="50" r="22" strokeDasharray="50 6 44 6 26 6" opacity=".55" /></g></svg>;
    case 'gantt': return <svg className="bs-dg-gantt" viewBox="0 0 200 60" preserveAspectRatio="none"><rect style={v({ '--i': 0 })} x="4" y="4" width="90" height="12" rx="3" /><rect style={v({ '--i': 1 })} x="60" y="24" width="110" height="12" rx="3" opacity=".6" /><rect style={v({ '--i': 2 })} x="120" y="44" width="70" height="12" rx="3" opacity=".4" /></svg>;
    case 'candles': return (
      <svg className="bs-dg-candles" viewBox="0 0 200 60">
        {CANDLES.map(([x, o, lo, hi], i) => <g key={x} style={v({ '--i': i })}><line x1={x + 5} x2={x + 5} y1={lo} y2={hi + 8} /><rect data-down={i % 3 === 1 || undefined} x={x} y={o} width="10" height={12 + (i % 3) * 4} rx="2" /></g>)}
      </svg>
    );
    case 'bump': return <svg viewBox="0 0 200 60"><path className="bs-dg-st bs-dg-ring bs-dg-thin" style={v({ '--c': 260, '--v': 1 })} d="M4 12C60 12 70 46 110 46S160 20 196 20" /><path className="bs-dg-st bs-dg-ring bs-dg-thin bs-dg-ink" style={v({ '--c': 260, '--v': 1 })} d="M4 46C50 46 80 14 120 14S170 44 196 44" opacity=".5" /></svg>;
    case 'fan': return (
      <div className="bs-dg-fan">
        <span className="bs-dg-chip" data-lit="">{d.from}</span><Chev />
        <div className="bs-dg-roll"><ul>{[false, true].map(again => d.to.map(t => <li key={`${t.name}${again}`} aria-hidden={again || undefined}>{t.name}{t.note && <small>{t.note}</small>}</li>))}</ul></div>
      </div>
    );
    case 'filter': return <Filter d={d} run={run} />;
    case 'gate': return (
      <div className="bs-dg-gate">
        <span className="bs-dg-tag bs-dg-tag--top">{d.gate}</span><span className="bs-dg-tag bs-dg-tag--left">{d.before}</span><span className="bs-dg-tag bs-dg-tag--right">{d.after}</span>
        <i className="bs-dg-gate-post" aria-hidden="true" />
        {/* one row of squares, drawn twice: bare up to the gate, checked after it */}
        {[false, true].map(done => <div key={String(done)} className="bs-dg-gate-line" data-done={done || undefined} aria-hidden="true"><span>{SQUARES.map(k => <i key={k} />)}</span></div>)}
      </div>
    );
    case 'tally': return (
      <ul className="bs-dg-tally">
        {d.rows.map(r => <li key={r.name} data-no={r.count === 0 || undefined}><span className="bs-dg-chip">{r.name}</span><Chev /><b>{r.count}</b></li>)}
      </ul>
    );
    case 'contain': return (
      <div className="bs-dg-scope">
        <span className="bs-dg-tag bs-dg-tag--tl">{d.outer}</span>
        <div className="bs-dg-scope-in" aria-hidden="true">{[0, 1, 2].map(i => <i key={i} style={v({ '--i': i })} />)}</div>
        <span className="bs-dg-tag bs-dg-tag--br">{d.inner}</span>
      </div>
    );
  }
}
