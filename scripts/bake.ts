// What the two material scripts share: seamless noise, and an AVIF encoder (avifenc, from brew install libavif).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

// ---- noise. Everything repeats over its lattice, so the tiles have no seams.
const { floor, min, max } = Math;
export const mod = (a: number, b: number) => ((a % b) + b) % b;
export const clamp = (v: number, lo = 0, hi = 1) => min(hi, max(lo, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const step = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** A random number from 0 to 1 for a lattice point. */
export function rnd(x: number, y: number, seed = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed + 11, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise, 0 to 1, repeating every w by h lattice cells. */
export function noise(x: number, y: number, w: number, h: number, seed = 0) {
  const xi = floor(x), yi = floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = mod(xi, w), x1 = mod(xi + 1, w), y0 = mod(yi, h), y1 = mod(yi + 1, h);
  return mix(mix(rnd(x0, y0, seed), rnd(x1, y0, seed), sx), mix(rnd(x0, y1, seed), rnd(x1, y1, seed), sx), sy);
}
/** Noise at several sizes at once. */
export function fbm(x: number, y: number, w: number, h: number, octaves: number, seed = 0) {
  let sum = 0, amp = 0.5, total = 0;
  for (let i = 0; i < octaves; i++) { const k = 2 ** i; sum += amp * noise(x * k, y * k, w * k, h * k, seed + i * 7); total += amp; amp *= 0.5; }
  return sum / total;
}
/** The distances to the nearest and second nearest of one point per cell: how a hide is pebbled. */
export function cells(x: number, y: number, w: number, h: number, seed = 0) {
  const xi = floor(x), yi = floor(y); let a = 9, b = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = mod(xi + i, w), cy = mod(yi + j, h);
    const d = Math.hypot(xi + i + 0.15 + 0.7 * rnd(cx, cy, seed) - x, yi + j + 0.15 + 0.7 * rnd(cx, cy, seed + 1) - y);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return [a, b] as const;
}

/** A picture: its size, and red, green, blue and alpha (0 to 1) at the middle of each pixel. */
export type Paint = (x: number, y: number) => readonly [number, number, number, number];
export type Bake = { w: number; h: number; at: Paint; /** samples a pixel, across and down */ per?: readonly [number, number]; /** quality of the colour and of the alpha */ q?: number; qa?: number };

function png(w: number, h: number, rgba: Uint8Array) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4); return out;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Bakes the pictures named on the command line, or all of them, into a folder. */
export function bake(folder: string, all: Record<string, Bake>) {
  const out = resolve(folder), tmp = mkdtempSync(join(tmpdir(), 'bake-')), only = process.argv.slice(2);
  mkdirSync(out, { recursive: true });
  for (const [name, { w, h, at, per: [sx, sy] = [1, 1], q = 50, qa = 46 }] of Object.entries(all)) {
    if (only.length && !only.includes(name)) continue;
    const rgba = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const c = at(x + (i + 0.5) / sx, y + (j + 0.5) / sy); r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3]; }
      rgba.set([r / (a || 1), g / (a || 1), b / (a || 1), a / (sx * sy)].map(v => Math.round(clamp(v) * 255)), (y * w + x) * 4);
    }
    const from = join(tmp, `${name}.png`), to = join(out, `${name}.avif`);
    writeFileSync(from, png(w, h, rgba));
    execFileSync('avifenc', ['-s', '1', '-y', '420', '-q', String(q), '--qalpha', String(qa), from, to], { stdio: 'pipe' });
    console.log(`${name.padEnd(9)} ${w}x${h}  ${(statSync(to).size / 1024).toFixed(1)} KB`);
  }
  rmSync(tmp, { recursive: true });
}
