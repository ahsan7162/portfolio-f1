// The dashboard kit: draws a dashboard from its description (dash.ts) in bb's side-panel look, and builds
// it in. Charts are SVG marks stretched to their box (strokes keep their width); labels are HTML.
import { Fragment, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { isRevealed, onReveal, onTurn } from '../arrive';
import { gsap, reducedMotion, useGSAP } from '../motion';
import type { LiveProps } from '../types';
import { change, fmt, funnel, lead, ticks, treemap, waterfall, type Cell, type Dash, type Fmt, type Goal, type Kpi, type Part, type Series } from './dash';
import '../styles/dash-demo.css';

type Vars = CSSProperties & Record<`--${string}`, string | number>;
type Of<K extends Part['kind']> = Extract<Part, { kind: K }>;

const SERIES = ['var(--dsd-acc)', 'var(--dsd-s2)', 'var(--dsd-s3)', 'var(--dsd-s4)'];
const colour = (s: Series, i: number) => (s.muted ? 'var(--dsd-prev)' : SERIES[i % SERIES.length]);
const quoted = (rows: string[]) => rows.map((r) => `"${r}"`).join(' ');
const r2 = (n: number) => Math.round(n * 100) / 100;

/** A number that counts. One string child, so React keeps updating it after a tween has rewritten it. */
const Num = ({ k, v, f, className }: { k: string; v: number; f: Fmt; className?: string }) => (
  <b className={className} data-k={k} data-v={v} data-f={f}>{fmt(v, f)}</b>
);

/** A smooth line through every point (Catmull-Rom as Béziers), straight where the data is: a move, then a curve per point. */
const curves = (pts: [number, number][]) =>
  pts.map(([x, y], i) => {
    if (!i) return `M${r2(x)} ${r2(y)}`;
    const [a, b, c] = [pts[Math.max(0, i - 2)], pts[i - 1], pts[Math.min(pts.length - 1, i + 1)]];
    return `C${r2(b[0] + (x - a[0]) / 6)} ${r2(b[1] + (y - a[1]) / 6)} ${r2(x - (c[0] - b[0]) / 6)} ${r2(y - (c[1] - b[1]) / 6)} ${r2(x)} ${r2(y)}`;
  });

/** The last periods as columns, the latest in ink. */
function Spark({ values }: { values: number[] }) {
  const [lo, hi] = [Math.min(...values), Math.max(...values)], slot = 100 / values.length;
  return (
    <svg className="dsd-spark" viewBox="0 0 100 100" preserveAspectRatio="none">
      {values.map((v, i) => {
        const h = r2(12 + ((v - lo) / (hi - lo || 1)) * 88);
        // oxlint-disable-next-line react/no-array-index-key -- a period, by its place
        return <rect key={i} className="dsd-mark dsd-col" data-last={i === values.length - 1 ? '' : undefined} x={r2(i * slot)} y={r2(100 - h)} width={r2(slot * 0.8)} height={h} style={{ '--d': i } as Vars} />;
      })}
    </svg>
  );
}

/** A bar filled to `at` (0 to 1); the build grows it from empty. */
const Track = ({ at, children }: { at: number; children?: ReactNode }) => (
  <span className="dsd-track">
    <i className="dsd-mark dsd-fill" data-p={at} style={{ transform: `scaleX(${at})` }} />
    {children}
  </span>
);

/** Words, a number that counts, or a coloured word. */
function CellView({ c, k }: { c: Cell; k: string }) {
  if (typeof c === 'string') return <span>{c}</span>;
  return 'v' in c ? <Num k={k} v={c.v} f={c.f} /> : <em data-tone={c.tone}>{c.text}</em>;
}

function Tiles({ p }: { p: Of<'kpis'> }) {
  const better = (t: Kpi) => (t.value >= (t.prev ?? 0)) === ((t.good ?? 'up') === 'up');
  return p.tiles.map((t, i) => (
    <div className="dsd-tile" key={t.label}>
      <span className="dsd-tile-label">{t.label}</span>
      <span className="dsd-tile-row">
        <Num k={`${p.id}:${i}`} v={t.value} f={t.fmt} className="dsd-tile-value" />
        {t.spark && <Spark values={t.spark} />}
        {t.states && (
          <span className="dsd-states">
            {t.states.map((s, j) => (
              // A drawn strip of periods: they never move, so the position is the key.
              // oxlint-disable-next-line react/no-array-index-key
              <i key={j} className="dsd-mark dsd-state" data-tone={s ?? 'muted'} style={{ '--d': j } as Vars} />
            ))}
          </span>
        )}
        {t.target !== undefined && <Track at={r2(Math.min(1, t.value / t.target))} />}
      </span>
      {t.prev !== undefined && (
        <span className="dsd-delta"><em data-tone={better(t) ? 'good' : 'bad'}>{change(t.value, t.prev)}</em> vs {fmt(t.prev, t.fmt)}</span>
      )}
      {t.note && <span className="dsd-tile-note">{t.note}</span>}
    </div>
  ));
}

/**
 * A chart's frame: value axis and gridlines at `t`, labels along the bottom at `at(i)`; `all` keeps every label. With
 * `series`, pointing at it says the nearest period's values.
 */
function Axes({ t, f, x, at, all, series, children }: { t: number[]; f: Fmt; x: string[]; at: (i: number) => number; all?: boolean; series?: Series[]; children: ReactNode }) {
  const y = (v: number) => 100 - ((v - t[0]) / (t[t.length - 1] - t[0])) * 100;
  const [on, setOn] = useState(-1);
  const near = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), p = ((e.clientX - b.left) / b.width) * 100;
    setOn(x.reduce((best, _, i) => (Math.abs(at(i) - p) < Math.abs(at(best) - p) ? i : best), 0));
  };
  // a finger's value stays up once it lifts
  const point = series && { onPointerMove: near, onPointerDown: near, onPointerLeave: (e: PointerEvent) => { if (e.pointerType === 'mouse') setOn(-1); } };
  const top = series && on >= 0 ? y(Math.max(...series.map((s) => s.values[on]))) : 0;
  return (
    <div className="dsd-chart">
      {/* Zero is marked: it stays when a small chart drops every other value. */}
      <div className="dsd-yaxis">{t.map((v) => <span key={v} data-zero={v === 0 ? '' : undefined} style={{ top: `${y(v)}%` }}>{fmt(v, f)}</span>)}</div>
      <div className="dsd-plot" {...point}>
        {t.map((v) => <i key={v} className="dsd-gridline" data-zero={v === 0 ? '' : undefined} style={{ top: `${y(v)}%` }} />)}
        {children}
        {series && on >= 0 && (
          <div className="dsd-read" aria-hidden="true" data-high={top < 12 ? '' : undefined} style={{ '--x': r2(at(on)), '--y': r2(top) } as Vars}>
            <div className="dsd-read-at"><i /><span>{x[on]}{series.map((s) => <b key={s.name}>{fmt(s.values[on], f)}</b>)}</span></div>
          </div>
        )}
      </div>
      <div className="dsd-xaxis" data-all={all ? '' : undefined}>{x.map((l, i) => <span key={l} style={{ left: `${at(i)}%` }}>{l}</span>)}</div>
    </div>
  );
}

