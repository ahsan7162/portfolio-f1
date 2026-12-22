// Name in the noise: the first time a visitor opens a product, the curtain fills with a field of monospace letters
// made of that product's own words (its blockers, its ticket parts, its stack and features), the product's name is
// found inside it letter by letter in its colour, the field falls away and the name grows into the display type, its
// width easing from wide to tight. Later visits get the plain curtain. Kept apart from the shell so it can be tested.
import type { Product } from './types';

/** Fields that are paths, settings or long prose, not words worth showing in the field. */
const SKIP = new Set(['type', 'set', 'scene', 'surfaces', 'parts', 'id', 'kind', 'stage', 'tab', 'src', 'poster', 'media', 'alt', 'live', 'thumb', 'shots', 'lifts', 'href', 'sig', 'outputs', 'runs', 'before', 'after', 'body', 'text', 'note', 'head', 'line', 'desc', 'events', 'faq', 'answer', 'q', 'a', 'as']);

/** Words too common to say anything about a product. */
const FILLER = new Set(['THE', 'IT', 'ITS', 'OF', 'IN', 'TO', 'ON', 'AND', 'OR', 'FOR', 'IS', 'AT', 'BY', 'AS', 'BE', 'AN', 'IF', 'NO', 'SO', 'UP', 'WE', 'YOU', 'YOUR', 'WITH', 'FROM', 'THAT', 'THIS', 'ONE', 'ARE', 'CAN', 'NOT', 'BUT', 'ALL', 'HAS', 'WHAT', 'WHEN', 'THEN', 'INTO', 'OUT']);

/** The product's own vocabulary, in capitals, in a stable order: the field's letters are drawn from it. */
export function vocabulary(p: Product): string[] {
  const out: string[] = [];
  const walk = (v: unknown, key = '') => {
    if (SKIP.has(key)) return;
    if (typeof v === 'string') { out.push(v); return; }
    if (Array.isArray(v)) { v.forEach(x => walk(x, key)); return; }
    if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, k));
  };
  walk([p.stack, p.facts, p.hook]);
  walk(p.blocks);
  const words = out.flatMap(s => s.match(/[#A-Za-z0-9][A-Za-z0-9#.+-]*/g) ?? [])
    .map(w => w.replace(/[.]+$/, '').toUpperCase())
    .filter(w => w.length >= 2 && w.length <= 14 && !FILLER.has(w) && !/\.(JPG|PNG|WEBP|MP4|SVG)$/.test(w) && !/^\d+$/.test(w));
  return [...new Set(words)];
}

/** One long line of the vocabulary, words apart by a dot, to cut the field's rows from. */
export const stream = (words: string[]) => words.join(' · ') || 'BUILT BY MUHAMMAD AHSAN';

/** Products whose noise the visitor has seen, on this device: only a first visit plays the field. */
const seen = new Set<string>();
const KEY = 'pp-noise-seen';
const stored = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; } };
export const hasSeen = (slug: string) => seen.has(slug) || stored().includes(slug);
/** Called once the field has played to its end (not when it was cut short, as a fast Back cuts it). */
export function markSeen(slug: string) {
  seen.add(slug);
  try { const all = stored(); if (!all.includes(slug)) localStorage.setItem(KEY, JSON.stringify([...all, slug])); } catch { /* no storage: this page load remembers it */ }
}
