// Where the tools sit in the apps block's orbit: every tool the tiles name, once, on two rings around the product.

/** Every item once, by name, in the order the groups first name it. */
export function everyApp<T extends { name: string }>(groups: T[][]): T[] {
  const seen = new Set<string>();
  return groups.flat().filter(a => !seen.has(a.name) && seen.add(a.name));
}

/** The rings' radii, in % of the orbit's box: the outer ring near its edge, the inner one about halfway in. */
export const RINGS = { out: 44, in: 26 } as const;

/**
 * Places `n` tools on the two rings, evenly spaced, each ring starting at the top and going clockwise: about a third on
 * the inner ring, the rest on the outer one (24 tools sit 8 and 16). `left` and `top` are the spot's centre in % of the
 * box. shortcut: past about 30 tools the outer ring crowds; add a third ring if a page needs that many.
 */
export function orbitSpots(n: number): { ring: keyof typeof RINGS; left: number; top: number }[] {
  const inner = Math.round(n / 3);
  const ring = (count: number, name: keyof typeof RINGS) => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 2 * Math.PI;
    return { ring: name, left: 50 + RINGS[name] * Math.sin(a), top: 50 - RINGS[name] * Math.cos(a) };
  });
  return [...ring(n - inner, 'out'), ...ring(inner, 'in')];
}