function Line({ p }: { p: Of<'line'> }) {
  const all = p.series.flatMap((s) => s.values);
  const t = ticks(Math.min(...all), Math.max(...all));
  const [lo, hi] = [t[0], t[t.length - 1]];
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const n = p.x.length;
  const slot = 100 / n;
  const x = (i: number) => (p.as ? (i + 0.5) * slot : (i / (n - 1)) * 100);
  const width = (slot * 0.86) / p.series.length;
  return (
    <Axes t={t} f={p.fmt} x={p.x} at={x} series={p.series}>
      {p.as ? (
        <svg className="dsd-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
          {p.series.map((s, si) => s.values.map((v, i) => (
            <rect key={`${s.name}:${p.x[i]}`} className="dsd-mark dsd-col" data-k={`${p.id}:${si}:${i}`} data-v={v}
              data-last={p.series.length === 1 && i === n - 1 ? '' : undefined} x={r2(i * slot + slot * 0.07 + si * width)} y={r2(y(Math.max(v, 0)))} width={r2(width * 0.9)} height={r2(Math.abs(y(v) - y(0)))}
              style={{ '--c': colour(s, si), '--d': i } as Vars} />
          )))}
        </svg>
      ) : (
        <svg className="dsd-svg dsd-draw" viewBox="0 0 100 100" preserveAspectRatio="none">
          {p.series.map((s, si) => {
            const steps = curves(s.values.map((v, i) => [x(i), y(v)])), d = steps.join(''), base = r2(y(Math.max(lo, 0)));
            return (
              <g key={s.name} style={{ '--c': colour(s, si), '--d': si * 4 } as Vars}>
                {si === 0 && (
                  <>
                    <path className="dsd-mark dsd-area" d={`${d}L100 ${base}L0 ${base}Z`} />
                    <path className="dsd-area" data-last="" d={`M${r2(x(n - 2))} ${r2(y(s.values[n - 2]))}${steps[n - 1]}V${base}H${r2(x(n - 2))}Z`} />
                    <path className="dsd-slit" d={p.x.slice(1, -1).map((_, i) => `M${r2(x(i + 1))} 0V100`).join('')} />
                  </>
                )}
                <path className="dsd-mark dsd-stroke" data-dashed={s.dashed ? '' : undefined} d={d} />
              </g>
            );
          })}
        </svg>
      )}
    </Axes>
  );
}

