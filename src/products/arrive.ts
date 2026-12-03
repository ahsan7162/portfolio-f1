// When a page is actually seen. Between pages a curtain covers the screen; a page's entrance
// should start as the curtain lifts, not when the page mounts behind it.
const waiting = new Set<() => void>();
let revealed = false;

/** Run `start` when the page is revealed (at once if it already is). Returns a canceller. */
export function onReveal(start: () => void) {
  if (revealed) { start(); return () => {}; }
  waiting.add(start);
  return () => { waiting.delete(start); };
}

/** The curtain has come down over the page. */
export function markCovered() { revealed = false; }

/** The curtain is lifting: every waiting entrance starts now. */
export function markRevealed() {
  revealed = true;
  waiting.forEach(start => start());
  waiting.clear();
}

/** The curtain carried the product's name onto the page title itself (Name in the noise): the title skips its entrance. */
let docked = false;
export function setDocked(on: boolean) { docked = on; }
/** Whether the title was docked by the curtain; asking clears it. */
export function takeDocked() { const d = docked; docked = false; return d; }
