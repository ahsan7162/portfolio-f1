// What the drawn scenes (the hero's garage, the footer's room) paint with. A shape is painted flat from the palette, then a
// material goes over it, then its form: how the light rolls over it. The last two are fills, never filters.
import type { CSSProperties, SVGAttributes, SyntheticEvent } from 'react';

/** How light falls across a shape: [where, how much], below zero for shade and above for shine. */
export type Fall = [number, number][];
/** A gradient's stops from a fall of light. `.hi` (each scene's css) says how strong the shine is. */
export const stops = (fall: Fall) => fall.map(([at, v]) => (v <= 0
  ? <stop key={at} offset={at} stopColor="#000" stopOpacity={-v} />
  : <stop key={at} offset={at} className="hi" style={{ '--k': v } as CSSProperties} />));

type Shape = SVGAttributes<SVGElement> & { d?: string };
/** One shape, painted in layers: `of` names a paint (a class), then a material (m-) and a form (g-, or h- in the hero) laid over it. */
export function Part({ of, ...shape }: Shape & { of: string }) {
  const Tag = (shape.d ? 'path' : shape.r ? 'circle' : shape.cx ? 'ellipse' : 'rect') as 'path';
  return <>{of.split(' ').map(on => <Tag key={on} {...(/^[mgh]-/.test(on) ? { fill: `url(#${on})` } : { className: on })} {...shape} />)}</>;
}

/** For a texture's onError: one that can't load, or be read, leaves the paint under it instead of a broken picture. */
export const bare = (e: SyntheticEvent<HTMLElement | SVGElement>) => { e.currentTarget.style.display = 'none'; };

/** The same random numbers every time, so hair and rice are drawn alike on every visit. */
export function dice(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}
