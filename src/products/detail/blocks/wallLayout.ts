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

/** The bow's radius: `k` screen widths, but never so tight that a row `span` px long turns past MAX_TURN at its ends. */
export const radius = (width: number, span: number, k = 0.8) => Math.max(width * k, span / 2 / MAX_TURN);

/** Cards dealt into `rows` rows in turn, each row repeated until it holds at least `min` cards. Repeats are `copy`. */
export function deal<T>(cards: T[], rows: number, min: number) {
  const dealt = Array.from({ length: Math.min(rows, cards.length) }, (_, r) => cards.filter((_, i) => i % rows === r));
  return dealt.map((row) => Array.from({ length: Math.ceil(min / row.length) }, (_, c) => row.map((card) => ({ card, copy: c > 0 }))).flat());
}
