// The street side of the room: the building at night, with my window in the middle of it. The day opens out here,
// the camera flies in through the window, and it pulls back out once I'm in bed. Three layers, nearer than the room:
// the building, my window's two sliding panes, and the sign. Drawn in the room's own units, so the hole in the
// wall is exactly the room's open side.
import type { ReactNode } from 'react';
import { Part } from './materials';
import { STREET } from './plan';

/** My window, and the grid of windows it belongs to. */
const X = 38, Y = 72, W = 1525, H = 538, ACROSS = 1960, DOWN = 860, ROOF = -930;
const X0 = STREET[0], X1 = STREET[0] + STREET[2], Y1 = STREET[1] + STREET[3];

const BARS = [0, 1, 2, 3, 4].map(i => (i * W) / 4);
/** The steel bars of a window, over whoever lives behind them. */
const bars = (
  <>
    <path className="st-bar" d={`${BARS.map(x => `M${x} 0 V${H}`).join(' ')} M0 150 H${W}`} />
    <path className="st-bar" d={`M0 0 H${W} V${H} H0 Z`} style={{ strokeWidth: 24 }} />
    {/* the wall's depth around the glass: dark overhead, lit along the foot */}
    <rect width={W} height="46" fill="url(#g-under)" /><path className="st-rail" d={`M-12 -12 H${W + 12} M-11 -12 V${H + 12}`} />
    <path className="st-edge" d={`${BARS.slice(1, 4).map(x => `M${x + 5} 8 V${H - 8}`).join(' ')} M8 155 H${W - 8}`} />
  </>
);

/** The neon sign: each letter and the height it hangs at. */
const SIGN = [['A', -246], ['H', -44], ['S', 158], ['A', 360], ['N', 562]] as const;

const MIDDLE: [number, number] = [760, 200];
/**
 * One neighbour's window: `lit` is how bright the room behind it is, `lamp` where its light stands, `sheer` the
 * curtains across it (from, to): whoever is behind one is a shadow on the cloth. */
function Flat({ col, row, lit, lamp = MIDDLE, sheer, children }: { col: number; row: number; lit: number; lamp?: [number, number]; sheer?: [number, number][]; children?: ReactNode }) {
  return (
    <g transform={`translate(${X + col * ACROSS} ${Y + row * DOWN})`}>
      <rect className="st-dark" width={W} height={H} />
      <g clipPath="url(#rm-pane)" opacity={lit}>
        <rect width={W} height={H} fill="url(#rm-flat)" opacity="0.22" />
        <ellipse cx={lamp[0]} cy={lamp[1]} rx="900" ry="520" fill="url(#rm-pool)" /><ellipse cx={lamp[0]} cy={lamp[1]} rx="420" ry="300" fill="url(#rm-pool)" />
      </g>
      {children}
      {sheer?.map(([from, to]) => <g key={from} clipPath="url(#rm-pane)"><rect className="st-sheer" x={from} width={to - from} height={H} opacity={lit} /><rect x={from} width={to - from} height={H} fill="url(#g-drape)" opacity="0.5" /><rect x={from} width={to - from} height={H} fill="url(#m-linen)" opacity="0.7" /></g>)}
      <path className="st-sheen" d={`M${W * 0.52} 0 H${W * 0.74} L${W * 0.5} ${H} H${W * 0.28} Z M${W * 0.78} 0 H${W * 0.82} L${W * 0.58} ${H} H${W * 0.54} Z`} />
      {bars}
      <Part of="st-sill m-plaster g-round" x={-30} y={H + 8} width={W + 60} height={32} /><path className="st-edge" d={`M-24 ${H + 9} H${W + 24}`} />
    </g>
  );
}

/** Someone, from thick round strokes: [width, path] for each limb, then the head. Their feet are on y 500. */
function Folk({ limbs, head, r = 27 }: { limbs: [number, string][]; head: [number, number]; r?: number }) {
  return <>{limbs.map(([w, d]) => <path key={d} className="st-limb" strokeWidth={w} d={d} />)}<path className="st-limb" strokeWidth={r * 0.8} d={`M${head[0]} ${head[1]} v${r * 1.6}`} /><ellipse className="st-ink" cx={head[0]} cy={head[1]} rx={r * 0.8} ry={r * 1.04} /></>;
}

