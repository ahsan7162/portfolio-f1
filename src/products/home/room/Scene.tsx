// The room's middle layer, drawn once: the furniture, with me (Me.tsx) and the cat (Cat.tsx) among it. The wall and
// the floor are in Set.tsx, and what everything is made of in materials.tsx.
// Nothing here moves by itself: day.ts drives every part marked data-r (a part) or data-j (a joint of the character,
// rotated about the point in data-at).
import { Cat } from './Cat';
import type { Act } from './day';
import { dice, Part } from '../paint';
import { Fold, Wisp } from './materials';
import { foreArm, hand, head, shin, shoe, thigh, torso, upperArm } from './Me';
import { CLAUDE, CODE, CODE_STEP, CODE_TOP, CODEX, VP } from './plan';

const LINES = CODE.flatMap(([indent, w], i) => (w ? [{ indent, w: w * 0.8, y: CODE_TOP + i * CODE_STEP }] : []));

const said = (line: string) => (line.startsWith('●') ? 'ink-dim' : 'ink');

/** A fan's six blades, for the PC (rotated as one by day.ts). */
function blades(cx: number, cy: number, r: number) {
  const at = (rad: number, a: number) => `${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`;
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    return `M${at(3.6, a - 0.3)} Q${at(r * 0.72, a - 0.05)} ${at(r, a + 0.35)} Q${at(r * 0.5, a + 0.5)} ${at(3.6, a + 0.42)} Z`;
  }).join(' ');
}

/**
 * The top and the side of a box whose front is drawn flat, going back to `depth` (1 is the front) toward the eye.
 * `eye` is where the camera stands in the shot the box is mostly seen in: the side it shows depends on it.
 */
function Solid({ x1, x2, y, foot, eye, depth, of = 'm-oak' }: { x1: number; x2: number; y: number; foot: number; eye: number; depth: number; of?: string }) {
  const bx = (x: number) => (eye + (x - eye) * depth).toFixed(1), by = (v: number) => (VP[1] + (v - VP[1]) * depth).toFixed(1);
  const side = x1 > eye ? x1 : x2 < eye ? x2 : 0;
  return (
    <>
      <Part of={`top ${of}`} d={`M${x1} ${y} L${x2} ${y} L${bx(x2)} ${by(y)} L${bx(x1)} ${by(y)} Z`} />
      {side > 0 && foot > y && <Part of={`side ${of}`} d={`M${side} ${y} L${bx(side)} ${by(y)} L${bx(side)} ${by(foot)} L${side} ${foot} Z`} />}
    </>
  );
}
/** The transform that puts a shape further back, seen from `eye`. */
const further = (eye: number, depth: number) => `translate(${eye} ${VP[1]}) scale(${depth}) translate(${-eye} ${-VP[1]})`;

const BLANKET_ON = 'M176 470 C180 444 200 430 236 428 C286 426 334 432 374 436 C402 438 422 448 428 466 L430 500 L176 500 Z';
const BLANKET_OFF = 'M168 470 C214 452 262 476 316 458 C356 446 396 462 428 466 L430 500 L168 500 Z';

/** The things in the room you can click to skip to their part of the day: x, y, width, height. */
const SPOTS: { act: Act; name: string; box: [number, number, number, number] }[] = [
  { act: 'sleep', name: 'Sleep', box: [50, 400, 395, 165] },
  { act: 'eat', name: 'Eat', box: [575, 380, 270, 185] },
  { act: 'code', name: 'Code', box: [850, 280, 268, 285] },
  { act: 'play', name: 'Play', box: [1118, 436, 66, 129] },
  { act: 'watch', name: 'Watch', box: [1244, 386, 212, 179] },
  { act: 'watch', name: 'Watch', box: [1462, 286, 128, 96] },
  { act: 'play', name: 'Play', box: [1440, 474, 152, 91] },
];

/** Rice: single grains over the mound, in three tones. It fills an oval 24 wide and 22 high about (712, 424). */
const RICE = (() => {
  const die = dice(31), tones = ['', '', ''];
  for (let i = 0; i < 190; i++) {
    const a = -Math.PI * die(), r = Math.sqrt(die()), x = 712 + 24.4 * r * Math.cos(a), y = 423.4 + 21.4 * r * Math.sin(a), t = (die() - 0.5) * 2.4;
    tones[i % 3] += `M${x.toFixed(1)} ${y.toFixed(1)} l${(2.5 * Math.cos(t)).toFixed(1)} ${(1.5 * Math.sin(t)).toFixed(1)} `;
  }
  return tones;
})();

/** A dining chair, facing right. */
const chair = (
  <>
    <Part of="wd m-oakv f-tube" d="M581 405 C583 401.6 590 401.6 591.8 405 L593 470 L592 500 L589.6 560 H583.6 L582 500 L582.4 470 Z" />
    <Part of="wd m-oak g-round" x={588} y={531} width={48} height={3.6} rx={1} />
    <Part of="wd m-oakv f-tube" d="M634 507 H642.4 L640 560 H635.4 Z" />
    <Part of="wd m-oak g-round" d="M582 499 H644.4 V505 C644 507.6 641 508.4 638 508.4 H588 C584 508.4 582 507.4 582 505 Z" />
    <Part of="o3 m-leather g-round" d="M585.6 500 C584.4 494 588 491.4 596 491 H632 C640 491.2 643.4 494 642.4 500 Z" /><path className="f-st" d="M587 497.8 H641.4" style={{ strokeWidth: 0.7 }} />
    <Part of="o3 m-leather f-tube" d="M591.4 409 C595.4 409.6 596.8 414 596.6 422 L595.6 450 C595 456 593.6 458 591.8 458 Z" />
  </>
);

