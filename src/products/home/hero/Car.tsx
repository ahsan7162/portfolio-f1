// The car, side-on and facing right, drawn in one 1600 x 520 space. Every part is grouped the way the car is built, so each
// can arrive, be picked and leave on its own. The panels are filled with the paint worked out for them
// (scripts/hero-materials.ts); everything else is drawn here in carbon, titanium and rubber.
// Proportions follow a current F1 car: 5.5 m long, 3.6 m wheelbase, 720 mm wheels.
//
// Ground y = 420, rear axle x = 291, front axle x = 1207, wheel radius 92. The parts are numbered in the order of the
// work, and that order runs left to right along the car: 01 Design at the rear wing, through to 05 Front end at the
// front wing, and 06 Launch on the start line ahead of it.
import type { CSSProperties, ReactNode } from 'react';
import { bare, Part as Made, stops } from '../paint';
import metal from '../room/materials/metal.avif';
import carbon from './materials/carbon.avif';
import cover from './materials/cover.avif';
import glint from './materials/glint.avif';
import mirror from './materials/mirror.avif';
import tub from './materials/tub.avif';
import wheel from './materials/wheel.avif';
import { COVER, POD, TUB } from './shape';

export const VIEW = { w: 1600, h: 520 };
export const AXLE = { rear: 291, front: 1207, y: 328, r: 92 };

/**
 * The parts, from the back of the car to the front. `layer` is the index into ME.layers the part
 * stands for; `at` is the point on the part its label points to, in drawing units.
 */
export const PARTS = [
  // Design comes first: it hangs from the rear wing, at the far left (picking it redraws the whole car as a blueprint).
  { id: 'body', layer: 0, at: [176, 268] },
  { id: 'floor', layer: 1, at: [400, 402] },
  { id: 'power', layer: 2, at: [640, 262] },
  { id: 'driver', layer: 3, at: [962, 252] },
  { id: 'wing', layer: 4, at: [1436, 398] },
  // Launch comes last, so its label sits ahead of the car, on the start line (the front wheel picks it too).
  { id: 'wheels', layer: 5, at: [1560, 410] },
] as const;
export type PartId = (typeof PARTS)[number]['id'];

const BOX = { viewBox: `0 0 ${VIEW.w} ${VIEW.h}`, 'aria-hidden': true, focusable: 'false' } as const;

/** A part: the outer group is moved by picking (CSS), the inner one by the build (GSAP). */
function Part({ id, children }: { id: PartId; children: ReactNode }) {
  return <g className="hc-part" data-part={id}><g className="hc-in">{children}</g></g>;
}
/** What a picked part shows that it does not show at rest. */
function Reveal({ id, children }: { id: PartId; children: ReactNode }) {
  return <g className="hc-rv" data-for={id}>{children}</g>;
}
/** A shut line between two panels: the gap, and the light on the edge below it. */
const Gap = ({ d }: { d: string }) => <><path className="c-gap" d={d} /><path className="c-lip" d={d} transform="translate(0.6 1.3)" /></>;
/** Quarter-turn fasteners. */
const Bolts = ({ at }: { at: [number, number][] }) => <>{at.map(([x, y]) => <g key={`${x} ${y}`}><circle className="c-bolt" cx={x} cy={y} r="2.1" /><path className="c-lip" d={`M${x - 1.3} ${y - 1} L${x + 1.3} ${y + 1}`} /></g>)}</>;
/** A row of cooling slots, `n` of them, each `dx` further on and `dy` further down. */
const Slots = ({ x, y, n, dx, dy, w = 15, h = 5 }: { x: number; y: number; n: number; dx: number; dy: number; w?: number; h?: number }) => (
  <>{Array.from({ length: n }, (_, i) => { const a = x + i * dx, b = y + i * dy; return <g key={a}><path className="c-hole" d={`M${a} ${b} l${w} ${-h * 0.7} l5 ${h * 0.8} l${-w} ${h * 0.9} Z`} /><path className="c-lip" d={`M${a + 5} ${b + h * 1} l${w} ${-h * 0.8}`} /></g>; })}</>
);
/** A tube in carbon: a suspension arm, a wing's pillar. */
const Rod = ({ d, w = 6 }: { d: string; w?: number }) => <><path className="c-rod" d={d} strokeWidth={w} /><path className="c-shine" d={d} strokeWidth={w * 0.22} transform={`translate(0 ${-w * 0.2})`} /></>;