function Bars({ p }: { p: Of<'bars'> }) {
  const [now, was] = p.series, hi = Math.max(...p.series.flatMap((s) => s.values)), at = (v: number) => r2(v / hi);
  return (
    <div className="dsd-hbars" data-pair={p.as ? '' : undefined} style={{ '--rows': p.labels.length } as Vars}>
      {p.labels.map((l, i) => {
        const v = now.values[i], num = <Num k={`${p.id}:v${i}`} v={v} f={p.fmt} />;
        if (!p.as) {
          // the words are drawn twice, in ink on the ground and in the ground's black on the bar, so they read wherever the bar ends
          return (
            <div key={l} className="dsd-hbar" data-top={v === hi ? '' : undefined}>
              <span className="dsd-lane">{l}{num}</span>
              <span className="dsd-mark dsd-lane dsd-bar" aria-hidden="true" data-k={`${p.id}:0:${i}`} data-v={v} data-w={at(v)} style={{ '--w': at(v), '--d': i } as Vars}>{l}{num}</span>
            </div>
          );
        }
        // two runs: the bar is what they share, and the difference is solid when it is worse, an outline when it is better
        const [a, b] = [Math.min(v, was.values[i]), Math.max(v, was.values[i])];
        const worse = (v > was.values[i]) === (p.good === 'down');
        return (
          <Fragment key={l}>
            <span className="dsd-hlabel">{l}</span>
            <div className="dsd-hbar">
              <i className="dsd-mark dsd-bar" data-w={at(a)} style={{ '--w': at(a), '--d': i } as Vars} />
              <i className="dsd-mark dsd-gap" data-worse={worse ? '' : undefined} style={{ left: `${at(a) * 100}%`, width: `${r2((at(b) - at(a)) * 100)}%`, '--d': i } as Vars} />
            </div>
            <span className="dsd-hval">{num}<small data-worse={worse ? '' : undefined}>{change(v, was.values[i])}</small></span>
          </Fragment>
        );
      })}
    </div>
  );
}

