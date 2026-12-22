// What the room is made of. A shape is painted flat from the palette (room.css), then a material goes over it (black at
// a varying alpha, baked by scripts/room-materials.ts) and then its form: how the light rolls over it. All three are
// fills, so the day and night palette still sets every colour and nothing here is a filter.
import type { CSSProperties, SVGAttributes } from 'react';
import brick from './materials/brick.avif';
import denim from './materials/denim.avif';
import fleece from './materials/fleece.avif';
import fur from './materials/fur.avif';
import knit from './materials/knit.avif';
import leather from './materials/leather.avif';
import linen from './materials/linen.avif';
import metal from './materials/metal.avif';
import oak from './materials/oak.avif';
import plaster from './materials/plaster.avif';

/** id, image, the size it repeats over in the drawing's units, and a turn for what runs the other way. */
const TILES: [string, string, number, number, number?][] = [
  ['oak', oak, 384, 96], ['oakv', oak, 384, 96, 90], ['linen', linen, 60, 60], ['fleece', fleece, 58, 58], ['denim', denim, 50, 50],
  ['knit', knit, 84, 84], ['leather', leather, 54, 54], ['metal', metal, 80, 80], ['metalv', metal, 80, 80, 90], ['fur', fur, 40, 40],
  ['furx', fur, 40, 40, 78], ['plaster', plaster, 460, 460], ['brick', brick, 1398, 730],
];

/** How light falls across a shape: [where, how much], below zero for shade and above for shine. */
type Fall = [number, number][];
const DOWN: Record<string, Fall> = {
  round: [[0, 0.26], [0.16, 0.06], [0.45, -0.04], [0.8, -0.34], [1, -0.6]],
  front: [[0, -0.2], [0.07, 0.06], [0.5, -0.06], [1, -0.42]],
  under: [[0, -0.62], [0.4, -0.24], [1, 0]],
};
const ACROSS: Record<string, Fall> = {
  cyl: [[0, -0.62], [0.16, -0.22], [0.3, 0.5], [0.4, 0.12], [0.68, -0.34], [0.9, -0.58], [1, -0.2]],
  dome: [[0, -0.6], [0.14, -0.3], [0.27, 0.62], [0.34, 0.18], [0.58, -0.16], [0.86, -0.52], [0.95, -0.12], [1, -0.4]],
  pot: [[0, -0.45], [0.18, -0.12], [0.34, 0.3], [0.5, 0.02], [0.82, -0.36], [1, -0.5]],
  drape: [[0, -0.4], [0.05, 0.16], [0.13, -0.08], [0.19, -0.52], [0.26, 0.2], [0.37, -0.04], [0.43, -0.48], [0.51, 0.14], [0.6, -0.14], [0.65, -0.58], [0.73, 0.18], [0.85, -0.1], [0.91, -0.46], [0.97, 0.1], [1, -0.34]],
  tumbler: [[0, 0.7], [0.07, 0.12], [0.18, 0.34], [0.27, 0.05], [0.8, 0.02], [0.92, 0.4], [1, 0.62]],
};
const stops = (fall: Fall) => fall.map(([at, v]) => (v <= 0
  ? <stop key={at} offset={at} stopColor="#000" stopOpacity={-v} />
  : <stop key={at} offset={at} className="hi" style={{ '--k': v } as CSSProperties} />));

