// The set around the room's furniture: the back wall and the floor.
// Each is its own layer at its own depth, and day.ts moves them by one camera (see `camera` there).
// The floor is drawn in one-point perspective about VP (plan.ts), so a sideways move of the eye is a shear of the whole plane.
import { bare, Part } from '../paint';
import { Fold, Materials } from './materials';
import floor from './materials/floor.avif';
import { FEET, onFloor, SEAM, WORLD } from './plan';

/** The wall's two ends. */
const LEFT = 14, RIGHT = 1612;

const f1 = (n: number) => n.toFixed(1);
const quad = (x1: number, x2: number, y1: number, y2: number) =>
  `M${f1(onFloor(x1, y1))} ${y1} L${f1(onFloor(x2, y1))} ${y1} L${f1(onFloor(x2, y2))} ${y2} L${f1(onFloor(x1, y2))} ${y2} Z`;

const NEAR_EDGE = 740;
const STARS = [[148, 170], [178, 200], [205, 166], [290, 176], [312, 214], [160, 232], [250, 206], [226, 244], [318, 168], [192, 184], [276, 226], [302, 192]];
const LIT = [[150, 318], [158, 306], [178, 326], [196, 300], [214, 318], [236, 310], [258, 326], [266, 302], [292, 316], [310, 306], [322, 324], [142, 330], [226, 330], [280, 334]];

/** The clock face's twelve ticks. */
const TICKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6, r1 = i % 3 ? 21.6 : 19.6;
  return `M${(470 + r1 * Math.sin(a)).toFixed(2)} ${(214 - r1 * Math.cos(a)).toFixed(2)} L${(470 + 23.4 * Math.sin(a)).toFixed(2)} ${(214 - 23.4 * Math.cos(a)).toFixed(2)}`;
}).join(' ');

/** The gradients every layer paints with. */
function Defs() {
  return (
    <defs>
      <Materials />
      <linearGradient id="rm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="sky1" /><stop offset="1" className="sky2" /></linearGradient>
      <linearGradient id="rm-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" className="gl" stopOpacity="0" /><stop offset="1" className="gl" stopOpacity="0.55" /></linearGradient>
      <linearGradient id="rm-haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="gl" stopOpacity="0" /><stop offset="1" className="gl" stopOpacity="0.2" /></linearGradient>
      <radialGradient id="rm-glow"><stop offset="0" className="gl" stopOpacity="0.32" /><stop offset="0.45" className="gl" stopOpacity="0.1" /><stop offset="1" className="gl" stopOpacity="0" /></radialGradient>
      <radialGradient id="rm-pool"><stop offset="0" className="gl" stopOpacity="0.42" /><stop offset="0.28" className="gl" stopOpacity="0.23" /><stop offset="0.6" className="gl" stopOpacity="0.07" /><stop offset="1" className="gl" stopOpacity="0" /></radialGradient>
      <radialGradient id="rm-warm"><stop offset="0" className="gl" stopOpacity="0.26" /><stop offset="1" className="gl" stopOpacity="0" /></radialGradient>
      <linearGradient id="rm-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="gl" stopOpacity="0.2" /><stop offset="1" className="gl" stopOpacity="0" /></linearGradient>
      <linearGradient id="rm-shaft" gradientUnits="userSpaceOnUse" x1="0" y1="180" x2="0" y2="620"><stop offset="0" className="gl" stopOpacity="0" /><stop offset="0.3" className="gl" stopOpacity="0.1" /><stop offset="1" className="gl" stopOpacity="0" /></linearGradient>
      <linearGradient id="rm-streak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="gl" stopOpacity="0.34" /><stop offset="1" className="gl" stopOpacity="0" /></linearGradient>
      <radialGradient id="rm-ao"><stop offset="0" stopColor="#000" stopOpacity="0.62" /><stop offset="0.6" stopColor="#000" stopOpacity="0.3" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      <linearGradient id="rm-nape" gradientUnits="userSpaceOnUse" x1="-10" y1="-42" x2="-12" y2="-18"><stop offset="0" className="nape" stopOpacity="0.95" /><stop offset="0.45" className="nape" stopOpacity="0.6" /><stop offset="1" className="nape" stopOpacity="0" /></linearGradient>
      <linearGradient id="rm-up" x1="0" y1="0" x2="0" y2="1"><stop offset="0.16" stopColor="#000" /><stop offset="0.6" stopColor="#000" stopOpacity="0" /></linearGradient>
      <linearGradient id="rm-ends" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.85" /><stop offset="0.12" stopColor="#000" stopOpacity="0" /><stop offset="0.88" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.85" /></linearGradient>
      <linearGradient id="rm-deep" gradientUnits="userSpaceOnUse" x1="0" y1={SEAM} x2="0" y2={NEAR_EDGE}><stop offset="0" stopColor="#000" stopOpacity="0.55" /><stop offset="0.12" stopColor="#000" stopOpacity="0" /><stop offset="0.4" stopColor="#000" stopOpacity="0.15" /><stop offset="0.9" stopColor="#000" /></linearGradient>
      <linearGradient id="rm-tube" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity="0.34" /><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="0.7" stopColor="#FFF" stopOpacity="0" /><stop className="rim-s" offset="1" stopColor="#FFF" /></linearGradient>
      <linearGradient id="rm-fade" gradientUnits="userSpaceOnUse" x1="0" y1={FEET} x2="0" y2="650"><stop offset="0" stopColor="#FFF" stopOpacity="0.5" /><stop offset="1" stopColor="#FFF" stopOpacity="0" /></linearGradient>
      <mask id="rm-mirror" maskUnits="userSpaceOnUse" x={WORLD[0]} y={FEET} width={WORLD[2]} height="100"><rect x={WORLD[0]} y={FEET} width={WORLD[2]} height="100" fill="url(#rm-fade)" /></mask>
      <filter id="rm-soft" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3.2" /></filter>
      <pattern id="rm-lots" patternUnits="userSpaceOnUse" width="5.2" height="6.4"><rect x="1.2" y="1.6" width="2.4" height="3" fill="#000" opacity="0.4" /></pattern>
      <clipPath id="rm-win"><rect x="136" y="156" width="198" height="198" /></clipPath>
      <clipPath id="rm-mon"><rect x="1008" y="298" width="140" height="88" rx="2" /></clipPath>
      <clipPath id="rm-ed"><rect x="1008" y="305" width="75" height="81" /></clipPath>
      <clipPath id="rm-tv"><rect x="1474" y="300" width="106" height="64" rx="2" /></clipPath>
    </defs>
  );
}