/** The car's body, under its wheels. */
export function Body() {
  return (
    <svg className="hc-svg" {...BOX}>
      <defs>
        <linearGradient id="h-front" x1="0" y1="0" x2="0" y2="1">{stops([[0, 0.34], [0.12, 0.06], [0.6, -0.14], [1, -0.66]])}</linearGradient>
        <linearGradient id="h-plate" x1="0" y1="0" x2="0.5" y2="1">{stops([[0, 0.5], [0.3, 0.05], [0.55, -0.12], [1, -0.62]])}</linearGradient>
        <radialGradient id="h-ball" cx="0.42" cy="0.2" r="0.9">{stops([[0, 0.9], [0.16, 0.35], [0.45, -0.06], [0.8, -0.55], [1, -0.8]])}</radialGradient>
        <radialGradient id="h-shade">{stops([[0, -0.85], [0.7, -0.6], [1, 0]])}</radialGradient>
        <radialGradient id="h-rain"><stop offset="0" className="g-light" stopOpacity="0.6" /><stop offset="1" className="g-light" stopOpacity="0" /></radialGradient>
        <pattern id="h-carbon" patternUnits="userSpaceOnUse" width="19" height="19"><image onError={bare} href={carbon} width="19" height="19" /></pattern>
        <pattern id="h-metal" patternUnits="userSpaceOnUse" width="90" height="90"><image onError={bare} href={metal} width="90" height="90" /></pattern>
        <clipPath id="h-cover"><path d={COVER} /></clipPath>
        <clipPath id="h-tub"><path d={TUB} /><path d={POD} /></clipPath>
        <clipPath id="h-behind"><path d={`${TUB} ${COVER}`} /></clipPath>
      </defs>

      <Part id="floor">
        <Made of="c-carbon h-carbon h-front" d="M318 396H1168L1200 388L1208 397L1190 409H300Z" />
        {/* the diffuser, kicking up behind the rear axle, and its strakes */}
        <Made of="c-carbon h-carbon h-front" d="M318 396L300 409L236 405L150 366V352L252 374Z" />
        <path className="c-lip" d="M252 374 L236 404 M226 368 L206 391 M198 361 L178 378" /><path className="c-shine" d="M150 352.6 L252 374.6 L318 396.6 H1168 L1200 388.6" strokeWidth="1.1" />
        {/* the floor's edge, lifted off it like a second wing, and the fences that feed it */}
        <Made of="c-carbon h-carbon h-front" d="M640 394 C780 392 960 386 1076 380 L1084 385 C960 392 800 396 640 398 Z" /><path className="c-shine" d="M650 393.6 C790 391.4 960 385.6 1076 380.4" strokeWidth="1" />
        {[1086, 1112, 1138].map((x, i) => <Made key={x} of="c-carbon h-carbon h-front" d={`M${x} 397 L${x + 13} ${376 + i * 2} H${x + 26} L${x + 22} 397 Z`} />)}
        {/* the plank, and the titanium blocks that make the sparks */}
        <path className="c-plank" d="M420 410.6H1100" />{[470, 760, 1050].map(x => <rect key={x} className="c-skid" x={x} y="409" width="34" height="3" rx="1" />)}
      </Part>

      <Part id="driver">
        {/* the padded surround, then the helmet, low in the cockpit */}
        <Made of="c-pad h-front" d="M884 236 C902 230 924 236 934 252 L944 290 H896 L880 262 Z" /><path className="c-pad" d="M930 278 H1050 L1062 268 L1046 288 H930 Z" />
        <Made of="c-helmet h-ball" d="M936 266 C933 246 947 234 965 234.6 C982 235.4 991 247 990.4 262 L989 273 C987 282 979 287.6 968 288 H950 C941 286 937 278 936 266 Z" />
        <path className="c-stripe" d="M938 256 C944 243 956 237 972 237.4 L966 243.6 C954 243.4 945 249 940.6 260 Z" />
        <Made of="c-visor h-ball" d="M961 250 C971 246.6 984 250.6 990 259 L989.4 270 C979 273 967 271.6 959.4 267 C958 260 958.6 254 961 250 Z" /><path className="c-shine" d="M964.6 253.4 C972 250.8 980.6 253 986 258.4" strokeWidth="1.6" />
        <path className="c-lip" d="M948 283 H982 M944 246 l5 -4" />
        {/* the halo: titanium under a carbon fairing, from the front pillar back to the airbox */}
        <path className="c-halo" d="M1078 271C1067 240 1018 217 962 213C930 212 902 221 884 236" /><path className="c-halo-2" d="M1077 269C1066 239 1018 216 962 212C930 211 902 220 884 235" />
        <path className="c-shine" d="M1072 257 C1056 234 1012 214.4 962 210.6 C932 209.8 907 217 890 228.6" strokeWidth="1.7" /><path className="c-lip" d="M1066 262 C1050 240 1010 222.6 962 219 C936 218 912 224 896 233.6" />
        <Made of="c-carbon h-front" d="M1068 254 L1090 272 L1072 276 L1058 268 Z" />
      </Part>

      <Part id="power">
        <path className="c-body" d={COVER} /><image onError={bare} href={cover} x="318" y="164" width="566" height="236" clipPath="url(#h-cover)" />
        <g clipPath="url(#h-cover)">
          {/* bare carbon where the exhaust runs hot, cut off by a pinstripe */}
          <Made of="c-carbon h-carbon h-front" d="M300 300 L436 276 L496 400 H300 Z" /><path className="c-pin" d="M438 272 L500 402" />
          <Slots x={506} y={322} n={6} dx={20} dy={-5.6} />
        </g>
        {/* the airbox: a dark mouth with a lip, and the splitter inside it */}
        <path className="c-hole" d="M872 188 C888 196 889 226 878 237 H864 C872 224 872 202 864 188 Z" /><path className="c-shine" d="M871.6 188.6 C888 196.6 888.4 226 878 236.6" strokeWidth="1.5" /><path className="c-lip" d="M874 213 H884" />
        <Made of="c-carbon h-front" d="M799 172 L811 157 H839 L846 172 Z" /><rect className="c-hole" x="829" y="160.4" width="7" height="6" rx="1.4" /><path className="c-shine" d="M812 157.8 H838" strokeWidth="1" />
        <Made of="c-carbon h-carbon h-front" d="M668 191 L438 252 V262 L668 204 Z" /><path className="c-shine" d="M438 252.6 L668 191.6" strokeWidth="1.2" />
        <Gap d="M878 268 C770 272 640 298 462 356" /><Gap d="M748 178 C760 216 766 250 764 276" />
        <Bolts at={[[772, 184], [776, 226], [775, 262], [852, 258], [620, 292], [520, 326]]} />
        {/* exhaust */}
        <ellipse className="c-metal" cx="327" cy="326" rx="8.6" ry="11.6" /><ellipse className="c-hole" cx="325.6" cy="326" rx="5.4" ry="8.4" />
        <text className="c-number" x="690" y="272" textAnchor="middle" transform="translate(690 272) skewX(-10) translate(-690 -272)">04</text>
      </Part>

      <Part id="body">
        {/* rear crash structure and the wing's swan-neck mount */}
        <Made of="c-carbon h-carbon h-front" d="M322 340L150 350V363L322 374Z" /><path className="c-shine" d="M152 350.8 L322 340.8" strokeWidth="1" />
        <Made of="c-carbon h-carbon h-plate" d="M304 312L252 250L238 221L249 217L266 244L322 304Z" /><path className="c-shine" d="M249.6 218 L266 244.6 L321 304" strokeWidth="1.3" />
        {/* rear wing: the endplate, the flaps between, the beam wing, and the rain light */}
        <Made of="c-body-flat h-plate" d="M112 200H226C234 200 238 206 238 214V318L206 338H160V290C160 262 140 244 112 236Z" />
        <Made of="c-carbon h-carbon h-front" d="M162 306 L238 292 V318 L206 338 H160 Z" /><path className="c-pin" d="M161 306.6 L238 292.4" />
        <path className="c-shine" d="M113 200.8 H226 C233 200.8 237.2 206 237.2 214 V290" strokeWidth="1.5" />
        <path className="c-hole" d="M124 210L226 206V214L124 220ZM128 226L224 222V229L128 234Z" /><path className="c-lip" d="M124 221 L226 215 M128 235 L224 230" />
        <Slots x={172} y={262} n={4} dx={0.01} dy={8} w={40} h={3} /><Bolts at={[[230, 208], [230, 282], [168, 246]]} />
        <ellipse className="hc-rain" cx="145" cy="358" rx="34" ry="24" fill="url(#h-rain)" opacity="0.7" /><rect className="c-hole" x="140.6" y="350" width="9" height="16" rx="1.6" /><rect className="c-light" x="142" y="351.4" width="6" height="13.2" rx="1" />

        {/* the tub, the nose and the sidepod, in one piece of paint */}
        <path className="c-body" d={TUB} />
        <path className="c-pod" d={POD} /><image onError={bare} href={tub} x="556" y="256" width="936" height="144" clipPath="url(#h-tub)" />
        {/* the arms: what shows either side of the wheels */}
        <Rod d="M1207 300 L1122 291 M1207 300 L1288 302" /><Rod d="M1207 356 L1116 373 M1207 356 L1292 366" w={5} />
        <Rod d="M291 300 L374 295 M291 300 L208 306" /><Rod d="M291 356 L388 373 M291 356 L198 362" w={5} />
        {/* the dark chin, a carbon lower band, and the nose's tip */}
        <Made of="c-carbon h-carbon h-front" d="M1206 374C1262 374 1380 378 1486 378L1480 371C1380 365 1270 360 1206 360Z" />
        <Made of="c-carbon h-carbon h-front" d="M880 380H1188L1168 396H880Z" /><path className="c-pin" d="M1006 379.6 H1190" />
        <path className="c-hole" d="M1452 357.4 C1466 361.6 1478 366 1486 370 L1487 378 L1462 377.6 Z" />
        <Gap d="M1212 292 C1209 316 1208 344 1209 372" /><Gap d="M1066 270 C1072 300 1090 330 1098 379" /><Gap d="M1240 298 C1290 312 1340 324 1384 337" />
        <Bolts at={[[1222, 304], [1220, 352], [1110, 290], [1116, 364], [1198, 296]]} />
        <text className="c-name" x="800" y="371" transform="translate(800 371) skewX(-10) translate(-800 -371)">AHSAN</text>
        <text className="c-number c-number--nose" x="1342" y="352" textAnchor="middle" transform="rotate(13 1342 352)">04</text>
        <path className="c-fine" d="M1296 316V298M1272 309V295M1284 312.6V301" />
        {/* a mirror on its stalk */}
        <Rod d="M1036 270 L1041 254" w={3} /><Made of="c-body-flat h-plate" d="M1022 246 C1024 241.6 1030 241 1052 242.4 C1056 243 1056.6 246 1056 250 C1055 255 1052 256.6 1046 256.4 L1026 255 C1021.6 254 1020.6 250 1022 246 Z" />
        {/* the sidepod's inlet, its gills, and the shade under its roll */}
        <path className="c-hole" d="M1011 299L1019 349L991 354C982 335 982 315 990 299Z" /><path className="c-shine" d="M989.6 299.6 C981.6 315 981.8 335 990.6 353.6" strokeWidth="1.6" /><path className="c-lip" d="M996 312 H1013 M995 324 H1015 M996 336 H1016" />
        <Slots x={760} y={318} n={6} dx={23} dy={-1.8} w={16} h={4.4} />
        <Gap d="M982 324C900 322 800 327 700 342" /><Bolts at={[[968, 306], [900, 304], [724, 326]]} />
        {/* the wheels shade the bodywork behind them */}
        <g clipPath="url(#h-behind)"><circle cx={AXLE.front} cy={AXLE.y + 6} r="124" fill="url(#h-shade)" /><circle cx={AXLE.rear} cy={AXLE.y + 6} r="124" fill="url(#h-shade)" /></g>
      </Part>

      <Part id="wing">
        <Made of="c-carbon h-carbon h-front" d="M1438 372H1452L1458 396H1432Z" />
        {/* the mainplane in carbon, three painted flaps over it, and the slots between them */}
        <Made of="c-carbon h-carbon h-front" d="M1506 399C1470 392 1420 392 1388 396V404L1506 406Z" /><path className="c-shine" d="M1389 396.4 C1420 392.6 1470 392.6 1504 399" strokeWidth="1" />
        <Made of="c-body-flat h-front" d="M1500 390C1462 380 1430 377 1396 378L1394 386C1430 385 1462 388 1498 397Z" />
        <Made of="c-body-flat h-front" d="M1476 376C1448 366 1424 363 1398 363L1396 371C1424 371 1448 374 1474 383Z" />
        <Made of="c-body-flat h-front" d="M1452 362C1434 354 1418 351 1400 350L1398 358C1418 359 1434 362 1450 369Z" />
        <path className="c-shine" d="M1398 378.4 C1430 377.6 1462 380.8 1498 390 M1399 363.4 C1424 363.6 1448 366.8 1474 376 M1401 350.4 C1418 351.4 1434 354.6 1450 362" strokeWidth="1.1" />
        {/* endplate, nearest the eye, on its footplate */}
        <Made of="c-body-flat h-plate" d="M1388 371L1470 381C1493 385 1506 394 1509 406H1386Z" /><path className="c-shine" d="M1389 371.6 L1470 381.6 C1491 385.4 1504 393 1508 404" strokeWidth="1.3" />
        <Made of="c-carbon h-carbon h-front" d="M1380 402 H1512 L1514 407 H1378 Z" /><path className="c-hole" d="M1404 384 L1440 387.4 V391.4 L1404 389 Z" /><Bolts at={[[1396, 378], [1396, 396], [1486, 398]]} />
      </Part>

      {/* before its light is on, the car is only a shape */}
      <g className="hc-dusk"><path d={COVER} /><path d={TUB} /><path d={POD} /><path d="M112 200H226C234 200 238 206 238 214V318L206 338H160V290C160 262 140 244 112 236Z M1386 350H1510V407H1386Z M936 234H991V288H936Z" /></g>
    </svg>
  );
}