/** The fire escape in the gap beside my window: a landing at each floor and a flight between them. */
const FLIGHTS = [-1, 0, 1].map(n => {
  const top = Y + n * DOWN + H + 40, x = 1614, w = 332;
  const rungs = Array.from({ length: 13 }, (_, i) => `M${x + 42 + i * 20} ${top - 20 - i * 61} h37`).join(' ');
  return { top, d: `M${x} ${top} H${x + w} M${x} ${top - 96} H${x + w} ${Array.from({ length: 9 }, (_, i) => `M${x + i * 41.5} ${top} V${top - 96}`).join(' ')} M${x + 40} ${top} L${x + 290} ${top - 764} M${x + 78} ${top} L${x + 328} ${top - 764} ${rungs}` };
});

export function Street() {
  return (
    <>
      <svg className="rm-l" data-layer="street" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="rm-flat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="gl" stopOpacity="0.72" /><stop offset="0.55" className="gl" stopOpacity="1" /><stop offset="1" className="gl" stopOpacity="0.5" /></linearGradient>
          <linearGradient id="rm-wash" x1="1" y1="0" x2="0.25" y2="1"><stop offset="0" className="gl" stopOpacity="0.15" /><stop offset="0.5" className="gl" stopOpacity="0.045" /><stop offset="1" className="gl" stopOpacity="0" /></linearGradient>
          <clipPath id="rm-pane"><rect width={W} height={H} /></clipPath>
          <filter id="rm-neon" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="13" /></filter>
          <clipPath id="rm-hole"><rect x={X} y={Y} width={W} height={H} /></clipPath>
        </defs>

        {/* the sky over the roof: the page's own black, some stars and the moon */}
        {[[-1700, -1290], [-1420, -1130], [-980, -1360], [-610, -1210], [-120, -1390], [260, -1120], [620, -1330], [980, -1220], [1420, -1390], [2320, -1180], [2660, -1360], [3080, -1230], [3420, -1380]].map(([x, y], i) => <circle key={x} className="star" cx={x} cy={y} r={i % 3 ? 4 : 6} />)}
        <circle cx="1880" cy="-1230" r="330" fill="url(#rm-glow)" /><circle className="moon" cx="1880" cy="-1230" r="74" /><circle className="o4" cx="1856" cy="-1250" r="14" opacity="0.28" /><circle className="o4" cx="1908" cy="-1202" r="10" opacity="0.28" /><circle className="o4" cx="1898" cy="-1268" r="6" opacity="0.22" />
        {/* on the roof: a water tower, a stair head, an aerial and someone's cat */}
        <path className="st-roof" d="M-1040 -1150 H-760 V-1000 H-1040 Z M-1056 -1150 L-900 -1262 L-744 -1150 Z" />
        <path className="st-roofline" d="M-1016 -1000 L-1034 -920 M-784 -1000 L-766 -920 M-900 -1000 V-920 M-1016 -1000 L-784 -930 M-784 -1000 L-1016 -930 M2440 -920 V-1240 M2384 -1190 H2496 M2400 -1130 H2480" />
        <path d="M-1040 -1150 H-760 V-1000 H-1040 Z" fill="url(#g-cyl)" /><path className="st-bar" d={Array.from({ length: 13 }, (_, i) => `M${-1020 + i * 20} -1148 V-1002`).join(' ')} style={{ strokeWidth: 2 }} />
        <path className="st-edge" d="M-1040 -1104 H-760 M-1040 -1056 H-760 M-1056 -1150 L-900 -1262 L-744 -1150" />
        <path className="st-roof" d="M2700 -1080 H3040 V-900 H2700 Z M2680 -1100 H3060 V-1078 H2680 Z" />
        <g transform="translate(560 -958) scale(1.9)"><path className="st-roof" d="M-19 0 C-25 -14 -20 -34 -4 -37 C8 -39 15 -30 16 -18 C17 -8 13 0 6 0 Z M-1 -50 L0 -64 L8 -54 Z M10 -55 L18 -64 L19 -48 Z M-4 -44 A12.6 11.6 0 1 0 21 -44 A12.6 11.6 0 1 0 -4 -44 Z" /><path data-r="roofTail" className="st-roof" d="M-12 -2 C-27 0 -39 -7 -36.5 -21 C-35.5 -27.5 -30 -30.5 -27 -28.4 C-25.8 -26.6 -28.6 -24.6 -29.6 -20.4 C-31 -11 -24 -6.6 -12 -7.4 Z" /></g>

        {/* the wall, open where my room is */}
        <path className="st-wall" fillRule="evenodd" d={`M${X0} ${ROOF} H${X1} V${Y1} H${X0} Z M${X} ${Y} V${Y + H} H${X + W} V${Y} Z`} />
        <g clipPath="url(#rm-front)">
          <rect x={X0} y={ROOF} width={X1 - X0} height={Y1 - ROOF} fill="url(#rm-wash)" />
          <ellipse data-r="stMine" cx="800" cy="380" rx="1500" ry="820" fill="url(#rm-pool)" opacity="0" />
          <ellipse data-r="stSign" cx="-180" cy="100" rx="760" ry="940" fill="url(#rm-pool)" opacity="0" />
          <ellipse data-r="stCar" cx="0" cy="1240" rx="900" ry="620" fill="url(#rm-pool)" opacity="0" />
          <rect x={X0} y={ROOF} width={X1 - X0} height={Y1 - ROOF} fill="url(#m-brick)" />
        </g>
        <clipPath id="rm-front"><path clipRule="evenodd" d={`M${X0} ${ROOF} H${X1} V${Y1} H${X0} Z M${X} ${Y} V${Y + H} H${X + W} V${Y} Z`} /></clipPath>
        <Part of="st-sill m-plaster g-round" x={X0} y={ROOF - 26} width={X1 - X0} height={60} /><path className="st-edge" d={`M${X0} ${ROOF - 25} H${X1}`} />
        {[-1, 0, 1].map(n => <g key={n}><rect x={X0} y={Y + n * DOWN + H + 134} width={X1 - X0} height="60" fill="url(#g-under)" /><Part of="st-ledge m-plaster g-round" x={X0} y={Y + n * DOWN + H + 86} width={X1 - X0} height={48} /><path className="st-edge" d={`M${X0} ${Y + n * DOWN + H + 87} H${X1}`} /></g>)}

        {/* the neighbours */}
        <Flat col={-1} row={-1} lit={0.36} lamp={[1240, 170]}>
          <path className="st-ink" d="M250 500 C210 400 160 380 130 300 C190 320 230 370 262 430 C250 330 262 250 310 190 C330 270 316 350 290 430 C330 370 390 340 440 340 C400 400 340 430 306 500 Z M236 496 H322 L308 538 H250 Z" />
          <Folk limbs={[[66, 'M1080 390 V280'], [30, 'M1066 400 V500 M1096 400 L1100 500'], [21, 'M1064 262 L1018 320 L1056 300 M1096 262 L1128 330 V380']]} head={[1082, 214]} />
{Array.from({ length: 15 }, (_, i) => <g key={i}><rect className="st-ink" y={12 + i * 23} width={W} height="14" /><path className="st-rail" d={`M0 ${27 + i * 23} H${W}`} /></g>)}
        </Flat>
        <Flat col={0} row={-1} lit={0.56} lamp={[304, 190]} sheer={[[470, 772], [772, 1060]]}>
          <path className="st-ink" d="M1130 340 H1330 V500 H1310 V360 H1150 V500 H1130 Z M1160 318 H1300 V340 H1160 Z M1200 306 A34 6 0 1 0 1268 306 A34 6 0 1 0 1200 306 Z M300 500 V210 H308 V500 Z M250 210 L276 140 H332 L358 210 Z M262 494 H346 V506 H262 Z" />
          <g data-r="dancerA"><Folk limbs={[[62, 'M690 344 L696 262'], [28, 'M682 350 L656 424 L676 500 M700 350 L728 420 L752 494'], [20, 'M694 262 L640 224 L664 168 M700 262 L752 232 L786 178']]} head={[704, 212]} /></g>
          <g data-r="dancerB"><Folk limbs={[[58, 'M900 352 L892 274'], [27, 'M890 356 L868 428 L846 496 M908 356 L930 426 L916 500'], [19, 'M888 274 L838 300 L812 254 M898 274 L950 250 L936 196']]} head={[886, 226]} r={25} /><path className="st-ink" d="M862 222 C860 190 912 188 912 224 C920 250 916 276 904 290 C908 250 890 214 862 222 Z" /></g>
        </Flat>
        <Flat col={1} row={-1} lit={0.4} lamp={[980, 340]} sheer={[[0, 380], [1180, 1525]]}>
          <path className="st-ink" d="M700 392 H1180 V406 H700 Z M724 406 H738 V538 H724 Z M1142 406 H1156 V538 H1142 Z M906 388 L926 318 H1030 L1012 388 Z M1110 392 V300 L1060 256 L1066 250 L1122 296 V392 Z" />
          <Folk limbs={[[66, 'M796 480 L806 362'], [22, 'M808 352 L850 392 L908 384']]} head={[822, 306]} />
        </Flat>
        <Flat col={-1} row={0} lit={0.12} sheer={[[0, 210], [1300, 1525]]}>
          <ellipse data-r="stTv" cx="760" cy="230" rx="560" ry="330" fill="url(#rm-pool)" opacity="0" />
          <rect data-r="stTvOn" className="led" x="620" y="160" width="290" height="164" rx="6" opacity="0.7" />
          <path className="st-ink" d="M470 400 C470 370 500 362 530 366 H1010 C1040 362 1070 370 1070 400 V538 H470 Z" />
          <circle className="st-ink" cx="690" cy="342" r="29" /><path className="st-ink" d="M642 400 C644 366 736 366 738 400 Z M808 400 C810 368 894 368 896 400 Z" /><circle className="st-ink" cx="846" cy="348" r="26" />
        </Flat>
        <Flat col={1} row={0} lit={0.44} lamp={[984, 200]}>
          <path className="st-ink" d="M0 0 H230 C250 180 200 360 236 538 H0 Z M1525 0 H1330 C1306 180 1350 360 1316 538 H1525 Z M980 0 V130 H988 V0 Z M930 190 C934 146 958 130 984 130 C1010 130 1034 146 1038 190 Z" />
          <g transform="translate(560 532) scale(3.1)">
            <path className="st-ink" d="M-19 0 C-25 -14 -20 -34 -4 -37 C8 -39 15 -30 16 -18 C17 -8 13 0 6 0 Z M-1 -50 L0 -64 L8 -54 Z M10 -55 L18 -64 L19 -48 Z M-4.6 -44 A12.6 11.6 0 1 0 20.6 -44 A12.6 11.6 0 1 0 -4.6 -44 Z M2 -18 H16 V0 H2 Z" />
            <path data-r="stTail" className="st-ink" d="M-12 -2 C-27 0 -39 -7 -36.5 -21 C-35.5 -27.5 -30 -30.5 -27 -28.4 C-25.8 -26.6 -28.6 -24.6 -29.6 -20.4 C-31 -11 -24 -6.6 -12 -7.4 Z" />
          </g>
        </Flat>
        <Flat col={-1} row={1} lit={0.07} sheer={[[0, 760], [760, 1525]]} />
        <Flat col={0} row={1} lit={0.5} lamp={[1334, 170]}>
          <path className="st-ink" d="M150 60 H560 V74 H150 Z M150 190 H560 V204 H150 Z M150 320 H560 V334 H150 Z M150 60 H162 V538 H150 Z M548 60 H560 V538 H548 Z M176 84 H200 V190 H176 Z M204 100 H222 V190 H204 Z M226 80 H252 V190 H226 Z M330 96 H352 V190 H330 Z M356 84 H376 V190 H356 Z M440 210 H466 V320 H440 Z M470 226 H490 V320 H470 Z M494 214 H520 V320 H494 Z M190 226 H214 V320 H190 Z" />
          <path className="st-ink" d="M930 500 C900 380 940 300 1010 300 C1060 300 1066 350 1062 420 L1190 424 C1220 426 1224 470 1214 500 Z M1330 500 V180 H1338 V500 Z M1276 180 L1300 112 H1368 L1392 180 Z" />
        </Flat>
        <Flat col={1} row={1} lit={0.22} lamp={[300, 120]} sheer={[[0, 520], [1080, 1525]]} />

        {FLIGHTS.map(({ top, d }) => <g key={top}><path className="st-stair" d={d} /><path className="st-edge" d={`M1614 ${top - 5} H1946 M1614 ${top - 100} H1946`} /></g>)}
        {/* my window's own frame */}
        <Part of="st-sill m-plaster g-round" x={X - 38} y={Y + H + 8} width={W + 76} height={36} /><path className="st-edge" d={`M${X - 34} ${Y + H + 9} H${X + W + 34}`} />
        <rect className="st-bar" x={X} y={Y} width={W} height={H} style={{ strokeWidth: 24 }} />
      </svg>

      {/* my window's panes: they slide apart as the camera comes in */}
      <svg className="rm-l" data-layer="panes" aria-hidden="true" focusable="false">
        <g clipPath="url(#rm-hole)">
          {[0, 1].map(i => (
            <g key={i} data-r={i ? 'paneR' : 'paneL'}>
              <path className="st-sheen" d={i ? `M${X + W * 0.78} ${Y} H${X + W * 0.9} L${X + W * 0.68} ${Y + H} H${X + W * 0.56} Z` : `M${X + W * 0.26} ${Y} H${X + W * 0.44} L${X + W * 0.22} ${Y + H} H${X + W * 0.04} Z`} />
              <path className="st-bar" d={`M${X + (i * W) / 2} ${Y} h${W / 2} v${H} h${-W / 2} Z M${X + W * (i ? 0.75 : 0.25)} ${Y} v${H} M${X + (i * W) / 2} ${Y + 150} h${W / 2}`} />
              <path className="st-edge" d={`M${X + W * (i ? 0.75 : 0.25) + 5} ${Y} v${H} M${X + (i * W) / 2} ${Y + 155} h${W / 2}`} />
            </g>
          ))}
        </g>
      </svg>

      {/* the sign: it stands out from the wall, so it leaves the frame first */}
      <svg className="rm-l" data-layer="sign" aria-hidden="true" focusable="false">
        <path className="st-stair" d="M-300 -330 H40 M-300 560 H40" style={{ strokeWidth: 14 }} />
        <Part of="st-box m-metalv g-cyl" x={-304} y={-456} width={248} height={1120} rx={14} /><Part of="st-box m-plaster" x={-290} y={-442} width={220} height={1092} rx={8} />
        {[-292, -68].flatMap(x => [-428, 100, 636].map(y => <Part key={`${x} ${y}`} of="st-sill g-ball" cx={x} cy={y} r={5} />))}
        <rect className="st-tube" x="-279" y="-431" width="198" height="1070" rx="10" style={{ strokeWidth: 9, opacity: 0.4 }} /><rect className="st-tube" x="-279" y="-431" width="198" height="1070" rx="10" style={{ strokeWidth: 3.4 }} />
        {SIGN.map(([c, y]) => (
          <g key={y} data-letter>
            <text className="st-halo" filter="url(#rm-neon)" x="-180" y={y}>{c}</text>
            <text className="st-neon" x="-180" y={y}>{c}</text><text className="st-gas" x="-180" y={y}>{c}</text>
          </g>
        ))}
      </svg>
    </>
  );
}
