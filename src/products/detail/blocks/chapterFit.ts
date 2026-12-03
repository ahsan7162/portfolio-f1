// How large a chapters block draws its product frame. The frame is drawn at the product's desktop width and scaled
// to the column, so a product never drops to its narrow layout on a laptop; it is capped so the pinned block,
// chapter bar included, fits the screen above the back-to-top button. A phone's column is too narrow to scale a
// desktop window into: there the product draws its own narrow layout, unscaled.

/** The width every frame is drawn at before it is scaled. */
export const DESIGN_W = 900;
/** Below this column width the frame is drawn as the product draws itself there (its narrow layout). */
export const NATURAL_BELOW = 480;
/** Scaled up past its design width a frame only gets blurry, a little at most. */
const MAX_K = 1.2;

/**
 * The scale for a frame of `h` px drawn at DESIGN_W, in a column `col` px wide, when `room` px of screen height are
 * left for it. null: draw it unscaled, at the column's own width.
 */
export function frameScale(col: number, h: number, room: number): number | null {
  if (col < NATURAL_BELOW || h <= 0) return null;
  return Math.max(0.3, Math.min(col / DESIGN_W, room / h, MAX_K));
}
