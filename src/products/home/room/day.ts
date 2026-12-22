// The day in the room: one GSAP timeline of four days, a different game each night, on a loop.
// Every tween moves a number in one state object; render() turns that object into the drawing.
import { gsap } from '../../motion';
import { CLAUDE, CODE, CODE_STEP, CODE_TOP, CODEX, FACADE_AT, FEET, onFloor, SEAM, SIGN_AT, STREET, VP, WALL_DEPTH, WORLD } from './plan';

export type Act = 'sleep' | 'eat' | 'code' | 'watch' | 'play';
export const ACTS: { id: Act; name: string }[] = [
  { id: 'sleep', name: 'Sleep' }, { id: 'eat', name: 'Eat' }, { id: 'code', name: 'Code' }, { id: 'watch', name: 'Watch' }, { id: 'play', name: 'Play' },
];

const START = {
  // me. Angles are degrees, 0 hanging straight down; x, y is my hip.
  x: 262, y: 446, rot: -90, face: 1, walk: 0,
  spine: 0, head: -8, thighN: 0, shinN: 0, footN: 0, thighF: 0, shinF: 0, footF: 0,
  uarmN: 0, farmN: 0, uarmF: 0, farmF: 0,
  type: 0, chew: 0, sway: 0, sleep: 0, spoon: 0, pad: 0, phone: 1, headset: 0,
  // the cat: where its feet are, which way it faces, and its pose (0 sit, 1 walk, 2 loaf, 3 curled up)
  cx: 395, cy: 468, cface: 1, cpose: 3, chang: 0, hop: 0, heart: 0, meow: 0,
  // the room: daylight, the sun and moon across the window, lamps, screens
  day: 0, sun: 0, moon: 0.35, dawn: 0, blanket: 0, alarm: 0, rice: 1,
  mon: 0, mMode: 1, code: 0, aiA: 0, aiB: 0, zoom: 0, tv: 0, tMode: 0, tT: 0, wheel: 0, flash: 0, lampF: 0, lampB: 1, pend: 1,
  // the camera: the middle of the shot and its width. `out` takes it from the room (0) back through the window to the
  // street (1), `crane` lifts it to the roof while the footer scrolls in, and look is the pointer, which leans the eye.
  vx: 505, vy: 396, vw: 1220, out: 1, crane: 1, look: 0, lookY: 0, torch: 0,
  // where the pointer is, in the drawing's units (the cat watches it)
  px: 800, py: 300,
};
export type State = typeof START;
type Pose = Partial<State>;

/** The shots, one for each part of the day: the middle of the frame and its width, in the drawing's units. */
const SHOT = {
  bed: { vx: 505, vy: 396, vw: 1220 },
  table: { vx: 690, vy: 444, vw: 960 },
  desk: { vx: 920, vy: 430, vw: 1060 },
  screen: { vx: 962, vy: 346, vw: 510 },
  sunset: { vx: 735, vy: 388, vw: 1340 },
  couch: { vx: 1240, vy: 436, vw: 1000 },
  match: { vx: 1330, vy: 452, vw: 860 },
  race: { vx: 1005, vy: 384, vw: 640 },
} satisfies Record<string, Pose>;
export const initialState = (): State => ({ ...START });

// Arms are placed by where the hands should be: a two-bone solve from the shoulder.
const UPPER = 46, FORE = 42;
function reach(p: Pose, near: [number, number], far: [number, number]): Pose {
  const sp = p.spine ?? 0, r = (sp * Math.PI) / 180;
  const solve = (sx: number, sy: number, [tx, ty]: [number, number]) => {
    const ox = p.x! + sx * Math.cos(r) - sy * Math.sin(r), oy = p.y! + sx * Math.sin(r) + sy * Math.cos(r);
    const dx = tx - ox, dy = ty - oy;
    const d = Math.min(Math.max(Math.hypot(dx, dy), 8), UPPER + FORE - 0.5);
    const deg = (v: number) => (v * 180) / Math.PI;
    const dir = deg(Math.atan2(-dx, dy));
    const atShoulder = deg(Math.acos((UPPER ** 2 + d ** 2 - FORE ** 2) / (2 * UPPER * d)));
    const atElbow = deg(Math.acos((UPPER ** 2 + FORE ** 2 - d ** 2) / (2 * UPPER * FORE)));
    return [dir + atShoulder - sp, atElbow - 180];
  };
  const [uarmN, farmN] = solve(2, -92, near), [uarmF, farmF] = solve(0, -92, far);
  return { ...p, uarmN, farmN, uarmF, farmF };
}

const SIT = { thighN: -88, shinN: 90, footN: -2, thighF: -84, shinF: 82, footF: 2 };
const COUCH = { thighN: -86, shinN: 86, footN: 0, thighF: -82, shinF: 80, footF: 2 };
const STILL_LEGS = { thighN: 0, shinN: 0, footN: 0, thighF: 0, shinF: 0, footF: 0 };
const STAND: Pose = { rot: 0, y: 426, spine: 0, head: 0, ...STILL_LEGS, uarmN: 0, farmN: -8, uarmF: 0, farmF: -8 };

const LIE: Pose = { x: 262, y: 446, rot: -90, spine: 0, head: -8, ...STILL_LEGS, uarmN: 4, farmN: -6, uarmF: 2, farmF: -4 };
const LIE_PHONE: Pose = { ...LIE, ...pick(reach({ x: 0, y: 0, spine: 0 }, [46, -138], [10, -40]), 'uarmN', 'farmN', 'uarmF', 'farmF') };
const SIT_UP: Pose = { x: 262, y: 458, rot: 0, spine: 4, head: 0, thighN: -90, shinN: 0, footN: 0, thighF: -88, shinF: 0, footF: 0, uarmN: -20, farmN: -30, uarmF: -16, farmF: -30 };
const STRETCH: Pose = { ...SIT_UP, spine: -2, head: -14, uarmN: -188, farmN: -6, uarmF: -182, farmF: -10 };
const TABLE = reach({ x: 612, y: 488, rot: 0, spine: 6, head: 2, ...SIT }, [700, 422], [690, 427]);
const BITE = reach({ ...TABLE, spine: 6 }, [650, 372], [690, 427]);
const GIVE = reach({ ...TABLE, spine: 24, head: 10 }, [728, 420], [690, 427]);
const DESK = reach({ x: 892, y: 488, rot: 0, spine: 6, head: -2, ...SIT }, [975, 420], [962, 422]);
const DESK_BACK = reach({ ...DESK, spine: -6, head: -6 }, [930, 472], [922, 474]);
const DESK_UP: Pose = { ...DESK, spine: -8, head: -14, uarmN: -196, farmN: 26, uarmF: -186, farmF: 20 };
const RACE = reach({ ...DESK, spine: 8, head: 0 }, [962, 380], [958, 410]);
const PC = reach({ ...DESK, spine: 14, head: 4 }, [996, 421], [960, 422]);
const SOFA = reach({ x: 1300, y: 486, rot: 0, spine: -10, head: 4, ...COUCH }, [1342, 474], [1334, 476]);
const SOFA_UP = reach({ ...SOFA, spine: 2, head: -3 }, [1342, 474], [1334, 476]);
const PAD = reach({ ...SOFA, spine: 6, head: 2 }, [1352, 436], [1346, 440]);
const PAD_LEAN = reach({ ...SOFA, spine: 14, head: 6 }, [1360, 440], [1354, 444]);
const CHEER: Pose = { ...SOFA, spine: -4, head: -12, uarmN: -196, farmN: 26, uarmF: -186, farmF: 20 };

