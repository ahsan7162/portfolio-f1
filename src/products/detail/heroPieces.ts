// A name made of chart pieces (a product with `pieces`): on arrival twelve columns stand up from the bottom of the
// screen as a chart, shoot up, and close into the letters of the name. After that, with a mouse, sweeping over the
// name turns the letters under the pointer back into columns as tall as the pointer is high; they close again behind
// it. The words on the page are always the real text: a letter is hidden only while its piece is out.
import { gsap } from '../motion';
import { bounds, lettersOf, pen } from '../pieces/draw';
import { clamp01, inTurn, PIECES, rect, type Piece } from '../pieces/pieces';

/** The chart the name arrives as: each column's height, as a share of the tallest, and its tone. */
const CHART = [0.42, 0.6, 0.5, 0.74, 0.66, 0.88, 0.58, 0.8, 1, 0.7, 0.92, 0.82];
const TONES = [-0.45, -0.2, -0.55, -0.1, -0.35, 0, -0.5, -0.15, 1, -0.3, 0, -0.2];
const INK = 1;

export function heroPieces(fit: HTMLElement, svg: SVGSVGElement) {
  const draw = pen(svg), chars = [...fit.querySelectorAll<HTMLElement>('.dt-ch')].filter(c => c.textContent.trim());
  let letters: Piece[] | null = null, wide: ReturnType<typeof bounds>[] = [];
  const measure = () => { letters = lettersOf(fit, INK); wide = letters?.map(bounds) ?? []; return letters !== null && chars.length === PIECES; };
  const out = (i: number, on: boolean) => { chars[i].style.visibility = on ? 'hidden' : ''; if (!on) draw(i, null); };
  const rest = () => { for (let i = 0; i < PIECES; i++) out(i, false); };

  /** The arrival, paused until the page is revealed; null when the name cannot be drawn. */
  function arrive() {
    if (!measure() || !letters) return null;
    const to = letters, s = { rise: 0, shoot: 0, close: 0 };
    let floor = 0;
    const tl = gsap.timeline({ paused: true, onStart: () => { measure(); }, onComplete: rest, onInterrupt: rest });
    const frame = () => {
      floor = (window.innerHeight - fit.getBoundingClientRect().top) + 20;
      for (let i = 0; i < PIECES; i++) {
        const b = wide[i], tall = CHART[i] * window.innerHeight * 0.52 * inTurn(s.rise, i, 0.55), up = inTurn(s.shoot, i, 0.45);
        const top = floor - tall + (b.y - floor + tall) * up;
        const bar = rect({ x: b.x, y: top, w: b.w, h: Math.max(1, floor - top) }, TONES[i], 0);
        draw(i, bar, letters?.[i] ?? to[i], inTurn(s.close, i, 0.45));
      }
    };
    for (let i = 0; i < PIECES; i++) out(i, true);
    tl.to(s, { rise: 1, duration: 0.62, ease: 'power3.out', onUpdate: frame }, 0)
      .to(s, { shoot: 1, duration: 0.42, ease: 'power2.in', onUpdate: frame }, 0.46)
      .to(s, { close: 1, duration: 0.7, ease: 'power3.out', onUpdate: frame }, 0.74);
    return tl;
  }

  /** For a name already in place (the first visit's curtain flew it here): it goes through the chart once and back. */
  function ripple() {
    if (!measure() || !letters) return null;
    const s = { t: 0 };
    return gsap.to(s, { t: 1, duration: 1.1, ease: 'none', onComplete: rest, onInterrupt: rest, onUpdate: () => {
      for (let i = 0; i < PIECES; i++) {
        const t = clamp01((s.t - (0.5 * i) / (PIECES - 1)) / 0.5), b = wide[i], a = letters?.[i];
        if (!a || t === 0 || t === 1) { out(i, false); continue; }
        const h = b.h * (0.35 + 0.75 * CHART[i]);
        out(i, true);
        draw(i, a, rect({ x: b.x, y: b.y + b.h - h, w: b.w, h }, 0, 0), Math.sin(Math.PI * t) ** 0.7);
      }
    } });
  }

  /** The pointer over the name. Returns the undo. */
  function touch(title: HTMLElement) {
    const now = Array.from({ length: PIECES }, () => ({ t: 0, top: 0 }));
    let at: { x: number; y: number } | null = null, busy = false;
    const tick = (_: number, ms: number) => {
      const k = 1 - Math.exp(-ms / 90), box = fit.getBoundingClientRect();
      let any = at !== null;
      for (let i = 0; i < PIECES; i++) {
        const b = wide[i], a = letters?.[i], n = now[i];
        if (!a) return;
        // how far off the pointer is, in letters: the ones it is over and beside turn, wholly, and lower the further off
        const far = at ? Math.abs(at.x - box.left - (b.x + b.w / 2)) / b.w : Infinity;
        n.t += ((far < 1.7 ? 1 : 0) - n.t) * k;
        if (at && far < 1.7) n.top += (Math.min(b.y + b.h * 0.86, Math.max(b.y - b.h * 0.1, at.y - box.top) + b.h * 0.2 * far * far) - n.top) * k;
        if (n.t < 0.004) { if (chars[i].style.visibility) out(i, false); continue; }
        any = true;
        out(i, true);
        draw(i, a, rect({ x: b.x, y: n.top, w: b.w, h: b.y + b.h - n.top }, 0, 0), n.t);
      }
      if (!any) { busy = false; gsap.ticker.remove(tick); }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || window.scrollY > 4 || !free) return;
      if (!busy) { if (!measure()) return; busy = true; for (const [i, n] of now.entries()) n.top = wide[i].y; gsap.ticker.add(tick); }
      at = { x: e.clientX, y: e.clientY };
    };
    const leave = () => { at = null; };
    title.addEventListener('pointermove', move);
    title.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', leave, { passive: true });
    return () => { gsap.ticker.remove(tick); title.removeEventListener('pointermove', move); title.removeEventListener('pointerleave', leave); window.removeEventListener('scroll', leave); rest(); };
  }
  /** Touching waits for the arrival to finish. */
  let free = false;
  return { arrive, ripple, touch, free: () => { free = true; }, rest };
}