/** What turns: the cover's blades and bolts, the marking on the tyre, the nut. The light on the wheel stays still behind it. */
function Turning({ id }: { id: string }) {
  return (
    <svg className="hc-spin" viewBox="-94 -94 188 188" aria-hidden="true" focusable="false">
      <circle r="92" className="b-only" /><circle r="60" className="b-only" />
      {/* the sidewall marking: two arcs and the lettering between them, so the turn of the wheel can be seen */}
      <circle r="76" className="c-wall" strokeDasharray="100 138.76" strokeDashoffset="-20" />
      <defs><path id={id} d="M-73 0 A73 73 0 0 1 73 0" /></defs>
      {[0, 180].map(a => <text key={a} className="c-side" transform={`rotate(${a + 72})`} textAnchor="middle"><textPath href={`#${id}`} startOffset="50%">AHSAN 04</textPath></text>)}
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 36})`}><path className="c-hole" d="M-3.4 -25 L-6.4 -48.6 C-3 -50.6 5 -50.6 8.4 -48 L2.6 -25 Z" opacity="0.72" /><path className="c-shine" d="M8.4 -48 L2.6 -25" strokeWidth="1.1" /><circle className="c-bolt" cx="12.8" cy="-51.4" r="1.6" /></g>
      ))}
      <circle r="21" className="c-hub" /><circle r="13.4" className="c-nut" /><path d="M0 -8.5 7.4 -4.2V4.2L0 8.5 -7.4 4.2V-4.2Z" className="c-hole" /><path className="c-shine" d="M-7.4 -4.2 L0 -8.5 L7.4 -4.2" strokeWidth="1" />
    </svg>
  );
}

/** The wheels: layers of their own, so they turn without the car being drawn again. */
export function Wheels() {
  return (
    <div className="hc-part hc-wheels" data-part="wheels">
      {[AXLE.rear, AXLE.front].map((x, i) => (
        <div key={x} className="hc-wheel" data-front={i ? '' : undefined} style={{ '--wheel-x': `${((x - 94) / VIEW.w) * 100}%`, '--wheel-y': `${((AXLE.y - 94) / VIEW.h) * 100}%`, '--wheel-w': `${(188 / VIEW.w) * 100}%` } as CSSProperties}>
          {/* nested, one per mover: picked (CSS), fitted (the build), wheelspin (CSS), turning (the build and the launch) */}
          <div className="hc-pop"><div className="hc-seat"><img onError={bare} src={wheel} alt="" width="564" height="564" decoding="async" /><div className="hc-rev"><Turning id={`hc-tw${i}`} /></div></div></div>
        </div>
      ))}
    </div>
  );
}

/** Under the car: its reflection in the sealed floor, and the dark where it meets it. */
export function Under() {
  return (
    <svg className="hc-svg hc-under" {...BOX}>
      <image onError={bare} href={mirror} x="60" y="420" width="1480" height="128" preserveAspectRatio="none" />
      <ellipse cx="790" cy="420" rx="620" ry="13" fill="url(#h-shade)" opacity="0.8" />
      {[AXLE.rear, AXLE.front].map(x => <ellipse key={x} cx={x} cy="421" rx="66" ry="8" fill="url(#h-shade)" />)}
    </svg>
  );
}

/** The light the pointer carries, on the paint. */
export const Glint = () => <img className="hc-glint" onError={bare} src={glint} alt="" width="1761" height="354" decoding="async" />;

/** The first sketch: the car's outline, drawn before any of it is built. */
export function Sketch() {
  return (
    <svg className="hc-svg hc-sketch" {...BOX}>
      <path pathLength={1} d={COVER} /><path pathLength={1} d={TUB} /><path pathLength={1} d={POD} />
      <path pathLength={1} d="M112 200H226C234 200 238 206 238 214V318L206 338H160V290C160 262 140 244 112 236Z" /><path pathLength={1} d="M1388 371L1470 381C1493 385 1506 394 1509 406H1386Z" />
      <path pathLength={1} d="M1078 271C1067 240 1018 217 962 213C930 212 902 221 884 236" /><path pathLength={1} d="M150 366 L236 405 L300 409 H1190" />
      <circle pathLength={1} cx={AXLE.rear} cy={AXLE.y} r="92" /><circle pathLength={1} cx={AXLE.front} cy={AXLE.y} r="92" /><circle pathLength={1} cx={AXLE.rear} cy={AXLE.y} r="58" /><circle pathLength={1} cx={AXLE.front} cy={AXLE.y} r="58" />
    </svg>
  );
}

/** The drawing sheet behind the car, for when Design is picked. */
export function Sheet() {
  return (
    <svg className="hc-svg hc-sheet" {...BOX}>
      <defs><pattern id="hc-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" className="b-grid" /></pattern></defs>
      <Reveal id="body">
        <rect className="b-ground" x="-1200" y="-1200" width="4000" height="2400" /><rect className="b-sheet" x="40" y="96" width="1520" height="324" fill="url(#hc-grid)" />
        <g className="b-dim">
          <path pathLength={1} d="M112 126V150M112 138H1506M1506 126V150" />
          <rect x="747" y="128" width="124" height="20" className="b-gap" />
          <text x="809" y="143" textAnchor="middle">5 500 mm</text>
          <path pathLength={1} d="M291 432V452M291 442H1207M1207 432V452" />
          <rect x="669" y="432" width="160" height="20" className="b-gap" />
          <text x="749" y="447" textAnchor="middle">wheelbase 3 600</text>
          <path pathLength={1} d="M54 172H82M68 172V420" />
          <text x="58" y="300" textAnchor="middle" transform="rotate(-90 58 300)">950</text>
          <text x="1207" y="212" textAnchor="middle">Ø 720</text>
          <path pathLength={1} d="M1207 220V236" />
        </g>
      </Reveal>
    </svg>
  );
}

/** Over the car: what the picked parts reveal, where the pointer picks them, and the lines up from their labels. */
export function Over() {
  return (
    <svg className="hc-svg hc-over" {...BOX}>
      {/* Front end, picked: the air, from the wing back over the whole car */}
      <Reveal id="wing">
        <g className="r-air">
          <path d="M1590 332C1480 324 1380 302 1260 270C1150 242 1080 196 960 176C860 160 760 158 640 188C520 218 400 246 250 188C200 170 140 168 30 170" />
          <path d="M1590 358C1500 354 1420 342 1320 316C1220 294 1120 258 1040 246C940 232 900 292 760 286C600 280 420 300 300 280C220 268 140 262 30 264" />
          <path d="M1590 386C1500 386 1440 372 1380 372C1300 372 1260 384 1180 384C1000 384 700 384 420 372C320 368 200 350 30 338" />
          <path d="M1590 414C1400 416 1000 416 600 416C400 416 250 408 30 394" />
        </g>
      </Reveal>
      {/* Back end, picked: what sits under the engine cover */}
      <Reveal id="power">
        <g className="r-engine">
          {/* radiator, in the sidepod: fins in a frame */}
          <Made of="r-metal h-metal h-front" d="M898 300H988L966 377H875Z" /><path className="c-hole" d="M905 306H980L961 371H883Z" /><path className="r-fins" d={Array.from({ length: 17 }, (_, i) => `M${907.5 + i * 4.4} 306 l-21.6 65`).join(' ')} />
          {/* gearbox, tapering back to the rear axle: a ribbed casting */}
          <Made of="r-metal h-metal h-front" d="M566 298L352 319V373L566 388Z" /><Made of="h-roll" d="M566 298 L500 304.6 V383.4 L566 388 Z M500 304.6 L430 311.4 V378.6 L500 383.4 Z M430 311.4 L352 319 V373 L430 378.6 Z" />
          {[0, 1, 2, 3, 4].map(i => <Made key={i} of="r-metal h-round" x={362} y={327 + i * 9} width={196} height={3.4} rx={1.6} />)}
          <path className="c-gap" d="M500 304V384M430 311V379" /><Bolts at={[[508, 311], [508, 377], [438, 318], [438, 371], [558, 305], [558, 381], [362, 325], [362, 368]]} />
          {/* the V6: the block, its cam cover, three ports, and the carbon plenum on top */}
          <Made of="r-metal h-metal h-front" d="M592 300H798L804 306V376H586V306Z" /><Made of="r-metal h-metal h-round" d="M604 276 C604 271 608 268 614 268 H776 C782 268 786 271 786 276 V302 H604 Z" /><Made of="c-carbon h-carbon h-front" d="M628 238H762L774 272H616Z" /><path className="c-shine" d="M629 238.8 H761 M606 273 C607 270 610 269 614 269 H776" strokeWidth="1.2" />
          <path className="c-gap" d="M604 302H786M660 306V374M728 306V374" /><path className="r-fins" d="M612 280V298M620 280V298M628 280V298M762 280V298M770 280V298M778 280V298M596 368H650M670 368H718M738 368H796" />
          {[626, 694, 762].map(x => <g key={x}><Made of="r-metal h-ball" cx={x} cy={338} r={17} /><circle className="c-hole" cx={x} cy="338" r="10.4" /><path className="c-shine" d={`M${x - 14} 330 A16.4 16.4 0 0 1 ${x + 6} 322.6`} strokeWidth="1.2" /></g>)}
          <Bolts at={[[596, 312], [796, 312], [660, 285], [694, 285], [728, 285], [642, 246], [696, 246], [750, 246]]} />
          {/* intake duct from the airbox */}
          <Rod d="M868 212C846 224 806 228 770 246" w={13} />
          {/* turbo, its manifold, and the exhaust running out the back */}
          {['M640 244C620 226 590 240 566 268', 'M690 244C650 214 600 232 560 266', 'M740 244C690 200 610 222 556 264'].map(d => <g key={d}><path className="r-pipe" d={d} /><path className="c-shine" d={d} strokeWidth="1.4" transform="translate(0 -1.8)" /></g>)}
          <path className="r-pipe r-pipe--big" d="M528 276C490 268 450 286 410 304L336 324" /><path className="c-shine" d="M528 272.6C490 264.6 450 282.6 410 300.6L336 320.6" strokeWidth="1.8" />
          <Made of="r-metal h-ball" cx={548} cy={288} r={25} /><circle className="c-hole" cx="548" cy="288" r="14" />
          <path className="c-shine" d={Array.from({ length: 9 }, (_, i) => { const a = (i * 2 * Math.PI) / 9; return `M${(548 + 4 * Math.cos(a)).toFixed(1)} ${(288 + 4 * Math.sin(a)).toFixed(1)} Q${(548 + 9 * Math.cos(a + 0.2)).toFixed(1)} ${(288 + 9 * Math.sin(a + 0.2)).toFixed(1)} ${(548 + 12 * Math.cos(a + 0.7)).toFixed(1)} ${(288 + 12 * Math.sin(a + 0.7)).toFixed(1)}`; }).join(' ')} strokeWidth="1.3" />
        </g>
      </Reveal>
      {/* Architecture, picked: the points everything bolts to */}
      <Reveal id="floor">
        <g className="r-bolts">
          <path d="M420 398V430M600 398V430M780 398V430M960 398V430M1120 398V430" />
          <circle cx="420" cy="396" r="5" /><circle cx="600" cy="396" r="5" /><circle cx="780" cy="396" r="5" /><circle cx="960" cy="396" r="5" /><circle cx="1120" cy="396" r="5" />
        </g>
      </Reveal>
      {/* AI, picked: what the driver hears, and where the driver is looking */}
      <Reveal id="driver">
        <g className="r-signal">
          <path d="M939.5 161A26 26 0 0 1 984.5 161" /><path d="M923.9 152A44 44 0 0 1 1000.1 152" /><path d="M908.3 143A62 62 0 0 1 1015.7 143" />
        </g>
        <path className="r-sight" pathLength={1} d="M992 200L1540 384" />
        <g className="r-reticle"><circle cx="1552" cy="388" r="12" /><path d="M1552 370V378M1552 398V406M1534 388H1542M1562 388H1570" /></g>
      </Reveal>

      {/* where the pointer picks each part: these never move, so a lifted part cannot slip out from under it */}
      <g className="hc-hits">
        <path data-hit="floor" d="M300 386H1200V414H300Z" />
        {/* Design is picked at the rear wing only. The sidepod belongs to Back end (the radiator is under it); the nose belongs to Front end. */}
        <path data-hit="body" d="M104 194H244V346H104Z" />
        <path data-hit="power" d="M330 310L520 248L790 168L876 194L882 290H1022V386H560L420 374L322 344Z" />
        <path data-hit="driver" d="M882 196H1086V288H882Z" />
        <path data-hit="wing" d="M1380 336H1514V412H1380ZM1090 270L1500 364V388H1090Z" />
        {/* Launch is picked at the front wheel only; the rear wheel picks nothing, not even the parts behind it */}
        <circle className="hc-dead" cx={AXLE.rear} cy={AXLE.y} r="96" />
        <circle data-hit="wheels" cx={AXLE.front} cy={AXLE.y} r="96" />
        <path data-hit="wheels" d="M1530 392H1592V426H1530Z" />
      </g>
    </svg>
  );
}

/** The line from each label up to its part, drawn when that part is picked. It stays behind when the car leaves. */
export const Leads = () => (
  <svg className="hc-svg hc-leads" {...BOX}>
    {PARTS.map(p => <g className="hc-lead" data-for={p.id} key={p.id}><path pathLength={1} d={`M${p.at[0]} 446V${p.at[1]}`} /><circle cx={p.at[0]} cy={p.at[1]} r="4" /></g>)}
  </svg>
);