function pick(p: Pose, ...keys: (keyof State)[]): Pose {
  return Object.fromEntries(keys.map(k => [k, p[k]]));
}

/** The four nights' games, in order: where each is played and what the bar says. */
const GAMES = [
  { couch: true, doing: 'Playing football' },
  { couch: false, doing: 'Racing' },
  { couch: false, doing: 'Playing on the PC' },
  { couch: true, doing: 'Playing a platformer' },
];

export type Loop = {
  tl: gsap.core.Timeline;
  length: number;
  /** [time, minutes since midnight] */
  clock: [number, number][];
  /** [time, part of the day, what the bar says] */
  doing: [number, Act, string][];
  /** [time, part of the day]: where a skip to that part lands */
  marks: [number, Act][];
};

export function buildLoop(S: State): Loop {
  const tl = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'power2.inOut' } });
  const loop: Loop = { tl, length: 0, clock: [], doing: [], marks: [] };
  let t = 0;
  GAMES.forEach((game, n) => { t = day(tl, loop, S, t, game, n === GAMES.length - 1); });
  loop.length = t;
  return loop;
}

function day(tl: gsap.core.Timeline, loop: Loop, S: State, t0: number, game: (typeof GAMES)[number], last: boolean) {
  // the day proper starts once the camera has come in from the street
  const a = (t: number) => t0 + 3.6 + t;
  const to = (vars: Pose, at: number, duration = 0.5, ease?: string) => { tl.to(S, { ...vars, duration, ...(ease && { ease }) }, at); };
  const set = (vars: Pose, at: number) => { tl.set(S, vars, at); };
  const clock = (at: number, h: number, m: number) => { loop.clock.push([at, h * 60 + m]); };
  const doing = (at: number, act: Act, text: string) => { loop.doing.push([at, act, text]); };
  const mark = (at: number, act: Act) => { loop.marks.push([at, act]); };
  const shoot = (shot: Pose, at: number, duration: number, ease = 'sine.inOut') => { to(shot, at, duration, ease); };

  let me = 262;
  const walk = (x: number, at: number, speed = 120) => {
    const d = Math.abs(x - me) / speed;
    to({ face: x >= me ? 1 : -1 }, at, 0.18, 'power1.inOut');
    to({ walk: 1 }, at, 0.2);
    tl.to(S, { x, duration: d, ease: 'none' }, at);
    to({ walk: 0 }, at + d - 0.2, 0.2);
    me = x;
    return at + d;
  };
  let cat = { x: 395, y: 468 };
  const catWalk = (x: number, at: number, speed = 150) => {
    const d = Math.abs(x - cat.x) / speed;
    set({ cpose: 1 }, at);
    to({ cface: x >= cat.x ? 1 : -1 }, at, 0.14, 'power1.inOut');
    tl.to(S, { cx: x, duration: d, ease: 'none' }, at);
    cat = { ...cat, x };
    return at + d;
  };
  const catJump = (x: number, y: number, at: number, d = 0.45) => {
    set({ cpose: 1 }, at);
    to({ cface: x >= cat.x ? 1 : -1 }, at, 0.12, 'power1.inOut');
    tl.to(S, { cx: x, duration: d, ease: 'none' }, at);
    tl.to(S, { cy: Math.min(cat.y, y) - 30, duration: d / 2, ease: 'power2.out' }, at);
    tl.to(S, { cy: y, duration: d / 2, ease: 'power2.in' }, at + d / 2);
    cat = { x, y };
    return at + d;
  };

  // The camera: a shot for each part of the day, a slow push in while it holds, and a tracking move between them.
  shoot({ vx: 490, vy: 402, vw: 1130 }, a(0.4), 9);
  shoot(SHOT.table, a(9.9), 2.7);
  shoot({ vx: 694, vy: 452, vw: 880 }, a(12.7), 4.7);
  shoot(SHOT.desk, a(17.5), 2.8);
  shoot(SHOT.screen, a(20.4), 1.7, 'power3.inOut');
  shoot(SHOT.sunset, a(29.4), 1.9, 'power3.inOut');
  shoot(SHOT.couch, a(31.5), 3.7);
  shoot({ vx: 1285, vy: 446, vw: 900 }, a(35.4), 6.6);

  // Night. From the street in through my window: I'm still on the phone. Then the lights go off, one by one, and the
  // moon has the room; it crosses the window, and dawn comes up at six.
  clock(t0, 1, 24);
  doing(t0, 'sleep', 'One last scroll');
  mark(t0 + 0.4, 'sleep');
  to({ out: 0 }, t0 + 0.7, 4.3, 'power2.inOut');
  to({ pend: 0 }, a(1.75), 0.12, 'none');
  to({ lampB: 0 }, a(2.3), 0.12, 'none');
  clock(a(2.3), 1, 30);
  doing(a(2.3), 'sleep', 'Asleep');
  to(LIE, a(1.8), 0.6);
  to({ phone: 0 }, a(1.6), 0.3);
  set({ sleep: 1 }, a(2.6));
  to({ moon: 1 }, a(1), 5.6, 'none');
  set({ sun: 0 }, a(0));
  to({ dawn: 1 }, a(5.4), 1.4);
  to({ day: 1 }, a(6), 2.2, 'sine.inOut');
  to({ dawn: 0 }, a(7.2), 1.6);
  to({ sun: 0.12 }, a(6), 2.4, 'none');
  to({ sun: 1 }, a(8.4), 21.6, 'none');
  clock(a(6), 5, 45);
  to({ alarm: 1 }, a(7.7), 0.1);
  set({ sleep: 0 }, a(7.9));
  clock(a(8), 8, 0);
  to({ alarm: 0 }, a(8.5), 0.2);

  // Up.
  doing(a(8.4), 'sleep', 'Waking up');
  to(SIT_UP, a(8.4), 0.6, 'back.out(1.2)');
  to({ blanket: 1 }, a(10), 0.4);
  to(STRETCH, a(9.05), 0.5, 'back.out(1.4)');
  to(SIT_UP, a(9.7), 0.4);
  set({ cpose: 0 }, a(8.9));
  to({ ...STAND, x: 445 }, a(10.1), 0.5, 'power2.out');
  me = 445;
  let c = catJump(452, 560, a(10.2));
  c = catWalk(806, c + 0.1);
  c = catJump(806, 498, c + 0.05);
  set({ cpose: 0, cface: -1 }, c);

  // Breakfast is biryani. Three bites, and one for the cat.
  doing(a(10.6), 'eat', 'Off to breakfast');
  const sat = walk(612, a(10.6));
  to({ face: 1 }, sat, 0.16);
  to(TABLE, sat, 0.45);
  set({ spoon: 1 }, sat + 0.2);
  clock(a(12.4), 8, 30);
  doing(a(12.4), 'eat', 'Eating biryani');
  mark(a(12.4), 'eat');
  for (let i = 0; i < 3; i++) {
    const b = a(12.6 + i * 1.25);
    to(BITE, b, 0.4);
    to({ rice: 1 - (i + 1) * 0.22 }, b + 0.35, 0.2);
    to({ chew: 1 }, b + 0.4, 0.1);
    to(TABLE, b + 0.75, 0.4);
    to({ chew: 0 }, b + 1.1, 0.1);
  }
  c = catJump(762, 428, a(16));
  set({ cpose: 0, cface: -1 }, c);
  to(GIVE, a(16.4), 0.5);
  to({ heart: 1 }, a(16.9), 0.3, 'back.out(2)');
  to({ heart: 0 }, a(17.8), 0.3);
  to(TABLE, a(17), 0.4);
  set({ spoon: 0 }, a(17.3));
  clock(a(17.4), 9, 15);

  // The desk. The cat walks across the keyboard, then takes the monitor.
  doing(a(17.6), 'code', 'Off to the desk');
  to({ ...STAND, x: 612 }, a(17.6), 0.4);
  const desk = walk(892, a(18));
  c = catJump(800, 560, a(17.9));
  c = catWalk(992, c + 0.1);
  c = catJump(1042, 430, c + 0.05);
  set({ cpose: 0, cface: -1 }, c);
  to({ face: 1 }, desk, 0.16);
  to(DESK, desk, 0.45);
  // The camera pushes in on the screen: the code on the left, Claude and Codex on the right.
  // aiA and aiB count the lines shown in each agent's pane; the fraction is the line being typed.
  to({ zoom: 1 }, a(20.4), 1.5, 'power3.inOut');
  to({ mon: 1 }, a(20.6), 0.4);
  set({ mMode: 1, aiA: 0, aiB: 0 }, a(20.6));
  clock(a(20.8), 9, 30);
  doing(a(20.8), 'code', 'Coding with Claude and Codex');
  mark(a(20.8), 'code');
  to({ type: 1 }, a(20.8), 0.2);
  tl.fromTo(S, { code: 0 }, { code: 0.3, duration: 1.8, ease: 'none' }, a(20.8));
  const ai = (k: 'aiA' | 'aiB', n: number, at: number, d = 0.3) => { tl.to(S, { [k]: n, duration: d, ease: 'none' }, a(at)); };
  ai('aiA', 1, 21.2, 0.8);
  ai('aiA', 2, 22.2);
  // the cat walks the keyboard: it types into Codex, and Claude keeps working while I lean back
  catWalk(948, a(22.6), 70);
  to({ type: 0 }, a(22.8), 0.2);
  to(DESK_BACK, a(22.9), 0.4);
  ai('aiB', 1, 22.7, 1.1);
  ai('aiA', 3, 22.9);
  c = catJump(1028, 295, a(24), 0.55);
  set({ cpose: 2, cface: -1, chang: 1 }, c);
  ai('aiB', 2, 24.1);
  ai('aiA', 4, 24.4);
  to(DESK, a(24.6), 0.4);
  to({ type: 1 }, a(24.8), 0.2);
  ai('aiB', 3, 24.9, 1);
  ai('aiB', 4, 26.2);
  to({ head: 6 }, a(25.3), 0.4);
  to({ head: -2 }, a(26.5), 0.5);
  to({ code: 0.6 }, a(26.5), 1.2, 'none');
  ai('aiB', 5, 27.3);
  ai('aiA', 5, 27.8, 0.6);
  ai('aiA', 6, 28.7, 0.2);
  to({ dawn: 0.8 }, a(27.4), 1.4);
  to({ day: 0.25 }, a(27.6), 2.6, 'sine.inOut');
  to({ dawn: 0 }, a(29), 1.6);
  to({ type: 0 }, a(28.9), 0.2);
  set({ mMode: 3 }, a(29));
  to(DESK_UP, a(29.1), 0.5, 'back.out(1.4)');
  to({ zoom: 0 }, a(29.5), 1.5, 'power3.inOut');
  to(DESK, a(30.1), 0.4);
  to({ pend: 1 }, a(30.6), 0.5);
  clock(a(31), 18, 30);

  // The couch. The show, the next episode, and the question.
  doing(a(31), 'watch', 'Off to the couch');
  to({ ...STAND, x: 892 }, a(31), 0.4);
  to({ mon: 0 }, a(31.8), 0.6);
  to({ day: 0 }, a(31), 2);
  set({ sun: 0, moon: 0 }, a(31.6));
  const sofa = walk(1300, a(31.4));
  to({ lampF: 1 }, a(34), 0.3);
  c = catJump(1060, 430, a(33), 0.4);
  set({ chang: 0 }, a(33));
  c = catJump(1120, 560, c + 0.1);
  c = catWalk(1400, c + 0.1);
  c = catJump(1410, 496, c + 0.05);
  set({ cpose: 3, cface: -1 }, c);
  to({ face: 1 }, sofa, 0.16);
  to(SOFA, sofa, 0.5);
  clock(a(35.4), 19, 30);
  doing(a(35.4), 'watch', 'Watching Netflix');
  mark(a(35.4), 'watch');
  to({ tv: 1 }, a(35.4), 0.4);
  set({ tMode: 1, tT: 0 }, a(35.4));
  to({ tT: 1 }, a(35.5), 1.2, 'none');
  set({ tMode: 2, tT: 0 }, a(36.8));
  to({ tT: 0.94 }, a(36.8), 3.2, 'none');
  set({ tMode: 3, tT: 0 }, a(40));
  to({ tT: 1 }, a(40), 1, 'none');
  set({ tMode: 2, tT: 0 }, a(41));
  to({ tT: 0.2 }, a(41), 0.6, 'none');
  set({ tMode: 4 }, a(41.6));
  to(SOFA_UP, a(41.7), 0.4);
  clock(a(42.4), 22, 30);

  // A game: a different one each night.
  doing(a(42.4), 'play', game.doing);
  let end: number;
  if (game.couch) {
    const lean = game === GAMES[0] ? PAD_LEAN : PAD;
    set({ pad: 1 }, a(42.5));
    shoot(SHOT.match, a(42.5), 2);
    shoot({ vx: 1345, vy: 454, vw: 800 }, a(44.6), 4.8);
    to(lean, a(42.5), 0.4);
    set({ tMode: game === GAMES[0] ? 5 : 6 }, a(42.7));
    mark(a(42.7), 'play');
    to({ type: 1 }, a(42.9), 0.2);
    set({ cpose: 0, cface: 1 }, a(43.6));
    to({ type: 0 }, a(46.9), 0.1);
    to({ flash: 1 }, a(47), 0.2);
    to(CHEER, a(47), 0.35, 'back.out(1.6)');
    to(lean, a(47.8), 0.4);
    to({ flash: 0 }, a(48), 0.3);
    to({ type: 1 }, a(48.1), 0.2);
    to({ type: 0 }, a(49.4), 0.2);
    to({ tv: 0 }, a(49.6), 0.4);
    set({ pad: 0 }, a(49.8));
    set({ cpose: 3, cface: -1 }, a(49.8));
    end = a(49.8);
  } else {
    const racing = game === GAMES[1];
    const pose = racing ? RACE : PC;
    to({ tv: 0 }, a(42.6), 0.4);
    to({ ...SOFA, ...STAND, x: 1300 }, a(42.7), 0.4);
    const back = walk(892, a(43.1));
    to({ face: 1 }, back, 0.16);
    // the lamps go down: the screen lights the game
    to({ lampF: 0, pend: 0.12 }, a(43.4), 0.9);
    shoot({ ...SHOT.desk, vx: 1010 }, a(42.9), back - a(42.9) - 0.5);
    shoot(SHOT.race, back - 0.4, 1.8);
    shoot({ vw: 570 }, back + 1.5, 5.2);
    to({ pend: 1 }, back + 6.9, 0.3);
    to(pose, back, 0.45);
    to({ mon: 1 }, back, 0.4);
    set({ mMode: racing ? 4 : 5 }, back + 0.1);
    to(racing ? { wheel: 1 } : { headset: 1 }, back, 0.35, 'back.out(1.7)');
    mark(back + 0.1, 'play');
    to(racing ? { sway: 1 } : { type: 1 }, back + 0.4, 0.4);
    to({ sway: 0, type: 0 }, back + 4.3, 0.2);
    to({ flash: 1 }, back + 4.5, 0.2);
    to({ ...DESK_UP, x: 892 }, back + 4.5, 0.35, 'back.out(1.6)');
    to(pose, back + 5.3, 0.4);
    to({ flash: 0 }, back + 5.5, 0.3);
    to(racing ? { sway: 1 } : { type: 1 }, back + 5.6, 0.3);
    to({ sway: 0, type: 0 }, back + 6.6, 0.2);
    to({ mon: 0, wheel: 0, headset: 0 }, back + 6.9, 0.4);
    end = back + 7.1;
  }
  clock(end, 0, 50);

  // Bed. The phone, again.
  doing(end, 'sleep', 'Off to bed');
  to({ ...STAND, x: me }, end, 0.45);
  to({ head: -12 }, end + 0.1, 0.3);
  to({ head: 0 }, end + 0.5, 0.3);
  const atBed = walk(445, end + 0.5, 140);
  to({ lampF: 0 }, end + 1.4, 0.4);
  shoot(SHOT.bed, end + 0.2, atBed - end + 1);
  to({ lampB: 1 }, atBed - 0.8, 0.3);
  to({ face: 1 }, atBed, 0.16);
  to(LIE_PHONE, atBed, 0.7);
  to({ blanket: 0 }, atBed + 0.3, 0.5);
  set({ phone: 1 }, atBed + 0.6);
  to({ rice: 1 }, atBed + 1, 0.6);
  c = catJump(cat.x + 30, 560, end + 1);
  c = catWalk(452, c + 0.1, 190);
  c = catJump(395, 468, c + 0.05);
  set({ cpose: 3, cface: 1 }, c);
  // out through the window again, and the street has me as one light among the others
  const finish = Math.max(atBed + 5.2, c + 0.6);
  to({ out: 1 }, atBed + 1.1, 4, 'power2.inOut');
  doing(atBed + 0.6, 'sleep', 'One last scroll');
  to({ moon: 0.35 }, a(31.6), finish - a(31.6), 'none');
  if (last) clock(finish, 1, 24);
  return finish;
}

