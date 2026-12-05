// Name in the noise, on the page-change curtain (noise.ts has the words and the first-visit rule). It is the curtain,
// not a second loader: the curtain that rises on a first visit to a product already carries the field, an even
// matrix of that product's own letters that shimmers and fades out at its edges. Once the page behind has mounted,
// the name is found in the middle row (each letter scrambles, then locks in the product's colour), the field
// dissolves outward from it, and the curtain's own name grows out of the found row, from its exact size, its width
// easing from wide to tight. Then the curtain lifts as it always does.
import { gsap } from './motion';
import { vocabulary } from './noise';
import type { Product } from './types';

export interface Noise {
  /** The product whose name it finds. */
  slug: string;
  /** Find the name and grow it into the title; resolves when the curtain may lift. */
  reveal: () => Promise<void>;
  kill: () => void;
}

const SCRAMBLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Lays the field on the curtain and starts it shimmering; the name stays hidden until reveal(). */
export function startNoise(curtain: HTMLElement, label: HTMLElement, p: Product): Noise {
  const field = document.createElement('div');
  field.className = 'pp-noise';
  curtain.prepend(field);
  gsap.set(label, { autoAlpha: 0 });

  // the product's own letters, words run together: a texture to read into, not sentences
  const letters = vocabulary(p).join('').replace(/[^A-Z0-9]/g, '') || 'PRODUCTS';
  const name = p.name.toUpperCase();
  // as many cells as fill the screen at the field's size; an odd number of rows, so one sits in the middle
  const fs = parseFloat(getComputedStyle(field).fontSize) || 15;
  const cols = Math.max(name.length + 6, Math.floor(curtain.clientWidth / (fs * 1.55)));
  const rows = Math.max(7, Math.floor(curtain.clientHeight / (fs * 2.2))) | 1;
  field.style.setProperty('--cols', String(cols));
  const mid = rows >> 1, from = Math.floor((cols - name.length) / 2);
  const cells: HTMLElement[] = [];
  const frag = document.createDocumentFragment();
  for (let r = 0; r < rows; r++) {
    const off = (r * 97 + p.slug.length * 13) % letters.length;
    for (let c = 0; c < cols; c++) {
      const el = document.createElement('i');
      el.textContent = letters[(off + c) % letters.length];
      cells.push(el);
      frag.appendChild(el);
    }
  }
  field.appendChild(frag);
  const found = Array.from(new Intl.Segmenter().segment(name), (_, k) => mid * cols + from + k);
  const isName = new Set(found);

  // the shimmer: a few letters a beat brighten and step on to another of the product's letters
  const locked = new Set<number>();
  const shimmer = window.setInterval(() => {
    for (let n = 0; n < Math.max(4, cells.length * 0.025); n++) {
      const i = (Math.random() * cells.length) | 0;
      if (locked.has(i)) continue;
      const el = cells[i];
      el.textContent = letters[(Math.random() * letters.length) | 0];
      el.dataset.hot = '';
      window.setTimeout(() => { delete el.dataset.hot; }, 420);
    }
  }, 180);
  const timers: number[] = [];
  let tl: gsap.core.Timeline | null = null;

  const kill = () => {
    window.clearInterval(shimmer);
    timers.forEach(t => window.clearTimeout(t));
    tl?.kill();
    field.remove();
    gsap.set(label, { autoAlpha: 1, '--wdth': 64, scale: 1, x: 0, y: 0 });
  };

  const reveal = () => new Promise<void>(resolve => {
    const lab = label.getBoundingClientRect();
    // the title starts wide, so it is measured wide: it has to begin exactly the found row's width
    gsap.set(label, { '--wdth': 125 });
    const wide = label.getBoundingClientRect().width || lab.width;
    const rowEls = found.map(i => cells[i]);
    const first = rowEls[0]?.getBoundingClientRect(), lastEl = rowEls[rowEls.length - 1]?.getBoundingClientRect();
    // where the found row sits, for the title to grow out of it
    const rowW = first && lastEl ? lastEl.right - first.left : lab.width * 0.2;
    const rowX = first && lastEl ? (first.left + lastEl.right) / 2 : lab.left + lab.width / 2;
    const rowY = first ? first.top + first.height / 2 : lab.top + lab.height / 2;
    const cx = cols / 2, cy = mid;
    const dist = (i: number) => Math.hypot((i % cols) - cx, ((i / cols) | 0) - cy) / Math.hypot(cx, cy);
    const rest = cells.map((el, i) => ({ el, i })).filter(x => !isName.has(x.i)).sort((a, b) => dist(a.i) - dist(b.i));

    tl = gsap.timeline({ onComplete: () => { field.remove(); resolve(); } });
    // found, left to right, at an unhurried pace: each letter tumbles through a few others, then locks with a soft settle
    const STEP = 0.07, TUMBLE = 4, TICK = 65;
    found.forEach((i, k) => {
      const at = k * STEP;
      tl!.call(() => {
        locked.add(i);
        const el = cells[i];
        let n = 0;
        const step = () => {
          if (n++ < TUMBLE) { el.textContent = SCRAMBLE[(Math.random() * 26) | 0]; timers.push(window.setTimeout(step, TICK)); return; }
          el.textContent = name[k];
          el.dataset.on = '';
        };
        step();
      }, undefined, at)
        .fromTo(cells[i], { scale: 1.25 }, { scale: 1, duration: 0.8, ease: 'power3.out' }, at + (TUMBLE * TICK) / 1000);
    });
    // the found name holds a beat before the field goes
    const t = found.length * STEP + (TUMBLE * TICK) / 1000 + 0.3;
    tl.call(() => window.clearInterval(shimmer), undefined, t)
      // the field dissolves outward from the name
      .to(rest.map(x => x.el), { autoAlpha: 0, duration: 0.6, ease: 'sine.out', stagger: { amount: 0.6 } }, t)
      // the found row becomes the title: the curtain's name grows out of the row's exact place and size
      .fromTo(label, {
        autoAlpha: 0, '--wdth': 125, scale: rowW / Math.max(1, wide),
        // the name sits at the curtain's centre at any width, so it starts that far from the found row
        x: rowX - curtain.clientWidth / 2, y: rowY - curtain.clientHeight / 2,
      }, { autoAlpha: 1, '--wdth': 64, scale: 1, x: 0, y: 0, duration: 0.9, ease: 'power3.inOut' }, t + 0.15)
      .to(rowEls, { autoAlpha: 0, duration: 0.35, ease: 'power1.inOut' }, t + 0.2);
  });

  return { slug: p.slug, reveal, kill };
}

