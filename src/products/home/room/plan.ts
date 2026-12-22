// The room's measurements and what its screens say: shared by the drawing and by day.ts, which moves it.

/** The eye: every line running away from the camera meets here. */
export const VP = [800, 346] as const;
/** Where the floor meets the wall, and the line the furniture stands on. */
export const SEAM = 530, FEET = 560;
/** How far away the wall is: 1 is the furniture's plane, smaller is further. The floor runs through both. */
export const WALL_DEPTH = (SEAM - VP[1]) / (FEET - VP[1]);
/** Everything the camera can ever see, in the drawing's units: x, y, width, height. */
export const WORLD = [-460, -60, 2520, 800] as const;
/** A point of the floor's grid: x as measured on the wall's foot, brought forward to the line at y. */
export const onFloor = (x: number, y: number) => VP[0] + ((x - VP[0]) * (y - VP[1])) / (SEAM - VP[1]);

/** What the camera can see of the street: x, y, width, height. */
export const STREET = [-2100, -1500, 5800, 3100] as const;
/** How far in front of the furniture each layer is: the camera passes it when the shot is this wide. */
export const FACADE_AT = 275, SIGN_AT = 430;

/** Code on the monitor: [indent, width]. A width of 0 is a blank line. */
export const CODE: [number, number][] = [
  [0, 40], [1, 54], [1, 30], [2, 46], [2, 24], [1, 16], [0, 8], [0, 0], [0, 36], [1, 50], [2, 38], [2, 20],
  [3, 44], [2, 12], [1, 28], [0, 8], [0, 0], [0, 30], [1, 42], [1, 56], [2, 34], [1, 18], [0, 8], [0, 0],
  [0, 44], [1, 26], [2, 48], [2, 30], [1, 14], [1, 40], [0, 8], [0, 0], [0, 34], [1, 52], [1, 22], [0, 8],
];
export const CODE_STEP = 5.6, CODE_TOP = 311;

/** The two agent panes beside the code. A line starting ">" is what I (or the cat) typed. */
export const CLAUDE = ['> add retries to sync', '● reading sync.ts', '● editing sync.ts', '✓ +12 −3, tests in', '> ship it', '✓ build passed'];
export const CODEX = ['> fjjjj;;;;gggggf', '● looks like a cat', "> review claude's diff", '● reviewing 2 files', '✓ approved, 1 nit'];