export function Scene({ onSpot }: { onSpot: (act: Act) => void }) {
  return (
    <svg className="rm-l" data-layer="mid" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="rm-on"><path d={BLANKET_ON} /></clipPath>
        <clipPath id="rm-off"><path d={BLANKET_OFF} /><rect x="86" y="446" width="76" height="26" rx="13" /></clipPath>
      </defs>
      {/* Pointer only: the buttons in the bar are the same skips for keyboards and screen readers. */}
      {SPOTS.map(({ act, name, box: [x, y, width, height] }) => <rect key={x} className="rm-spot" data-cursor={name} x={x} y={y} width={width} height={height} rx="8" onClick={() => onSpot(act)} />)}

      {/* pendant over the table: spun metal */}
      <line className="wire" x1="700" y1="120" x2="700" y2="252" />
      <Part of="o3 m-metalv g-cyl" x={694.6} y={250} width={10.8} height={11} rx={1.4} />
      <Part of="o3 m-metal g-dome" d="M664 285 C664.6 268.6 680 259.4 700 259.4 C720 259.4 735.4 268.6 736 285 Z" /><path className="f-h" d="M664.6 284.4 H735.4" />
      <ellipse className="o" cx="700" cy="285.4" rx="36" ry="2.8" />
      <circle data-r="bulb" className="sun" cx="700" cy="288" r="5" opacity="0" />
      <circle className="o4" cx="700" cy="288" r="5" opacity="0.5" /><circle cx="700" cy="288" r="5" fill="url(#g-ball)" opacity="0.6" />

      <path data-r="pendCone" d="M670 285 L730 285 L812 432 L588 432 Z" fill="url(#rm-beam)" opacity="0" />

      {/* floor lamp behind the couch */}
      <path className="wire" d="M1238 552 L1238 262 C1238 222 1290 206 1322 238" style={{ strokeWidth: 3.6 }} /><path className="f-w" d="M1237.2 550 L1237.2 262 C1237.2 221 1289 205 1320 236" style={{ strokeWidth: 0.9 }} />
      <Part of="o3 m-metal g-dome" d="M1299 261 C1299.6 246 1310 237 1323 237 C1336 237 1346.4 246 1347 261 Z" /><path className="f-h" d="M1299.6 260.4 H1346.4" />
      <ellipse className="o" cx="1323" cy="261.2" rx="24" ry="2.2" />
      <circle data-r="floorBulb" className="sun" cx="1323" cy="261" r="5" opacity="0" />
      <ellipse className="f-ao" cx="1238" cy="557" rx="27" ry="9" />
      <Part of="o2 m-metal g-dome" d="M1218 560 C1218 554.4 1228 552.6 1238 552.4 C1248 552.6 1258 554.4 1258 560 Z" />

      {/* bed */}
      <ellipse className="f-ao" cx="250" cy="557" rx="220" ry="12" />
      <Solid x1={60} x2={77} y={402} foot={556} eye={520} depth={0.88} of="m-oakv" />
      <Solid x1={74} x2={426} y={470} foot={470} eye={520} depth={0.88} of="m-linen" />
      <Solid x1={424} x2={440} y={462} foot={556} eye={520} depth={0.88} of="m-oakv" />
      <rect className="side" x="99" y="512" width="8" height="24" /><rect className="side" x="416" y="512" width="8" height="24" />
      <Part of="wd m-oakv f-tube" d="M58 403 C60 399.4 76 399.4 78 403 V560 H58 Z" /><path className="f-h" d="M59.4 402 C64 400 72 400 76.6 402" /><path className="f-st" d="M73.6 404 V558" style={{ strokeWidth: 0.7 }} />
      <Part of="wd m-oakv f-tube" x={424} y={460} width={16} height={100} rx={1.6} /><path className="f-h" d="M425 460.6 H439" />
      <Part of="wd m-oakv f-tube" d="M84 515 H94 L92.4 560 H85.6 Z M408 515 H418 L416.4 560 H409.6 Z" />
      <Part of="wd m-oak g-round" x={70} y={498} width={362} height={18} rx={1} /><path className="f-h" d="M71 498.6 H431" />
      <Part of="o3 m-linen g-round" x={74} y={466} width={352} height={34} rx={7} />
      <path className="f-st" d="M76 473 H424 M76 494 H424" style={{ strokeWidth: 0.8 }} /><path className="f-w" d="M78 472 H422 M78 493 H422" style={{ opacity: 0.4 }} />
      <Part of="cl3 m-linen g-cush" d="M87 471 C83 463 83 450 91 446.6 C104 442.4 144 442 156 446 C165 449.4 165 463 161 471.6 C140 474.6 106 474.6 87 471 Z" />
      <Fold d="M98 450 C104 456 106 462 104 470 M150 450 C146 456 144 462 147 470 M114 447 C116 452 124 454 132 452" w={5} />
      <g data-r="blanketOff" opacity="0">
        <Part of="cl3 m-knit g-round" d={BLANKET_OFF} />
        <Fold d="M200 462 C220 470 236 486 240 499 M262 470 C270 480 292 486 300 498 M330 458 C334 472 356 482 360 497 M392 462 C388 474 396 488 404 496" w={9} />
        <Fold lit d="M214 458 C236 466 252 480 256 494 M344 454 C350 468 370 478 376 492" w={7} />
        <g clipPath="url(#rm-off)"><path data-r="bedSunA" className="patch" opacity="0" /></g>
      </g>

      {/* bedside: alarm clock and a lamp */}
      <ellipse className="f-ao" cx="489" cy="557" rx="43" ry="9" />
      <Part of="o4 m-metalv g-cyl" x={461} y={555} width={4.4} height={5} /><Part of="o4 m-metalv g-cyl" x={512.6} y={555} width={4.4} height={5} />
      <Solid x1={454} x2={524} y={479} foot={556} eye={560} depth={0.9} />
      <Part of="wd m-oak g-front" x={457} y={482} width={64} height={74} rx={0.8} />
      <Part of="wd m-oak g-round" x={454} y={478} width={70} height={5} rx={0.8} /><path className="f-h" d="M455 478.6 H523" />
      <path className="f-gap" d="M458 507 H520 M458 531.6 H520" /><path className="f-h" d="M458 508 H520 M458 532.6 H520" />
      {[495, 519.4, 543.6].map(y => <g key={y}><ellipse cx="489.6" cy={y + 1.8} rx="4.4" ry="2.4" fill="url(#g-soft)" /><Part of="o4 g-ball" cx={489} cy={y} r={2.5} /></g>)}
      <g data-r="alarm">
        <Part of="o g-round" x={463} y={456} width={42} height={22} rx={4} /><rect className="hr" x="466" y="459" width="36" height="15.6" rx="2" /><path className="f-h" d="M467 456.6 H501" />
        <text data-r="digits" className="txt" x="484" y="471" fontSize="10.5" textAnchor="middle">01:30</text>
        <rect x="466" y="459" width="36" height="15.6" rx="2" fill="url(#g-sheen)" opacity="0.6" />
        <path data-r="ring" className="ink-line" d="M460 452 L454 446 M508 452 L514 446 M484 448 L484 440" opacity="0" />
      </g>
      <Part of="o3 m-plaster g-pot" d="M505.6 478 C501.6 471 504 464 509.8 460.6 L510.4 449 H513.6 L514.2 460.6 C520 464 522.4 471 518.4 478 Z" />
      <Part of="o4 m-linen f-tube" d="M497.6 449 L526.4 449 L520.6 430 L503.4 430 Z" /><path className="f-h" d="M503.6 430.6 H520.4 M498.4 447.4 H525.8" />
      <ellipse className="o" cx="512" cy="449" rx="14.2" ry="1.3" />

      {/* dining */}
      <ellipse className="f-ao" cx="612" cy="557" rx="45" ry="9" /><ellipse className="f-ao" cx="807" cy="557" rx="45" ry="9" /><ellipse className="f-ao" cx="711" cy="557" rx="40" ry="9" />
      <g transform={further(706, 0.9)} opacity="0.9"><path className="side" d="M582.5 406 H592 V560 H584 Z M634 508 H642 L641 560 H635 Z M828 406 H837 V560 H830 Z M778 508 H786 L785 560 H779 Z" /></g>
      <Solid x1={584} x2={642} y={497} foot={497} eye={706} depth={0.9} of="m-leather" /><Solid x1={778} x2={836} y={497} foot={497} eye={706} depth={0.9} of="m-leather" />
      <Solid x1={581} x2={592} y={404} foot={430} eye={706} depth={0.9} of="m-oakv" /><Solid x1={827} x2={838} y={404} foot={430} eye={706} depth={0.9} of="m-oakv" />
      {chair}<g transform="translate(1419 0) scale(-1 1)">{chair}</g>
      <Part of="o3 m-metalv g-cyl" d="M707.4 439 H714.6 L716.6 549 H705.4 Z" />
      <Part of="o3 m-metal g-dome" d="M675 560 C678 552 698 548 711 547.6 C724 548 744 552 747 560 Z" /><path className="f-h" d="M676 559.4 H746" />
      <Solid x1={652} x2={770} y={429} foot={429} eye={706} depth={0.88} />
      <Part of="wd m-oak g-round" x={649} y={428} width={124} height={10} rx={1.4} /><path className="f-h" d="M650 428.6 H772" />
      {/* a glass of water */}
      <ellipse cx="759" cy="428.6" rx="14" ry="2.4" fill="url(#g-soft)" />
      <path className="water" d="M750.4 411 H767.6 L769 424 Q769 426 767 426 H751 Q749 426 749 424 Z" /><ellipse className="water" cx="759" cy="411" rx="8.6" ry="1.3" />
      <path d="M749.6 399 H768.4 L770 426 Q770 428.4 767.6 428.4 H750.4 Q748 428.4 748 426 Z" fill="url(#g-tumbler)" /><ellipse className="f-w" cx="759" cy="399.4" rx="9.4" ry="1.5" /><path className="f-w" d="M749.4 426.6 Q759 428.4 768.6 426.6" />
      {/* biryani */}
      <ellipse cx="712" cy="430" rx="42" ry="3" fill="url(#g-soft)" />
      <g data-r="rice">
        <Part of="sk2 g-cush" d="M685 425 C688 409 699 401.4 712 401 C725 401.4 736 409 739 425 Z" />
        {RICE.map((d, i) => <path key={d} className={['grain', 'grain grain-lit', 'grain grain-deep'][i]} d={d} />)}
        <Part of="wd g-cush" d="M714 406 C720 398.6 731 400 732.6 408 C733 414.6 726 418 719.6 415.4 C715 413.4 712.4 409.4 714 406 Z" /><Part of="cl2 g-ball" cx={715} cy={404.4} r={2.2} />
        <Part of="wd g-cush" d="M694 415 C697 410.6 703 411.4 703.6 415.6 C703 419.6 696 420 694 415 Z" />
        <path className="leaf" d="M698 406.4 C700.4 401.6 706.6 401 708.6 404.6 C705.6 407.4 701.4 407.6 698 406.4 Z M722 419 C725 416.4 729 416.6 730.6 419 C728 421 724.6 421 722 419 Z" /><path className="f-w" d="M699.6 405.8 L707.4 404.6 M723.4 418.8 H729.6" />
      </g>
      <Part of="cl2 g-pot" d="M674 423.6 H750 C749 427.4 745 429.4 738 430.2 H686 C679 429.4 675 427.4 674 423.6 Z" /><path className="f-w" d="M674.6 424 H749.4" style={{ strokeWidth: 0.9 }} /><path className="f-st" d="M680 427.4 C700 428.8 724 428.8 744 427.4" style={{ strokeWidth: 0.6 }} />
      <g data-r="steamA"><Wisp d="M700 398 C694 388 708 382 702 368 M716 396 C710 386 723 378 717 362 M728 399 C723 391 733 386 729 376" /></g>

      {/* desk chair */}
      <ellipse className="f-ao" cx="892" cy="557" rx="54" ry="13" />
      <Part of="o m-leather f-tube" d="M850 384 C846 364 852 352 866 352 C879 352 885 361 884 377 L880 468 C879 482 873 491 862 492 L857 492 C853 462 852 420 850 384 Z" />
      <Fold d="M851 398 C860 404 874 404 883 398 M852 432 C860 437 874 437 881 432 M855 462 C862 466 872 466 880 462" w={5} /><Fold lit d="M880 366 C882 398 879 440 875 472" w={5} />
      <path className="f-tack" d="M871 354 C878 360 879.6 368 879 380 L875.4 466 C874.6 478 870 486 862.6 489.6" /><path className="f-w" d="M855 362 C858.4 355 872 353.6 879.4 360" />
      <Part of="o3 m-metalv g-cyl" x={887} y={504} width={10} height={22} rx={1} /><Part of="o4 m-metalv g-cyl" x={889.4} y={525} width={5.2} height={19} />
      <Part of="o m-leather g-round" d="M851 500 C848.6 494 853 490.6 862 490.6 H918 C930 490.8 936.6 494 936 499 C935 505.4 929 507.4 920 507.4 H862 C855 507.4 852 505 851 500 Z" /><path className="f-tack" d="M853.6 501 C872 503 916 503 933.6 500" />
      <Part of="o3 m-metal g-round" d="M853 549 C864 543 882 540.4 892 540 C902 540.4 920 543 931 549 V552.4 H853 Z" /><path className="f-h" d="M856 547.6 C868 542.6 882 540.8 892 540.6 C902 540.8 916 542.6 928 547.6" />
      {[860, 892, 924].map(x => <g key={x}><Part of="o g-ball" cx={x} cy={555} r={5.2} /><circle className="o4" cx={x} cy="555" r="1.5" /></g>)}

      {/* desk, seen from its side */}
      <ellipse className="f-ao" cx="939" cy="557" rx="17" ry="9" /><ellipse className="f-ao" cx="1101" cy="557" rx="17" ry="9" />
      <g transform={further(1000, 0.88)}><path className="side" d="M934 441 H944 L943 560 H935 Z M1096 441 H1106 L1105 560 H1097 Z" /></g>
      <Solid x1={924} x2={1112} y={431} foot={431} eye={1000} depth={0.88} />
      <Part of="o3 m-metalv g-cyl" d="M934 440 H942.6 V560 H934 Z M1097.4 440 H1106 V560 H1097.4 Z" /><path className="hr" d="M932.6 558 H944 V560 H932.6 Z M1096 558 H1107.4 V560 H1096 Z" />
      <Part of="wd m-oak g-front" x={1003} y={441} width={94} height={17} rx={0.6} /><rect x="1003" y="441" width="94" height="5" fill="url(#g-under)" /><path className="f-gap" d="M1040 456.6 H1062" />
      <Part of="wd m-oak g-round" x={921} y={430} width={194} height={11} rx={1.2} /><path className="f-h" d="M922 430.6 H1114" />
      <ellipse className="f-ao" cx="1074" cy="430" rx="34" ry="2.4" />
      <Part of="o3 m-metalv g-cyl" d="M1069 380 H1079 L1078.4 426 H1069.6 Z" />
      <Part of="o3 m-metal g-round" x={1046} y={425.6} width={56} height={4.6} rx={1} /><path className="f-h" d="M1047 426.2 H1101" />
      <g transform="skewY(-4) translate(0 74)">
        <rect className="bezel" x="1004" y="294" width="148" height="97" rx="2.4" /><rect className="f-w" x="1004.4" y="294.4" width="147.2" height="96.2" rx="2.2" style={{ opacity: 0.5 }} />
        <rect className="scr" x="1008" y="298" width="140" height="88" rx="2" />
        <g data-r="monOn" opacity="0" clipPath="url(#rm-mon)">
          {/* the editor on the left, Claude and Codex on the right */}
          <g data-r="mCode">
            <rect className="ink-dim" x="1008" y="298" width="140" height="7" opacity="0.35" />
            <text className="txt" x="1012" y="303.4" fontSize="3.8" opacity="0.8">sync.ts</text>
            <g clipPath="url(#rm-ed)">
              <g data-r="code">
                {LINES.map(l => <rect key={l.y} data-code={l.w} className={l.indent % 2 ? 'code2' : 'code'} x={1014 + l.indent * 5} y={l.y} width="0" height="2.6" rx="1.3" />)}
              </g>
              <g data-r="mDiff" opacity="0">
                {[333.6, 339.2, 344.8].map(y => <rect key={y} className="ink" x="1008" y={y - 1.4} width="75" height="5.4" opacity="0.12" />)}
                {[333.6, 339.2, 344.8].map(y => <text key={y} className="txt" x="1009" y={y + 2.6} fontSize="4.4">+</text>)}
              </g>
            </g>
            <rect className="ink-dim" x="1083" y="305" width="0.8" height="81" />
            <rect className="ink-dim" x="1084" y="344.5" width="64" height="0.8" />
            <text className="txt" x="1087" y="311" fontSize="4.6">claude</text>
            <circle data-r="dotA" className="led" cx="1142" cy="309.4" r="1.5" opacity="0.35" />
            {CLAUDE.map((line, i) => <text key={line} data-msg="a" data-text={line} className={`txt ${said(line)}`} x="1087" y={316.8 + i * 4.9} fontSize="4.2" />)}
            <text className="txt" x="1087" y="351" fontSize="4.6">codex</text>
            <circle data-r="dotB" className="led" cx="1142" cy="349.4" r="1.5" opacity="0.35" />
            {CODEX.map((line, i) => <text key={line} data-msg="b" data-text={line} className={`txt ${said(line)}`} x="1087" y={357.4 + i * 5} fontSize="4.2" />)}
          </g>
          <g data-r="mPass" opacity="0">
            <rect className="ink" x="1042" y="333" width="72" height="22" rx="4" />
            <text className="txt-dark" x="1078" y="346.6" fontSize="7" textAnchor="middle">✓ BUILD PASSED</text>
          </g>
          <g data-r="mRace" opacity="0">
            <rect className="ink-dim" x="1008" y="298" width="140" height="18" opacity="0.22" />
            <path className="ink-dim" d="M1008 316 L1024 306 L1036 312 L1052 302 L1068 312 L1084 304 L1100 313 L1116 303 L1132 311 L1148 305 V316 Z" opacity="0.5" />
            <path className="ink-dim" d="M1074 316 L1082 316 L1148 386 L1008 386 Z" />
            <path className="ink-line" d="M1074 316 L1008 386 M1082 316 L1148 386" style={{ strokeDasharray: '4 4', opacity: 0.7 }} />
            <path className="ink-dim-line" d="M1008 316 H1148" />
            <g data-r="raceDash">{[0, 1, 2, 3, 4, 5].map(n => <rect key={n} className="ink" x="1076.8" y={312 + n * 14} width="2.5" height="6" />)}</g>
            <rect x="1008" y="316" width="140" height="22" fill="url(#g-under)" opacity="0.7" />
            <path className="hr" d="M1074 339 V336.4 L1076.6 333 H1085.4 L1088 336.4 V339 Z" /><path className="ink-line" d="M1075.4 337.2 H1077 M1085 337.2 H1086.6" />
            {/* the car ahead of the camera: its lights, and the light it leaves on the road */}
            <ellipse cx="1078" cy="384" rx="30" ry="4" fill="url(#g-soft)" /><ellipse cx="1078" cy="379" rx="40" ry="12" fill="url(#rm-glow)" />
            <Part of="o g-round" d="M1055.6 384 V376 C1055.6 373.4 1057.4 372 1060.6 371.4 L1065.4 365.4 C1066.6 364 1068.2 363.4 1070.4 363.4 H1085.6 C1087.8 363.4 1089.4 364 1090.6 365.4 L1095.4 371.4 C1098.6 372 1100.4 373.4 1100.4 376 V384 H1094 V382 H1062 V384 Z" />
            <path className="hr" d="M1064.4 371 L1068 366.2 H1088 L1091.6 371 Z M1066 377.6 H1090 V381.4 H1066 Z" /><path className="f-w" d="M1067 364.6 H1089 M1059 372.6 H1097 M1066 370.6 L1069 366.8 H1080" />
            <rect className="led" x="1058" y="374.4" width="7.4" height="1.8" rx="0.9" /><rect className="led" x="1090.6" y="374.4" width="7.4" height="1.8" rx="0.9" />
            <text data-r="raceWin" className="txt" x="1013" y="312" fontSize="8" opacity="0.5">P1</text>
            <text className="txt" x="1143" y="307" fontSize="4.6" textAnchor="end" opacity="0.75">LAP 2/3</text>
            <text className="txt ink-dim" x="1143" y="371" fontSize="4" textAnchor="end">KM/H</text>
            <text className="txt" x="1143" y="381" fontSize="9" textAnchor="end">248</text>
          </g>
          <g data-r="mAim" opacity="0">
            <path className="ink-dim" d="M1008 386 L1058 350 H1098 L1148 386 Z" opacity="0.25" />
            <path className="ink-dim" d="M1008 298 L1058 330 H1098 L1148 298 Z" opacity="0.12" />
            <path className="ink-dim-line" d="M1008 298 L1058 330 M1148 298 L1098 330 M1008 386 L1058 350 M1148 386 L1098 350 M1058 330 H1098 V350 H1058 Z" />
            <path className="ink-dim-line" d="M1028 311 V372 M1044 321 V362 M1128 311 V372 M1112 321 V362" style={{ opacity: 0.6 }} />
            <g className="ink-dim"><circle cx="1070" cy="334" r="2.2" /><rect x="1067" y="337" width="6" height="8" rx="1.5" /></g>
            <g className="ink-dim"><circle cx="1120" cy="333" r="3.4" /><rect x="1115.4" y="337.4" width="9.2" height="13" rx="2" /></g>
            <g data-r="cross"><circle className="ink-line" r="6" /><path className="ink-line" d="M-10 0 H-3 M3 0 H10 M0 -10 V-3 M0 3 V10" /></g>
            <circle className="ink-dim-line" cx="1019" cy="309" r="7" /><circle className="ink" cx="1019" cy="309" r="1.2" />
            <rect className="ink-dim" x="1014" y="378" width="30" height="3" rx="1" /><rect className="ink" x="1014" y="378" width="22" height="3" rx="1" />
            <text className="txt" x="1143" y="381" fontSize="7" textAnchor="end">24/90</text>
            <text data-r="aimWin" className="txt" x="1078" y="322" fontSize="8" textAnchor="middle" opacity="0">+100</text>
          </g>
        </g>
        <rect x="1008" y="298" width="140" height="88" fill="url(#g-sheen)" opacity="0.7" />
      </g>
      <ellipse className="f-ao" cx="980" cy="430" rx="33" ry="2" />
      <Part of="o3 m-metal g-round" d="M949 430 L952 424.8 Q952.8 423.6 954.6 423.6 H1005.4 Q1007.2 423.6 1008 424.8 L1011 430 Z" />
      <path className="f-gap" d="M955 425.4 H1005 M954 427.6 H1006" style={{ strokeWidth: 1.5, strokeDasharray: '3 0.9' }} /><path className="f-h" d="M954.6 424.2 H1005.4" />
      <ellipse className="f-ao" cx="1026" cy="428.8" rx="13" ry="2" />
      <path className="ear" d="M1036 411 C1045.6 410.6 1045.6 423.4 1034.6 423.4" /><path className="f-w" d="M1036.6 409.8 C1043.4 409.8 1045.6 414 1044.4 418" />
      <Part of="o4 m-plaster g-pot" d="M1015.6 406 C1016 416 1016.6 423 1017.6 426 Q1018.4 428.6 1021 428.6 H1031 Q1033.6 428.6 1034.4 426 C1035.4 423 1036 416 1036.4 406 Z" />
      <Part of="o4 g-cyl" cx={1026} cy={406} rx={10.4} ry={1.7} /><ellipse className="hr" cx="1026" cy="406.3" rx="9" ry="1.2" />
      <g data-r="steamB"><Wisp d="M1022 401 C1016 391 1029 385 1023 372 M1030 401 C1025 391 1037 384 1031 368" /></g>
      {/* the wheel, clamped on for racing */}
      <g data-r="wheel" opacity="0">
        <rect className="o2" x="928" y="413" width="36" height="9" rx="2.5" /><path className="f-h" d="M931 413.7 H961" />
        <path className="o3" d="M952 413 L955 399 H964 L962 413 Z" />
        <ellipse cx="962" cy="396" rx="9" ry="22" style={{ fill: 'none', stroke: 'var(--o3)', strokeWidth: 5.6 }} /><ellipse cx="962" cy="396" rx="9" ry="22" style={{ fill: 'none', stroke: 'url(#m-leather)', strokeWidth: 5.6 }} />
        <path d="M955.6 381 Q959 375.6 963 374.6" style={{ fill: 'none', stroke: 'var(--hl)', strokeWidth: 1.4, strokeLinecap: 'round' }} />
        <circle className="o3" cx="962" cy="396" r="5.4" /><circle className="led" cx="962" cy="396" r="1.4" />
      </g>

      {/* PC with a glass side */}
      <ellipse className="f-ao" cx="1151" cy="557" rx="45" ry="10" />
      <rect className="hr" x="1126" y="556" width="11" height="4" /><rect className="hr" x="1165" y="556" width="11" height="4" />
      <Solid x1={1123} x2={1179} y={446} foot={554} eye={1010} depth={0.88} of="m-metal" />
      <Part of="o m-metalv g-front" x={1121} y={444} width={60} height={113} rx={1.6} /><path className="f-h" d="M1122 444.6 H1180" />
      <path className="f-gap" d="M1130 448 H1172" style={{ strokeDasharray: '1.4 1.4', strokeWidth: 1.6 }} />
      <rect className="hr" x="1126" y="452" width="50" height="100" rx="1.4" /><Part of="o2 m-metalv" x={1128} y={454} width={46} height={96} />
      {[478, 520].map(y => <g key={y}><circle className="hr" cx="1151" cy={y} r="15.4" /><circle className="fan" cx="1151" cy={y} r="14" /><circle cx="1151" cy={y} r="12.4" fill="url(#g-soft)" /></g>)}
      <path data-r="fanA" className="ink-dim" d={blades(1151, 478, 11.6)} />
      <path data-r="fanB" className="ink-dim" d={blades(1151, 520, 11.6)} />
      {[478, 520].map(y => <g key={y}><Part of="o3 g-ball" cx={1151} cy={y} r={3.8} /><circle className="led" cx="1151" cy={y} r="1.1" /></g>)}
      <rect className="f-w" x="1126.4" y="452.4" width="49.2" height="99.2" rx="1.2" /><rect x="1126" y="452" width="50" height="100" fill="url(#g-sheen)" />

      {/* the console's top and side, behind the couch's arm */}
      <Solid x1={1462} x2={1588} y={490} foot={556} eye={1300} depth={0.88} />

      {/* couch, facing the TV */}
      <ellipse className="f-ao" cx="1352" cy="557" rx="125" ry="10" />
      <Part of="o4 m-metalv g-cyl" d="M1266 551 H1273 L1271 560 H1268 Z M1431 551 H1438 L1436 560 H1433 Z" />
      <g transform={further(1300, 0.84)}>
        <rect className="side" x="1250" y="404" width="44" height="134" rx="14" />
        <rect className="side" x="1254" y="520" width="200" height="32" rx="6" />
      </g>
      <Solid x1={1264} x2={1440} y={500} foot={500} eye={1300} depth={0.84} of="m-leather" />
      <Part of="o2 m-leather f-tube" d="M1250 420 C1250 408 1258 402.6 1271 402.6 C1286 402.6 1294.6 408 1294.6 420 L1296 520 C1296 534 1290 540 1272 540 C1256 540 1250 534 1250 520 Z" />
      <Fold d="M1252 440 C1262 446 1282 446 1294 440 M1252 484 C1262 490 1282 490 1295 484" w={7} /><path className="f-tack" d="M1287 405 C1291 410 1291.4 416 1291.4 424 L1292.6 520" /><path className="f-w" d="M1259 405.6 C1266 403 1278 403 1285 405.6" />
      {/* a knitted throw over its back */}
      <path className="fringe" d={Array.from({ length: 21 }, (_, i) => `M${1251 + i * 2.25} ${472 + (i % 3)} l${(i % 5) * 0.4 - 0.8} ${8 + (i * 7) % 4}`).join(' ')} />
      <Part of="cl3 m-knit f-tube" d="M1248.6 420 C1250 404 1262 399.6 1272 399.8 C1286 400 1295.6 406 1296.4 420 L1298 473 C1282 476.6 1266 476.6 1249.4 472.6 Z" />
      <Fold d="M1262 408 C1264 430 1261 452 1263 473 M1284 406 C1286 428 1283 452 1286 473" w={7} /><Fold lit d="M1272 404 C1275 428 1272 450 1274 472" w={6} />
      <Part of="o2 m-leather f-tube" d="M1424 488 C1424 479 1430 475 1438 475 C1447 475 1452.6 479 1452.6 488 V530 C1452.6 536 1448 539 1438 539 C1428 539 1424 536 1424 530 Z" /><path className="f-w" d="M1430 477.4 C1434 475.8 1442 475.8 1446.6 477.4" /><path className="f-tack" d="M1448.6 482 V534" />
      {/* two seat cushions, piped */}
      {[[1261, 1346], [1347, 1432]].map(([l, r]) => (
        <g key={l}>
          <Part of="o3 m-leather g-round" d={`M${l + 5} 497 C${l + 24} 493.6 ${r - 24} 493.6 ${r - 5} 497 C${r} 499 ${r + 0.6} 503 ${r} 512 C${r + 0.4} 524 ${r - 1} 529 ${r - 7} 530 C${r - 26} 532 ${l + 26} 532 ${l + 7} 530 C${l + 1} 529 ${l - 0.4} 524 ${l} 512 C${l - 0.6} 503 ${l} 499 ${l + 5} 497 Z`} />
          <path className="f-tack" d={`M${l + 3} 501.6 C${l + 26} 499 ${r - 26} 499 ${r - 3} 501.6`} /><path className="f-w" d={`M${l + 8} 496.9 C${l + 26} 494.4 ${r - 26} 494.4 ${r - 8} 496.9`} />
          <Fold d={`M${l + 14} 505 C${l + 20} 512 ${l + 18} 520 ${l + 12} 526 M${r - 14} 505 C${r - 20} 511 ${r - 19} 519 ${r - 13} 526`} w={5} />
        </g>
      ))}
      <Part of="o2 m-leather g-round" x={1253} y={528} width={201} height={24} rx={5} /><path className="f-tack" d="M1256 533 H1451" />
      <Part of="o4 m-linen g-cush" d="M1288 461 C1286 457 1290 455 1295 456 L1312 451.6 C1317 450 1320 453 1320 457 L1325 487 C1326 492 1323 495 1318 495.4 L1300 498 C1295 498.6 1292 496 1291.6 491 Z" /><path className="f-st" d="M1290 460 C1294 470 1296 484 1294 495 M1318.6 454 C1318 466 1320 482 1323.4 491" style={{ strokeWidth: 0.8 }} />
      <Fold d="M1300 460 C1306 466 1308 474 1306 482" w={6} />

      {/* TV on the wall, the console below */}
      <g transform="skewY(4) translate(0 -104)">
        <ellipse cx="1527" cy="374" rx="78" ry="18" fill="url(#g-soft)" />
        <rect className="bezel" x="1470" y="296" width="114" height="72" rx="1.6" /><rect className="f-w" x="1470.4" y="296.4" width="113.2" height="71.2" rx="1.4" style={{ opacity: 0.5 }} />
        <rect className="scr" x="1474" y="300" width="106" height="64" rx="2" />
        <g data-r="tvOn" opacity="0" clipPath="url(#rm-tv)">
          <g data-r="tMenu" opacity="0">
            <rect className="ink-dim" x="1478" y="304" width="98" height="31" rx="1.5" opacity="0.5" />
            <path className="ink-dim" d="M1528 335 L1544 316 L1554 325 L1564 312 L1576 322 V335 Z" />
            <circle className="ink" cx="1558" cy="311" r="3" opacity="0.7" />
            <rect className="ink" x="1482" y="315" width="34" height="4" rx="1" /><rect className="ink-dim" x="1482" y="322" width="24" height="2" />
            <rect className="ink" x="1482" y="327" width="13" height="4.5" rx="1" /><path className="txt-dark" d="M1485.4 328 L1488 329.25 L1485.4 330.5 Z" />
            {[0, 1, 2, 3].map(n => <g key={n}><rect className="ink-dim" x={1478 + n * 25} y="340" width="22" height="15" rx="1.5" /><rect className="ink-dim" x={1480 + n * 25} y="351" width={8 + (n % 2) * 6} height="1.6" /></g>)}
            <rect data-r="tSel" className="ink-line" x="1477.5" y="339.5" width="23" height="16" rx="2" />
          </g>
          <g data-r="tShow" opacity="0">
            <rect className="ink-dim" x="1474" y="300" width="106" height="64" opacity="0.34" /><ellipse cx="1534" cy="318" rx="52" ry="34" fill="url(#rm-pool)" /><ellipse cx="1534" cy="318" rx="26" ry="20" fill="url(#rm-pool)" />
            {[[1484, 310, 3.4], [1493, 318, 2.2], [1571, 308, 3.8], [1562, 320, 2.4], [1546, 306, 1.8], [1512, 305, 2.4]].map(([x, y, r]) => <circle key={x} className="ink" cx={x} cy={y} r={r} opacity="0.26" />)}
            <path className="hr" d="M1480 364 C1480 350 1488 345 1496 342.6 L1497 338 C1491 334 1490 325 1494 320 C1499 314.6 1508 315.6 1510.6 322 C1511.4 325 1511.6 326.6 1513.4 329.6 L1511.4 331 C1511.6 336 1509.6 338 1505.6 337.8 L1506 342.4 C1514 345 1520 351 1521 364 Z" /><path className="f-w" d="M1506 317 C1510.6 319 1511 325 1513.2 329.4 M1511.4 331.4 C1511.6 336 1509.6 338 1505.8 337.8 M1508 343.4 C1515 346.4 1519.4 352 1520.4 362" />
            <g data-r="tFig"><path className="hr" d="M1576 364 C1576 352 1569 347 1562 344.6 L1561.6 341 C1566.6 337.4 1568 328 1564 322 C1559.4 316.4 1550 317.6 1548 324.6 C1547.4 327.4 1547 329 1545.4 332 L1547.2 333.2 C1547 338 1549 340.2 1552.6 340 L1552.4 344.4 C1545 347 1540 352.6 1539 364 Z" /><path className="f-w" d="M1552 319.4 C1548 321.6 1547.6 327.6 1545.6 331.8 M1547.2 333.6 C1547 338 1549 340.2 1552.4 340 M1550.4 345.4 C1544.4 348.4 1540.4 354 1539.6 362" /></g>
            <rect className="scr" x="1474" y="355" width="106" height="9" opacity="0.7" /><rect className="scr" x="1474" y="300" width="106" height="3.4" />
            <rect className="ink" x="1507" y="350" width="40" height="2" rx="0.6" opacity="0.9" />
            <rect className="ink-dim" x="1478" y="359" width="98" height="1.5" />
            <rect data-r="tProg" className="ink" x="1478" y="359" width="0" height="1.5" />
          </g>
          <g data-r="tNext" opacity="0">
            <rect className="scr" x="1474" y="300" width="106" height="64" opacity="0.85" />
            <text className="txt" x="1527" y="322" fontSize="6.5" textAnchor="middle">NEXT EPISODE</text>
            <circle className="ink-dim-line" cx="1527" cy="340" r="10" />
            <text data-r="tCount" className="txt" x="1527" y="344.5" fontSize="12" textAnchor="middle">5</text>
          </g>
          <g data-r="tStill" opacity="0">
            <rect className="scr" x="1474" y="300" width="106" height="64" opacity="0.9" />
            <text className="txt" x="1527" y="327" fontSize="8.5" textAnchor="middle">Still watching?</text>
            <rect className="ink" x="1494" y="336" width="30" height="12" rx="2" /><text className="txt-dark" x="1509" y="344.5" fontSize="6.5" textAnchor="middle">YES</text>
            <rect className="ink-dim-line" x="1530" y="336" width="30" height="12" rx="2" /><text className="txt" x="1545" y="344.5" fontSize="6.5" textAnchor="middle">NO</text>
          </g>
          <g data-r="tBall" opacity="0">
            {[0, 1, 2, 3, 4, 5].map(n => <rect key={n} className="ink-dim" x={1474 + n * 18} y="300" width="9" height="64" opacity="0.12" />)}
            <rect className="ink-dim-line" x="1480" y="305" width="94" height="54" />
            <path className="ink-dim-line" d="M1527 305 V359 M1480 322 H1490 V342 H1480 M1574 322 H1564 V342 H1574" />
            <circle className="ink-dim-line" cx="1527" cy="332" r="8" />
            <path className="ink-line" d="M1480 327 H1477 V337 H1480 M1574 327 H1577 V337 H1574" />
            <g data-r="tPlayers">{[0, 1, 2, 3, 4, 5].map(n => <circle key={n} data-p={n} className={n < 3 ? 'ink' : 'ink-dim'} r="2.4" />)}</g>
            <circle data-r="tBallDot" className="ink" r="1.7" />
            <rect className="scr" x="1478" y="302" width="36" height="8" rx="1" opacity="0.85" />
            <text className="txt" x="1496" y="308" fontSize="5" textAnchor="middle">2 – 1 · 88′</text>
            <text data-r="tGoal" className="txt" x="1527" y="338" fontSize="14" textAnchor="middle" opacity="0">GOAL!</text>
          </g>
          <g data-r="tJump" opacity="0">
            <path className="ink-dim" d="M1474 352 Q1490 330 1506 352 Q1524 324 1546 352 Q1562 334 1580 352 Z" opacity="0.35" />
            <ellipse className="ink-dim" cx="1500" cy="312" rx="8" ry="3" opacity="0.5" /><ellipse className="ink-dim" cx="1556" cy="318" rx="10" ry="3.4" opacity="0.5" />
            <g data-r="tBlocks">
              {Array.from({ length: 14 }, (_, n) => <rect key={n} className="ink-dim" x={1474 + n * 12} y="352" width="11" height="12" />)}
              <path className="ink-line" d="M1474 352.4 H1642" />
              {[0, 1, 2].map(n => <rect key={n} className="ink-dim" x={1510 + n * 48} y={n % 2 ? 320 : 330} width="22" height="5" rx="1" />)}
              {[0, 1, 2].map(n => <circle key={n} className="ink" cx={1521 + n * 48} cy={n % 2 ? 312 : 322} r="2" />)}
            </g>
            <g data-r="tHero"><rect className="ink" x="1496" y="341" width="8" height="10" rx="2.5" /><circle className="ink" cx="1500" cy="337" r="3.6" /><path className="ink-line" d="M1500 333.4 V330.6" /><circle className="scr" cx="1501.6" cy="336.6" r="0.9" /></g>
            <text className="txt" x="1478" y="308" fontSize="5">● ×12</text>
            <text data-r="tClear" className="txt" x="1527" y="332" fontSize="11" textAnchor="middle" opacity="0">CLEAR!</text>
          </g>
        </g>
        <rect x="1474" y="300" width="106" height="64" fill="url(#g-sheen)" opacity="0.7" />
      </g>
      <ellipse className="f-ao" cx="1525" cy="557" rx="74" ry="9" />
      <Part of="o4 m-metalv g-cyl" d="M1470 555 H1475 L1474 560 H1471 Z M1575 555 H1580 L1579 560 H1576 Z" />
      <Part of="wd m-oak g-front" x={1463} y={497} width={124} height={59} rx={0.8} />
      <path className="f-gap" d="M1525 498 V554" /><path className="f-h" d="M1526 498 V554" />
      <Part of="o4 m-metalv g-cyl" x={1517.4} y={516} width={2.6} height={16} rx={1} /><Part of="o4 m-metalv g-cyl" x={1530} y={516} width={2.6} height={16} rx={1} />
      <Part of="wd m-oak g-round" x={1459} y={489} width={132} height={8} rx={1} /><path className="f-h" d="M1460 489.6 H1590" /><rect x="1463" y="497" width="124" height="7" fill="url(#g-under)" />
      <ellipse className="f-ao" cx="1497" cy="489" rx="27" ry="2" />
      <Part of="o3 g-round" d="M1475 489 L1477 478.4 Q1477.6 476.4 1480 476.4 H1514 Q1516.4 476.4 1517 478.4 L1519 489 Z" /><path className="f-h" d="M1480 477 H1514" /><path className="f-gap" d="M1478 482.6 H1516" style={{ strokeWidth: 1 }} />
      <circle className="led" cx="1511" cy="480" r="1" />

      <ellipse data-r="meSh" className="f-ao" cy="561" rx="46" ry="8" opacity="0" />
      <ellipse data-r="catSh" className="f-ao" cy="561" rx="34" ry="6" opacity="0" />

      {/* me */}
      <g data-r="me">
        <g data-j="thighF" data-at="-3,-4">{thigh('pn2')}
          <g data-j="shinF" data-at="0,64">{shin('pn2')}
            <g data-j="footF" data-at="0,60">{shoe('sh2')}</g></g></g>
        <g data-j="thighN" data-at="3,0">{thigh('pn')}
          <g data-j="shinN" data-at="0,64">{shin('pn')}
            <g data-j="footN" data-at="0,60">{shoe('sh')}</g></g></g>
        <g data-j="spine" data-at="0,0">
          <g data-j="uarmF" data-at="0,-92">{upperArm('cl3')}
            <g data-j="farmF" data-at="0,46">{foreArm('cl3')}
              <g data-j="handF" data-at="0,42">{hand('sk2')}</g></g></g>
          {torso()}
          <g data-j="head" data-at="4,-104">
            {head()}
          </g>
          <g data-j="uarmN" data-at="2,-92">{upperArm('cl')}
            <g data-j="farmN" data-at="0,46">{foreArm('cl')}
              <g data-j="handN" data-at="0,42">
                <g data-r="spoon" opacity="0"><path className="o4" d="M0 -2 L13 -6 L13.6 -4 L0.6 0 Z" /><ellipse className="o4" cx="15" cy="-5.5" rx="3.5" ry="2" /></g>
                <g data-r="pad" opacity="0"><path className="o" d="M-6 -8 C-11 -8 -13 0 -10 6 C-8 9 -4 8 -2 4 L12 4 C14 8 18 9 20 6 C23 0 21 -8 16 -8 Z" /><circle className="led" cx="12" cy="-3" r="1" /></g>
                <g data-r="phone" opacity="0"><ellipse cx="6" cy="-4" rx="34" ry="26" fill="url(#rm-warm)" /><rect className="o" x="0" y="-10" width="7" height="12" rx="1.5" /><rect className="ink" x="1" y="-9" width="5" height="10" rx="1" /></g>
                {hand('sk')}
              </g></g></g>
        </g>
      </g>
      {/* the blanket over me while I sleep */}
      <g data-r="blanketOn">
        <Part of="cl3 m-knit g-round" d={BLANKET_ON} />
        <Fold d="M232 432 C240 450 236 476 244 498 M286 430 C300 446 304 474 300 498 M330 434 C338 452 352 470 350 496 M384 440 C380 456 392 474 398 494" w={10} />
        <Fold lit d="M214 436 C222 452 220 474 226 494 M306 432 C318 448 324 472 322 494 M360 438 C366 454 374 472 374 494" w={8} />
        <Part of="cl m-linen g-round" d="M176 470 C180 448 196 436 222 431 L230 441 C206 447 191 458 187 473 Z" /><path className="f-st" d="M184 471 C189 456 204 445 227 439.6" style={{ strokeWidth: 0.8 }} />
        <g clipPath="url(#rm-on)"><path data-r="bedSunB" className="patch" opacity="0" /></g>
      </g>

      <Cat />

      {/* light in the air, over everything it falls on. The light on the wall behind is in Set.tsx */}
      {[0, 1, 2].map(i => <path key={i} data-shaft={i} className="shaft" d="" opacity="0" />)}
      {Array.from({ length: 34 }, (_, i) => <circle key={i} data-dust={i} className="mote" r={(0.55 + ((i * 7) % 5) * 0.17).toFixed(2)} opacity="0" />)}
      <circle data-r="torch" r="150" fill="url(#rm-glow)" opacity="0" />
      <ellipse data-r="monGlow" cx="1060" cy="352" rx="250" ry="190" fill="url(#rm-glow)" opacity="0" />
      <ellipse data-r="tvGlow" cx="1470" cy="350" rx="270" ry="200" fill="url(#rm-glow)" opacity="0" />
      <circle data-r="pcGlow" cx="1151" cy="500" r="70" fill="url(#rm-warm)" opacity="0.4" />
      <path data-r="floorCone" d="M1304 262 L1342 262 L1412 500 L1234 500 Z" fill="url(#rm-beam)" opacity="0" />
      <path data-r="bedCone" d="M502 450 L522 450 L546 478 L478 478 Z" fill="url(#rm-beam)" opacity="0" />
      <ellipse data-r="floorGlow" cx="1323" cy="380" rx="150" ry="170" fill="url(#rm-warm)" opacity="0" />
      <ellipse data-r="bedGlow" cx="512" cy="460" rx="130" ry="110" fill="url(#rm-warm)" opacity="0" />
      <ellipse data-r="pendGlow" cx="700" cy="370" rx="150" ry="130" fill="url(#rm-warm)" opacity="0" />

      {/* what the room says */}
      <g data-r="zzz">{[0, 1, 2].map(n => <text key={n} data-z={n} className="bubble" fontSize={12 + n * 3}>z</text>)}</g>
      <path data-r="heart" className="ink" d="M0 0 C-6 -5 -8 -11 -4 -13 C-2 -14 0 -12 0 -10 C0 -12 2 -14 4 -13 C8 -11 6 -5 0 0 Z" opacity="0" />
      <text data-r="meow" className="txt" fontSize="11" textAnchor="middle" opacity="0">mrrp?</text>
    </svg>
  );
}
