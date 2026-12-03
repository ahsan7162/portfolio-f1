// The icon becomes the page (the moodboard's "the icon becomes the screen", from Sula's app icon that zooms into a
// desktop). Opening a product, the curtain's name gives way to the plugin's own icon in bb, an app tile in the
// product's colour. Then a hole the tile's exact shape opens in the curtain and grows past the screen's edges, its
// corners squaring off as it goes, while the tile swells and clears: the product page is already there behind it,
// and fills in as it lands (the page is told it is revealed as the hole starts to open). One curtain, not a second
// loader: it is the curtain's own lift, for a product with an icon.
import { gsap } from './motion';

/** A rounded rectangle `w` by `h` with corners `r`, centred in a `W` by `H` box, cut out of the whole box. */
export function holePath(W: number, H: number, w: number, h: number, r: number) {
  const x = (W - w) / 2, y = (H - h) / 2, k = Math.max(0, Math.min(r, w / 2, h / 2));
  const f = (n: number) => Math.round(n * 10) / 10;
  return `path(evenodd, "M0 0H${f(W)}V${f(H)}H0Z`
    + `M${f(x + k)} ${f(y)}H${f(x + w - k)}A${f(k)} ${f(k)} 0 0 1 ${f(x + w)} ${f(y + k)}V${f(y + h - k)}`
    + `A${f(k)} ${f(k)} 0 0 1 ${f(x + w - k)} ${f(y + h)}H${f(x + k)}A${f(k)} ${f(k)} 0 0 1 ${f(x)} ${f(y + h - k)}`
    + `V${f(y + k)}A${f(k)} ${f(k)} 0 0 1 ${f(x + k)} ${f(y)}Z")`;
}

/** Plays the opening; `onOpen` runs as the hole starts to open, when the page behind should start its entrance. */
export function openFromIcon(curtain: HTMLElement, label: HTMLElement, icon: HTMLElement, onOpen: () => void) {
  const W = curtain.clientWidth, H = curtain.clientHeight, s = icon.offsetWidth;
  // past the edges by enough that the last of the rounded corners is off screen
  const past = Math.max(W, H) * 0.2;
  const hole = { w: s, h: s, r: s * 0.24 };
  const draw = () => { curtain.style.clipPath = holePath(W, H, hole.w, hole.h, hole.r); };
  return gsap.timeline({
    onComplete: () => {
      // the curtain goes back to waiting, out of view, for the next page change
      curtain.style.clipPath = '';
      gsap.set(curtain, { yPercent: -100 });
      gsap.set(label, { autoAlpha: 1, y: 0, scale: 1 });
      gsap.set(icon, { autoAlpha: 0, scale: 1 });
    },
  })
    // the name steps aside for the plugin's icon
    .to(label, { autoAlpha: 0, scale: 0.92, duration: 0.26, ease: 'power2.in' }, 0)
    .fromTo(icon, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.42, ease: 'back.out(2)' }, 0.12)
    // the tile gathers itself, then the page opens out of it
    .to(icon, { scale: 1.06, duration: 0.16, ease: 'power2.in' }, 0.5)
    .call(() => { draw(); onOpen(); }, undefined, 0.66)
    .to(hole, { w: W + 2 * past, h: H + 2 * past, r: 0, duration: 0.85, ease: 'expo.inOut', onUpdate: draw }, 0.66)
    .to(icon, { scale: 1.8, autoAlpha: 0, duration: 0.28, ease: 'power2.in' }, 0.68);
}
