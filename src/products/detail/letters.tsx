// A name's letters on springs, for the next product's name at the end of a page with `game`. A letter
// sinks onto its baseline under the pointer, and a knock runs out along the word from where it lands. Layout is read once (`measure`); a frame writes transforms only, so the fitted width is never disturbed.
import { gsap } from '../motion';
import { clamp01 } from '../pieces/pieces';

/** A name split for this: one box per letter, one line per word group. */
export const NameLines = ({ lines }: { lines: string[] }) => <>{lines.map((line, i) => (
  <span key={line}>
    {i > 0 && ' '}
    {/* the letters of a line, keyed by position (the text never reorders) */}
    <span className="dt-name-line">{[...new Intl.Segmenter().segment(line)].map(({ segment, index }) => <span className="dt-ch" key={index}>{segment}</span>)}</span>
  </span>
))}</>;

interface Letter { el: HTMLElement; l: number; r: number; top: number; low: number; load: number; p: number; v: number; pull: number; tall: (v: number) => void }

/** How far a letter sinks under a full load, as a share of its height. */
const SINK = 0.17;

/** Where `el` sits in `box`, by layout alone: no transform, its own or an ancestor's, counts. */
export function within(el: HTMLElement, box: HTMLElement) {
  let x = 0, y = 0;
  for (let e: Element | null = el; e instanceof HTMLElement && e !== box; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  return { x, y };
}

export function springLetters(fit: HTMLElement) {
  const all: Letter[] = [...fit.querySelectorAll<HTMLElement>('.dt-ch')].filter(el => el.textContent.trim())
    .map(el => ({ el, l: 0, r: 0, top: 0, low: 0, load: 0, p: 0, v: 0, pull: 0, tall: gsap.quickSetter(el, 'scaleY') as (v: number) => void }));
  let cap = 1;

  /** Reads where the letters are, from the top left of `fit`. */
  function measure() {
    const css = getComputedStyle(fit), pen = document.createElement('canvas').getContext('2d');
    if (!pen || !all.length) return;
    pen.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const m = pen.measureText('H');
    cap = m.actualBoundingBoxAscent;
    for (const c of all) {
      const at = within(c.el, fit), base = (c.el.offsetHeight - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      c.l = at.x; c.r = at.x + c.el.offsetWidth; c.low = at.y + base; c.top = c.low - cap;
      gsap.set(c.el, { transformOrigin: `50% ${base}px` });
    }
  }
  /** The height of a letter's top now, sunk or sprung. */
  const topOf = (c: Letter) => c.top + c.p * SINK * cap;
  /** Stands a weight `r` wide to each side on the letters at (x, y), or takes it off. */
  function stand(x: number | null, y = 0, r = 0) {
    for (const c of all) {
      const on = x !== null && Math.abs(topOf(c) - y) < r * 1.5;
      c.load = on ? clamp01(1.15 - Math.abs(x - (c.l + c.r) / 2) / ((c.r - c.l) / 2 + r * 0.55)) : 0;
    }
  }
  /** A knock at `x`: down where it lands, and the springs carry it along the word. */
  function knock(x: number, y: number, power: number) {
    for (const c of all) if (Math.abs(topOf(c) - y) < cap) c.v += power * Math.exp(-(((x - (c.l + c.r) / 2) / (cap * 0.7)) ** 2));
  }
  /** One step; false once everything is still. */
  function step(dt: number) {
    let live = false;
    for (const [i, c] of all.entries()) {
      const beside = ((all[i - 1] ?? c).p + (all[i + 1] ?? c).p) / 2 - c.p;
      c.pull = (c.load - c.p) * 230 + beside * 150 - c.v * 10;
      c.v += c.pull * dt;
    }
    for (const c of all) {
      c.p += c.v * dt;
      // still is where the pulls even out: a loaded letter is held up a little by the ones beside it
      if (Math.abs(c.v) > 0.004 || Math.abs(c.pull) > 0.4) live = true; else c.v = 0;
      c.tall(1 - SINK * Math.max(-0.7, Math.min(1.5, c.p)));
    }
    return live;
  }
  /** Every letter back as it was set. */
  function still() { for (const c of all) { c.p = c.v = c.load = 0; c.tall(1); } }
  return { all, measure, stand, knock, step, still };
}

/** Runs `step` on every frame until it says it is still; `wake()` starts it again. */
export function awake(step: (dt: number) => boolean) {
  let on = false;
  const tick = (_: number, ms: number) => {
    const dt = Math.min(0.04, ms / 1000);
    // two short steps, so the springs stay steady on a slow frame
    if (!step(dt / 2) || !step(dt / 2)) { on = false; gsap.ticker.remove(tick); }
  };
  return { wake: () => { if (!on) { on = true; gsap.ticker.add(tick); } }, stop: () => { on = false; gsap.ticker.remove(tick); } };
}
