// Bakes the hero's materials (src/products/home/hero/materials/*.avif). The car's paint is worked out, not painted: each
// panel is given its bulge, and at every point the light it mirrors is looked up in a garage with five strip lights on
// the ceiling. So the highlights bend along the bodywork as they do on a real car.
//
//   npx tsx scripts/hero-materials.ts [name ...]     needs avifenc (brew install libavif); commit what it writes
import { COVER, POD, TUB } from '../src/products/home/hero/shape';
import { bake, cells, clamp, fbm, mix, mod, noise, rnd, step, type Paint } from './bake';

const { max, min, sqrt, abs, exp } = Math;
type Point = [number, number];

/** A drawing path (M, L, H, V, C, Z) as points close together. */
function points(d: string): Point[] {
  const out: Point[] = []; let x = 0, y = 0;
  for (const [, op, rest] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
    const n = rest.trim().split(/[\s,]+|(?=-)/).filter(Boolean).map(Number);
    const line = (tx: number, ty: number) => { const k = Math.ceil(Math.hypot(tx - x, ty - y) / 2) || 1; for (let i = 1; i <= k; i++) out.push([mix(x, tx, i / k), mix(y, ty, i / k)]); x = tx; y = ty; };
    if (op === 'M') { [x, y] = n; out.push([x, y]); }
    if (op === 'L') for (let i = 0; i < n.length; i += 2) line(n[i], n[i + 1]);
    if (op === 'H') line(n[0], y);
    if (op === 'V') line(x, n[0]);
    if (op === 'Z') line(...out[0]);
    if (op === 'C') for (let i = 0; i < n.length; i += 6) {
      const [ax, ay, bx, by, cx, cy] = n.slice(i, i + 6);
      for (let k = 1; k <= 60; k++) { const t = k / 60, u = 1 - t; out.push([u ** 3 * x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * cx, u ** 3 * y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * cy]); }
      x = cx; y = cy;
    }
  }
  return out;
}
/** A panel's top and bottom edge at every x, smoothed so a corner in the outline doesn't crease the paint. */
function edges(d: string, soft: number) {
  const p = points(d), x0 = Math.floor(min(...p.map(q => q[0]))) - 40, x1 = Math.ceil(max(...p.map(q => q[0]))) + 40;
  const top = Array.from({ length: x1 - x0 + 1 }, () => 1e9), foot = top.map(() => -1e9);
  p.forEach(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length];
    for (let x = Math.ceil(min(ax, bx)); x <= max(ax, bx); x++) { const y = bx === ax ? ay : mix(ay, by, (x - ax) / (bx - ax)); top[x - x0] = min(top[x - x0], y); foot[x - x0] = max(foot[x - x0], y); }
  });
  const fill = (v: number[], none: number) => { const a = v.findIndex(q => q !== none), b = v.reduce((last, q, i) => (q === none ? last : i), a); return v.map((q, i) => (i < a ? v[a] : i > b ? v[b] : q)); };
  const smooth = (v: number[]) => { let s = v; for (let pass = 0; pass < 3; pass++) s = s.map((_, i) => { let sum = 0, n = 0; for (let k = -soft; k <= soft; k++) if (s[i + k] !== undefined) { sum += s[i + k]; n++; } return sum / n; }); return s; };
  const read = (v: number[]) => (x: number) => { const i = clamp(x - x0, 0, v.length - 1.001), k = Math.floor(i); return mix(v[k], v[k + 1], i - k); };
  return { top: read(smooth(fill(top, 1e9))), foot: read(smooth(fill(foot, -1e9))) };
}

/** Values along the car: [x, value], eased from one to the next. */
const along = (...at: Point[]) => (x: number) => { const i = at.findIndex(q => q[0] > x); if (i === 0) return at[0][1]; if (i < 0) return at[at.length - 1][1]; return mix(at[i - 1][1], at[i][1], step(at[i - 1][0], at[i][0], x)); };

