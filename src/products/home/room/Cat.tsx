// The cat: a grey tabby in four poses (sitting, walking, lying, curled up). day.ts shows one at a time and moves its
// tail, eyes and breath.
import { dice, Part } from '../paint';
import { Fold } from './materials';

/** Fur past an oval's edge, lying back the way it grows. */
function fluff(count: number, seed: number, cx: number, cy: number, rx: number, ry: number, from: number, to: number, long = 1.1, lean = -0.1) {
  const die = dice(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = from + ((to - from) * (i + die())) / count, k = 1 + (long * (0.4 + 0.6 * die())) / Math.max(rx, ry);
    return `M${(cx + rx * 0.94 * Math.cos(a)).toFixed(1)} ${(cy + ry * 0.94 * Math.sin(a)).toFixed(1)} L${(cx + rx * k * Math.cos(a + lean)).toFixed(1)} ${(cy + ry * k * Math.sin(a + lean)).toFixed(1)}`;
  }).join(' ');
}
const FUR = {
  sitHead: fluff(80, 3, 8, -44, 12.6, 11.6, 0.2, 5.9), sitBack: fluff(70, 9, -3, -18, 19, 19, 2.6, 4.6, 1.2),
  walkHead: fluff(64, 5, 27, -31, 11, 10.2, 0.6, 5.6), walkBack: fluff(90, 13, -1, -22, 25.4, 10.6, 3.2, 6.1, 1),
  loafHead: fluff(84, 15, 31, -21, 13.6, 12.6, 0.2, 5.9), loafBack: fluff(110, 19, 0, 0, 40, 26.4, 3.3, 5.4, 1.2),
  curlHead: fluff(60, 21, 18, -14, 11, 10, 3.4, 6.1), curlBack: fluff(100, 25, -2, -12, 26, 14, 2.8, 5.4, 1.2),
};

/** Eyes: almonds that rise to the outside, the iris shaded under the lid. day.ts moves the slits. */
const eyes = (at: number[], y: number, size: number) => at.map((x, i) => (
  <g key={x} transform={`translate(${x} ${y}) scale(${i ? size : -size} ${size})`}>
    <Part of="ceye g-iris" d="M-1 0.26 C-0.74 -0.62 0.3 -1.02 1.08 -0.52 C1 0.42 0.4 0.98 -0.2 0.92 C-0.6 0.86 -0.9 0.6 -1 0.26 Z" />
    <path className="crim" d="M-1.1 0.34 C-0.78 -0.66 0.3 -1.08 1.2 -0.6 C1.04 0.42 0.4 1 -0.2 0.94 C-0.6 0.88 -0.9 0.62 -1 0.26" />
  </g>
));

