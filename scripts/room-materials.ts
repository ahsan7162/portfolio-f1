// Bakes the footer room's materials (src/products/home/room/materials/*.avif): wood, plaster, cloth, leather, metal,
// brick, fur, and the whole floor in perspective. Each is black at a varying alpha, laid over the drawing's flat paint,
// so the room's day and night palette still sets every colour.
//
//   npx tsx scripts/room-materials.ts [name ...]     needs avifenc (brew install libavif); commit what it writes
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

const OUT = resolve('src/products/home/room/materials');

// ---- noise. Everything repeats over its lattice, so the tiles have no seams.
const { floor, sin, cos, abs, min, max, sqrt, PI } = Math;
const mod = (a: number, b: number) => ((a % b) + b) % b;
const clamp = (v: number, lo = 0, hi = 1) => min(hi, max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** A random number from 0 to 1 for a lattice point. */
function rnd(x: number, y: number, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed + 11, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise, 0 to 1, repeating every w by h lattice cells. */
function noise(x: number, y: number, w: number, h: number, seed = 0) {
  const xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = mod(xi, w), x1 = mod(xi + 1, w), y0 = mod(yi, h), y1 = mod(yi + 1, h);
  return mix(mix(rnd(x0, y0, seed), rnd(x1, y0, seed), sx), mix(rnd(x0, y1, seed), rnd(x1, y1, seed), sx), sy);
}
/** Noise at several sizes at once. */
function fbm(x: number, y: number, w: number, h: number, octaves: number, seed = 0) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) { const k = 2 ** i; sum += amp * noise(x * k, y * k, w * k, h * k, seed + i * 7); total += amp; amp *= 0.5; }
  return sum / total;
}
/** The distances to the nearest and second nearest of one point per cell: how a hide is pebbled. */
function cells(x: number, y: number, w: number, h: number, seed = 0) {
  const xi = floor(x), yi = floor(y); let a = 9, b = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = mod(xi + i, w), cy = mod(yi + j, h);
    const d = Math.hypot(xi + i + 0.15 + 0.7 * rnd(cx, cy, seed) - x, yi + j + 0.15 + 0.7 * rnd(cx, cy, seed + 1) - y);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return [a, b] as const;
}

// ---- the materials: how dark each point is, 0 to 1
type Shade = (x: number, y: number) => number;

/** Planed oak with the grain along x. `u` and `v` are units of the drawing; w and h are the size it repeats over. */
function grain(u: number, v: number, w: number, h: number, seed: number) {
  const wander = fbm(u / 128, v / 32, w / 128, h / 32, 2, seed) - 0.5;
  const line = (v / h) * 26 + wander * 4.4, rings = 0.5 + 0.5 * sin(2 * PI * line);
  // the early wood of each ring is open: fine broken lines that follow it
  const open = noise(u / 16, line * 5, w / 16, 130, seed + 3), fine = noise(u / 32, v / 0.5, w / 32, h / 0.5, seed + 4);
  const tone = fbm(u / 128, v / 32, w / 128, h / 32, 3, seed + 5);
  return clamp(0.06 + 0.17 * rings ** 3 + 0.26 * step(0.52, 0.86, open) * (0.4 + 0.6 * rings) + 0.2 * (fine - 0.4) + 0.42 * (tone - 0.42));
}

const FLOOR = { x: -460, y: 530, w: 2520, h: 210 }, VP = [800, 346] as const;
/** The floor: wide oak boards running away from the eye, each its own tone, and the wool rug by the couch. */
const boards: Shade = (px, py) => {
  const x = FLOOR.x + px, y = FLOOR.y + py, X = VP[0] + ((x - VP[0]) * 184) / (y - VP[1]), Z = (1300 * 184) / (y - VP[1]);
  const rug = Math.max(1219 - X, X - 1537, 546 - y, y - 606);
  if (rug < 0) {
    const inside = min(X - 1219, 1537 - X, (y - 546) * 2.6, (606 - y) * 2.6);
    const yarn = 0.5 + 0.5 * sin((X * 2 * PI) / 2.6), row = 0.5 + 0.5 * sin((Z * 2 * PI) / 3.4 + (floor(X / 2.6) % 2) * PI);
    const band = inside > 11 && inside < 15 ? 0.34 : inside > 19 && inside < 21 ? 0.26 : 0;
    const chevron = inside > 24 ? 0.16 * step(0.46, 0.54, mod(Z / 26 + abs(mod(X / 26, 1) - 0.5), 1)) : 0;
    return clamp(0.1 + 0.16 * yarn * row + 0.22 * fbm(X / 9, Z / 9, 900, 900, 3, 81) + band + chevron + 0.25 * (1 - step(0, 5, inside)));
  }
  const W = 26, n = floor(X / W), across = X / W - n, L = 330, start = rnd(n, 1, 5) * L, m = floor((Z + start) / L), along = (Z + start) / L - m;
  const wide = min(across, 1 - across) * W, end = min(along, 1 - along) * L;
  const tone = rnd(n, m, 9), wood = grain(Z + tone * 900, (across + tone * 7) * W, 4096, 128, 20);
  const gap = max(1 - step(0.25, 1.15, wide), 1 - step(0.5, 2.4, end));
  const worn = fbm(X / 90, Z / 90, 99, 99, 3, 41);
  // the shade the rug drops on the boards around it
  const drop = 0.4 * (1 - step(0, 7, rug));
  return clamp(0.05 + 0.3 * tone ** 1.2 + 0.85 * wood + 0.26 * (worn - 0.4) + 0.75 * gap + drop, 0, 0.94);
};