/** How far each panel stands out toward us (z) at a point of the drawing. */
type Bulge = (x: number, y: number) => number;
const cover = edges(COVER, 16), pod = edges(POD, 10), tub = edges(TUB, 14);
/** The engine cover: a narrow spine that swells to the shoulder, then tucks in over the gearbox. */
const coverZ: Bulge = (x, y) => {
  const T = cover.top(x), s = clamp((y - T) / (396 - T)), wide = along([322, 26], [430, 58], [560, 92], [700, 120], [860, 132])(x);
  const waist = along([400, 0.62], [700, 0.78], [880, 0.9])(x);
  return wide * (sqrt(1 - (1 - min(1, s / waist)) ** 2) - 0.4 * max(0, s - waist) ** 1.5 / (1.01 - waist)) + 6 * Math.sin(s * 5 + x / 130);
};
/** The sidepod: rolls over at the top, and is cut away underneath. */
const podZ: Bulge = (x, y) => {
  const T = pod.top(x), B = pod.foot(x), s = clamp((y - T) / max(8, B - T)), wide = along([560, 60], [700, 150], [860, 190], [1010, 200])(x);
  return wide * (sqrt(1 - (1 - min(1, s / 0.42)) ** 2.4) - 0.55 * max(0, s - 0.42) ** 1.7);
};
/** The tub and the nose: flat sides, rounded over at the top and the chin. */
const tubZ: Bulge = (x, y) => {
  const T = tub.top(x), B = tub.foot(x), s = clamp((y - T) / max(8, B - T)), wide = along([880, 104], [1050, 92], [1207, 74], [1340, 46], [1486, 26])(x);
  return wide * (1 - abs(2 * s - 0.94) ** 3.4) ** 0.36 + wide * 0.16 * s;
};

/** The five strip lights: where they start, how long each is, and where they hang above the car. */
const LAMPS = { x: 196, step: 247, long: 220, up: 560, near: 140, wide: 120 };
/** What is seen from a point of the car in a direction (x right, y up, z toward us): the lamps, the dark, the lit floor. */
function garage(px: number, py: number, pz: number, rx: number, ry: number, rz: number) {
  if (ry <= 0.002) { const t = (420 - py) / max(0.05, -ry), z = pz + rz * t; return 0.03 + 0.2 * exp(-(((z - 260) / 300) ** 2)) * step(0, 0.3, -ry); }
  const t = (LAMPS.up + py - 160) / ry, x = px + rx * t, z = pz + rz * t, u = x - LAMPS.x, i = clamp(Math.floor(u / LAMPS.step), 0, 4), v = u - i * LAMPS.step;
  const inside = step(-7, 7, v) * step(-7, 7, LAMPS.long - v) * step(-9, 9, z - LAMPS.near) * step(-9, 9, LAMPS.near + LAMPS.wide - z);
  // the haze the lamps light up around themselves, and the ceiling going dark behind it
  const haze = exp(-(((z - LAMPS.near - 37) / 210) ** 2)) * step(-300, 60, u) * step(-300, 60, 1235 - u);
  return 15 * inside + 0.5 * haze + 0.05;
}
const BONE = [0.93, 0.915, 0.865] as const;
/** The colour of the paint at a point of a panel. */
function lit(z: Bulge, x: number, y: number) {
  const e = 0.9, zx = (z(x + e, y) - z(x - e, y)) / (2 * e), zy = (z(x, y + e) - z(x, y - e)) / (2 * e), len = sqrt(zx * zx + zy * zy + 1);
  const nx = -zx / len, ny = zy / len, nz = 1 / len, pz = z(x, y);
  const seen = garage(x, y, pz, 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1), fresnel = 0.045 + 0.955 * (1 - nz) ** 5;
  const fall = max(0, 0.93 * ny + 0.36 * nz), under = 1 - 0.72 * step(318, 404, y);
  const body = 0.035 + 1.05 * fall ** 1.35 + 0.07 * max(0, -ny);
  return BONE.map(c => { const v = c * body * under + fresnel * seen; return clamp((v / (1 + 0.24 * v)) * 1.2) ** (1 / 2.1); });
}
/** A panel's paint over a box of the drawing, at `k` pixels a unit. */
const panel = (z: Bulge, box: readonly [number, number, number, number], k: number, over?: { z: Bulge; from: (x: number, y: number) => boolean }) => {
  const at: Paint = (px, py) => { const x = box[0] + px / k, y = box[1] + py / k, [r, g, b] = lit(over?.from(x, y) ? over.z : z, x, y); return [r, g, b, 1]; };
  return { w: Math.round(box[2] * k), h: Math.round(box[3] * k), at };
};
const inPod = (x: number, y: number) => x > 556 && x < 1022 && y >= pod.top(x) - 1 && y <= pod.foot(x) + 1;

/** The light the pointer carries: where a lamp held in front of the car would shine, as white at a varying alpha. */
const glint: Paint = (px, py) => {
  const x = 318 + px / 1.5, y = 164 + py / 1.5;
  const on = inPod(x, y) ? podZ : x > 880 && y >= tub.top(x) && y <= tub.foot(x) ? tubZ : x < 882 && x > 446 + (y - 272) * 0.48 && y >= cover.top(x) && y <= cover.foot(x) ? coverZ : null; // not on the bare carbon
  if (!on) return [1, 1, 1, 0];
  const e = 0.9, zx = (on(x + e, y) - on(x - e, y)) / (2 * e), zy = (on(x, y + e) - on(x, y - e)) / (2 * e), len = sqrt(zx * zx + zy * zy + 1), nz = 1 / len, ry = (2 * nz * zy) / len, rz = 2 * nz * nz - 1;
  const at = ry <= 0.01 ? 9999 : on(x, y) + (rz * 420) / ry;
  return [1, 1, 1, clamp(0.85 * step(-26, 10, at - 420) * step(-26, 10, 560 - at) + 0.3 * exp(-(((at - 490) / 260) ** 2)))];
};