/**
 * Where the curtain's name can land on the page title: the title's box, its font size and its width, or null when it
 * can't (the title wraps onto more than one line, or a link opened the page further down, with the title out of view).
 */
export function dockTarget(label: HTMLElement, title: HTMLElement) {
  const r = title.getBoundingClientRect();
  const cs = getComputedStyle(title);
  const size = parseFloat(cs.fontSize);
  if (!r.width || r.height > size * 1.6 || r.bottom < 0 || r.top > window.innerHeight) return null;
  return { r, size, wdth: parseFloat(cs.getPropertyValue('--wdth')) || 64, from: parseFloat(getComputedStyle(label).fontSize) };
}

/**
 * The curtain's name flies onto the page title, the same words at the same size, width and place, while the curtain's
 * colour fades out around it; as it lands, the title is there and the curtain's copy goes.
 */
export function dockName(curtain: HTMLElement, label: HTMLElement, title: HTMLElement, to: NonNullable<ReturnType<typeof dockTarget>>) {
  const lab = label.getBoundingClientRect();
  const k = to.size / Math.max(1, to.from);
  const bg = getComputedStyle(curtain).backgroundColor;
  return gsap.timeline({
    onComplete: () => {
      // the curtain goes back to waiting, out of view, for the next page change
      gsap.set(curtain, { yPercent: -100, clearProps: 'backgroundColor' });
      gsap.set(label, { autoAlpha: 1, x: 0, y: 0, scale: 1, '--wdth': 64, transformOrigin: '50% 50%' });
    },
  })
    // the title waits unseen under the flying name, and the two swap in the frame it lands
    .set(title, { autoAlpha: 0 }, 0)
    .set(label, { transformOrigin: '0 0' }, 0)
    .fromTo(label, { x: 0, y: 0, scale: 1 }, { x: to.r.left - lab.left, y: to.r.top - lab.top, scale: k, '--wdth': to.wdth, duration: 0.6, ease: 'power3.inOut' }, 0)
    .fromTo(curtain, { backgroundColor: bg }, { backgroundColor: 'rgba(0, 0, 0, 0)', duration: 0.4, ease: 'power2.inOut' }, 0.18)
    .set(label, { autoAlpha: 0 })
    .set(title, { autoAlpha: 1 });
}
