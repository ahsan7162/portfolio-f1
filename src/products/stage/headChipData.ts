// What the statement heads' live chips show (stage/headChips.tsx), worked out from each product's own data and rules,
// apart from the drawings so tests can check it.
import { CHANNELS, sales } from './dash';
import { rank } from './oui/plugin/planning';
import { fmtDuration, FIVE_HOURS, readWindow } from './usageRules';

/** Harbor Coffee's revenue by week, the line the reply's chart draws, in a 40 by 12 box. */
export const SPARK = (() => {
  const v = sales('all').revenue, lo = Math.min(...v), hi = Math.max(...v);
  return v.map((x, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * 40).toFixed(1)} ${(11 - ((x - lo) / (hi - lo)) * 10).toFixed(1)}`).join(' ');
})();
/** Its top five products' revenue under each channel filter, each bar a share of the tallest under that filter. */
export const BARS = CHANNELS.map(ch => { const p = sales(ch).products.slice(0, 5); const top = Math.max(...p); return p.map(x => x / top); });

/**
 * The session window at each beat, read by the plugin's own rule: how much is left, when it resets, and its state
 * (the tile's wash). It spends a session down to the limit, and the reset gives it back.
 */
export const SESSION = ([[0, 300], [36, 120], [59, 90], [82, 50], [100, 20], [0, 300]] as const).map(([used, leftMin]) => {
  const now = Date.UTC(2026, 10, 12, 12);
  const r = readWindow({ kind: 'five-hour', label: 'Session', usedPercent: used, resetsAt: new Date(now + leftMin * 60_000).toISOString(), windowMs: FIVE_HOURS }, now);
  return { left: `${Math.round(r.leftPct)}%`, resets: fmtDuration(r.leftMs ?? 0), state: r.state, frac: r.leftPct / 100 };
});

/**
 * The job-queue decision OpenUI's demo reply asks (oui/programs.ts DECISION, kept in step by products.test.ts): its
 * options' scores on Throughput, Ops cost, Delivery and Local dev. Ops cost tuned down from 5 to 0 moves the plugin's
 * own ranking from Postgres to Redis.
 */
export const QUEUE = { options: [{ name: 'Postgres queue', scores: [4, 5, 4, 4] }, { name: 'Redis queue', scores: [5, 2, 4, 4] }, { name: 'Managed queue', scores: [4, 3, 5, 2] }], weights: [3, 5, 4, 2] };
export const leaderAt = (ops: number) => QUEUE.options[rank(QUEUE.options, [QUEUE.weights[0], ops, QUEUE.weights[2], QUEUE.weights[3]])[0]].name;
export const LEADERS = [...new Set([5, 0].map(leaderAt))];