const C = 2 * Math.PI * 36;
/** Length of a gauge's half ring, radius 38. */
const HALF = Math.PI * 38;
function Donut({ p }: { p: Of<'donut'> }) {
  const total = p.values.reduce((a, b) => a + b, 0);
  const starts = p.values.map((_, i) => (p.values.slice(0, i).reduce((a, b) => a + b, 0) / total) * C);
  return (
    <div className="dsd-donut">
      <div className="dsd-ring-box">
        <svg className="dsd-ring-svg" viewBox="0 0 100 100">
          <circle className="dsd-ring-bg" cx="50" cy="50" r="36" />
          {p.values.map((v, i) => {
            const len = Math.max(0, (v / total) * C - 2);
            return (
              <circle key={p.labels[i]} className="dsd-mark dsd-arc" cx="50" cy="50" r="36" transform="rotate(-90 50 50)" data-len={r2(len)}
                style={{ '--c': SERIES[i % SERIES.length], '--d': i, strokeDasharray: `${r2(len)} ${r2(C)}`, strokeDashoffset: r2(-starts[i]) } as Vars} />
            );
          })}
        </svg>
        <span className="dsd-ring-mid"><Num k={`${p.id}:total`} v={total} f="int" /><small>{p.total}</small></span>
      </div>
      <ul className="dsd-legend-list">
        {p.labels.map((l, i) => (
          <li key={l} className="dsd-row" style={{ '--c': SERIES[i % SERIES.length] } as Vars}>
            <i className="dsd-mark dsd-swatch" />{l}<Num k={`${p.id}:${i}`} v={p.values[i]} f="int" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function List({ p }: { p: Of<'list'> }) {
  return (
    <ul className="dsd-list" data-rail={p.rail ? '' : undefined}>
      {p.rows.map((r, i) => (
        <li key={r.title} className="dsd-row" data-tone={r.badge?.tone} data-picked={i === p.picked ? '' : undefined}>
          {p.rail && <i className="dsd-node" />}
          <span className="dsd-row-title">{r.title}</span>
          <span className="dsd-row-meta">
            {r.badge && <span className="dsd-badge" data-tone={r.badge.tone}>{r.badge.text}</span>}
            {r.meta.map((m) => <span key={m}>{m}</span>)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Sliders({ p }: { p: Of<'sliders'> }) {
  return (
    <div className="dsd-sliders">
      <div className="dsd-sl-list">
        {p.sliders.map((s, i) => {
          const at = r2((s.value - s.min) / (s.max - s.min));
          return (
            <div className="dsd-sl" key={s.label}>
              <span className="dsd-sl-label">{s.label}</span>
              <Num k={`${p.id}:s${i}`} v={s.value} f={s.fmt} />
              <Track at={at}><i className="dsd-knob" data-p={at} style={{ left: `${at * 100}%` }} /></Track>
            </div>
          );
        })}
      </div>
      <div className="dsd-results">
        {p.results.map((r, i) => (
          <div className="dsd-result" key={r.label} data-tone={r.tone}>
            <span>{r.label}</span>
            <Num k={`${p.id}:r${i}`} v={r.value} f={r.fmt} />
            {r.unit && <small>{r.unit}</small>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Squares sized by value, coloured by group; a cell too small for its words drops them (see the CSS). */
function Treemap({ p }: { p: Of<'treemap'> }) {
  const groups = [...new Set(p.groups)];
  return (
    <div className="dsd-tree">
      {treemap(p.values).map((r, i) => (
        <div key={p.labels[i]} className="dsd-mark dsd-cell" data-g={groups.indexOf(p.groups[i])}
          style={{ left: `${r2(r.x)}%`, top: `${r2(r.y)}%`, width: `${r2(r.w)}%`, height: `${r2(r.h)}%`, '--c': SERIES[groups.indexOf(p.groups[i]) % SERIES.length], '--d': i } as Vars}>
          <span>{p.labels[i]}</span>
          <Num k={`${p.id}:${i}`} v={p.values[i]} f={p.fmt} />
        </div>
      ))}
    </div>
  );
}

/** Each cell is shaded by where it sits between its row's lowest and highest value. */
function Heatmap({ p }: { p: Of<'heatmap'> }) {
  return (
    <div className="dsd-heatmap" style={{ '--cols': p.cols.length, '--rows': p.rows.length } as Vars}>
      {p.rows.map((row, i) => {
        const [lo, hi] = [Math.min(...p.values[i]), Math.max(...p.values[i])];
        return (
          <Fragment key={row}>
            <span className="dsd-hlabel">{row}</span>
            {p.values[i].map((v, j) => {
              const at = r2((v - lo) / (hi - lo || 1));
              return <i key={p.cols[j]} className="dsd-mark dsd-heat" data-last={at === 1 ? '' : undefined} style={{ '--v': at, '--d': j } as Vars}>{at === 1 && v}</i>;
            })}
          </Fragment>
        );
      })}
      <span />
      {/* A small screen keeps every other column's label, counting back from the latest. */}
      {p.cols.map((c, j) => <span key={c} className="dsd-heat-x" data-minor={(p.cols.length - 1 - j) % 2 ? '' : undefined}>{c}</span>)}
    </div>
  );
}

function Table({ p }: { p: Of<'table'> }) {
  return (
    <div className="dsd-table" style={{ '--cols': p.cols.length - 1 } as Vars}>
      {[p.cols, ...p.rows].map((r, i) => (
        // A drawn table (the header first): rows and cells never move, so the position is the key.
        // oxlint-disable-next-line react/no-array-index-key
        <div key={i} className={i ? 'dsd-row dsd-tr' : 'dsd-tr dsd-th'}>{r.map((c, j) => <CellView key={j} c={c} k={`${p.id}:${i}:${j}`} />)}</div>
      ))}
    </div>
  );
}

const Tabs = ({ p }: { p: Of<'tabs'> }) => p.tabs.map(([label, n], i) => (
  <span key={label} className="dsd-tab" data-on={i === p.on ? '' : undefined}>{label}<Num k={`${p.id}:${i}`} v={n} f="int" /></span>
));

const Callout = ({ p }: { p: Of<'callout'> }) => (
  <div className="dsd-callout" data-tone={p.tone}><i className="dsd-callout-mark">!</i><b>{p.head}</b><span>{p.text}</span></div>
);

/** Tapered steps, each from its own width to the next step's; the step that converts worst is flagged. */
function Funnel({ p }: { p: Of<'funnel'> }) {
  const { rates, weakest } = funnel(p.values);
  const w = (v: number) => (v / p.values[0]) * 50;
  return (
    <div className="dsd-funnel" style={{ '--rows': p.values.length } as Vars}>
      <svg className="dsd-fun-svg" viewBox={`0 0 100 ${p.values.length * 10}`} preserveAspectRatio="none">
        {p.values.map((v, i) => {
          const [a, b] = [w(v), w(p.values[i + 1] ?? v)];
          return <path key={p.labels[i]} className="dsd-mark dsd-fun" d={`M${r2(50 - a)} ${i * 10}H${r2(50 + a)}L${r2(50 + b)} ${i * 10 + 9.2}H${r2(50 - b)}Z`} style={{ '--d': i } as Vars} />;
        })}
      </svg>
      {p.labels.map((l, i) => (
        <Fragment key={l}>
          <span className="dsd-hlabel" style={{ gridRow: i + 1 }}>{l}</span>
          <span className="dsd-fun-n" style={{ gridRow: i + 1 }}><Num k={`${p.id}:${i}`} v={p.values[i]} f="int" /></span>
          <span className="dsd-fun-val" style={{ gridRow: i + 1 }}>
            {i > 0 && <small data-tone={i === weakest ? 'bad' : undefined}>{rates[i - 1]}%</small>}
          </span>
        </Fragment>
      ))}
    </div>
  );
}

const Drawer = ({ p }: { p: Of<'drawer'> }) => (
  <>
    {p.badge && <span className="dsd-badge dsd-drawer-badge" data-tone={p.badge.tone}>{p.badge.text}</span>}
    <ul className="dsd-kv">
      {p.rows.map(([label, c], i) => <li key={label} className="dsd-row"><span>{label}</span><CellView c={c} k={`${p.id}:${i}`} /></li>)}
    </ul>
  </>
);

/** Floating columns from each running total to the next, then the total from zero. */
function Waterfall({ p }: { p: Of<'waterfall'> }) {
  const bars = waterfall(p.values);
  const t = ticks(Math.min(...bars.map((b) => b.to)), Math.max(...bars.map((b) => Math.max(b.from, b.to))));
  const y = (v: number) => 100 - ((v - t[0]) / (t[t.length - 1] - t[0])) * 100;
  const labels = [...p.labels, p.end];
  const slot = 100 / labels.length;
  const x = (i: number) => (i + 0.5) * slot;
  const top = (i: number) => r2(y(Math.max(bars[i].from, bars[i].to)));
  return (
    <Axes t={t} f={p.fmt} x={labels} at={x} all>
      <svg className="dsd-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
        {bars.map((b, i) => (
          <rect
            key={labels[i]} className="dsd-mark dsd-col" data-last={i === bars.length - 1 ? '' : undefined}
            x={r2(x(i) - slot * 0.46)} y={top(i)} width={r2(slot * 0.92)} height={r2(Math.abs(y(b.to) - y(b.from)))}
            style={{ '--c': b.to < b.from ? 'var(--dsd-s3)' : 'var(--dsd-acc)', '--d': i } as Vars}
          />
        ))}
      </svg>
      {bars.map((b, i) => (
        <span key={labels[i]} className="dsd-wf-val" style={{ left: `${r2(x(i))}%`, top: `${top(i)}%` }}><Num k={`${p.id}:${i}`} v={b.to - b.from} f={p.fmt} /></span>
      ))}
    </Axes>
  );
}

/** The plugin's Gauge, Waffle and LiquidGauge: how far a goal has got as a half dial, a hundred squares or a filled tank. */
function Dial({ g, as }: { g: Goal; as: 'gauge' | 'waffle' | 'tank' }) {
  const scale = Math.max(g.value, g.target), at = as === 'gauge' ? g.value / scale : g.value / 100;
  if (as === 'waffle') {
    return (
      <span className="dsd-waffle">
        {/* filled from the bottom, the target's square in ink; a hundred squares that never move: the place is the key */}
        {Array.from({ length: 100 }, (_, i) => (9 - Math.floor(i / 10)) * 10 + (i % 10) + 1).map((n) => (
          <i key={n} className="dsd-mark dsd-heat" data-last={n === g.target ? '' : undefined} style={{ '--v': n <= g.value ? 1 : 0, '--d': n / 10 } as Vars} />
        ))}
      </span>
    );
  }
  if (as === 'tank') {
    const y = r2(96 - at * 92);
    return (
      <svg className="dsd-dial" viewBox="0 0 100 100">
        <circle className="dsd-dial-rest" cx="50" cy="50" r="46" />
        <path className="dsd-mark dsd-col" d={`M0 ${y}C18 ${r2(y - 7)} 32 ${r2(y + 7)} 50 ${y}S82 ${r2(y + 7)} 100 ${y}V100H0Z`} />
      </svg>
    );
  }
  // the target is a tick, unless it is the dial's own end
  const len = r2(at * HALF), a = Math.PI * (1 - g.target / scale), on = (r: number) => `${r2(50 + r * Math.cos(a))} ${r2(48 - r * Math.sin(a))}`;
  return (
    <svg className="dsd-dial" viewBox="0 0 100 50">
      <path className="dsd-dial-lane" d="M12 48A38 38 0 0 1 88 48" />
      <path className="dsd-mark dsd-arc" d="M12 48A38 38 0 0 1 88 48" data-len={len} style={{ '--c': 'var(--dsd-acc)', strokeDasharray: `${len} ${r2(C)}` } as Vars} />
      {g.target < scale && <path className="dsd-dial-tick" d={`M${on(26)}L${on(50)}`} />}
    </svg>
  );
}

function Goals({ p }: { p: Of<'goal'> }) {
  const { as } = p;
  if (as) {
    return (
      <div className="dsd-goals" data-as={as}>
        {p.goals.map((g, i) => (
          <div className="dsd-goal-dial" key={g.label}>
            <Dial g={g} as={as} />
            <Num k={`${p.id}:${i}`} v={g.value} f={g.fmt} />
            <span className="dsd-goal-label">{g.label}</span>
            {g.unit && <small>{g.unit}</small>}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="dsd-goals">
      {p.goals.map((g, i) => {
        const scale = Math.max(g.value, g.target);
        return (
          <div className="dsd-sl dsd-goal" key={g.label}>
            <span className="dsd-sl-label">{g.label}</span>
            <span><Num k={`${p.id}:${i}`} v={g.value} f={g.fmt} />{g.unit && <small>{g.unit}</small>}</span>
            <Track at={r2(g.value / scale)}><i className="dsd-goal-tick" style={{ left: `${r2((g.target / scale) * 100)}%` }} /></Track>
            {g.note && <span className="dsd-goal-note">{g.note}</span>}
          </div>
        );
      })}
    </div>
  );
}

function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="dsd-legend">
      {series.map((s, i) => <li key={s.name} style={{ '--c': colour(s, i) } as Vars}><i className="dsd-mark dsd-swatch" data-dashed={s.dashed ? '' : undefined} />{s.name}</li>)}
    </ul>
  );
}

/** What a part's legend lists: its series, or a treemap's groups. */
const legend = (p: Part): Series[] | undefined =>
  p.kind === 'line' || p.kind === 'bars' ? p.series : p.kind === 'treemap' ? [...new Set(p.groups)].map((name) => ({ name, values: [] })) : undefined;

/** What a part is drawn as: when it changes, the part is drawn in again. */
const sig = (p: Part) => (p.kind === 'line' ? `line:${p.as ?? 'line'}:${p.series.map((s) => s.name).join()}` : p.kind);

function Body({ p }: { p: Part }) {
  switch (p.kind) {
    case 'kpis': return <Tiles p={p} />;
    case 'line': return <Line p={p} />;
    case 'bars': return <Bars p={p} />;
    case 'donut': return <Donut p={p} />;
    case 'list': return <List p={p} />;
    case 'sliders': return <Sliders p={p} />;
    case 'treemap': return <Treemap p={p} />;
    case 'heatmap': return <Heatmap p={p} />;
    case 'table': return <Table p={p} />;
    case 'tabs': return <Tabs p={p} />;
    case 'callout': return <Callout p={p} />;
    case 'funnel': return <Funnel p={p} />;
    case 'drawer': return <Drawer p={p} />;
    case 'waterfall': return <Waterfall p={p} />;
    case 'goal': return <Goals p={p} />;
  }
}

/** A part's headline on a card of its own: one number that counts, its unit, and what it means. */
function Lead({ p }: { p: Part }) {
  const l = lead(p);
  if (!l) return null;
  return (
    <div className="dsd-lead">
      <Num k={`${p.id}:lead`} v={l.value} f={l.fmt} className="dsd-lead-value" />
      {l.unit && <span className="dsd-lead-unit">{l.unit}</span>}
      <em className="dsd-lead-note" data-tone={l.tone}>{l.note}</em>
    </div>
  );
}

function Card({ part, order, slot, card }: { part: Part; order: number; slot?: (p: Part) => ReactNode; card?: boolean }) {
  // on a card of its own a row of tiles keeps its first two: four would be too narrow to read
  const p = card && part.kind === 'kpis' ? { ...part, tiles: part.tiles.slice(0, 2) } : part;
  // one series is what the title already names
  const names = legend(p), series = names && names.length > 1 ? names : undefined;
  return (
    <section className={`dsd-card dsd-card--${p.kind}`} data-flip-id={p.id} data-sig={sig(p)} data-pairs={p.kind === 'kpis' && p.pairs ? '' : undefined} style={{ gridArea: p.id, '--o': order, ...(p.kind === 'kpis' && { '--n': p.tiles.length }) } as Vars}>
      {'title' in p && (
        <header className="dsd-card-head">
          <div><h4>{p.title}</h4>{'sub' in p && p.sub && <p>{p.sub}</p>}</div>
          {series && <Legend series={series} />}
          {p.kind === 'drawer' && <svg className="dsd-x" viewBox="0 0 10 10"><path d="M2 2l6 6M8 2L2 8" /></svg>}
        </header>
      )}
      {card && <Lead p={p} />}
      <Body p={p} />
      {slot?.(p)}
    </section>
  );
}

/** The dashboard's parts in its grid. `slot` adds something inside a card (the demo's Edit target). */
export function DashBody({ dash, slot, card }: { dash: Dash; slot?: (p: Part) => ReactNode; card?: boolean }) {
  const style: Vars = { '--dsd-areas': quoted(dash.areas), '--dsd-cols': dash.areas[0].split(' ').length, '--dsd-rows': dash.rows ?? 'auto' };
  if (dash.narrow) Object.assign(style, { '--dsd-narrow': quoted(dash.narrow), '--dsd-ncols': dash.narrow[0].split(' ').length });
  return <div className="dsd-grid" style={style}>{dash.parts.map((p, i) => <Card key={p.id} part={p} order={i} slot={slot} card={card} />)}</div>;
}

/** The panel's header: the title, its refresh mode, and the controls (drawn, or the demo's real buttons). */
export function Head({ title, mode, children }: { title: string; mode?: string; children: ReactNode }) {
  return (
    <header className="dsd-head">
      <div className="dsd-head-title"><h3>{title}</h3>{mode && <span>{mode}</span>}</div>
      <div className="dsd-ctrls">{children}</div>
    </header>
  );
}

export const Chevron = () => <svg className="dsd-chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>;

/** Rewrites a number from `from` to its own value, in its own format. */
function count(n: HTMLElement, from: number, duration: number) {
  const to = Number(n.dataset.v);
  const f = n.dataset.f as Fmt;
  const o = { v: from };
  const write = () => { n.textContent = fmt(o.v, f); };
  write();
  return gsap.to(o, { v: to, duration, ease: 'power2.out', onUpdate: write, onComplete: () => { n.textContent = fmt(to, f); } });
}

/** A bar's own length, 0 to 1, as React wrote it: what a tween of it ends on. */
const barOf = (t: HTMLElement) => Number(t.dataset.w);

/**
 * The build: header, cards, tiles pop, numbers count, lines and dumbbells draw, bars and columns grow, the donut
 * sweeps, rows arrive, status dots pop, treemap and heatmap cells appear, funnel steps widen.
 * About 1.4 s. `whole: false` redraws only what is inside (a chart that changed), not the card itself.
 */
export function build(el: Element, whole = true): gsap.core.Timeline {
  const all = <T extends Element = HTMLElement>(s: string) => [...(el.matches(s) ? [el as T] : []), ...el.querySelectorAll<T>(s)];
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  const add = (s: string, from: gsap.TweenVars, to: gsap.TweenVars, at: number) => {
    const t = all(s);
    if (t.length) tl.fromTo(t, from, to, at);
  };
  if (whole) {
    add('.dsd-head, .dsd-note, .dsd-filters', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 0);
    add('.dsd-card', { autoAlpha: 0, y: '0.8em' }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.07 }, 0.05);
  }
  add('.dsd-tile', { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.5, stagger: 0.06, ease: 'back.out(1.7)' }, 0.12);
  all('[data-f]').forEach((n, i) => tl.add(count(n, 0, 0.8), 0.18 + Math.min(i, 10) * 0.03));
  add('.dsd-draw', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, stagger: 0.05, ease: 'power2.inOut', clearProps: 'clipPath' }, 0.3);
  add('.dsd-bar', { '--w': 0 }, { '--w': (_: number, t: HTMLElement) => barOf(t), duration: 0.7, stagger: 0.05 }, 0.3);
  add('.dsd-gap', { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: 1, duration: 0.45, stagger: 0.05 }, 0.75);
  add('.dsd-col', { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.6, stagger: 0.04 }, 0.35);
  add('.dsd-row', { autoAlpha: 0, x: '-0.6em' }, { autoAlpha: 1, x: 0, duration: 0.45, stagger: 0.06 }, 0.3);
  add('.dsd-fill', { scaleX: 0, transformOrigin: '0% 50%' }, { scaleX: (_: number, t: HTMLElement) => Number(t.dataset.p), duration: 0.7, stagger: 0.08 }, 0.3);
  add('.dsd-knob', { x: (_: number, t: HTMLElement) => -(t.parentElement?.offsetWidth ?? 0) * Number(t.dataset.p) }, { x: 0, duration: 0.7, stagger: 0.08 }, 0.3);
  add('.dsd-state', { autoAlpha: 0, scale: 0.3 }, { autoAlpha: 1, scale: 1, duration: 0.35, stagger: 0.05, ease: 'back.out(2)' }, 0.35);
  add('.dsd-cell', { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, duration: 0.5, stagger: 0.04 }, 0.3);
  add('.dsd-heat', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.012 }, 0.3);
  add('.dsd-fun', { scaleX: 0, transformOrigin: '50% 50%' }, { scaleX: 1, duration: 0.6, stagger: 0.08 }, 0.35);
  let at = 0.35;
  for (const a of all<SVGElement>('.dsd-arc')) {
    const len = Number(a.dataset.len);
    const d = 0.9 * (len / C) + 0.02;
    tl.fromTo(a, { strokeDasharray: `0 ${r2(C)}` }, { strokeDasharray: `${len} ${r2(C)}`, duration: d, ease: 'none' }, at);
    at += d;
  }
  return tl;
}

/** Every number and bar, by key, so a change can tween from what was there. */
export const snapshot = (root: Element) => new Map([...root.querySelectorAll<HTMLElement>('[data-k]')].map((n) => [n.dataset.k ?? '', Number(n.dataset.v)]));

/** After a filter: numbers run from their old values, bars grow or shrink from their old lengths. */
export function retween(root: Element, before: Map<string, number>) {
  const tl = gsap.timeline({ defaults: { duration: 0.45, ease: 'power3.out' } });
  for (const n of root.querySelectorAll<HTMLElement>('[data-k]')) {
    const was = before.get(n.dataset.k ?? '');
    const now = Number(n.dataset.v);
    if (was === undefined || was === now) continue;
    if (n.dataset.f) tl.add(count(n, was, 0.4), 0);
    else if (now > 0 && n.classList.contains('dsd-col')) tl.fromTo(n, { scaleY: was / now, transformOrigin: '50% 100%' }, { scaleY: 1 }, 0);
    else if (now > 0) tl.fromTo(n, { '--w': barOf(n) * (was / now) }, { '--w': barOf(n) }, 0);
  }
  return tl;
}

/** True once the page is revealed and the element is on screen; false again when it leaves. */
export function useSeen(ref: RefObject<Element | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let [revealed, inView] = [false, false];
    const sync = () => setSeen(revealed && inView);
    const cancel = onReveal(() => { revealed = true; sync(); });
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.3 });
    io.observe(el);
    return () => { cancel(); io.disconnect(); };
  }, [ref]);
  return seen;
}

/** A live screen: a dashboard that fills its box and builds itself in each time it is shown. With no title, one part drawn bare. */
export function DashView({ dash, active, alt }: LiveProps & { dash: Dash }) {
  const root = useRef<HTMLDivElement>(null);
  const seen = useSeen(root);
  // A page can hold a dozen of these, hundreds of elements each, and each build is long: one below the screen stays an
  // empty frame until its turn (arrive.ts). The frame has its size from the page, never from what is in it (.dsd-live).
  const [mine, setMine] = useState(isRevealed);
  useEffect(() => (mine || !root.current ? undefined : onTurn(() => flushSync(() => setMine(true)), root.current)), [mine]);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const was = useRef(false);

  useGSAP(() => {
    const el = root.current;
    if (!el || reducedMotion()) return;
    // Each time it is shown it is set back to the start, then plays once it is actually seen.
    if (active && mine && !was.current) {
      tl.current?.progress(1).kill();
      tl.current = build(el).pause();
    }
    // seen before its turn came (a jump down the page): it is whole on screen already, and stays so
    was.current = active && (mine || seen);
    if (active && seen) tl.current?.play();
    // reverted (unmounted, or React's dev double mount): the next mount builds afresh, or numbers stay at the 0 it wrote
    return () => { was.current = false; };
  }, { scope: root, dependencies: [active, seen, mine] });

  return (
    <div className="dsd dsd-live" ref={root} role="img" aria-label={alt} data-bare={dash.title ? undefined : ''}>
      {(mine || seen) && <div className="dsd-screen" aria-hidden="true">
        {dash.title && (
          <Head title={dash.title} mode={dash.mode}>
            <span className="dsd-ctl">Edit</span>
            <span className="dsd-ctl">Colours</span>
            <span className="dsd-ctl">Latest: version 1<Chevron /></span>
          </Head>
        )}
        {dash.note && <p className="dsd-note"><i className="dsd-live-dot" />{dash.note}</p>}
        <DashBody dash={dash} card={!dash.title} />
      </div>}
    </div>
  );
}