/** Minutes since midnight at a point in the loop. */
function clockAt(loop: Loop, local: number) {
  const k = loop.clock;
  let i = 0;
  while (i < k.length - 1 && k[i + 1][0] <= local) i++;
  const [t1, m1] = k[i], [t2, m2] = k[i + 1] ?? [loop.length, 90];
  const m2n = m2 < m1 ? m2 + 1440 : m2;
  return (m1 + (m2n - m1) * Math.min(1, (local - t1) / (t2 - t1 || 1))) % 1440;
}

function doingAt(loop: Loop, local: number) {
  let found = loop.doing[0];
  for (const d of loop.doing) { if (d[0] <= local) found = d; else break; }
  return found;
}

const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

/** Where the timeline next lands on a part of the day, after `now` (in total time). */
export function nextMark(loop: Loop, act: Act, now: number) {
  const base = now - (now % loop.length);
  const times = loop.marks.filter(m => m[1] === act).flatMap(([t]) => [base + t, base + t + loop.length]);
  return Math.min(...times.filter(t => t > now + 0.3));
}

type Layer = { el: SVGSVGElement; x: number; y: number; unit: number };
export type Ui = { root: HTMLElement; time: HTMLElement; doing: HTMLElement; acts: HTMLElement[]; narrow: { on: boolean; w: number; h: number } };