/** The definitions every layer paints with: they go in one of the drawings, and all of them can use them. */
export function Materials() {
  return (
    <>
      {TILES.map(([id, src, w, h, turn]) => (
        <pattern key={id} id={`m-${id}`} patternUnits="userSpaceOnUse" width={w} height={h} patternTransform={turn ? `rotate(${turn})` : undefined}>
          <image href={src} width={w} height={h} preserveAspectRatio="none" />
        </pattern>
      ))}
      {Object.entries(DOWN).map(([id, fall]) => <linearGradient key={id} id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">{stops(fall)}</linearGradient>)}
      {Object.entries(ACROSS).map(([id, fall]) => <linearGradient key={id} id={`g-${id}`} x1="0" y1="0" x2="1" y2="0">{stops(fall)}</linearGradient>)}
      <radialGradient id="g-cush" cx="0.42" cy="0.2" r="0.86">{stops([[0, 0.3], [0.3, 0.06], [0.62, -0.12], [1, -0.6]])}</radialGradient>
      <radialGradient id="g-ball" cx="0.36" cy="0.3" r="0.75">{stops([[0, 0.8], [0.22, 0.24], [0.55, -0.14], [1, -0.62]])}</radialGradient>
      <linearGradient id="g-iris" x1="0" y1="0" x2="0" y2="1">{stops([[0, -0.6], [0.5, -0.12], [1, 0.3]])}</linearGradient>
      <radialGradient id="g-soft">{stops([[0, -0.5], [0.5, -0.2], [1, 0]])}</radialGradient>
      <radialGradient id="g-ridge">{stops([[0, 0.34], [0.5, 0.12], [1, 0.001]])}</radialGradient>
      <linearGradient id="g-wisp" x1="0" y1="0" x2="0" y2="1">{stops([[0, 0.001], [0.35, 0.1], [0.75, 0.08], [1, 0.001]])}</linearGradient>
      <linearGradient id="g-sheen" x1="0" y1="0" x2="1" y2="0.8">{stops([[0, 0.5], [0.3, 0.2], [0.44, 0.1], [0.46, 0.02], [1, 0]])}</linearGradient>
      <pattern id="g-slat" patternUnits="userSpaceOnUse" x="904" width="10.4" height="10.4">
        <rect width="10.4" height="10.4" fill="url(#g-batten)" /><rect x="7.4" width="3" height="10.4" fill="#000" opacity="0.82" />
      </pattern>
      <linearGradient id="g-batten" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="7.4" y2="0">{stops([[0, -0.5], [0.14, 0.34], [0.32, 0.1], [0.7, -0.14], [1, -0.55]])}</linearGradient>
    </>
  );
}

type Shape = SVGAttributes<SVGElement> & { d?: string };
/** One shape, painted in layers: `of` names a paint (a class), then a material (m-) and a form (g-) laid over it. */
export function Part({ of, ...shape }: Shape & { of: string }) {
  const Tag = (shape.d ? 'path' : shape.r ? 'circle' : shape.cx ? 'ellipse' : 'rect') as 'path';
  return <>{of.split(' ').map(on => <Tag key={on} {...(/^[mg]-/.test(on) ? { fill: `url(#${on})` } : { className: on })} {...shape} />)}</>;
}

/**
 * Creases in cloth, from a path of single curves: a fine line that tapers at both ends, and a soft shade to one side of
 * it (`w` wide; below zero for the other side). `lit` is a ridge: only the soft part, and light.
 */
export function Fold({ d, w = 6, lit }: { d: string; w?: number; lit?: boolean }) {
  const curves = [...d.matchAll(/M([^MC]+)C([^M]+)/g)].map(([, from, rest]) => `${from} ${rest}`.trim().split(/[\s,]+|(?=-)/).filter(Boolean).map(Number));
  return <>{curves.map(([ax, ay, bx, by, cx, cy, x, y]) => {
    const long = Math.hypot(x - ax, y - ay), nx = (ay - y) / long, ny = (x - ax) / long, n = (v: number) => v.toFixed(1);
    // the middle of the curve, a little to its shaded side
    const mx = (ax + x + 3 * (bx + cx)) / 8 + nx * w * 0.42, my = (ay + y + 3 * (by + cy)) / 8 + ny * w * 0.42;
    return (
      <g key={`${ax} ${ay}`}>
        <ellipse rx={n(long * 0.52)} ry={n(Math.abs(w) * 0.95)} transform={`translate(${n(mx)} ${n(my)}) rotate(${n((Math.atan2(y - ay, x - ax) * 180) / Math.PI)})`} fill={lit ? 'url(#g-ridge)' : 'url(#g-soft)'} opacity={lit ? 1 : 0.62} />
        {!lit && <path className="f-crease" d={`M${ax} ${ay} C${bx} ${by} ${cx} ${cy} ${x} ${y} C${n(cx + nx)} ${n(cy + ny)} ${n(bx + nx)} ${n(by + ny)} ${ax} ${ay} Z`} />}
      </g>
    );
  })}</>;
}

/** Steam: a curl that thins out at both ends and has no edge. */
export const Wisp = ({ d }: { d: string }) => <>{[9, 7.2, 5.4, 3.8, 2.2, 1].map(w => <path key={w} className="wisp" d={d} stroke="url(#g-wisp)" strokeWidth={w} />)}</>;

/** The same random numbers every time, so hair and rice are drawn alike on every visit. */
export function dice(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