/** A wheel, still: the tyre's bulge, a machined lip, and a dished cover turned on a lathe, whose shine stays put as it spins. */
const wheel: Paint = (px, py) => {
  const x = px / 3 - 94, y = py / 3 - 94, r = Math.hypot(x, y), up = -y / (r || 1), side = x / (r || 1);
  if (r > 92.6) return [0, 0, 0, 0];
  const edge = clamp((92.6 - r) * 1.6), warm = (v: number): readonly [number, number, number, number] => { const g = clamp(v) ** (1 / 2.1); return [g, g * 0.985, g * 0.94, edge]; };
  if (r > 61) {
    // rubber: a dull, wide shine over the shoulder, moulded ribs, and dust in the grain
    const t = (r - 61) / 31.6, slope = -Math.sign(2 * t - 1) * abs(2 * t - 1) ** 2.2 * 1.5, len = sqrt(slope * slope + 1), ny = (-slope * up) / len, nz = 1 / len;
    const ry = 2 * nz * ny, rz = 2 * nz * nz - 1, shine = max(0, ry * 0.9 + rz * 0.42) ** 9, rib = 1 - 0.35 * exp(-(((mod(r, 10.4) - 1) / 0.5) ** 2));
    return warm((0.012 + 0.05 * max(0, 0.9 * ny + 0.4 * nz) + 0.17 * shine) * rib * (0.86 + 0.28 * noise(x * 2.2, y * 2.2, 999, 999, 4)) * (1 - 0.6 * step(89.6, 92.4, r)));
  }
  // turned metal shines in fans, toward and away from the light, whichever way the wheel has turned
  const fan = abs(up) ** 9 + 0.32 * abs(0.88 * up + 0.47 * side) ** 26 + 0.32 * abs(0.88 * up - 0.47 * side) ** 26, groove = 0.86 + 0.28 * noise(r * 2.4, 3, 999, 99, 7);
  if (r > 57) return warm((0.13 + 0.85 * fan * (up > 0 ? 1 : 0.55)) * groove);
  if (r > 55.4) return warm(0.004);
  const dish = 0.55 + 0.45 * step(8, 55, r), well = 1 - 0.75 * exp(-(((r - 17) / 6) ** 2));
  return warm((0.02 + 0.2 * fan * (up > 0 ? 1 : 0.5)) * dish * groove * well * (0.7 + 0.5 * step(-0.6, 1, up)));
};

/** The car upside down in the polished floor: it blurs and fades with depth. */
const mirror: Paint = (px, py) => {
  const x = px / 0.75 + 60, down = py / 0.75;
  let sum = [0, 0, 0], n = 0;
  for (let j = -8; j <= 8; j++) for (let i = -5; i <= 5; i++) {
    // each row of samples a little off the last, so the blur has no bands in it
    const X = x + (i + 0.5 * (j % 2)) * (1.8 + down * 0.05), y = 418 - down + (j + 0.33 * (i % 3)) * (0.9 + down * 0.045);
    let c: number[] | null = null;
    const wheelAt = [291, 1207].find(w => Math.hypot(X - w, y - 328) < 92);
    if (wheelAt) c = [...wheel((X - wheelAt + 94) * 3, (y - 328 + 94) * 3)].slice(0, 3).map(v => v * 0.9);
    else if (inPod(X, y)) c = lit(podZ, X, y);
    else if (X > 880 && X < 1486 && y >= tub.top(X) && y <= tub.foot(X)) c = lit(tubZ, X, y);
    else if (X > 324 && X < 882 && y >= cover.top(X) && y <= cover.foot(X)) c = lit(coverZ, X, y);
    else if (X > 112 && X < 238 && y > 200 && y < 330) c = [0.62, 0.61, 0.57];
    else if (X > 1390 && X < 1506 && y > 372 && y < 405) c = [0.55, 0.54, 0.5];
    n++;
    if (c) { const got = c; sum = sum.map((v, k) => v + got[k] ** 2.1); }
  }
  // a floor only ever adds the light it reflects, so what is dark in it is simply clear
  const bright = (max(...sum) / n) ** (1 / 1.6), top = max(...sum, 1e-6);
  return [(sum[0] / top) ** 0.5, (sum[1] / top) ** 0.5, (sum[2] / top) ** 0.5, 0.62 * bright * (1 - step(0, 128, down)) ** 1.4 * step(56, 110, x) * (1 - step(1400, 1512, x))];
};

