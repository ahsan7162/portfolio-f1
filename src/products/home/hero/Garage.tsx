// Where the car stands: a pit garage at night. A concrete wall with the claim painted on it, five strip lights, a
// sealed floor and tyres stacked by the wall. Drawn in the car's own units, far past its edges, so it fills any screen.
// Each light and what it lights is a data-lamp group: HeroCar.tsx brings them on, and puts them out at the launch.
import type { ReactNode } from 'react';
import { bare, Part, stops } from '../paint';
import concrete from './materials/concrete.avif';
import ground from './materials/ground.avif';

/** The lights: where each starts, and how long it is. The car's paint mirrors the same five (scripts/hero-materials.ts). */
export const LAMPS = [0, 1, 2, 3, 4].map(i => ({ x: 196 + i * 247, long: 220 }));
/** The wall's foot, and the height of the eye, where every line running away from us meets. */
const FOOT = 352, EYE = 150;

/** A tyre lying in a stack: its foot at y, seen edge on. */
const tyre = (x: number, y: number, w = 214, h = 66) => (
  <g key={y}>
    <Part of="k-rubber h-roll h-round" x={x} y={y - h} width={w} height={h - 2} rx={24} />
    <path className="k-groove" d={`M${x + 4} ${y - h * 0.7} H${x + w - 4} M${x + 2} ${y - h * 0.52} H${x + w - 2} M${x + 4} ${y - h * 0.34} H${x + w - 4}`} />
    <path className="k-lit" d={`M${x + 26} ${y - h + 1} H${x + w - 26}`} />
  </g>
);

/** The start line, painted across the floor ahead of the car. */
const CHECKER = (() => {
  const at = (X: number, Z: number) => { const y = EYE + (900 * 270) / Z; return `${(800 + ((X - 800) * (y - EYE)) / 270).toFixed(1)} ${y.toFixed(1)}`; };
  return Array.from({ length: 27 }, (_, n) => [n % 3, Math.floor(n / 3)] as const).filter(([i, j]) => (i + j) % 2 === 0)
    .map(([i, j]) => { const x = 1541 + i * 19, z = 690 + j * 46; return `M${at(x, z)} L${at(x + 19, z)} L${at(x + 19, z + 46)} L${at(x, z + 46)} Z`; }).join(' ');
})();

/** The wall and everything on it. `children` is what is painted there. */
export function Wall({ children }: { children: ReactNode }) {
  return (
    <div className="hc-wall">
      <svg viewBox="-1200 -1200 4000 1552" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id="h-pool"><stop offset="0" className="g-light" stopOpacity="0.5" /><stop offset="0.3" className="g-light" stopOpacity="0.25" /><stop offset="0.65" className="g-light" stopOpacity="0.07" /><stop offset="1" className="g-light" stopOpacity="0" /></radialGradient>
          <linearGradient id="h-round" x1="0" y1="0" x2="0" y2="1">{stops([[0, 0.3], [0.2, 0.05], [0.5, -0.1], [1, -0.7]])}</linearGradient>
          <linearGradient id="h-roll" x1="0" y1="0" x2="1" y2="0">{stops([[0, -0.75], [0.12, -0.3], [0.36, 0.1], [0.6, 0], [0.88, -0.4], [1, -0.8]])}</linearGradient>
          <linearGradient id="h-foot" x1="0" y1="0" x2="0" y2="1">{stops([[0, 0], [1, -0.8]])}</linearGradient>
          <pattern id="h-concrete" patternUnits="userSpaceOnUse" y="-128" width="960" height="640"><image onError={bare} href={concrete} width="960" height="640" preserveAspectRatio="none" /></pattern>
        </defs>
        <rect className="k-wall" x="-1200" y="-1200" width="4000" height="1552" />
        {LAMPS.map(({ x, long }, i) => <ellipse key={x} data-lamp={i} cx={x + long / 2} cy="-70" rx="380" ry="420" fill="url(#h-pool)" />)}
        <ellipse className="hc-torch" opacity="0" cx="0" cy="0" rx="330" ry="300" fill="url(#h-pool)" />
        <rect x="-1200" y="-1200" width="4000" height="1552" fill="url(#h-concrete)" />
        {/* the joints between the pours, and the holes the ties left */}
        <path className="k-joint" d="M-640 -1200V352M-160 -1200V352M320 -1200V352M800 -1200V352M1280 -1200V352M1760 -1200V352M2240 -1200V352M-1200 -128H2800M-1200 192H2800M-1200 -448H2800M-1200 -768H2800" />
        <path className="k-lit" d="M-638 -1200V352M-158 -1200V352M322 -1200V352M802 -1200V352M1282 -1200V352M1762 -1200V352M2242 -1200V352M-1200 -126H2800M-1200 194H2800" />
        {[-400, 80, 560, 1040, 1520, 2000].flatMap(x => [-368, -208, -48, 112].flatMap(y => [-150, 150].map(o => <g key={`${x}${y}${o}`}><circle className="k-hole" cx={x + o} cy={y} r="5" /><path className="k-lit" d={`M${x + o - 4} ${y + 3.6} A5 5 0 0 0 ${x + o + 4} ${y + 3.6}`} /></g>)))}
        <rect x="-1200" y="232" width="4000" height="120" fill="url(#h-foot)" />
      </svg>
      {children}
      <svg viewBox="-1200 -1200 4000 1552" aria-hidden="true" focusable="false">
        {[0, 1, 2, 3].map(n => tyre(-318, FOOT - n * 66))}{[0, 1].map(n => tyre(-560, FOOT - n * 66))}
        {[0, 1, 2].map(n => tyre(1716, FOOT - n * 66))}{[0, 1, 2, 3].map(n => tyre(1948, FOOT - n * 66))}
        <path data-lamp="0" className="k-lit k-lit--hot" d="M-286 89 H-136" /><path data-lamp="4" className="k-lit k-lit--hot" d="M1748 155 H1898" />
      </svg>
    </div>
  );
}