/** On phones, the framing that follows me and the close one on the screen. */
const PHONE = { vy: 365, vw: 600 }, PHONE_CLOSE = { vx: 1003, vy: 352, vw: 326 };
/** The shot from the street: my window in the middle of the building. */
const STREET_SHOT = { vx: 800, vy: 330, vw: 5200, phone: 3400 };
/** The stage's height over its width the shots are framed for (home.css). A shorter stage sees more to the sides, never less of the room's height. */
const TALL = 600 / 1600;
/** How much the floor's scale grows for each unit nearer the camera than the line the furniture stands on. */
const SLOPE = (1 - WALL_DEPTH) / (FEET - SEAM);
const mix = (from: number, to: number, k: number) => from + (to - from) * k;
/** A steady random number, 0 to 1, for a whole number. */
const chance = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

/** The drawing, from the state. Writes only what changed. */
export function makeRender(stage: HTMLElement, S: State, loop: Loop, ui: Ui) {
  const R: Record<string, SVGElement> = {};
  stage.querySelectorAll<SVGElement>('[data-r]').forEach(el => { R[el.dataset.r!] = el; });
  const joints = Array.from(stage.querySelectorAll<SVGGElement>('[data-j]'), g => {
    const [ax, ay] = g.dataset.at!.split(',').map(Number);
    return { g, k: g.dataset.j!, ax, ay };
  });
  const lines = Array.from(stage.querySelectorAll<SVGRectElement>('[data-code]'), r => ({ r, w: Number(r.dataset.code), i: Math.round((Number(r.getAttribute('y')) - CODE_TOP) / CODE_STEP) }));
  const msgs = Array.from(stage.querySelectorAll<SVGTextElement>('[data-msg]'), el => {
    const pane = el.dataset.msg!, text = el.dataset.text!;
    return { el, pane, text, i: (pane === 'a' ? CLAUDE : CODEX).indexOf(text) };
  });
  const zs = Array.from(stage.querySelectorAll<SVGTextElement>('[data-z]'));
  const shafts = Array.from(stage.querySelectorAll<SVGPathElement>('[data-shaft]'));
  const motes = Array.from(stage.querySelectorAll<SVGCircleElement>('[data-dust]'));
  const windows = Array.from(stage.querySelectorAll<SVGRectElement>('[data-lit]'));
  const layers = Object.fromEntries(Array.from(stage.querySelectorAll<SVGSVGElement>('[data-layer]'), el => [el.dataset.layer!, { el, x: 0, y: 0, unit: 0 }])) as Record<'wall' | 'floor' | 'mid' | 'street' | 'panes' | 'sign', Layer>;
  const letters = Array.from(stage.querySelectorAll<SVGGElement>('[data-letter]'));
  const players = Array.from(stage.querySelectorAll<SVGCircleElement>('[data-p]'));

  const seen = new WeakMap<Element, Record<string, string>>();
  const put = (el: Element | undefined, attr: string, v: string) => {
    if (!el) return;
    let s = seen.get(el);
    if (!s) seen.set(el, (s = {}));
    if (s[attr] === v) return;
    s[attr] = v;
    el.setAttribute(attr, v);
  };
  const n2 = (v: number) => v.toFixed(2);
  const op = (el: Element | undefined, v: number | boolean) => { const n = Number(v); put(el, 'opacity', n <= 0.002 ? '0' : n >= 0.998 ? '1' : n.toFixed(3)); };
  const tr = (el: Element | undefined, v: string) => put(el, 'transform', v);
  const text = (el: Element | undefined, v: string) => { if (el && el.textContent !== v) el.textContent = v; };

  let lit = -1, rimAt = -1, code = -1, cam = -1, shown = '', width = 0;
  let last = [0, 0, 0], sharp = [0, 0, 0, 0];

  /** Draws a layer again: which part of the world, at how many pixels to a unit. The one costly step, so it's rare. */
  const draw = (l: Layer, [x, y, w, h]: readonly number[], unit: number) => {
    Object.assign(l, { x, y, unit });
    l.el.setAttribute('viewBox', `${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)}`);
    l.el.style.width = `${(w * unit).toFixed(1)}px`;
    l.el.style.height = `${(h * unit).toFixed(1)}px`;
  };
  const angle: Record<string, number> = {};

  return function render() {
    const T = loop.tl.totalTime(), t = T;
    const local = T % loop.length;

    // The camera. On phones it follows me: it eases after me as I walk, and jumps when I'm far off (a skip, the first frame).
    const phone = ui.narrow.on, W = ui.narrow.w || 1, H = ui.narrow.h;
    let vx = S.vx, vy = S.vy, vw = S.vw;
    if (phone) {
      const target = Math.min(1300, Math.max(300, S.x));
      cam = cam < 0 || Math.abs(target - cam) > 150 ? target : cam + (target - cam) * 0.12;
      vx = mix(cam, PHONE_CLOSE.vx, S.zoom); vy = mix(PHONE.vy, PHONE_CLOSE.vy, S.zoom); vw = mix(PHONE.vw, PHONE_CLOSE.vw, S.zoom);
    } else {
      cam = -1;
      vw *= Math.max(1, (TALL * W) / H);
    }
    // Out to the street: the width grows by a steady factor, which reads as a steady speed, and the middle slides with it.
    const room = vw;
    if (S.out > 0) {
      const far = phone ? STREET_SHOT.phone : STREET_SHOT.vw * Math.max(1, (TALL * W) / H);
      vw = room * (far / room) ** S.out;
      const p = (vw - room) / (far - room);
      vx = mix(vx, STREET_SHOT.vx, p); vy = mix(vy, STREET_SHOT.vy, p) - S.crane * 720 * p;
    }
    vy += S.crane * 46 * (1 - S.out);
    // where the eye is, from the middle of the room: it drifts a little, as a held camera does, and leans with the pointer
    const far = vw / room;
    const eyeX = vx - VP[0] + (S.look * 110 + 16 * Math.sin(t * 0.31) + 7 * Math.sin(t * 0.83)) * far;
    const eyeY = vy - 366 + (S.lookY * 60 + 7 * Math.sin(t * 0.43)) * far + S.crane * 120 * (1 - S.out);
    const K = W / vw;
    /** A layer's scale: near ones grow faster as the camera moves in. */
    const scaleAt = (depth: number) => K * (1600 / vw) ** ((depth - 1) * (phone ? 0 : 0.55));
    const wallK = scaleAt(WALL_DEPTH);
    /** Where a point of the wall shows, in the furniture's units. */
    const fromWall = (x: number) => vx + ((x - vx - eyeX * (WALL_DEPTH - 1)) * wallK) / K;

    // daylight: one number, every colour follows (room.css)
    if (Math.abs(S.day - lit) > 0.002) { lit = S.day; ui.root.style.setProperty('--day', lit.toFixed(3)); }
    // the edge of me that faces a lit screen catches its light
    const rim = Math.round(Math.max(S.mon, S.tv, S.phone * 0.7) * (1 - 0.6 * S.day) * 50) / 50;
    if (rim !== rimAt) { rimAt = rim; ui.root.style.setProperty('--rim', String(rim)); }

    // the window
    const sunX = 110 + S.sun * 250, sunY = 345 - Math.sin(Math.PI * S.sun) * 175;
    const moonX = 110 + S.moon * 250, moonY = 330 - Math.sin(Math.PI * S.moon) * 150;
    tr(R.sun, `translate(${n2(sunX)} ${n2(sunY)})`);
    tr(R.moon, `translate(${n2(moonX)} ${n2(moonY)})`);
    op(R.stars, 1 - S.day); op(R.lit, 1 - S.day); op(R.dawn, S.dawn);
    op(R.cloudA, 0.9 - 0.5 * S.day); tr(R.cloudA, `translate(${n2(100 + ((t * 5 + 90) % 270))} 0)`);
    op(R.cloudB, 0.8 - 0.4 * S.day); tr(R.cloudB, `translate(${n2(90 + ((t * 3.1 + 200) % 300))} 0)`);
    // beyond the glass, what is further keeps up with the camera more
    tr(R.far, `translate(${n2(eyeX * 0.09)} 0)`); tr(R.cityFar, `translate(${n2(eyeX * 0.055)} 0)`); tr(R.cityNear, `translate(${n2(eyeX * 0.025)} 0)`);
    put(R.plane, 'cx', n2(120 + ((t * 5.2) % 240))); put(R.plane, 'cy', n2(192 - ((t * 5.2) % 240) * 0.09)); op(R.plane, (1 - S.day) * (t % 1.5 < 0.14 ? 1 : 0.22));
    op(R.mast, (1 - S.day) * (t % 2.6 < 1.2 ? 0.9 : 0.15));
    windows.forEach((el, i) => op(el, chance(Math.floor(t / 6 + i * 0.37) + i * 13) > 0.28 ? 0.62 : 0.08));
    const breeze = 0.9 * Math.sin(t * 0.7) + 0.4 * Math.sin(t * 1.9);
    tr(R.curtL, `translate(0 140) skewX(${n2(breeze)}) translate(0 -140)`); tr(R.curtR, `translate(0 140) skewX(${n2(breeze * 0.8 - 0.4)}) translate(0 -140)`);

    // what the sun or the moon lays into the room: shafts from the panes, their shape on the bed and on the floor
    const sunLight = S.day * Math.sin(Math.PI * S.sun), moonLight = (1 - S.day) * Math.sin(Math.PI * S.moon) * (0.72 + 0.12 * Math.sin(t * 0.5));
    // the lamps drown the moon: it takes the room over when they go off
    const beam = Math.max(sunLight, moonLight * (1 - 0.75 * Math.max(S.lampB, S.pend))), shift = 46 + (235 - (sunLight > moonLight ? sunX : moonX)) * 0.8;
    const panes = [[168, 261], [269, 362]].map(p => p.map(fromWall));
    shafts.forEach((el, i) => {
      put(el, 'd', panes.map(([l, r]) => {
        const e = (i - 1) * 7, end = (x: number) => 265 + (x - 265) * 1.42 + shift;
        return `M${n2(l + e)} 184 L${n2(r - e)} 184 L${n2(end(r) - e * 2)} 620 L${n2(end(l) + e * 2)} 620 Z`;
      }).join(' '));
      op(el, beam);
    });
    const onBed = panes.map(([l, r]) => {
      const at = (x: number, y: number) => n2(265 + (x - 265) * 1.12 + shift * ((y - 370) / 190));
      return `M${at(l, 424)} 424 L${at(r, 424)} 424 L${at(r, 486)} 486 L${at(l, 486)} 486 Z`;
    }).join(' ');
    for (const el of [R.bedSunA, R.bedSunB]) { put(el, 'd', onBed); op(el, beam); }
    put(R.fSun, 'd', [[168, 261], [269, 362]].map(([l, r]) => {
      const at = (x: number, y: number) => `${n2(onFloor(x + shift * 0.9, y))} ${y}`;
      return `M${at(l, 578)} L${at(r, 578)} L${at(r, 632)} L${at(l, 632)} Z`;
    }).join(' '));
    op(R.fSun, beam);
    motes.forEach((el, i) => {
      const own = chance(i), p = (chance(i + 50) + t * (0.008 + 0.012 * own)) % 1, sway = 9 * Math.sin(t * 0.5 + i * 2.1);
      const lamp = i % 3 === 0 && S.lampF > 0;
      put(el, 'cx', n2(lamp ? 1323 + (own - 0.5) * (60 + 170 * p) + sway : mix(panes[0][0], panes[1][1], own) + (shift + (own - 0.5) * 90) * p + sway));
      put(el, 'cy', n2(lamp ? 280 + 230 * p : 210 + 390 * p));
      op(el, Math.sin(Math.PI * p) * (0.45 + 0.4 * Math.sin(t * 1.3 + i * 1.7)) * (lamp ? S.lampF * 0.8 : beam));
    });

    // clocks
    const min = clockAt(loop, local), now = hhmm(min);
    tr(R.hourHand, `rotate(${n2((min * 0.5) % 360)} 470 214)`);
    tr(R.minHand, `rotate(${n2((min % 60) * 6)} 470 214)`);
    text(R.digits, now);
    tr(R.alarm, S.alarm > 0.01 ? `rotate(${n2(S.alarm * 7 * Math.sin(t * 55))} 484 467)` : 'rotate(0)');
    op(R.ring, S.alarm);

    // bed, table, desk
    op(R.blanketOn, 1 - S.blanket); op(R.blanketOff, S.blanket);
    tr(R.blanketOn, `translate(0 ${n2(Math.sin(t * 1.4) * 0.8)})`);
    tr(R.rice, `translate(0 ${n2(424 * (1 - S.rice))}) scale(1 ${n2(S.rice)})`);
    const s1 = (t * 0.6) % 1, s2 = (t * 0.6 + 0.5) % 1;
    tr(R.steamA, `translate(0 ${n2(-s1 * 8)})`); op(R.steamA, Math.sin(Math.PI * s1) * 0.8 * Math.min(1, S.rice * 2 - 0.6));
    tr(R.steamB, `translate(0 ${n2(-s2 * 8)})`); op(R.steamB, Math.sin(Math.PI * s2) * 0.7);
    const fan = (t * 400) % 360;
    tr(R.fanA, `rotate(${n2(fan)} 1151 478)`); tr(R.fanB, `rotate(${n2(-fan)} 1151 520)`);
    op(R.wheel, S.wheel);
    tr(R.wheel, `translate(962 420) scale(${n2(0.6 + 0.4 * S.wheel)}) translate(-962 -420)`);

    // light
    const tm = Math.round(S.tMode), dusk = 1 - 0.4 * S.day;
    const flicker = tm === 2 || tm >= 5 ? 0.82 + 0.18 * Math.sin(t * 7.3) * Math.sin(t * 2.9) : 1;
    const tv = S.tv * flicker * dusk, mon = S.mon * dusk, pc = (0.3 + 0.5 * S.mon) * dusk, pend = S.pend * dusk;
    // on the wall, behind everything
    op(R.wWin, Math.max(sunLight * 0.95, beam * 0.34) + S.dawn * 0.3);
    // from the street the lamps fill the whole window
    op(R.wLamps, Math.max(S.lampB, pend) * (0.16 + 0.62 * S.out));
    op(R.wBed, S.lampB); op(R.wPend, pend * (0.62 + 0.38 * S.out)); op(R.wMon, mon); op(R.wLamp, S.lampF * 0.46); op(R.wTv, tv * 0.95); op(R.wPc, pc * 0.6);
    // on the floor
    op(R.fBed, S.lampB * 0.7); op(R.fPend, pend * 0.75); op(R.fMon, mon * 0.6); op(R.fLamp, S.lampF * 0.7); op(R.fTv, tv * 0.9); op(R.fPc, pc);
    // in the air, and over what stands in it
    op(R.monGlow, mon * 0.5); op(R.tvGlow, tv * 0.42); op(R.pcGlow, pc);
    // the pointer is a light in the room, brightest at night
    const torch = S.torch * (1 - 0.7 * S.day);
    if (torch > 0) {
      const onWall = vx + eyeX * (WALL_DEPTH - 1) + ((S.px - vx) * K) / wallK;
      put(R.wTorch, 'cx', n2(onWall)); put(R.wTorch, 'cy', n2(S.py)); put(R.torch, 'cx', n2(S.px)); put(R.torch, 'cy', n2(S.py));
      put(R.fTorch, 'cx', n2(S.px + eyeX * 40 * SLOPE)); put(R.fTorch, 'cy', '600');
    }
    op(R.wTorch, torch * 0.8); op(R.torch, torch * 0.75); op(R.fTorch, torch * 0.7 * Math.max(0, Math.min(1, (S.py - 330) / 200)));
    op(R.pendCone, pend * 0.75); op(R.pendGlow, pend * 0.6); op(R.bulb, S.pend);
    op(R.floorGlow, S.lampF * 0.42); op(R.floorBulb, S.lampF); op(R.floorCone, S.lampF * 0.55); op(R.bedGlow, S.lampB); op(R.bedCone, S.lampB * 0.8);

    // the monitor
    op(R.monOn, S.mon);
    const mm = Math.round(S.mMode);
    op(R.mCode, mm === 1 || mm === 3); op(R.mPass, mm === 3); op(R.mRace, mm === 4); op(R.mAim, mm === 5);
    if (mm === 1 || mm === 3) {
      for (const m of msgs) {
        const p = m.pane === 'a' ? S.aiA : S.aiB;
        text(m.el, m.text.slice(0, p >= m.i + 1 ? m.text.length : p > m.i ? Math.round(m.text.length * (p - m.i)) : 0));
      }
      // a pane's dot pulses while its agent is working
      const busy = (p: number, said: string[]) => { const at = said[Math.min(said.length - 1, Math.floor(p))]; return p > 0 && p < said.length && !at.startsWith('>') ? 1 : 0; };
      op(R.dotA, 0.35 + 0.65 * busy(S.aiA, CLAUDE) * Math.abs(Math.sin(t * 6)));
      op(R.dotB, 0.35 + 0.65 * busy(S.aiB, CODEX) * Math.abs(Math.sin(t * 6)));
      op(R.mDiff, Math.min(1, Math.max(0, (S.aiA - 3.5) * 2)));
    }
    const typed = S.code * CODE.length, step = Math.floor(typed * 8);
    if (step !== code) {
      code = step;
      const whole = Math.floor(typed);
      for (const l of lines) put(l.r, 'width', n2(l.i < whole ? l.w : l.i === whole ? l.w * (typed % 1) : 0));
      tr(R.code, `translate(0 ${n2(-Math.max(0, whole - 12) * CODE_STEP)})`);
    }
    // on the track, the lights go by over the wall
    op(R.wSweep, mm === 4 ? S.mon * S.sway * 0.7 : 0);
    if (mm === 4) put(R.wSweep, 'cx', n2(1290 - ((t * 420) % 560)));
    if (mm === 4) { tr(R.raceDash, `translate(0 ${n2((t * 40) % 12)})`); op(R.raceWin, 0.45 + 0.55 * S.flash); }
    if (mm === 5) { tr(R.cross, `translate(${n2(1077 + 30 * Math.sin(t * 1.7))} ${n2(344 + 8 * Math.sin(t * 2.3))})`); op(R.aimWin, S.flash); }

    // the TV
    op(R.tvOn, S.tv);
    op(R.tMenu, tm === 1); op(R.tShow, tm === 2); op(R.tNext, tm === 3); op(R.tStill, tm === 4); op(R.tBall, tm === 5); op(R.tJump, tm === 6);
    if (tm === 1) put(R.tSel, 'x', String(1477.5 + Math.min(3, Math.floor(S.tT * 4)) * 25));
    if (tm === 2) { put(R.tProg, 'width', n2(98 * S.tT)); tr(R.tFig, `translate(${n2(Math.sin(t * 1.3) * 6)} 0)`); }
    if (tm === 3) text(R.tCount, String(Math.max(0, Math.ceil(5 * (1 - S.tT)))));
    if (tm === 5) {
      players.forEach((p, i) => {
        put(p, 'cx', n2((i < 3 ? 1500 : 1554) + (i % 3) * 6 + Math.sin(t * 1.1 + i) * 10));
        put(p, 'cy', n2(314 + (i % 3) * 17 + Math.cos(t * 0.9 + i * 1.7) * 6));
      });
      const goal = S.flash;
      put(R.tBallDot, 'cx', n2((1527 + Math.sin(t * 1.6) * 36) * (1 - goal) + 1572 * goal));
      put(R.tBallDot, 'cy', n2(332 + Math.sin(t * 2.7) * 14 * (1 - goal)));
      op(R.tGoal, S.flash);
    }
    if (tm === 6) {
      tr(R.tBlocks, `translate(${n2(-((t * 22) % 48))} 0)`);
      tr(R.tHero, `translate(0 ${n2(-Math.abs(Math.sin(t * 3.2)) * 16)})`);
      op(R.tClear, S.flash);
    }

    // me: the pose, blended into a walk cycle as I walk (the stride follows the distance, so feet don't slide)
    const w = S.walk, ph = (S.x * S.face) / 22, sn = Math.sin(ph), cs = Math.cos(ph);
    const stride: Partial<Record<string, number>> = {
      thighN: -24 * sn, shinN: 6 + 26 * Math.max(0, cs), thighF: 24 * sn, shinF: 6 + 26 * Math.max(0, -cs),
      uarmN: 16 * sn, farmN: -14, uarmF: -16 * sn, farmF: -14, spine: 3,
    };
    for (const { k } of joints) angle[k] = S[k as keyof State] * (1 - w) + (stride[k] ?? 0) * w;
    angle.spine += Math.sin(t * 1.7) * 0.8 + S.sway * 5 * Math.sin(t * 1.4);
    angle.head += S.chew * 2.5 * Math.sin(t * 13) - S.sway * 3 * Math.sin(t * 1.4 + 0.6) + S.type * 1.2 * Math.sin(t * 3.1);
    angle.farmN += S.type * 5 * Math.sin(t * 23);
    angle.farmF += S.type * 5 * Math.sin(t * 19 + 1.3);
    // hands stay level, so the spoon and the controller don't tip with the arm
    angle.handN = -(angle.spine + angle.uarmN + angle.farmN);
    angle.handF = -(angle.spine + angle.uarmF + angle.farmF);
    const bob = -2.5 * (1 - Math.abs(sn)) * w;
    tr(R.me, `translate(${n2(S.x)} ${n2(S.y + bob)}) rotate(${n2(S.rot)}) scale(${S.face} 1)`);
    put(R.meSh, 'cx', n2(S.x + 6 * S.face)); op(R.meSh, 1 - Math.min(1, Math.abs(S.rot) / 30));
    for (const j of joints) tr(j.g, `translate(${j.ax} ${j.ay}) rotate(${n2(angle[j.k])})`);
    tr(R.eye, S.sleep > 0.5 || t % 3.9 < 0.12 ? 'translate(0 -40.8) scale(1 0.08) translate(0 40.8)' : 'scale(1)');
    op(R.spoon, S.spoon); op(R.pad, S.pad); op(R.phone, S.phone); op(R.headset, S.headset);
    zs.forEach((z, i) => {
      const p = (t * 0.45 + i / 3) % 1;
      put(z, 'x', n2(150 + p * 26 + i * 4)); put(z, 'y', n2(410 - p * 46));
      op(z, S.sleep * Math.sin(Math.PI * p) * 0.8);
    });

    // the cat
    const cp = Math.round(S.cpose);
    tr(R.cat, `translate(${n2(S.cx)} ${n2(S.cy - Math.sin(Math.PI * S.hop) * 14)}) scale(${S.cface} 1)`);
    put(R.catSh, 'cx', n2(S.cx)); op(R.catSh, Math.max(0, 1 - (560 - S.cy) / 60));
    op(R.catSit, cp === 0); op(R.catWalk, cp === 1); op(R.catLoaf, cp === 2); op(R.catCurl, cp === 3);
    const frame = Math.floor(Math.abs(S.cx) / 9) % 2;
    op(R.legsA, frame === 0); op(R.legsB, frame === 1);
    tr(R.tailSit, `rotate(${n2(8 * Math.sin(t * 2.1))} -14 -4)`);
    tr(R.tailWalk, `rotate(${n2(6 * Math.sin(t * 5))} -24 -24)`);
    tr(R.tailHang, `rotate(${n2(4 * Math.sin(t * 1.6))} -38 -6)`);
    op(R.tailHang, S.chang); op(R.tailWrap, 1 - S.chang);
    const head = cp === 2 ? [31, -21] : [8, -44];
    const dx = (S.px - (S.cx + head[0] * S.cface)) * S.cface, dy = S.py - (S.cy + head[1]);
    const len = Math.hypot(dx, dy) || 1, look = Math.min(0.8, len / 60);
    const eyes = `translate(${n2((dx / len) * look)} ${n2((dy / len) * look * 0.6)})`;
    tr(R.pupS, eyes); tr(R.pupL, eyes);
    const shut = (t + 1.3) % 4.3 < 0.14 ? 0.15 : 1;
    tr(R.blinkS, shut < 1 ? `translate(0 -45) scale(1 ${shut}) translate(0 45)` : 'scale(1)');
    tr(R.blinkL, shut < 1 ? `translate(0 -22) scale(1 ${shut}) translate(0 22)` : 'scale(1)');
    tr(R.blinkW, shut < 1 ? `translate(0 -32) scale(1 ${shut}) translate(0 32)` : 'scale(1)');
    const breath = `scale(1 ${n2(1 + 0.025 * Math.sin(t * 2.4))})`;
    tr(R.catLoaf, breath); tr(R.catCurl, breath);
    tr(R.heart, `translate(${n2(S.cx - 6 * S.cface)} ${n2(S.cy - 62 - S.heart * 10)})`); op(R.heart, S.heart);
    put(R.meow, 'x', n2(S.cx)); put(R.meow, 'y', n2(S.cy - (cp === 0 ? 70 : cp === 2 ? 48 : 38) - S.meow * 6)); op(R.meow, S.meow);

    // The layers follow the camera by transform alone, each at its own depth, so a move never repaints them. What is drawn
    // stays at one size and is scaled; the furniture is drawn again, sharp, once a shot holds. The wall and the floor
    // aren't, so a close shot leaves them a little out of focus.
    const tall = H / K, held = Math.abs(vw - last[2]) < vw * 0.0014 && Math.abs(vx - last[0]) < 1.4 && Math.abs(vy - last[1]) < 1;
    last = [vx, vy, vw];
    if (W !== width) {
      width = W; sharp = [0, 0, 0, 0];
      const unit = W / (phone ? 600 : 1100);
      for (const k of ['wall', 'floor', 'mid'] as const) draw(layers[k], WORLD, unit);
      for (const k of ['street', 'panes', 'sign'] as const) draw(layers[k], STREET, W / (phone ? 2300 : 3400));
    }
    const mid = layers.mid, inside = !sharp[2] || (vx - vw / 2 >= sharp[0] && vx + vw / 2 <= sharp[0] + sharp[2] && vy - tall / 2 >= sharp[1] && vy + tall / 2 <= sharp[1] + sharp[3]);
    if (!inside) { sharp = [0, 0, 0, 0]; draw(mid, WORLD, W / (phone ? 600 : 1000)); }
    else if (held && S.out === 0 && Math.abs(K / mid.unit - 1) > 0.07) {
      const close = vw < 860;
      sharp = close ? [vx - vw * 0.65, vy - tall * 0.65, vw * 1.3, tall * 1.3] : [0, 0, 0, 0];
      draw(mid, close ? sharp : WORLD, K);
    }
    const place = (l: Layer, depth: number, k = scaleAt(depth)) => {
      const x = W / 2 + (l.x - vx - eyeX * (depth - 1)) * k, y = H / 2 + (l.y - vy - eyeY * (depth - 1)) * k;
      l.el.style.transform = `translate(${n2(x)}px, ${n2(y)}px) scale(${(k / l.unit).toFixed(4)})`;
    };
    place(layers.wall, WALL_DEPTH); place(mid, 1);
    // the floor ties the two together: its far edge stays on the wall's foot and its middle under the furniture
    const f = layers.floor, stand = H / 2 + (FEET - vy) * K, seam = H / 2 + (SEAM - vy - eyeY * (WALL_DEPTH - 1)) * wallK;
    const rise = (stand - seam) / (FEET - SEAM), lean = -K * eyeX * SLOPE;
    f.el.style.transform = `matrix(${[K / f.unit, 0, lean / f.unit, rise / f.unit, W / 2 + K * (f.x - vx) + lean * (f.y - FEET), stand + rise * (f.y - FEET)].map(v => v.toFixed(4)).join(', ')})`;

    // the street, while any of it is in the frame: the neighbours keep their own hours
    const outside = S.out > 0.02;
    for (const k of ['street', 'panes', 'sign'] as const) layers[k].el.style.visibility = outside ? '' : 'hidden';
    if (outside) {
      const pass = (l: Layer, at: number) => { const near = 1 / (1 - at / Math.max(vw, at * 1.6)); place(l, near, K * near); };
      pass(layers.street, FACADE_AT); pass(layers.panes, FACADE_AT); pass(layers.sign, SIGN_AT);
      const open = 1 - Math.min(1, Math.max(0, (S.out - 0.3) / 0.36)), slide = open * open * (3 - 2 * open) * 780;
      tr(R.paneL, `translate(${n2(-slide)} 0)`); tr(R.paneR, `translate(${n2(slide)} 0)`);
      op(R.stMine, 0.3 + 0.35 * Math.max(S.lampB, S.pend));
      const set = 0.62 + 0.38 * Math.sin(t * 4.1) * Math.sin(t * 1.7);
      op(R.stTv, set); op(R.stTvOn, set * 0.75);
      const beat = t * 5.2;
      tr(R.dancerA, `translate(0 ${n2(-9 * Math.abs(Math.sin(beat)))}) rotate(${n2(4.5 * Math.sin(beat))} 690 500)`);
      tr(R.dancerB, `translate(0 ${n2(-8 * Math.abs(Math.sin(beat + 0.7)))}) rotate(${n2(-5 * Math.sin(beat + 0.4))} 890 500)`);
      tr(R.stTail, `rotate(${n2(7 * Math.sin(t * 1.7))} -14 -4)`); tr(R.roofTail, `rotate(${n2(9 * Math.sin(t * 1.3))} -14 -4)`);
      // a car goes by below
      const car = ((t + 2.4) % 7) / 3.2;
      put(R.stCar, 'cx', n2(-2600 + 6800 * car)); op(R.stCar, car < 1 ? 0.75 * Math.sin(Math.PI * car) : 0);
      // one tube is on its way out: it dips now and then, well under three times a second
      const dip = t % 4.7 < 0.09 || (t % 4.7 > 0.5 && t % 4.7 < 0.62);
      letters.forEach((el, i) => op(el, i === 3 && dip ? 0.22 : 1));
      op(R.stSign, dip ? 0.66 : 0.8);
    }

    // the bar under the room
    const [, act, says] = doingAt(loop, local);
    const status = `${now.slice(0, 4)}0|${act}|${says}`;
    if (status !== shown) {
      shown = status;
      text(ui.time, `${now.slice(0, 4)}0`);
      text(ui.doing, says);
      ui.acts.forEach(b => b.setAttribute('aria-current', String(b.dataset.act === act)));
    }
  };
}