/** Limewashed plaster, lit from the left, so the passes of the brush just show. */
const plaster: Shade = (x, y) => {
  const at = (u: number, v: number) => fbm(u / 80 + 0.5 * noise(u / 160, v / 160, 4, 4, 3), v / 53.333, 8, 12, 4, 2);
  const slope = (at(x + 3, y + 2) - at(x, y)) * 3.6;
  return clamp(0.17 + 0.5 * (fbm(x / 213.333, y / 160, 3, 4, 3, 8) - 0.5) + 0.42 * slope + 0.09 * (noise(x / 2, y / 2, 320, 320, 4) - 0.5), 0, 0.6);
};
const oak: Shade = (x, y) => grain(x / 2, y / 2, 512, 128, 1);
/** A plain weave of thick and thin yarns, for the couch's cushion, the seat pads, the lampshades and the curtains. */
const linen: Shade = (x, y) => {
  const P = 6.4, cx = x / P, cy = y / P, i = floor(cx), j = floor(cy), N = 40, over = (i + j) % 2 === 0;
  const wx = 0.72 + 0.5 * rnd(mod(i, N), 0, 7), wy = 0.72 + 0.5 * rnd(0, mod(j, N), 8);
  const a = cos((cx - i - 0.5) * PI / wx), b = cos((cy - j - 0.5) * PI / wy);
  const lift = over ? a * (0.7 + 0.3 * b) : b * (0.7 + 0.3 * a);
  const slub = 0.16 * (noise(x / 64, y / P, 4, N, 5) + noise(x / P, y / 64, N, 4, 6) - 1);
  return clamp(0.52 - 0.46 * max(0, lift) + slub + 0.1 * (rnd(x, y, 2) - 0.5), 0, 0.8);
};
/** Brushed cotton: a soft nap over faint ribs. */
const fleece: Shade = (x, y) => clamp(0.13 + 0.1 * (fbm(x / 8, y / 8, 32, 32, 3, 1) - 0.5) + 0.16 * (noise(x / 2, y / 2.667, 128, 96, 9) - 0.5) + 0.05 * sin((x * PI) / 2) + 0.14 * (rnd(x, y, 3) - 0.5), 0, 0.5);
/** Twill: the yarns step across the cloth, and some took the dye better than others. */
const denim: Shade = (x, y) => {
  const d = mod(x + y * 1, 8) / 8, warp = floor(x / 4);
  return clamp(0.14 + 0.3 * step(0.35, 0.75, 0.5 + 0.5 * cos(2 * PI * d)) + 0.22 * (noise(warp, y / 25.6, 64, 10, 5) - 0.4) + 0.16 * (rnd(x, y, 6) - 0.5), 0, 0.72);
};
/** A thick knit: rows of V stitches with their own fuzz. */
const knit: Shade = (x, y) => {
  const w = 32, h = 25.6, col = floor(x / w), u = x / w - col, s = u < 0.5 ? 1 : -1, t = u < 0.5 ? u * 2 : (1 - u) * 2;
  const vv = y / h + (1 - t) * -0.62, row = floor(vv), v = vv - row;
  const round = sqrt(max(0, 1 - (2 * v - 1) ** 2)) * sqrt(max(0, 1 - (1.7 * t - 0.95) ** 2 * 0.8));
  const fibre = noise(x / 2.4 + s * y / 5, y / 6 + s * x / 7, 1e6, 1e6, 4 + mod(col, 8));
  return clamp(0.8 - 0.78 * round + 0.2 * (fibre - 0.5) + 0.05 * rnd(mod(col, 8), mod(row, 10), 3), 0, 0.88);
};
/** Pebbled hide, darker in the folds. */
const leather: Shade = (x, y) => {
  const [a, b] = cells(x / 6.4 + 0.5 * noise(x / 32, y / 32, 8, 8, 2), y / 5.333, 40, 48, 5);
  return clamp(0.12 + 0.36 * (1 - step(0, 0.34, b - a)) + 0.14 * a + 0.4 * (fbm(x / 64, y / 42.667, 4, 6, 3, 6) - 0.45), 0, 0.7);
};
const metal: Shade = (x, y) => clamp(0.1 + 0.34 * (noise(x / 85.33, y / 1.6, 3, 160, 1) - 0.35) + 0.2 * (noise(x / 32, y, 8, 256, 2) - 0.5), 0, 0.5);
/** Short hair lying one way. */
const fur: Shade = (x, y) => {
  const bend = 6 * noise(x / 32, y / 32, 6, 6, 3), n = 0.55 * noise((x + bend) / 1.6, y / 12, 120, 16, 1) + 0.45 * noise((x - bend) / 1.2, y / 8, 160, 24, 2);
  return clamp(0.12 + 0.5 * (n - 0.35) + 0.2 * step(0.6, 0.85, n) + 0.24 * (fbm(x / 48, y / 48, 4, 4, 2, 9) - 0.5), 0, 0.6);
};
/** Old brick: no two the same tone, edges knocked off, and mortar set back so each course throws a line of shade. */
const brick: Shade = (x, y) => {
  const cw = 46, ch = 16, row = floor(y / ch), sx = x / cw + (row % 2) * 0.5, col = floor(sx), u = (sx - col) * cw, v = y - row * ch, id = mod(col, 16);
  const chip = 2.6 * (fbm(x / 8, y / 8, 92, 48, 3, 4) - 0.5);
  const edge = min(u, cw - u, v, ch - v) - 1.7 + chip, face = step(-0.5, 0.7, edge);
  const tone = rnd(id, row, 3), pits = step(0.6, 0.95, fbm(x / 2.875, y / 3, 256, 128, 2, 7));
  const body = 0.08 + 0.42 * tone ** 1.6 + 0.3 * pits + 0.2 * (fbm(x / 46, y / 48, 16, 8, 3, 5) - 0.45) - 0.12 * step(2.4, 0.6, v - 1.4);
  const joint = 0.5 + 0.24 * (rnd(x, y, 8) - 0.5) + 0.3 * step(3, 0.4, v);
  return clamp(mix(joint, body, face), 0, 0.92);
};

