// Where the wall block's cards sit: rows of cards drifting sideways along a wall bowed toward the viewer.

/** `p` wrapped into [-span / 2, span / 2): a card that drifts off one end comes back in at the other. */
export const wrap = (p: number, span: number) => ((((p + span / 2) % span) + span) % span) - span / 2;

/** The furthest a row's end turns, in radians: past a right angle a card would swing back toward the middle. */
export const MAX_TURN = 1.2;

/**
 * A card `s` px along the wall from its middle, on a bow of radius `r`: how far across the screen it sits, how far it
 * comes toward the viewer, and how far it turns (degrees) to face the middle.
 */
export function bow(s: number, r: number) {
  const a = s / r;
  return { x: r * Math.sin(a), z: r * (1 - Math.cos(a)), turn: (-a * 180) / Math.PI };
}

/** The bow eased toward flat: `curve` 0 lays the row out straight, 1 on the full bow. */
export function bent(s: number, r: number, curve: number) {
  const b = bow(s, r);
  return { x: s + (b.x - s) * curve, z: b.z * curve, turn: b.turn * curve };
}

/**
 * How far one card has arrived when the wall as a whole is `p` of the way in (both 0 to 1): the middle first, a card at
 * the ends (`d` 1, its distance from the middle) `lag` later. Every card is in by the time `p` reaches 1.
 */
export const arrival = (p: number, d: number, lag = 0.45) => Math.min(1, Math.max(0, (p - d * lag) / (1 - lag)));

/** The bow's radius: `k` screen widths, but never so tight that a row `span` px long turns past MAX_TURN at its ends. */
export const radius = (width: number, span: number, k = 0.8) => Math.max(width * k, span / 2 / MAX_TURN);

/** Cards dealt into `rows` rows in turn, each row repeated until it holds at least `min` cards. Repeats are `copy`. */
export function deal<T>(cards: T[], rows: number, min: number) {
  const dealt = Array.from({ length: Math.min(rows, cards.length) }, (_, r) => cards.filter((_, i) => i % rows === r));
  return dealt.map((row) => Array.from({ length: Math.ceil(min / row.length) }, (_, c) => row.map((card) => ({ card, copy: c > 0 }))).flat());
}

/**
 * A card frame's light, from what the card shows, so the same card looks the same wherever it is drawn (an orbit
 * card and the wall card it lands on): where the light falls (`hx`, `hy`, percent) and how deep the colour goes (`mix`).
 */
export function look(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619) >>> 0;
  return { hx: h % 100, hy: 40 + ((h >>> 8) % 60), mix: 30 + ((h >>> 16) % 40) };
}

/**
 * Rows with landing places added: each `{ row, at }` puts a `land` entry into that row where it sits `at` card widths
 * from the middle of the wall when it has not drifted (every other row sits half a card over). Out-of-range rows are
 * skipped. Landing places are where cards flown in from elsewhere settle, keeping the shape they flew in.
 */
export function withLanding<T, L>(rows: T[][], landings: { row: number; at: number; land: L }[]): (T | L)[][] {
  return rows.map((row, ri) => {
    const mine = landings.filter((l) => l.row === ri).sort((a, b) => a.at - b.at);
    const n = row.length + mine.length;
    const out: (T | L | undefined)[] = Array.from({ length: n });
    // index i sits at (i + 0.5 - n / 2) widths from the middle, half a width more on odd rows
    for (const l of mine) {
      let i = Math.round(l.at + n / 2 - 0.5 - (ri % 2 ? 0.5 : 0));
      i = Math.min(n - 1, Math.max(0, i));
      while (out[i] !== undefined) i++;
      out[i] = l.land;
    }
    let k = 0;
    return out.map((x) => (x === undefined ? row[k++] : x)) as (T | L)[];
  });
}