/** Twill carbon under lacquer: bundles of fibre going over two and under two. */
const carbon: Paint = (x, y) => {
  const P = 8, i = Math.floor(x / P), j = Math.floor(y / P), over = mod(i + j, 4) < 2, u = over ? mod(x, P) / P : mod(y, P) / P, run = over ? y : x;
  const fibre = noise(over ? x * 1.6 : run / 5, over ? run / 5 : y * 1.6, 999, 999, over ? 1 : 2);
  return [0, 0, 0, clamp((over ? 0.12 : 0.5) + 0.3 * (2 * u - 1) ** 4 + 0.22 * (fibre - 0.5))];
};

/** Cast concrete: cloudy, pitted, run with old water, and barred by the boards it was poured against. */
const concrete: Paint = (x, y) => {
  const cloud = fbm(x / 160, y / 128, 6, 5, 4, 2), [pit] = cells(x / 24, y / 24.615, 40, 26, 6), size = 0.2 * max(0, rnd(Math.floor(x / 24), Math.floor(y / 24.615), 8) - 0.72);
  const run = fbm(x / 12, y / 213.333, 80, 3, 3, 5), board = noise(3, y / 40, 9, 16, 9);
  return [0, 0, 0, clamp(0.26 + 0.6 * (cloud - 0.5) + 0.3 * (run - 0.5) + 0.1 * (board - 0.5) + (size > 0.004 ? 0.55 * step(size, size * 0.6, pit) : 0) + 0.1 * (noise(x / 2, y / 2, 480, 320, 3) - 0.5), 0, 0.86)];
};

/** The garage floor in perspective about (800, 150): sealed concrete, saw-cut joints, and years of tyre marks. */
const GROUND = { x: -1200, y: 352, w: 4000, h: 460 };
const ground: Paint = (px, py) => {
  const x = GROUND.x + px / 0.8, y = GROUND.y + py / 0.8, X = 800 + ((x - 800) * 270) / (y - 150), Z = (900 * 270) / (y - 150);
  const cut = min(abs(mod(X + 40, 420) - 210) , abs(mod(Z, 300) - 150) * 0.7), cloud = fbm(X / 140, Z / 140, 999, 999, 4, 3), swirl = fbm(X / 26 + 3 * cloud, Z / 60, 999, 999, 3, 5);
  // rubber laid down where cars pull in and out
  const lane = exp(-(((y - 428) / 7) ** 2)) + 0.6 * exp(-(((y - 446) / 5) ** 2)), rubber = lane * step(0.3, 0.75, fbm(x / 300, y / 6, 999, 999, 3, 12));
  return [0, 0, 0, clamp(0.24 + 0.62 * (cloud - 0.45) + 0.2 * (swirl - 0.5) + 0.55 * (1 - step(0.4, 2.2, cut)) + 0.4 * rubber + 0.08 * (rnd(px, py, 6) - 0.5), 0, 0.92)];
};

/** Old sign paint: the brush ran dry in places, and it has flaked. The alpha is what is left of it. */
const paint: Paint = (x, y) => {
  const dry = fbm(x / 5.333, y / 128, 192, 5, 3, 4), flake = fbm(x / 12.8, y / 12.8, 80, 50, 4, 9) - 0.16 * step(0.35, 0.6, fbm(x / 128, y / 128, 8, 5, 3, 14));
  return [0, 0, 0, clamp(0.96 - 0.42 * step(0.52, 0.82, dry) - 0.72 * step(0.66, 0.72, flake), 0.16, 1)];
};

bake('src/products/home/hero/materials', {
  cover: { ...panel(coverZ, [318, 164, 566, 236], 2), per: [2, 2], q: 62 },
  tub: { ...panel(tubZ, [556, 256, 936, 144], 2, { z: podZ, from: inPod }), per: [2, 2], q: 62 },
  glint: { w: 1761, h: 354, at: glint, per: [2, 2], q: 30, qa: 50 },
  wheel: { w: 564, h: 564, at: wheel, per: [2, 2], q: 56, qa: 70 },
  mirror: { w: 1110, h: 96, at: mirror, q: 46, qa: 50 },
  carbon: { w: 64, h: 64, at: carbon, per: [2, 2], q: 30, qa: 60 },
  concrete: { w: 960, h: 640, at: concrete, q: 30, qa: 36 },
  ground: { w: 3200, h: 368, at: ground, per: [1, 2], q: 30, qa: 34 },
  paint: { w: 1024, h: 640, at: paint, q: 30, qa: 38 },
});
