// Me: a jointed figure. Each limb is a data-j group, rotated about the point in its data-at by day.ts, and drawn here
// about its own joint, facing right.
import { dice, Part } from '../paint';
import { Fold } from './materials';

const n1 = (v: number) => v.toFixed(1);

/** Hair combed forward from the crown: short arcs that follow the skull, in from its edge. */
function combed(count: number, seed: number, from: number, to: number, deep: number) {
  const die = dice(seed);
  return Array.from({ length: count }, () => {
    const a = from + (to - from) * die(), len = 0.14 + 0.22 * die(), front = Math.max(0, (a + 1.2) / 0.9), s = 1 - (0.02 + deep * die()) * (1 - 0.55 * front), lift = 0.05 * (die() - 0.5);
    const at = (t: number, k: number) => `${n1(5 + 24 * k * Math.cos(t))} ${n1(-44.4 + 23.4 * k * Math.sin(t))}`;
    return `M${at(a, s)} Q${at(a + len / 2, s + 0.018)} ${at(a + len, s + lift)}`;
  }).join(' ');
}

/** The beard's outline, roughly: strands start inside it. */
const JAW: [number, number][] = [[-3, -35], [2, -32], [7, -28.4], [14, -26.6], [20, -28.6], [29, -28.4], [28.6, -20], [26, -11], [19, -6], [11, -5.4], [3, -10], [-3, -21]];
const inJaw = (x: number, y: number) => JAW.reduce((on, [x1, y1], i) => {
  const [x2, y2] = JAW[(i + 11) % 12];
  return (y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !on : on;
}, false);
/** A beard's strands: down the cheek, then forward off the chin. */
function bearded(count: number, seed: number) {
  const die = dice(seed), out: string[] = [];
  while (out.length < count) {
    const x = -5 + 35 * die(), y = -36 + 32 * die();
    if (!inJaw(x, y)) continue;
    const a = Math.atan2(y + 46, x - 8) + 0.5 * (die() - 0.5), l = 2.4 + 2.6 * die();
    out.push(`M${n1(x)} ${n1(y)} q${n1(Math.cos(a) * l * 0.5 + 0.5)} ${n1(Math.sin(a) * l * 0.5)} ${n1(Math.cos(a) * l)} ${n1(Math.sin(a) * l)}`);
  }
  return out.join(' ');
}
/** Loose ends past an oval's edge, so hair and beard have no cut-out outline. */
function loose(count: number, seed: number, cx: number, cy: number, rx: number, ry: number, from: number, to: number, long: number, lean: number) {
  const die = dice(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = from + ((to - from) * (i + die())) / count, k = 1 + (long * (0.4 + 0.6 * die())) / rx;
    return `M${n1(cx + rx * 0.93 * Math.cos(a))} ${n1(cy + ry * 0.93 * Math.sin(a))} L${n1(cx + rx * k * Math.cos(a + lean))} ${n1(cy + ry * k * Math.sin(a + lean))}`;
  }).join(' ');
}
const HAIR = { dark: combed(60, 7, -3.5, -0.95, 0.32), mid: combed(130, 23, -3.45, -0.66, 0.32), bright: combed(56, 41, -2.7, -0.7, 0.2), ends: loose(110, 5, 5, -44.4, 24, 23.4, -3.4, -0.62, 1.1, 0.07) };
const BEARD = { mid: bearded(150, 11), bright: bearded(52, 29), ends: loose(110, 17, 12.4, -23, 17.4, 19.4, 0.3, 2.9, 1.5, -0.05) };
/** Where the beard thins out over the cheek. */
const CHEEK = (() => {
  const die = dice(53);
  return Array.from({ length: 44 }, (_, i) => {
    const t = i / 43, x = 1.6 + 17 * t, y = -33 + 6 * Math.sin(Math.min(1, t * 1.4) * 1.57) - (t > 0.72 ? (t - 0.72) * 6 : 0) + 0.8;
    return `M${n1(x)} ${n1(y)} l${n1(-0.7 + 0.9 * die())} ${n1(-0.8 - 1.7 * die())}`;
  }).join(' ');
})();

