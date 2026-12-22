// The bb Dashboards turntable's six screens, taken apart: the one thing that slides past each frame and how it moves.
// The pictures are cut from the plugin's own drawing; every measure is on the dashboard's 900 x 567 board.
import type { Lifts, Part } from './types';

const src = (name: string) => `/products-media/bb-dashboards/v020/parts/${name}.webp`;
const part = (name: string, box: Part['box'], rest: Omit<Part, 'src' | 'box'> = {}): Part => ({ src: src(name), box, ...rest });

export const LIFTS = {
  // the passes float just off the turf while the ball goes round the team, then in off the net and out of the frame
  match: {
    plate: src('match-plate'),
    lifts: [
      { from: [350, 270], by: [-3, -4], size: 1.02, near: 24, parts: [
        part('match-passes', [30, 110, 640, 320]),
        part('match-ball', [0, 0, 20, 20], { move: 'run', time: 9, path: [[40, 283], [178, 350], [322, 276], [176, 214], [262, 118], [446, 190], [478, 344], [270, 416], [622, 404], [478, 344], [656, 262], [604, 122]] }),
        part('match-men', [10, 85, 670, 365]),
      ] },
      { from: [877, 283], by: [34, -14], size: 2.7, near: 50, via: [[-173, -69], [-87, -51], [-9, 1]], parts: [part('match-ball', [864, 270, 26, 26], { move: 'spin', time: 9 })] },
    ],
  },
  // her cushion hangs over the edge of the page and she sleeps
  cute: {
    plate: src('cute-plate'),
    lifts: [
      { from: [290, 290], by: [-6, 12], size: 1.17, near: 30, parts: [
        part('cute-pad', [70, 430, 440, 130]),
        part('cute-body', [100, 250, 350, 230], { move: 'breathe', time: 3.4 }),
        part('cute-tail', [210, 370, 250, 130], { move: 'sway', time: 4.6, turn: 3, about: [420, 440] }),
        part('cute-head', [60, 270, 250, 190], { move: 'bob', time: 3.4, late: 0.25 }),
        part('cute-z1', [214, 292, 26, 30], { move: 'float', time: 3.6 }),
        part('cute-z2', [231, 272, 30, 36], { move: 'float', time: 3.6, late: 1.2 }),
        part('cute-z3', [253, 246, 36, 42], { move: 'float', time: 3.6, late: 2.4 }),
      ] },
    ],
  },
  // the dial swings out past the edge, its sweep running
  rack: {
    plate: src('rack-plate'),
    lifts: [
      { from: [735, 259], by: [54, 2], size: 1.08, near: 50, parts: [part('rack-dial', [560, 84, 350, 350]), part('rack-sweep', [596, 120, 278, 278], { move: 'spin', time: 5 })] },
    ],
  },
  // the sun rides the day's curve to ten past two, then rises over the corner of the frame
  solar: {
    plate: src('solar-plate'),
    lifts: [
      { from: [544, 204], by: [322, -146], size: 3, near: 50, via: [[-465, 195], [-350, 117], [-236, 24], [-122, -24], [0, 0]], parts: [part('solar-sun', [504, 164, 80, 80], { move: 'bob', time: 7 })] },
    ],
  },
  // the globe rolls past the edge, the plane flies the route, and the postmark comes down
  trip: {
    plate: src('trip-plate'),
    lifts: [
      { from: [236, 296], by: [-46, 2], size: 1.17, near: 40, parts: [
        part('trip-globe', [30, 90, 412, 412]),
        part('trip-scale', [36, 96, 400, 400], { move: 'spin', time: 60 }),
        part('trip-way', [30, 90, 412, 412]),
        part('trip-plane', [0, 0, 31, 29], { move: 'run', time: 6, path: [[102, 244], [148, 215], [195, 199], [248, 193], [306, 197], [350, 209], [385, 226]] }),
      ] },
      { from: [798, 84], by: [0, 0], size: 1, near: 8, stamp: true, parts: [part('trip-post', [640, 14, 230, 140])] },
    ],
  },
  // the record slides past the edge of its deck and plays, and both meters move with it
  vinyl: {
    plate: src('vinyl-plate'),
    lifts: [
      { from: [284, 284], by: [-50, 0], size: 1.06, near: 40, parts: [
        part('vinyl-plat', [20, 20, 528, 528], { move: 'spin', time: 6 }),
        part('vinyl-disc', [44, 44, 480, 480]),
        part('vinyl-lab', [196, 196, 176, 176], { move: 'spin', time: 6 }),
        part('vinyl-arm', [380, 20, 230, 350], { move: 'sway', time: 3, turn: 0.5, about: [548, 96] }),
      ] },
      { from: [746, 108], by: [0, 0], size: 1, near: 1, parts: [
        part('vinyl-n1', [684, 64, 6, 82], { move: 'wag', time: 2.2, turn: 27, about: [687, 144] }),
        part('vinyl-n2', [804, 64, 6, 82], { move: 'wag', time: 1.7, turn: -24, about: [807, 144] }),
      ] },
    ],
  },
} satisfies Record<string, Lifts>;