/** name: width, height in pixels, the shade, samples a pixel, the encoder's quality, pixels a unit of the shade's own scale. */
const BAKE: Record<string, { w: number; h: number; shade: Shade; per?: [number, number]; q: number; k?: number }> = {
  floor: { w: 3360, h: 280, shade: boards, per: [2, 4], q: 38, k: 4 / 3 },
  plaster: { w: 640, h: 640, shade: plaster, q: 42 },
  oak: { w: 1024, h: 256, shade: oak, per: [1, 2], q: 46 },
  linen: { w: 256, h: 256, shade: linen, per: [2, 2], q: 46 },
  fleece: { w: 256, h: 256, shade: fleece, q: 44 },
  denim: { w: 256, h: 256, shade: denim, per: [2, 2], q: 46 },
  knit: { w: 256, h: 256, shade: knit, per: [2, 2], q: 48 },
  leather: { w: 256, h: 256, shade: leather, per: [2, 2], q: 48 },
  metal: { w: 256, h: 256, shade: metal, q: 42 },
  fur: { w: 192, h: 192, shade: fur, per: [2, 2], q: 46 },
  brick: { w: 736, h: 384, shade: brick, per: [2, 2], q: 46 },
};

function png(w: number, h: number, alpha: Uint8Array) {
  const raw = Buffer.alloc((w * 2 + 1) * h); // grey + alpha: black everywhere, only the alpha varies
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w * 2 + 1) + 2 + x * 2] = alpha[y * w + x];
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 4;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const tmp = mkdtempSync(join(tmpdir(), 'room-materials-')), only = process.argv.slice(2);
mkdirSync(OUT, { recursive: true });
for (const [name, { w, h, shade, per: [sx, sy] = [1, 1], q, k = 1 }] of Object.entries(BAKE)) {
  if (only.length && !only.includes(name)) continue;
  const alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) sum += shade((x + (i + 0.5) / sx) / k, (y + (j + 0.5) / sy) / k);
    alpha[y * w + x] = Math.round((sum / (sx * sy)) * 255);
  }
  const from = join(tmp, `${name}.png`), to = join(OUT, `${name}.avif`);
  writeFileSync(from, png(w, h, alpha));
  execFileSync('avifenc', ['-s', '1', '-y', '400', '-q', '100', '--qalpha', String(q), from, to], { stdio: 'pipe' });
  console.log(`${name.padEnd(8)} ${w}x${h}  ${(statSync(to).size / 1024).toFixed(1)} KB`);
}
rmSync(tmp, { recursive: true });