const THIGH = 'M-11.6 -2 C-11.8 -13.4 11.8 -13.4 11.6 -2 C12.2 18 10.8 42 9.7 60 C9 71 -9 71 -9.7 60 C-11.2 42 -12.2 18 -11.6 -2 Z';
const SHIN = 'M-9.7 -1 C-9.7 -11.8 9.7 -11.8 9.7 -1 C10 16 8.9 34 8.8 48 L9.8 56 C6 59.6 -5.6 59.8 -9.8 56.6 L-8.8 48 C-9.2 34 -10.2 16 -9.7 -1 Z';
/** Raw denim: the twill, a felled seam down the side, and creases where the leg bends. */
export const thigh = (c: string) => (
  <>
    <Part of={`${c} m-denim f-tube`} d={THIGH} />
    <Fold d="M-9 6 C-3 9 4 8 9 3 M-8 50 C-3 47 3 48 7 52" w={5} /><Fold lit d="M6.4 8 C7.4 24 6.6 40 5.4 54" w={5} />
    <path className="f-st" d="M2.6 -8 C3.4 14 2.8 40 1.6 62" style={{ strokeWidth: 0.9 }} /><path className="f-tack" d="M4 -8 C4.8 14 4.2 40 3 62" />
  </>
);
export const shin = (c: string) => (
  <>
    <Part of={`${c} m-denim f-tube`} d={SHIN} />
    <Fold d="M-8 6 C-3 2 3 3 8 8 M-8.4 40 C-3 45 4 44 8.4 39 M-8.8 49 C-3 52 4 51 8.8 47" w={4.4} />
    <path className="f-st" d="M1.4 -6 C1.8 14 1 34 0.6 54" style={{ strokeWidth: 0.9 }} /><path className="f-tack" d="M2.8 -6 C3.2 14 2.4 34 2 54 M-9.4 53.4 C-5 56.4 5 56.2 9.4 52.8" />
  </>
);
/** A plain leather sneaker on a rubber cup sole. */
const UPPER = 'M-10.4 -5 C-10.4 -9 -8.6 -10.4 -6 -10 L3 -9.4 C6.4 -9.4 8.2 -7.4 10 -5.2 C13 -2.4 18 -2.2 22.6 -0.6 C27 1 29.6 3.6 29.4 7.4 H-10.4 Z';
export const shoe = (c: string) => (
  <>
    <Part of={`${c} g-cush`} d={UPPER} />
    <path className="f-s" d="M-10.4 4.6 C2 6.6 18 6.4 29.2 5 L29.4 7.4 H-10.4 Z" />
    <Fold d="M9 -3.4 C10 0 9.4 4 7 7 M17.4 -1.6 C19.6 1 20 4 18.6 7" w={2.6} />
    <path className="f-st" d="M-6.6 -9.6 C-5.4 -4 -6 2 -7.4 7 M12.8 -2.6 C10.4 0.4 9.4 3.4 9.4 7" style={{ strokeWidth: 0.7 }} />
    <path className="f-lace" d="M4.4 -7.4 L8 -4.2 M6.8 -7.8 L10.6 -4 M9.2 -6.6 L12.8 -2.8" />
    <Part of="cl2 g-round" d="M-11 6.2 H29.8 C30.4 8.6 29.8 11 27 11 H-8.6 C-10.8 11 -11.4 8.8 -11 6.2 Z" /><path className="f-st" d="M-10.8 8.2 H29.8" style={{ strokeWidth: 0.6 }} />
  </>
);
const UPPER_ARM = 'M-8.7 -2 C-8.9 -10.4 8.9 -10.4 8.7 -2 C9.4 14 8.4 32 7.6 45 C7 53.6 -7 53.6 -7.6 45 C-8.8 32 -9.4 14 -8.7 -2 Z';
const FOREARM = 'M-7.6 -1 C-7.8 -9.4 7.8 -9.4 7.6 -1 C8.2 10 7.6 22 7 32 C6.4 35.4 -6.4 35.4 -7 32 C-7.8 22 -8.2 10 -7.6 -1 Z';
export const upperArm = (c: string) => (
  <>
    <Part of={`${c} m-fleece f-tube`} d={UPPER_ARM} />
    <Fold d="M-7.8 34 C-2 38 3 37 7.8 32 M-7.4 43 C-2 45 3 44 7.4 40 M-8.4 6 C-5 9 -2 9 1 6" w={4.6} /><Fold lit d="M5.2 4 C6.4 14 6 22 5 30" w={4} />
  </>
);
export const foreArm = (c: string) => (
  <>
    <Part of={`${c} m-fleece f-tube`} d={FOREARM} />
    <Fold d="M-7.6 5 C-3 1 3 2 7.6 7 M-7.8 14 C-3 11 1 11 4 13 M-7 27 C-2 31 3 30 7 26" w={4.4} />
    {/* a ribbed cuff */}
    <Part of={`${c} f-tube`} d="M-6.2 31.6 C-3 33 3 33 6.2 31.6 L5.7 40.4 C2 41.6 -2 41.6 -5.7 40.4 Z" /><path className="f-st" d="M-4.4 33 V40.4 M-2.6 33.2 V40.8 M-0.8 33.4 V41 M1 33.4 V41 M2.8 33.2 V40.8 M4.6 32.8 V40.4 M-6.4 31.8 C-3 33.4 3 33.4 6.4 31.8" style={{ strokeWidth: 0.7 }} />
  </>
);
export const hand = (c: string) => (
  <>
    <Part of={`${c} g-cush`} d="M-5.4 -4.6 C-2 -7.4 4 -7.6 8 -6 C11.6 -4.8 13 -2.6 12.6 0 C12.8 2.6 11.4 5 8.4 5.8 C4 7 -1.6 6.8 -5 4.8 C-7.2 3 -7.4 -2.6 -5.4 -4.6 Z" />
    <path className="f-st" d="M6.6 -3.2 C9 -3.6 11.2 -3.2 12.5 -2.2 M6.2 -0.2 C8.6 -0.6 11 -0.4 12.6 0.4 M6 2.7 C8 2.4 10.2 2.6 11.8 3.2" style={{ strokeWidth: 0.8 }} />
    <Part of={`${c} g-round`} d="M0.4 -5.4 C2 -9.6 6.4 -12 9.4 -10.4 C11 -9.2 10 -7.2 7.8 -6.6 C5.8 -6 4.6 -4.6 3.4 -3.4 Z" /><path className="f-w" d="M8 -10 C9.4 -9.8 9.9 -9.2 9.6 -8.4" />
  </>
);
const BODY = 'M-19.4 7 C-22.6 -16 -25 -46 -22.6 -72 C-21 -92 -15 -108 -2 -111 C10 -113.6 21.6 -109 24.6 -97 C27.4 -84 26 -60 25 -40 C24.4 -22 23.4 -6 22.6 7 Z';
/** A heavy cotton hoodie: hood, drawcords, a pocket, ribbed at the hem. */
export const torso = () => (
  <>
    <Part of="cl m-fleece f-tube" d={BODY} />
    <Fold d="M-17 -84 C-15 -64 -18 -44 -20 -26 M23 -58 C16 -50 8 -48 0 -50 M-18 -12 C-8 -7 6 -8 20 -14 M-14 -34 C-10 -24 -11 -14 -15 -6" w={8} />
    <Fold lit d="M18 -100 C22 -84 21 -66 19 -50 M-6 -28 C0 -22 8 -20 16 -22" w={7} />
    <path className="f-st" d="M1.6 -41 C10 -38.6 18 -39 24.8 -41 M1.6 -41 C0 -30 2.4 -18 6.4 -9" style={{ strokeWidth: 1 }} /><path className="f-tack" d="M2.8 -39.4 C1.6 -29 3.8 -18.4 7.6 -10" />
    <Part of="cl f-tube" d="M-20.4 -3.4 C-8 -1 10 -1 23 -3.4 L22.4 8 H-19.2 Z" />
    <path className="f-st" d={`M-20.4 -3.4 C-8 -1 10 -1 23 -3.4 ${Array.from({ length: 19 }, (_, i) => `M${n1(-18 + i * 2.2)} -1.6 V7.6`).join(' ')}`} style={{ strokeWidth: 0.7 }} />
    {/* the hood, lying on my back */}
    <Part of="cl2 m-fleece g-cush" d="M-16 -84 C-28 -86 -34 -98 -28 -109 C-22 -119 -8 -119 0 -111 C4 -107 5 -102 3 -97 C-3 -101 -10 -99 -12 -92 Z" />
    <path className="f-s" d="M-15 -92 C-23 -96 -24 -105 -18 -109.6 C-11 -114 -3 -110.6 0.6 -104.6 C-6 -105 -12 -100 -15 -92 Z" />
    <Fold d="M-27 -100 C-25 -92 -20 -88 -14 -86.6 M-22 -112 C-14 -116 -6 -114 -1 -108.6" w={4} />
    {['M12.4 -101 C13.8 -94 13 -87 14 -80', 'M17.4 -101.4 C19 -95 18.4 -90 19.2 -85'].map(d => <g key={d}><path className="f-fold" d={d} transform="translate(-0.9 0.5)" /><path className="f-cord" d={d} /></g>)}<path className="f-tip" d="M14 -80 L14.3 -77 M19.2 -85 L19.5 -82" />
  </>
);

