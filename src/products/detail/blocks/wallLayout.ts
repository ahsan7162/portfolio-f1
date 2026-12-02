// Where the wall block's cards sit: rows of cards turning on a ring seen from outside, like a drum: the near half of
// the ring is the wall, bowed toward the viewer, and a card that turns past the side goes out of sight.

/** `p` wrapped into [-span / 2, span / 2): a card that drifts off one end comes back in at the other. */
export const wrap = (p: number, span: number) => ((((p + span / 2) % span) + span) % span) - span / 2;

/** The furthest a card turns before it goes out of sight, in radians: just short of side-on. */
export const OUT_OF_SIGHT = 1.5;
/** The ring's radius, as a share of the screen's width: small enough that the ends of the wall turn well round. */
export const RING = 0.66;
/** How far the eye is from the ring's front, in radii (the CSS perspective): close, so the ends loom as they turn. */
export const EYE = 1.29;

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

/** Whether a card `s` px from the middle is in sight on a ring of radius `r` bent `curve` of the way: not turned past the side. */
export const inSight = (s: number, r: number, curve: number) => (Math.abs(s) / r) * curve <= OUT_OF_SIGHT;

/** Cards dealt into `rows` rows in turn, each row repeated until it holds at least `min` cards. Repeats are `copy`. */
export function deal<T>(cards: T[], rows: number, min: number) {
  const dealt = Array.from({ length: Math.min(rows, cards.length) }, (_, r) => cards.filter((_, i) => i % rows === r));
  return dealt.map((row) => Array.from({ length: Math.ceil(min / row.length) }, (_, c) => row.map((card) => ({ card, copy: c > 0 }))).flat());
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