/** The back wall, with the light that falls on it. The lights are under what hangs there, so it all stands out against them. */
export function Wall() {
  return (
    <svg className="rm-l" data-layer="wall" aria-hidden="true" focusable="false">
      <Defs />
      <rect className="wall" x={LEFT} y={WORLD[1]} width={RIGHT - LEFT} height={SEAM - WORLD[1]} />
      <rect className="slat" x="904" y="128" width="312" height="384" />

      <ellipse data-r="wWin" cx="300" cy="330" rx="620" ry="420" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wLamps" cx="720" cy="350" rx="900" ry="430" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wBed" cx="504" cy="428" rx="170" ry="180" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wPend" cx="700" cy="350" rx="250" ry="210" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wMon" cx="1062" cy="336" rx="330" ry="270" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wLamp" cx="1262" cy="318" rx="230" ry="250" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wTv" cx="1470" cy="330" rx="240" ry="190" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wSweep" cy="320" rx="150" ry="240" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="wPc" cx="1130" cy="486" rx="110" ry="100" fill="url(#rm-pool)" opacity="0" />

      <ellipse data-r="wTorch" rx="210" ry="190" fill="url(#rm-pool)" opacity="0" />

      <path fill="url(#m-plaster)" fillRule="evenodd" d={`M${LEFT} ${WORLD[1]} H${RIGHT} V${SEAM} H${LEFT} Z M904 128 V512 H1216 V128 Z`} />
      <rect x="904" y="128" width="312" height="384" fill="url(#m-oakv)" /><rect x="904" y="128" width="312" height="384" fill="url(#g-slat)" />
      <path className="f-d" d="M904 128 V512 M1216 128 V512" />
      <Part of="base g-round" x={LEFT} y={508} width={RIGHT - LEFT} height={22} />
      <path className="f-h" d={`M${LEFT} 508.6 H${RIGHT} M${LEFT} 513.4 H${RIGHT}`} />
      {/* what hangs on the wall shades it */}
      <ellipse cx="1052" cy="262" rx="128" ry="34" fill="url(#g-soft)" /><ellipse cx="1368" cy="286" rx="96" ry="26" fill="url(#g-soft)" />

      <rect x={LEFT} y={WORLD[1]} width={RIGHT - LEFT} height="430" fill="url(#rm-up)" />
      <rect x={LEFT - 1} y={WORLD[1]} width={RIGHT - LEFT + 2} height={SEAM - WORLD[1]} fill="url(#rm-ends)" />

      {/* the window, and the city beyond it: the further a thing is, the more it keeps up with the camera */}
      <g transform="translate(30 0)">
        <Part of="o2 m-oakv g-front" x={124} y={144} width={222} height={222} rx={2} />
        <path className="f-h" d="M125 144.7 H345" /><path className="f-s" d="M132 152 H338 V358 H132 Z" />
        <rect x="136" y="156" width="198" height="198" fill="url(#rm-sky)" />
        <g clipPath="url(#rm-win)">
          <rect data-r="dawn" x="136" y="156" width="198" height="198" fill="url(#rm-dawn)" opacity="0" />
          <g data-r="far">
            <g data-r="stars">{STARS.map(([x, y], i) => <circle key={`${x}-${y}`} className="star" cx={x} cy={y} r={i % 3 ? 0.9 : 1.4} />)}</g>
            <g data-r="sun"><circle r="64" fill="url(#rm-glow)" /><circle className="sun" r="30" opacity="0.18" /><circle className="sun" r="17" /></g>
            <g data-r="moon"><circle r="58" fill="url(#rm-glow)" /><circle className="moon" r="16" /><circle r="16" fill="url(#g-ball)" opacity="0.5" /><circle className="o4" cx="-6" cy="-5" r="3" opacity="0.25" /><circle className="o4" cx="6" cy="7" r="2.2" opacity="0.25" /><circle className="o4" cx="5" cy="-8" r="1.4" opacity="0.2" /></g>
            <circle data-r="plane" className="star" r="1" />
          </g>
          <g data-r="cloudA"><ellipse fill="url(#rm-pool)" className="cloud" cx="0" cy="206" rx="46" ry="6" /><ellipse fill="url(#rm-pool)" className="cloud" cx="22" cy="201" rx="28" ry="6.5" /></g>
          <g data-r="cloudB"><ellipse fill="url(#rm-pool)" className="cloud" cx="0" cy="246" rx="58" ry="5" /><ellipse fill="url(#rm-pool)" className="cloud" cx="-20" cy="242" rx="26" ry="5" /></g>
          <rect x="136" y="236" width="198" height="118" fill="url(#rm-haze)" />
          <g data-r="cityFar" className="city-far"><path className="city" d="M76 354 V296 H92 V284 H104 V300 H118 V278 H128 V302 H144 V290 H156 V298 H166 V280 H174 V274 H180 V280 H190 V296 H202 V284 H214 V292 H226 V276 H236 V294 H246 V286 H258 V272 H266 V286 H280 V292 H294 V280 H304 V296 H316 V286 H338 V298 H352 V282 H366 V292 H394 V354 Z" /></g>
          <rect x="136" y="280" width="198" height="74" fill="url(#rm-haze)" />
          <g data-r="cityNear">
            <Part of="city" d="M66 354 V306 H84 V292 H104 V316 H120 V300 H136 V312 H152 V296 H170 V318 H186 V288 L195 280 L204 288 V308 H220 V296 H238 V314 H252 V290 H260 V283 H264 V290 H272 V312 H288 V298 H306 V318 H318 V302 H336 V314 H352 V292 H372 V310 H404 V354 Z" /><path fill="url(#rm-lots)" d="M66 354 V306 H84 V292 H104 V316 H120 V300 H136 V312 H152 V296 H170 V318 H186 V288 L195 280 L204 288 V308 H220 V296 H238 V314 H252 V290 H260 V283 H264 V290 H272 V312 H288 V298 H306 V318 H318 V302 H336 V314 H352 V292 H372 V310 H404 V354 Z" />
            <rect className="city" x="155" y="283" width="12" height="9" rx="2" />
            <path className="det" d="M157.5 296 L158.5 291 M164.5 296 L163.5 291 M195 280 V271 M262 283 V275" />
            <circle data-r="mast" className="star" cx="195" cy="270.4" r="1.3" />
            <g data-r="lit">{LIT.map(([x, y], i) => <rect key={`${x}-${y}`} data-lit={i} className="lit" x={x} y={y} width="3" height="4" />)}</g>
          </g>
          <path className="f-s" d="M136 156 H334 V162 H142 V354 H136 Z" />
          <rect x="136" y="156" width="198" height="198" fill="url(#g-sheen)" />
        </g>
        <Part of="o2 g-cyl" x={232.4} y={156} width={5.2} height={198} />
        <Part of="o2 g-round" x={136} y={252.4} width={198} height={5.2} />
        <Part of="wd m-oak g-round" x={114} y={362} width={242} height={9} rx={1.4} /><path className="f-h" d="M115 362.6 H355" />
        <ellipse cx="235" cy="374" rx="140" ry="20" fill="url(#g-soft)" />
        {/* heavy linen, floor to rail */}
        <g data-r="curtR">
          <Part of="cl3 m-linen g-drape" d="M342 140 H400 C398 250 404 380 408 509 C402 512 396 506 389 510 C381 514 374 507 367 511 C360 513 352 508 343 511 C348 380 340 250 342 140 Z" />
          <Fold d="M352 146 C355 250 350 380 356 506 M377 146 C375 260 381 390 379 506" w={5} />
        </g>
        <g data-r="curtL">
          <Part of="cl3 m-linen g-drape" d="M128 140 H70 C72 250 66 380 62 509 C68 512 74 506 81 510 C89 514 96 507 103 511 C110 513 118 508 127 511 C122 380 130 250 128 140 Z" />
          <Fold d="M118 146 C115 250 120 380 114 506 M93 146 C95 260 89 390 91 506" w={5} />
        </g>
        <Part of="o3 m-metal g-round" x={60} y={134} width={350} height={5.4} rx={2.7} />
        <Part of="o3 g-ball" cx={60} cy={136.7} r={5} /><Part of="o3 g-ball" cx={410} cy={136.7} r={5} />
      </g>

      {/* wall clock */}
      <g transform="translate(26 0)">
        <ellipse cx="475" cy="222" rx="40" ry="38" fill="url(#g-soft)" />
        <Part of="o2 m-metal g-dome" cx={470} cy={214} r={30} /><circle className="o" cx="470" cy="214" r="26" />
        <Part of="o4 m-plaster" cx={470} cy={214} r={25} /><circle className="f-st" cx="470" cy="214" r="24.4" />
        <path className="f-d" d={TICKS} style={{ strokeWidth: 1.4 }} />
        <line data-r="hourHand" className="hand" x1="470" y1="214" x2="470" y2="200" />
        <line data-r="minHand" className="hand" x1="470" y1="214" x2="470" y2="194" style={{ strokeWidth: 1.8 }} />
        <circle className="o" cx="470" cy="214" r="2.5" />
        <circle cx="470" cy="214" r="25" fill="url(#g-sheen)" />
      </g>

      {/* shelf over the desk: seen from below, so its underside shows */}
      <path className="under" d="M944 244 H1158 L1146 253 H956 Z" />
      <Part of="o3 m-metal g-round" d="M966 249 V268 L980 249 Z M1136 249 V268 L1122 249 Z" />
      <Part of="wd m-oak g-round" x={943} y={235} width={216} height={9} rx={1} /><path className="f-h" d="M944 235.6 H1158" />
      <path className="leaf" d="M964 216 C952 204 954 192 962 186 C966 198 968 206 964 216 Z M966 216 C978 206 984 196 982 186 C972 192 968 204 966 216 Z M965 216 C959 202 966 188 972 180 C976 194 972 206 967 216 Z" />
      <path className="leaf" d="M956 230 C946 248 944 270 950 292 C956 272 958 252 958 232 Z M972 230 C978 250 978 266 974 280 C968 264 968 248 970 232 Z" />
      <path className="f-w" d="M964 213 C960 204 960 196 962 189 M966.6 213 C972 205 977 197 981 188 M966 212 C967 202 970 192 972 184 M956.6 234 C951 252 949 272 950.4 288 M971.4 234 C974 250 975 264 974 276" style={{ opacity: 0.5 }} />
      <Part of="o3 m-plaster g-pot" d="M953 218 H975 L972 236 H956 Z" /><Part of="o3 m-plaster g-pot" x={950.6} y={214.6} width={26.8} height={4.6} rx={1} />
      {([[994, 200, 10, 36, 'o3'], [1004.6, 206, 9.4, 30, 'o4'], [1014.6, 196, 11.4, 40, 'o2']] as const).map(([x, y, w, h, c]) => (
        <g key={x}><Part of={`${c} m-linen g-pot`} x={x} y={y} width={w} height={h} rx={0.8} /><path className="f-w" d={`M${x + 1.4} ${y + 5} h${w - 2.8} M${x + 1.4} ${y + 6.8} h${w - 2.8} M${x + 1.4} ${y + h - 6} h${w - 2.8}`} /></g>
      ))}
      <Part of="o3 m-linen g-round" x={1027} y={210} width={22} height={8} rx={0.6} transform="rotate(-24 1027 218)" />
      <Part of="o4 g-round" d="M1065 233 C1065 229 1068 227.6 1076 227 L1084 225.6 C1087 222 1090 219.6 1094 219.4 H1100 C1103 219.6 1105 222.6 1108 225.4 L1128 227.4 C1133 228.4 1135 230.4 1135 233 L1134 235 H1066 Z" />
      <path className="hr" d="M1088 225.2 L1092.4 221.2 H1095.6 V225.4 Z M1097 221.2 H1100 L1104 225.4 H1097 Z" /><path className="f-w" d="M1069 229.6 C1084 227.4 1112 227.2 1131 229.8" />
      {[1075, 1124].map(x => <g key={x}><circle className="hr" cx={x} cy="233.6" r="5" /><Part of="o4 g-ball" cx={x} cy={233.6} r={2.6} /></g>)}

      {/* poster: the hero car */}
      <Part of="o2 m-oak g-front" x={1289} y={183} width={152} height={102} rx={1} /><path className="f-h" d="M1290 183.6 H1440" />
      <Part of="cl3 m-plaster" x={1294} y={188} width={142} height={92} /><path className="f-s" d="M1294 188 H1436 V191 H1297 V280 H1294 Z" />
      <Part of="o g-front" x={1303} y={197} width={124} height={74} />
      <path className="f-d" d="M1306 240 H1328 M1304 248 H1320 M1310 232 H1326" style={{ opacity: 0.6 }} />
      <Part of="o4 g-round" d="M1310 253 C1310 248 1314 246 1326 245 L1340 243.6 C1345 238 1349 233 1355 232 H1364 C1368 233 1370 238 1373 242 L1408 245 C1416 246.4 1420 249 1420 253 L1418 254.6 H1312 Z" />
      <path className="hr" d="M1346 243 L1353.4 235 H1359 V243.4 Z M1361 235 H1364.6 L1369.4 242.8 H1361 Z" /><path className="f-w" d="M1314 248.6 C1340 245.4 1384 245 1414 248.4" />
      {[1324, 1408].map(x => <g key={x}><circle className="hr" cx={x} cy="254" r="7.4" /><Part of="o4 g-ball" cx={x} cy={254} r={3.8} /></g>)}
      <rect className="o3" x="1306" y="264" width="30" height="1.6" />
      <rect x="1294" y="188" width="142" height="92" fill="url(#g-sheen)" />
    </svg>
  );
}

/** What stands on the floor, as it mirrors in the varnish: x, width, how bright. */
const MIRROR: [number, number, string][] = [
  [58, 20, 'wd'], [84, 10, 'wd'], [408, 10, 'wd'], [424, 16, 'wd'], [456, 66, 'wd'], [582, 9, 'wd'], [634, 8, 'wd'], [680, 62, 'wd'], [778, 8, 'wd'], [828, 9, 'wd'],
  [854, 76, 'o2'], [935, 8, 'o3'], [1097, 8, 'o3'], [1122, 58, 'o'], [1252, 200, 'o2'], [1464, 122, 'wd'],
];

/** The floor: boards and a rug baked in perspective (scripts/room-materials.ts), what stands on it mirrored in the varnish, and the light that lands. */
export function Floor() {
  return (
    <svg className="rm-l" data-layer="floor" aria-hidden="true" focusable="false">
      <path className="flr" d={quad(LEFT, RIGHT, SEAM, NEAR_EDGE)} />
      <path className="rug" d={quad(1216, 1540, 546, 606)} />

      <g filter="url(#rm-soft)"><path data-r="fSun" className="patch" opacity="0" /></g>
      <ellipse data-r="fBed" cx="508" cy="572" rx="150" ry="30" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="fPend" cx="708" cy="588" rx="260" ry="54" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="fMon" cx="1010" cy="586" rx="260" ry="50" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="fLamp" cx="1340" cy="590" rx="280" ry="56" fill="url(#rm-pool)" opacity="0" />
      <ellipse data-r="fTv" cx="1430" cy="590" rx="280" ry="60" fill="url(#rm-pool)" opacity="0" />

      <ellipse data-r="fTorch" rx="230" ry="46" fill="url(#rm-pool)" opacity="0" />

      <image onError={bare} href={floor} x={WORLD[0]} y={SEAM} width={WORLD[2]} height={NEAR_EDGE - SEAM} preserveAspectRatio="none" />
      <g mask="url(#rm-mirror)">
        {MIRROR.map(([x, w, c]) => <rect key={x} className={c} x={x} y={FEET + 1} width={w} height="80" opacity="0.55" />)}
        <g data-r="fPc">{[1138, 1156].map((x, i) => <rect key={x} x={x - i * 10} y="566" width="26" height="70" fill="url(#rm-streak)" />)}</g>
      </g>
      <path d={quad(LEFT, RIGHT, SEAM, NEAR_EDGE)} fill="url(#rm-deep)" />
    </svg>
  );
}
