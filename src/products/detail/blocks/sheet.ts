// The ask block's little sheet: what is picked, and what "round these" does to it. Columns C and D are typed in; E (left) and
// F (used) are formulas over them, so they follow and are never written to.

/** Two corners, as row and column from 0 (row 0 is the header). */
export type Pick = [number, number, number, number];
const TYPED = new Set([2, 3]);

export const span = ([r, c, r2, c2]: Pick) => ({ top: Math.min(r, r2), bottom: Math.max(r, r2), left: Math.min(c, c2), right: Math.max(c, c2) });
export const inPick = (p: Pick, r: number, c: number) => { const b = span(p); return r >= b.top && r <= b.bottom && c >= b.left && c <= b.right; };
export const placeOf = (p: Pick) => { const b = span(p), at = (r: number, c: number) => `${String.fromCharCode(65 + c)}${r + 1}`, a = at(b.top, b.left), z = at(b.bottom, b.right); return a === z ? a : `${a}:${z}`; };
export const cellsOf = (rows: string[][], p: Pick) => { const b = span(p); return rows.slice(b.top, b.bottom + 1).flatMap(r => r.slice(b.left, b.right + 1)); };
export const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const value = (v: string) => Number(v.replace(/[$,]/g, ''));

/** A row with its two formulas worked out again. */
export const followFormulas = (row: string[]) => {
  const [planned, spent] = [value(row[2]), value(row[3])];
  return [row[0], row[1], row[2], row[3], money(planned - spent), `${planned ? Math.round((spent / planned) * 100) : 0}%`];
};

/** Rounds the typed numbers in `p` to the nearest thousand. `changed` are the cells that got a new number, `formulas` whether the pick held any. */
export function roundIn(rows: string[][], p: Pick) {
  const changed: string[] = [];
  let formulas = false;
  const next = rows.map((row, r) => {
    if (r === 0) return row;
    const to = row.map((v, c) => {
      if (!inPick(p, r, c)) return v;
      if (c > 3) formulas = true;
      if (!TYPED.has(c)) return v;
      const n = money(Math.round(value(v) / 1000) * 1000);
      if (n !== v) changed.push(`${r}-${c}`);
      return n;
    });
    return to.some((v, c) => v !== row[c]) ? followFormulas(to) : row;
  });
  return { rows: next, changed, formulas };
}
