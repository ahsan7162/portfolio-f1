// When a page is actually seen. Between pages a curtain covers the screen; a page's entrance
// should start as the curtain lifts, not when the page mounts behind it.
import { useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/** What waits for the reveal, in page order: the part of the page it is for, and whether that is only a picture (onTurn). */
const waiting = new Map<() => void, { el?: Element; picture?: boolean }>();
let revealed = false;

/**
 * Run `start` when the page is revealed (at once if it already is). Returns a canceller. With `el`, a part of the
 * page: one still below the screen then sets up a moment later, so a long page does not hold up its own opening.
 */
export function onReveal(start: () => void, el?: Element) { return wait(start, { el }); }

/**
 * The same for a picture, a chart or a demo that nothing else on the page is placed by: below the screen it always
 * waits its turn, after the parts that are, however the visitor moves. With no `el` it is taken to be below.
 */
export function onTurn(start: () => void, el?: Element) { return wait(start, { el, picture: true }); }

function wait(start: () => void, what: { el?: Element; picture?: boolean }) {
  if (revealed) { start(); return () => {}; }
  waiting.set(start, what);
  return () => { waiting.delete(start); };
}

/** The page is on screen, with no curtain over it. */
export const isRevealed = () => revealed;

/** How long the page's own entrance has the browser to itself, in ms, before the parts below set up. */
const ENTRANCE = 800;
const MOVES = ['wheel', 'touchstart', 'scroll'] as const, JUMPS = ['keydown', 'click'] as const;

let turn = 0;
/** The parts below the screen one per task, in page order, then the pictures. */
function next() {
  const [start] = [...waiting].find(([, w]) => !w.picture) ?? [...waiting][0] ?? [];
  if (!start) { stopTurns(); return; }
  // a picture is drawn by React a moment after its turn: a gap, or several are drawn as one
  turn = window.setTimeout(next, waiting.get(start)?.picture ? 40 : 0);
  waiting.delete(start);
  start();
}

/** The visitor has begun to scroll: the turns start now, still one per task, so the scroll stays smooth. */
function hurry() {
  if (window.scrollY > window.innerHeight) { flush(); return; }
  clearTimeout(turn);
  turn = window.setTimeout(next);
}

/** The visitor may land anywhere next (a key, a link, the scrollbar): every part left, now. */
function flush() {
  stopTurns();
  for (const [start, { picture }] of waiting) if (!picture && waiting.delete(start)) start();
  turn = window.setTimeout(next);
}

/** No more turns: everything has run, or the page is being left. */
function stopTurns() {
  clearTimeout(turn);
  MOVES.forEach(e => window.removeEventListener(e, hurry, true));
  JUMPS.forEach(e => window.removeEventListener(e, flush, true));
}

/** The curtain has come down over the page. */
export function markCovered() { revealed = false; stopTurns(); }

/** The curtain is lifting: every waiting entrance starts now, and the parts below the screen follow once it has played. */
export function markRevealed() {
  revealed = true;
  // opened part-way down (a #link): the pins above have to be in place at once
  const whole = window.scrollY > 0 || !!window.location.hash;
  const below = [...waiting].filter(([, { el, picture }]) => (picture || !whole) && (el ? el.getBoundingClientRect().top >= window.innerHeight : picture)).map(([start]) => start);
  for (const start of waiting.keys()) if (!below.includes(start) && waiting.delete(start)) start();
  if (!below.length) return;
  MOVES.forEach(e => window.addEventListener(e, hurry, { capture: true, passive: true }));
  JUMPS.forEach(e => window.addEventListener(e, flush, true));
  turn = window.setTimeout(next, ENTRANCE);
}

/** For a lazy part that starts below the screen: its code is fetched as the page opens and drawn after the entrance, so the page never waits for it, or shares the network with it, to open. */
export const afterEntrance = <T,>(load: () => Promise<T>) => async () => {
  const drawn = new Promise<void>(go => { onTurn(go); });
  await new Promise<void>(go => { onReveal(go); });
  const code = await load();
  await drawn;
  return code;
};

let mounting = Promise.resolve();
/** Resolves once the page behind the curtain is all there (useParts). */
export const pageMounted = () => mounting;

/**
 * Mounts a page a part at a time behind the curtain, in short tasks: laid out in one go, a long page holds the
 * browser for a second on a phone. Returns how many of `total` to draw. A page shown with no curtain (Back,
 * Forward) is drawn whole at once: its scroll position needs all of it.
 */
export function useParts(total: number) {
  const [n, setN] = useState(() => (revealed ? Infinity : 1));
  useLayoutEffect(() => {
    if (revealed) return;
    let timer = 0;
    mounting = new Promise(done => {
      const step = (from: number) => {
        if (from > total) { done(); return; }
        timer = window.setTimeout(() => {
          // light parts share a task, a heavy one ends it
          const until = performance.now() + 45;
          let i = from;
          do {
            const part = i++;
            flushSync(() => setN(part < total ? part : Infinity));
            void document.documentElement.offsetHeight; // laid out now, so its layout counts as its own time
          } while (i <= total && performance.now() < until);
          step(i);
        });
      };
      step(2);
    });
    return () => { clearTimeout(timer); mounting = Promise.resolve(); };
  }, [total]);
  return n;
}

/** The curtain carried the product's name onto the page title itself (Name in the noise): the title skips its entrance. */
let docked = false;
export function setDocked(on: boolean) { docked = on; }
/** Whether the title was docked by the curtain; asking clears it. */
export function takeDocked() { const d = docked; docked = false; return d; }