/** The five lights, hung on their cables: a black housing, the tube under it, and the glow it makes in the air. */
export function Rig() {
  return (
    <svg className="hc-rig" viewBox="-1200 -460 4000 1400" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="h-air"><stop offset="0" className="g-light" stopOpacity="0.42" /><stop offset="0.35" className="g-light" stopOpacity="0.13" /><stop offset="1" className="g-light" stopOpacity="0" /></radialGradient>
        <linearGradient id="h-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="g-light" stopOpacity="0.1" /><stop offset="1" className="g-light" stopOpacity="0" /></linearGradient>
      </defs>
      {LAMPS.map(({ x, long }, i) => (
        <g key={x}>
          <path className="k-cable" d={`M${x + 26} -460 V-146 M${x + long - 26} -460 V-146`} />
          <g data-lamp={i}>
            <ellipse cx={x + long / 2} cy="-132" rx="210" ry="74" fill="url(#h-air)" />
            <path d={`M${x + 4} -130 H${x + long - 4} L${x + long + 78} 250 H${x - 78} Z`} fill="url(#h-beam)" />
          </g>
          <Part of="k-housing h-round" x={x} y={-146} width={long} height={13} rx={2} />
          <rect className="k-tube" x={x + 3} y="-134" width={long - 6} height="5" rx="2.5" /><rect data-lamp={i} className="hc-lamp" x={x + 3} y="-134" width={long - 6} height="5" rx="2.5" />
        </g>
      ))}
    </svg>
  );
}

/** The floor, from the wall's foot to where the page goes black. */
export function Ground() {
  return (
    <svg className="hc-ground" viewBox="-1200 -460 4000 1400" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="h-far" gradientUnits="userSpaceOnUse" x1="0" y1={FOOT} x2="0" y2="720">{stops([[0, -0.82], [0.1, -0.3], [0.22, 0], [0.42, -0.24], [1, -1]])}</linearGradient>
      </defs>
      <rect className="k-ground" x="-1200" y={FOOT} width="4000" height="460" />
      {LAMPS.map(({ x, long }, i) => <ellipse key={x} data-lamp={i} cx={x + long / 2} cy="436" rx="430" ry="112" fill="url(#h-pool)" />)}
      <path className="k-line hc-start" d={CHECKER} />
      <image onError={bare} href={ground} x="-1200" y={FOOT} width="4000" height="460" preserveAspectRatio="none" />
      <rect x="-1200" y={FOOT} width="4000" height="460" fill="url(#h-far)" />
      <path className="k-seam" d={`M-1200 ${FOOT} H2800`} />
    </svg>
  );
}
