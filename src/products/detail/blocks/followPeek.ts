// The follow block's list of files and its hold on the big window. Pointing at a file shows it: at a stop its window
// slides over the one that stands there (from below when it is further down the list), in the pile it comes to the front.
// Letting go puts things back; picking one stays there. The lit bar rides down the list with the scroll, and goes to
// whatever is being shown. Nothing here scrolls: Follow.tsx does, and draws `over` on top of each of its own frames.
import { gsap } from '../../motion';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Place = { x: number; y: number; s: number };
interface Stage {
  nav: HTMLElement; wins: HTMLElement[]; caps: HTMLElement[]; says: HTMLElement[][];
  /** The stop the camera rests at: 1 to n a file, n + 1 the pile, 0 while it moves. */
  rest: () => number;
  /** Where file `i` stands in the pile. */
  pile: (i: number) => Place;
  /** Draws the frame again (it calls `over`). */
  draw: () => void;
}

export function filePeek({ nav, wins, caps, says, rest, pile, draw }: Stage) {
  const n = wins.length, rows = [...nav.querySelectorAll<HTMLElement>('.fl-row')], mark = nav.querySelector<HTMLElement>('.fl-mark')!;
  const cards = wins.map(() => ({ t: 0, z: 0, down: true }));
  const bar = { v: 0, u: 1 }; // where the lit bar is held, and how much of the way back to the scroll's own place it is
  const grow = { i: -1, t: 1 }; // picked from the pile: its window grows from the pile's front to its own place
  let front = -1, top = 3, line = 0, hot = -1, voice: { from: number; to: number; t: number; home: number } | null = null;
  const at = () => mix(bar.v, line, bar.u);

  const words = (i: number, o: number, up: boolean) => {
    if (o > 0) caps[i].style.visibility = 'visible';
    says[i].forEach((w, k) => { const s = clamp(o * (1 + says[i].length * 0.12) - k * 0.12); w.style.opacity = String(s); w.style.transform = `translateY(${(1 - s) * (up ? 0.7 : -0.5)}em)`; });
  };
  const say = (to: number) => {
    const v = { from: voice?.to ?? rest() - 1, to, t: 0, home: line };
    if (v.from === to) return;
    if (voice) gsap.killTweensOf(voice);
    voice = v;
    gsap.to(v, { t: 1, duration: 0.5, ease: 'power2.out', onUpdate: draw, onComplete: () => { if (voice === v && v.to === rest() - 1) { voice = null; draw(); } } });
  };

  return {
    /** The list as it stands `p` stops down the page. */
    list(p: number) {
      line = p - 1;
      const f = at(), near = Math.round(f);
      rows.forEach((r, i) => {
        // the rows come in one after another as the window pulls back
        const o = clamp((p - 0.6 - i * 0.03) / 0.2), e = 1 - (1 - o) ** 3;
        r.style.opacity = String(o); r.style.transform = e < 1 ? `translateX(${(e - 1) * 36}px)` : '';
        r.style.setProperty('--m', String(clamp(1 - Math.abs(f - i))));
      });
      nav.style.setProperty('--shade', String(clamp((p - 0.6) / 0.3)));
      mark.style.transform = `translateY(${Math.min(n - 1, Math.max(0, f)) * 100}%)`;
      mark.style.opacity = String(clamp((p - 0.75) / 0.2) * (1 - clamp((f - (n - 1)) / 0.6)));
      // the pile's front stands further off than a window does
      mark.style.setProperty('--tie', `${pile(n - 1).x * (grow.t < 1 ? 1 - grow.t : clamp(p - n))}px`);
      if (near === hot) return;
      rows[hot]?.removeAttribute('data-hot'); hot = near;
      if (rows[near]) { rows[near].setAttribute('data-hot', ''); mark.dataset.kind = rows[near].dataset.kind; }
    },
    /** What is held up, over the frame just drawn. */
    over() {
      const r = rest();
      cards.forEach((c, i) => {
        const { style } = wins[i];
        if (grow.i === i && grow.t < 1) {
          const a = pile(n - 1);
          style.transform = `translate(${mix(a.x, 0, grow.t)}px, ${mix(a.y, 0, grow.t)}px) scale(${mix(a.s, 1, grow.t)})`;
        }
        if (c.t <= 0) { if (style.zIndex) { style.zIndex = ''; style.clipPath = ''; } return; }
        style.visibility = 'visible'; style.opacity = '1'; style.zIndex = String(c.z);
        if (r > n) {
          const a = pile(i), b = pile(n - 1);
          style.transform = `translate(${mix(a.x, b.x, c.t)}px, ${mix(a.y, b.y, c.t)}px) scale(${mix(a.s, b.s, c.t)})`;
        } else {
          // it moves a little as it opens, and never out of the frame it opens in
          const shut = `${(1 - c.t) * 95}%`, off = (1 - c.t) * 5;
          style.transform = `translateY(${c.down ? off : -off}%)`;
          style.clipPath = c.t < 1 ? `inset(${c.down ? shut : `${off}%`} 0 ${c.down ? `${off}%` : shut} 0 round 12px)` : '';
        }
      });
      // sent away by a scroll: silent until that is halfway to the next file
      if (voice?.to === -1 && Math.abs(line - voice.home) > 0.5) voice = null;
      if (!voice) return;
      for (const c of caps) c.style.visibility = 'hidden';
      const { from, to, t } = voice;
      if (caps[from]) words(from, clamp(1 - t * 3.2), false);
      if (caps[to]) words(to, clamp((t - 0.32) / 0.68), true);
    },
    /** Shows file `i` (-1: back to what stands here). `talk`: the headline goes with it. `then` runs once it is all there. */
    show(i: number, talk = true, then?: () => void) {
      const r = rest(), home = r > n ? -1 : r - 1;
      if (!r) return;
      if (i === home) i = -1;
      if (i === front) { if (i < 0 || cards[i].t === 1) then?.(); else gsap.to(cards[i], { t: 1, duration: 0.2, overwrite: true, onUpdate: draw, onComplete: then }); return; }
      const was = front < 0 ? home : front, piled = r > n;
      front = i;
      cards.forEach((c, k) => {
        if (k === i || c.t <= 0 || (i >= 0 && !piled)) return;
        gsap.to(c, { t: 0, duration: 0.4, ease: 'power3.out', overwrite: true, onUpdate: draw });
      });
      if (i >= 0) {
        const c = cards[i];
        c.z = ++top; c.down = i > was;
        if (!piled) c.t = 0;
        gsap.to(c, {
          t: 1, duration: piled ? 0.6 : 0.45, ease: 'expo.out', overwrite: true, onUpdate: draw,
          onComplete: () => { if (!piled) for (const o of cards) if (o.z < c.z) { gsap.killTweensOf(o); o.t = 0; } draw(); then?.(); },
        });
      }
      const f = at();
      if (i >= 0) { bar.v = f; bar.u = 0; gsap.to(bar, { v: i, duration: 0.45, ease: 'expo.out', overwrite: true, onUpdate: draw }); }
      else gsap.to(bar, { u: 1, duration: 0.45, ease: 'expo.out', overwrite: true, onUpdate: draw });
      if (talk || voice) say(i < 0 ? r - 1 : i);
    },
    /** File `i` is where the page is now: whatever is held up is let go of, unseen. `from` the pile, its window grows into place. */
    settle(i: number, fromPile: boolean) {
      for (const c of cards) { gsap.killTweensOf(c); c.t = 0; }
      gsap.killTweensOf(bar); bar.v = i; bar.u = 1; front = -1;
      if (voice?.t === 1) voice = null;
      if (fromPile) { grow.i = i; grow.t = 0; gsap.to(grow, { t: 1, duration: 0.7, ease: 'expo.out', overwrite: true, onUpdate: draw }); }
    },
    /** The page moves on under it. */
    drop() {
      if (front < 0 && !voice) return;
      front = -1;
      for (const c of cards) if (c.t > 0) gsap.to(c, { t: 0, duration: 0.2, ease: 'power2.out', overwrite: true, onUpdate: draw });
      gsap.to(bar, { u: 1, duration: 0.3, overwrite: true, onUpdate: draw });
      if (!voice) return;
      gsap.killTweensOf(voice);
      voice = voice.to < 0 ? null : { from: voice.to, to: -1, t: 0, home: Math.round(line) };
      if (voice) gsap.to(voice, { t: 1, duration: 0.3, onUpdate: draw });
    },
    kill() {
      gsap.killTweensOf([...cards, bar, grow]); if (voice) gsap.killTweensOf(voice);
      for (const el of [nav, mark, ...rows]) el.removeAttribute('style');
      rows[hot]?.removeAttribute('data-hot');
    },
  };
}