const FACE = 'M-6.6 3 C-6 -6 -8.6 -13 -13.4 -20 C-20.6 -30 -20.6 -50 -8 -59 C4 -66.4 22 -63.4 26.6 -53.6 C27.8 -51 27.9 -48.6 27.4 -46.6 C28.6 -43.4 31.2 -39 33 -35.8 C34 -33.6 33 -31.8 30.4 -31.4 L28.6 -31 C28.9 -29 29.6 -27.6 29.2 -26 C29.6 -24.4 29 -23 28.2 -22.2 C28.8 -17 27 -12 21 -9.6 C16 -7.6 11.4 -8.4 8.6 -10 L9.4 3 Z';
const TOP = 'M-17.6 -33 C-22.6 -50 -13.4 -67.4 6 -67.8 C20.4 -68 29.8 -63 29.2 -56.8 C28 -55 26.2 -54.9 24.4 -55.8 C20 -57.4 14.8 -57 10.6 -54.6 C6.8 -52.4 3.4 -49.6 1.6 -46.2 C0.6 -43.6 0 -41 -1.4 -39.6 C-4 -37.8 -6 -34.6 -7.4 -30.6 C-11 -28.6 -15.6 -29.4 -17.6 -33 Z';
export const head = () => (
  <g transform="translate(0.6 0) scale(0.9)">
    <Part of="sk f-tube" d={FACE} />
    <path className="f-s" d="M-6 -17 C0 -10 6 -7.6 9 -7 L9.4 1 C4 -1 -3 -6 -6.4 -10 Z" />
    {/* the socket, the cheekbone, the wing of the nose */}
    <ellipse cx="22.6" cy="-43" rx="8" ry="6" fill="url(#g-soft)" opacity="0.55" /><ellipse cx="13" cy="-31" rx="11" ry="6.4" fill="url(#g-soft)" opacity="0.6" />
    <path className="f-st" d="M28.4 -35.4 C27 -34.6 26.8 -32.8 28.2 -31.6" style={{ strokeWidth: 0.9 }} />
    {/* short at the sides: the hair thins out into the skin */}
    <path fill="url(#rm-nape)" d="M-17.6 -33 C-16.4 -27 -13.6 -20.6 -9.6 -16 C-7 -20 -6 -26 -7.4 -30.6 L-2 -40 L-12 -44 Z" />
    {/* the beard */}
    <path className="hr" d="M-2.4 -36 C0.6 -34.4 3.4 -31.6 7 -28.8 C10.6 -26.4 15.4 -27.2 19 -29.4 C22.6 -31.4 27 -31.4 29.4 -29.8 C30.2 -28.6 30 -27.4 29.4 -26.4 C27 -27 24.4 -26.6 22.6 -25.2 C24.8 -24 27.4 -24 29.4 -24.8 C30.6 -14.6 23.6 -4.2 13.4 -3.8 C4 -3.6 -3.2 -11 -4.6 -22 C-5 -28 -4.4 -33 -2.4 -36 Z" />
    <path className="h-ends" d={BEARD.ends} /><path className="h-ends" d={CHEEK} style={{ strokeWidth: 0.36, opacity: 0.8 }} />
    <path className="sk2" d="M23.2 -25.4 C25.4 -26.4 27.6 -26.6 29.3 -26 C29.2 -25.2 29 -24.6 28.4 -24.2 C26.6 -23.8 24.6 -24.2 23.2 -25.4 Z" /><path className="f-st" d="M23.2 -25.3 C25.4 -25 27.4 -25.2 29.2 -25.6" style={{ strokeWidth: 0.6 }} />
    <path className="h-mid" d={BEARD.mid} /><path className="h-bright" d={BEARD.bright} />
    {/* the hair */}
    <path className="hr" d={TOP} /><path className="h-ends" d={HAIR.ends} />
    <path className="h-dark" d={HAIR.dark} /><path className="h-mid" d={HAIR.mid} /><path className="h-bright" d={HAIR.bright} />
    <path className="hr" d="M14.6 -49.2 C17.4 -51.6 22.6 -52.2 26.8 -50.4 C27 -49.9 26.8 -49.6 26.4 -49.6 C22.6 -50.6 18.6 -50 15.4 -48.2 C14.4 -48 14 -48.6 14.6 -49.2 Z" />
    <g data-r="eye"><path className="eye-w" d="M18.2 -41.2 C20 -43.8 23.4 -44 25.6 -41.4 C23.6 -39.6 20.4 -39.4 18.2 -41.2 Z" /><circle className="hr" cx="22.9" cy="-41.7" r="1.75" /><circle className="led" cx="23.5" cy="-42.4" r="0.5" /></g>
    <path className="f-st" d="M17.8 -41.4 C19.8 -44 23.6 -44.4 25.9 -41.8" style={{ stroke: 'var(--hr)', strokeWidth: 0.7 }} />
    {/* the ear */}
    <Part of="sk2 g-cush" d="M-6.6 -42.6 C-3.4 -45.4 1.2 -43.2 0.8 -38.4 C0.6 -35.2 -1.6 -33.8 -2 -31.6 C-2.6 -29.2 -5.6 -29.4 -6.4 -31.6 C-7.6 -35.2 -8.4 -40.2 -6.6 -42.6 Z" />
    <path className="f-st" d="M-5 -41 C-2.4 -42.6 -0.4 -40.4 -1 -37.8 C-1.6 -35.8 -3.4 -36.2 -3.6 -34.2" style={{ strokeWidth: 0.9 }} />
    {/* acetate frames */}
    <rect x="14" y="-46.4" width="14.4" height="10.6" rx="3.6" fill="url(#g-sheen)" opacity="0.7" />
    <rect className="spec" x="14" y="-46.4" width="14.4" height="10.6" rx="3.6" /><path className="spec" d="M14 -42.6 L-3.4 -41 M28.4 -42.6 L30 -42.4" />
    <path className="f-w" d="M16.4 -46.9 H26 M12.4 -43 L2 -41.8" style={{ strokeWidth: 0.7 }} />
    <path className="f-rim" d="M27.6 -57 C29.8 -54 30.6 -52 30 -50 M27.9 -46 C29.4 -42.6 31.6 -39 33 -36 C33.6 -34.4 33 -32.8 31.6 -31.8" />
    <g data-r="headset" opacity="0">
      <path className="band" d="M-14 -52 C-8 -73 18 -73 22 -58" /><path className="f-w" d="M-11.4 -56 C-4 -71 14 -72 20 -61" />
      <Part of="o m-leather g-ball" cx={-0.6} cy={-37} rx={7.6} ry={9.6} /><ellipse className="f-st" cx="-0.6" cy="-37" rx="4.6" ry="6.4" />
      <path className="band" d="M2 -30 C8 -20 16 -17 24 -19" style={{ strokeWidth: 1.6 }} /><circle className="hr" cx="24.6" cy="-19" r="2" />
    </g>
  </g>
);