export function Cat() {
  return (
    <g data-r="cat" className="rm-cat" data-cursor="Pet">
      <g data-r="catSit">
        <g data-r="tailSit"><Part of="cat m-fur f-tube" d="M-12 -2 C-27 0 -39 -7 -36.5 -21 C-35.5 -27.5 -30 -30.5 -27 -28.4 C-25.8 -26.6 -28.6 -24.6 -29.6 -20.4 C-31 -11 -24 -6.6 -12 -7.4 Z" /></g>
        <path className="fluff" d={FUR.sitBack} />
        <Part of="cat m-fur f-tube" d="M-19 0 C-25 -14 -20 -34 -4 -37 C8 -39 15 -30 16 -18 C17 -8 13 0 6 0 Z" />
        <path className="stripe" d="M-15.4 -27 q4.4 2 3.4 8 M-9.5 -33 q4.4 2.4 3.8 8.4 M-3.5 -35.6 q3.8 2.6 3.6 8 M-18.6 -19 q4 1 4 6" />
        <Fold d="M-15 -8 C-12 -18 -4 -19 1 -10" w={4} />
        <Part of="cat m-fur f-tube" d="M9.4 -18 H15.8 V-2 Q15.8 0 13.6 0 H9.4 Z" />
        <Part of="cat m-fur f-tube" d="M3.6 -18 H11 V-2 Q11 0 9 0 H4.4 Q2.4 0 2.4 -2 Z" />
        <path className="f-st" d="M5 -2.4 V-0.4 M7.6 -2.4 V-0.4 M12 -2.4 V-0.4" style={{ strokeWidth: 0.7 }} />
        <Part of="cat m-fur" d="M-1.6 -49 C-1.6 -55 -1 -61 0 -65 C3 -62 6.4 -58 8.4 -54 Z M9.8 -54.6 C12 -59 15 -62.6 18 -65 C19 -60 19.6 -54 18.8 -48 Z" />
        <path className="ear-in" d="M1 -52.6 C1 -56 1.2 -58.6 1.8 -61 C3.4 -59 5 -57 6 -54.6 Z M11.8 -54.6 C13 -57 14.8 -59.4 16.6 -61 C17.2 -58 17.4 -55 17 -51.6 Z" />
        <path className="fluff" d={FUR.sitHead} /><Part of="cat m-fur g-cush" cx={8} cy={-44} rx={12.6} ry={11.6} />
        <path className="stripe" d="M4.4 -55 q0.8 2 0.6 4.6 M8 -55.6 v5.4 M11.6 -55 q-0.8 2 -0.6 4.6 M-3.6 -47 q2.6 0.4 3.6 1.6 M19.6 -47 q-2.6 0.4 -3.6 1.6" style={{ strokeWidth: 1.4 }} />
        <ellipse className="muzzle" cx="8" cy="-38.6" rx="5" ry="3.4" />
        <g data-r="blinkS">{eyes([3.4, 12.6], -45, 3)}
          <g data-r="pupS"><ellipse className="cpup" cx="3.4" cy="-45" rx="0.72" ry="2" /><ellipse className="cpup" cx="12.6" cy="-45" rx="0.72" ry="2" /></g></g>
        <path className="hr" d="M6.6 -40.8 C7.4 -41.2 8.6 -41.2 9.4 -40.8 C9.2 -39.8 8.6 -39.2 8 -39 C7.4 -39.2 6.8 -39.8 6.6 -40.8 Z" />
        <path className="f-st" d="M8 -39 V-38 M8 -38 Q6.8 -36.6 5.2 -37.2 M8 -38 Q9.2 -36.6 10.8 -37.2" style={{ strokeWidth: 0.7 }} />
        <path className="f-w" d="M2.6 -39.4 Q-3 -41.4 -8 -41 M2.6 -38.2 Q-3 -38.6 -8 -37 M13.4 -39.4 Q19 -41.4 24 -41 M13.4 -38.2 Q19 -38.6 24 -37" />
      </g>
      <g data-r="catWalk" opacity="0">
        <g data-r="tailWalk"><Part of="cat m-fur" d="M-22 -26 C-33 -30 -38 -44 -31 -52 C-29 -54.4 -25.6 -53.4 -26.6 -51 C-31.6 -44 -29.6 -33 -20 -21 Z" /></g>
        <g data-r="legsA"><Part of="cat m-fur f-tube" d="M-20 -16 H-13 L-14 -2 Q-14 0 -16 0 H-19 Q-21 0 -21 -2 Z M10 -16 H17 L16 -2 Q16 0 14 0 H11 Q9 0 9 -2 Z" /></g>
        <g data-r="legsB" opacity="0"><Part of="cat m-fur f-tube" d="M-13 -16 H-6 L-7 -2 Q-7 0 -9 0 H-12 Q-14 0 -14 -2 Z M17 -16 H24 L23 -2 Q23 0 21 0 H18 Q16 0 16 -2 Z" /></g>
        <path className="fluff" d={FUR.walkBack} />
        <Part of="cat m-furx g-round" d="M-26 -22 C-26 -30 -16 -33 -2 -32 C12 -31 22 -30 24 -22 C25 -14 18 -11 4 -11 C-10 -11 -26 -12 -26 -22 Z" />
        <path className="stripe" d="M-18 -31 q2.6 4 0.6 9 M-11 -32 q2.6 4 0.6 10 M-4 -32 q2.6 4 0.6 10 M3 -31.6 q2.6 4 0.6 9 M10 -31 q2 3.4 0.6 7" />
        <Part of="cat m-fur" d="M17.6 -35 C17.6 -41 18 -45.6 19 -49 C22 -46 24.6 -42.6 26 -39 Z M28 -40 C30 -43.6 32 -46.4 34.4 -49 C35.4 -44 35.8 -38 35 -33 Z" />
        <path className="ear-in" d="M20 -38.6 C20 -41 20.2 -43.4 20.8 -45.4 C22.2 -43.6 23.4 -41.6 24 -39.6 Z M29.6 -40 C30.8 -42 32 -43.8 33.4 -45.4 C33.8 -42 33.9 -38.6 33.4 -35.6 Z" />
        <path className="fluff" d={FUR.walkHead} /><Part of="cat m-fur g-cush" cx={27} cy={-31} rx={11} ry={10.2} />
        <path className="stripe" d="M25 -40.6 q1 2 0.8 4 M29 -40.8 q0.4 2 0 4" style={{ strokeWidth: 1.4 }} /><ellipse className="muzzle" cx="34.6" cy="-26.8" rx="3.8" ry="2.9" />
        <g data-r="blinkW">{eyes([-99, 31.2], -32, 2.4).slice(1)}<ellipse className="cpup" cx="31.5" cy="-32" rx="0.62" ry="1.6" /></g>
        <path className="hr" d="M36.2 -29 C37.4 -29 38.2 -28.4 38.2 -27.6 C37.8 -26.8 37 -26.4 36.2 -26.4 Z" />
        <path className="f-w" d="M33.6 -26.4 Q39 -28 43 -27.4 M33.6 -25.2 Q39 -25.6 43 -23.8" />
      </g>
      <g data-r="catLoaf" opacity="0">
        <g data-r="tailHang"><Part of="cat m-fur f-tube" d="M-38 -8 C-52 -4 -56 16 -48.6 36 C-46 43 -47.6 51.6 -53 54 C-56 55 -57.4 52 -55.2 50.4 C-51.6 47.4 -50.6 42 -52.6 36.4 C-60 16 -55.4 -5.6 -38 -2.6 Z" /></g>
        <g data-r="tailWrap" opacity="0"><Part of="cat m-furx g-round" d="M-36 -6 C-48 0 -42 7.6 -26 7.6 C-8 7.6 8 6.6 22 4.4 C23.4 2.4 21.6 1 19.4 1.6 C6 3 -10 3.4 -26 3.4 C-37 3.4 -39.6 0.4 -33 -1.4 Z" /></g>
        <path className="fluff" d={FUR.loafBack} />
        <Part of="cat m-furx g-round" d="M-40 0 C-42 -20 -22 -27 2 -26 C26 -25 40 -16 39 0 Z" />
        <path className="stripe" d="M-28 -21 q2.8 5 0.4 11 M-19 -24.4 q2.8 5 0.4 12 M-10 -25.6 q2.8 5 0.4 12 M-1 -25.8 q2.8 5 0.4 12 M8 -25 q2.4 4 0.6 9" />
        <Part of="cat m-fur" d="M15.6 -24 C15.6 -32 16.4 -39.6 18 -45 C22.4 -41.6 26.4 -37 29 -32.6 Z M33.6 -33.6 C36.6 -38 40 -41.8 44 -45 C45.6 -38 46.2 -31 45.4 -24.6 Z" />
        <path className="ear-in" d="M18.6 -28 C18.4 -32.4 18.8 -36.8 19.8 -40.6 C22.6 -38 24.8 -35.6 26 -33 Z M36.4 -33 C38.2 -36 40.2 -38.6 42.6 -40.6 C43.4 -36.6 43.6 -32 43 -28 Z" />
        <path className="fluff" d={FUR.loafHead} /><Part of="cat m-fur g-cush" cx={31} cy={-21} rx={13.6} ry={12.6} />
        <path className="stripe" d="M27.2 -33 q0.9 2.2 0.6 5 M31 -33.6 v6 M34.8 -33 q-0.9 2.2 -0.6 5 M18.6 -24 q2.8 0.4 4 1.8 M43.4 -24 q-2.8 0.4 -4 1.8" style={{ strokeWidth: 1.5 }} />
        <ellipse className="muzzle" cx="31" cy="-15.2" rx="5.4" ry="3.6" />
        <g data-r="blinkL">{eyes([25.6, 36.4], -22, 3.2)}
          <g data-r="pupL"><ellipse className="cpup" cx="25.6" cy="-22" rx="0.8" ry="2.1" /><ellipse className="cpup" cx="36.4" cy="-22" rx="0.8" ry="2.1" /></g></g>
        <path className="hr" d="M29.4 -17.6 C30.4 -18 31.6 -18 32.6 -17.6 C32.4 -16.6 31.6 -16 31 -15.8 C30.4 -16 29.6 -16.6 29.4 -17.6 Z" />
        <path className="f-st" d="M31 -15.8 V-14.8 M31 -14.8 Q29.6 -13.2 28 -13.8 M31 -14.8 Q32.4 -13.2 34 -13.8" style={{ strokeWidth: 0.7 }} />
        <path className="f-w" d="M25 -15.8 Q19 -18 13.4 -17.6 M25 -14.6 Q19 -15 13.4 -13.2 M37 -15.8 Q43 -18 48.6 -17.6 M37 -14.6 Q43 -15 48.6 -13.2" />
        <Part of="cat m-fur g-round" d="M23.6 0 C23.4 -7 32.4 -7 32.2 0 Z M30 0 C29.8 -7 38.6 -7 38.4 0 Z" />
      </g>
      <g data-r="catCurl" opacity="0">
        <path className="fluff" d={FUR.curlBack} />
        <Part of="cat m-furx g-round" d="M-27 -10 C-27 -22 -14 -27 0 -26 C14 -25 24 -20 24 -11 C24 -3 14 0 -2 0 C-18 0 -27 -2 -27 -10 Z" />
        <path className="stripe" d="M-20 -22 q2.8 5 0.4 11 M-12 -24.4 q2.8 5 0.4 12 M-4 -25.4 q2.8 5 0.4 12 M4 -25 q2.4 4 0.6 8" />
        <Part of="cat m-furx g-round" d="M-24 -6 C-14 3 12 4.4 27 -1 C28.6 -2.6 27.6 -4.6 25.6 -4 C12 -0.4 -10 -1 -20 -8.6 Z" />
        <Part of="cat m-fur" d="M9.6 -19 C9.8 -24 10.6 -28 12 -31 C14.6 -28.8 16.8 -26 18 -23 Z M19.6 -23.4 C21.8 -26.6 24.4 -29 27.2 -31 C28.4 -27 28.6 -22 28 -18 Z" />
        <path className="ear-in" d="M12 -22 C12 -24.4 12.4 -26.4 13 -28 C14.4 -26.6 15.4 -25 16 -23.4 Z M21.6 -23.4 C22.8 -25.2 24.2 -26.8 25.8 -28 C26.4 -25.6 26.4 -22.6 26 -20 Z" />
        <path className="fluff" d={FUR.curlHead} /><Part of="cat m-fur g-cush" cx={18} cy={-14} rx={11} ry={10} />
        <path className="f-lash" d="M13 -14.4 Q15.4 -12 17.8 -14 M20.2 -14 Q22.6 -12 25 -14.4" />
        <path className="hr" d="M17.6 -9.8 C18.4 -10.2 19.6 -10.2 20.4 -9.8 C20.2 -8.8 19.6 -8.2 19 -8 C18.4 -8.2 17.8 -8.8 17.6 -9.8 Z" />
      </g>
    </g>
  );
}
