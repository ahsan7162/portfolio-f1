// Twelve pieces that make every drawing: the bars of a chart, the slices of a sunburst, the tiles of a grid, and the
// twelve letters of "bb Dashboards". A piece is an outline of 72 points (and up to two holes, for a letter's), so any
// piece can become any other by moving its points. Pure geometry; draw.ts puts it on screen.
import { ASCENT, GLYPHS } from './glyphs.gen';

export const PIECES = 12;
const SIDE = 18, HOLE = 28;

/** Points are x then y, in one flat list. `tone` is its colour: 0 the product's, up to 1 the ink, down to -1 the ground. */
export type Piece = { out: number[]; holes: number[][]; tone: number; soft: number };
type XY = [number, number];
export type Rect = { x: number; y: number; w: number; h: number };
/** How far piece `i` is from its place just now, -1 to 1: a drawing at rest is given `still`. */
export type Sway = (i: number) => number;
export const still: Sway = () => 0;

/** Corners are rounded by a stroke this wide in the piece's own colour, so shapes are drawn half of it smaller. */
const SOFT = 10;

/** A four-sided patch: `f` places a point of the unit square. Its top edge comes first, clockwise. */
function quad(f: (u: number, v: number) => XY, tone = 0, soft = SOFT): Piece {
  const out: number[] = [];
  for (let k = 0; k < SIDE * 4; k++) {
    const t = (k % SIDE) / SIDE;
    out.push(...[() => f(t, 0), () => f(1, t), () => f(1 - t, 1), () => f(0, 1 - t)][Math.floor(k / SIDE)]());
  }
  return { out, holes: [], tone, soft };
}

export function rect({ x, y, w, h }: Rect, tone = 0, soft = SOFT) {
  const s = Math.min(soft, w, h);
  return quad((u, v) => [x + s / 2 + u * (w - s), y + s / 2 + v * (h - s)], tone, s);
}

/** A slice of a ring, from angle `a0` to `a1` in turns (0 is up, clockwise), `gap` wide between it and the next. */
function slice(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, tone = 0, gap = 8) {
  const [lo, hi, edge] = [r0 + SOFT / 2, r1 - SOFT / 2, (gap + SOFT) / 2];
  return quad((u, v) => {
    const r = hi + (lo - hi) * v, turn = (t: number) => (t - 0.25) * Math.PI * 2;
    const from = turn(a0) + edge / r, to = turn(a1) - edge / r, a = to < from ? (from + to) / 2 : from + (to - from) * u;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  }, tone);
}

const range = <T>(f: (i: number) => T) => Array.from({ length: PIECES }, (_, i) => f(i));

/** The drawings, each in a box 1000 by 640. */
export const BOX = { w: 1000, h: 640 };
const ROSE = [0.62, 0.84, 0.55, 1, 0.72, 0.9, 0.5, 0.78, 0.96, 0.6, 0.86, 0.7];
const CANDLES = [[300, 150, 90], [230, 170, 70], [270, 110, 110], [150, 180, 60], [190, 120, 100], [70, 190, 60]];
const PODIUM = [[3, 4, -0.45], [1, 5, 0], [5, 3, -0.65]] as const;
const SHARES = [0, 0.33, 0.58, 0.81, 1], SPLIT = [0.62, 0.45, 0.55, 0.5];

