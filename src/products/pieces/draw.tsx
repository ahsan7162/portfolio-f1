// The twelve pieces on screen: twelve paths over a box, and a pen that draws a piece into one of them.
import type { Ref } from 'react';
import { ascent, between, letter, PIECES, type Piece } from './pieces';

/** Twelve empty paths. One unit is one px of the box it covers, or of `view` when it is given. */
export const PieceSvg = ({ ref, className = '', view }: { ref?: Ref<SVGSVGElement>; className?: string; view?: string }) => (
  <svg ref={ref} className={`pp-pieces ${className}`} viewBox={view} aria-hidden="true">
    {Array.from({ length: PIECES }, (_, i) => <path key={i} />)}
  </svg>
);

const paint = (tone: number) => (Math.abs(tone) < 0.01 ? 'var(--acc)' : `color-mix(in oklab, var(${tone > 0 ? '--ink' : '--ground'}) ${Math.round(Math.min(1, Math.abs(tone)) * 100)}%, var(--acc))`);

/** Draws piece `i` as `a`, or `t` of the way from `a` to `b`; null takes it away. */
export type Pen = (i: number, a: Piece | null, b?: Piece, t?: number) => void;
export function pen(svg: SVGSVGElement): Pen {
  const paths = [...svg.querySelectorAll('path')], colour: string[] = [];
  return (i, a, b = a ?? undefined, t = 0) => {
    const el = paths[i];
    if (!a || !b) { el.removeAttribute('d'); return; }
    const { d, tone, soft } = between(a, b, t), c = paint(tone);
    el.setAttribute('d', d);
    el.setAttribute('stroke-width', soft.toFixed(1));
    if (colour[i] !== c) { colour[i] = c; el.style.setProperty('--c', c); }
  };
}

/** The letters of a line of display type as pieces, each on its own letter; null when one has no outline (glyphs.gen.ts). */
export function lettersOf(box: HTMLElement, tone: number): Piece[] | null {
  const at = box.getBoundingClientRect(), k = at.width / box.offsetWidth || 1, size = parseFloat(getComputedStyle(box).fontSize);
  const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), range = document.createRange(), out: Piece[] = [];
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent ?? '';
    for (let c = 0; c < text.length; c++) {
      if (!text[c].trim()) continue;
      range.setStart(node, c); range.setEnd(node, c + 1);
      const r = range.getBoundingClientRect(), p = letter(text[c], (r.left - at.left) / k, (r.top - at.top) / k + ascent(size), size, tone);
      if (!p) return null;
      out.push(p);
    }
  }
  return out.length === PIECES ? out : null;
}

/** The box a piece fills. */
export function bounds(p: Piece) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.out.length; i += 2) { x0 = Math.min(x0, p.out[i]); x1 = Math.max(x1, p.out[i]); y0 = Math.min(y0, p.out[i + 1]); y1 = Math.max(y1, p.out[i + 1]); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
