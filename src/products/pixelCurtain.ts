// A pixel curtain (the moodboard's, from Koval SEO's pixel dissolve): the page change as a grid of cells in the
// destination's deep shade. Leaving, the cells fill in at random until they cover the page, in the curtain's 0.45 s;
// arriving where nothing else opens the page (the list), they clear at random onto it, in its 0.55 s. While the cells
// play the curtain itself is see-through ([data-pixel]); once covered it is the plain curtain again, so the name in
// the noise and the icon opening work on it as before.
import { gsap } from './motion';

/** About this size on any screen, so a phone gets fewer, bigger cells rather than slivers. */
const CELL = 96;

/** The curtain's grid of cells, made to fit the screen now; `n` is how many down and across. */
function grid(curtain: HTMLElement) {
  curtain.querySelector('.pp-cells')?.remove();
  const W = curtain.clientWidth, H = curtain.clientHeight;
  const cols = Math.max(4, Math.round(W / CELL)), rows = Math.max(4, Math.round(H / CELL));
  const box = document.createElement('div');
  box.className = 'pp-cells';
  box.style.setProperty('--cols', String(cols));
  box.style.setProperty('--rows', String(rows));
  box.append(...Array.from({ length: cols * rows }, () => document.createElement('i')));
  curtain.prepend(box);
  return { box, cells: [...box.children] as HTMLElement[], n: [rows, cols] as [number, number] };
}

/** Covers the page; `show` comes up as the last cells land (the name, a first visit's field). */
export function pixelCover(curtain: HTMLElement, show: Element[], done: () => void) {
  const { box, cells, n } = grid(curtain);
  curtain.dataset.pixel = '';
  gsap.set(curtain, { yPercent: 0 });
  gsap.set(show, { opacity: 0 });
  return gsap.timeline({ onComplete: () => { delete curtain.dataset.pixel; box.remove(); done(); } })
    // each cell pops in on its own beat: a dissolve, not a growing wash
    .fromTo(cells, { scale: 0 }, { scale: 1.02, duration: 0.14, ease: 'power3.out', stagger: { amount: 0.31, grid: n, from: 'random' } }, 0)
    .to(show, { opacity: 1, duration: 0.16, ease: 'power1.out' }, 0.29);
}

/** Clears the curtain onto the page under it, then puts it away for the next page change. */
export function pixelClear(curtain: HTMLElement, label: HTMLElement) {
  const { box, cells, n } = grid(curtain);
  curtain.dataset.pixel = '';
  return gsap.timeline({
    onComplete: () => {
      delete curtain.dataset.pixel;
      box.remove();
      gsap.set(curtain, { yPercent: -100 });
      gsap.set(label, { opacity: 1 });
    },
  })
    .to(label, { opacity: 0, duration: 0.14, ease: 'power1.in' }, 0)
    .fromTo(cells, { scale: 1.02 }, { scale: 0, duration: 0.14, ease: 'power3.in', stagger: { amount: 0.41, grid: n, from: 'random' } }, 0);
}