export const SHAPES = {
  /** Twelve ticks along one line: how the pieces come in. */
  rule: () => range(i => rect({ x: i * 84 + 4, y: 0, w: 68, h: 5 }, 0.2, 4)),
  podium: (sway: Sway) => {
    const h = BOX.h / 5;
    return PODIUM.flatMap(([, n, tone], c) => {
      const x = [0, 340, 680][c];
      return Array.from({ length: n }, (_, k) => rect({ x, y: BOX.h - (k + 1) * h + 5 - k * 7 * Math.max(0, sway(c)), w: 320, h: h - 10 }, c === 1 && k === n - 1 ? 1 : tone + k * 0.05));
    });
  },
  candles: (sway: Sway) => CANDLES.flatMap(([y, h, wick], i) => {
    const x = i * 168 + 20, dy = sway(i) * 22, down = i % 3 === 1;
    return [rect({ x: x + 55, y: y - wick / 1.4 + dy * 0.6, w: 10, h: h + wick * 1.5 }, down ? 0.4 : -0.35, 8), rect({ x, y: y + dy, w: 120, h }, down ? 1 : 0)];
  }),
  rose: (sway: Sway) => range(i => slice(500, 320, 54, 320 * ROSE[i] * (1 + 0.07 * sway(i)), i / 12, (i + 1) / 12, i === 3 ? 1 : -0.62 * (1 - ROSE[i]) * 2)),
  /** Three bands of flowing width, each cut in four so it is made of the same twelve. */
  stream: (sway: Sway) => {
    const wide = (b: number, x: number) => 78 + 46 * Math.sin(x * 5.2 + b * 2.1 + sway(b) * 0.6) + 30 * Math.sin(x * 9.1 + b * 4 - sway(b + 3) * 0.5);
    const top = (b: number, x: number) => 320 - (wide(0, x) + wide(1, x) + wide(2, x)) / 2 + Array.from({ length: b }, (_, k) => wide(k, x) + 9).reduce((a, n) => a + n, 0) + 40 * Math.sin(x * 3.4 - 0.4);
    return range(i => {
      const b = Math.floor(i / 4), c = i % 4;
      return quad((u, v) => { const x = (c + u * 1.004) / 4; return [x * BOX.w, top(b, x) + 2 + v * (wide(b, x) - 4)]; }, [-0.5, 0, 1][b], 2);
    });
  },
  sunburst: (sway: Sway) => {
    const t = sway(0) * 0.03;
    const inner = [0, 1, 2, 3].map(i => slice(500, 320, 84, 186, SHARES[i] + t, SHARES[i + 1] + t, [0, -0.3, 1, -0.5][i]));
    const outer = [0, 1, 2, 3].flatMap(i => {
      const [a, b] = [SHARES[i], SHARES[i + 1]], cut = a + (b - a) * SPLIT[i], tone = [-0.2, 1, -0.45, -0.6][i];
      return [slice(500, 320, 196, 320, a - t, cut - t, tone), slice(500, 320, 196, 290, cut - t, b - t, tone > 0 ? 0 : tone - 0.12)];
    });
    return [...inner, ...outer];
  },
} satisfies Record<string, (sway: Sway) => Piece[]>;
export type ShapeName = Exclude<keyof typeof SHAPES, 'rule'>;

/** A drawing moved into `to`, whole and centred, keeping its proportions. */
export function fitInto(pieces: Piece[], to: Rect): Piece[] {
  const k = Math.min(to.w / BOX.w, to.h / BOX.h), x = to.x + (to.w - BOX.w * k) / 2, y = to.y + (to.h - BOX.h * k) / 2;
  return pieces.map(p => ({ ...p, soft: p.soft * k, out: p.out.map((n, i) => n * k + (i % 2 ? y : x)) }));
}

/** A letter at `x` on a baseline at `y`, `size` px to the em; null for a letter with no outline. */
export function letter(ch: string, x: number, y: number, size: number, tone: number): Piece | null {
  const g = GLYPHS[ch.toUpperCase()];
  if (!g) return null;
  const k = size / 1000;
  const [out, ...holes] = g.map(c => c.map((n, i) => n * k + (i % 2 ? y : x)));
  return { out, holes, tone, soft: 0 };
}
/** From the top of a line of text to its baseline, at `size`. */
export const ascent = (size: number) => (ASCENT * size) / 1000;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ring = (a: number[], b: number[], t: number) => {
  let d = 'M';
  for (let i = 0; i < a.length; i += 2) d += `${i ? 'L' : ''}${mix(a[i], b[i], t).toFixed(1)} ${mix(a[i + 1], b[i + 1], t).toFixed(1)}`;
  return `${d}Z`;
};
/** A hole that is not there: a point in the middle of its piece, for one to open from. */
function shut(p: Piece) {
  let [x, y] = [0, 0];
  for (let i = 0; i < p.out.length; i += 2) { x += p.out[i]; y += p.out[i + 1]; }
  const n = p.out.length / 2;
  return Array.from({ length: HOLE * 2 }, (_, i) => (i % 2 ? y : x) / n);
}

/** What to draw `t` of the way from `a` to `b`: the path, its colour and the width of the stroke that rounds it. */
export function between(a: Piece, b: Piece, t: number) {
  let d = ring(a.out, b.out, t);
  for (let i = 0; i < Math.max(a.holes.length, b.holes.length); i++) {
    const [ha, hb] = [a.holes[i], b.holes[i]];
    // a hole only one side has is drawn once it is more than a speck
    const open = ha && hb ? 1 : hb ? t : 1 - t;
    if (open > 0.2) d += ring(ha ?? shut(a), hb ?? shut(b), t);
  }
  return { d, tone: mix(a.tone, b.tone, t), soft: mix(a.soft, b.soft, t) };
}

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** `t` for piece `i`, when each starts a little after the one before; `lag` is the share of the time the last waits. */
export const inTurn = (t: number, i: number, lag = 0.35) => smooth(clamp01((t - (lag * i) / (PIECES - 1)) / (1 - lag)));
