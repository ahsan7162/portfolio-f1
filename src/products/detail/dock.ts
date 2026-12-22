// The name docks (the moodboard's): as a detail page scrolls, its name shrinks and rises out of the hero into the top
// bar, between All products and the pager, and stays there as the page's title; back at the top it is the hero's name
// again. One element, two jobs, no swap: the title itself is held for the whole page (a pin) and its words are moved.
// It opens on the registered width axis as it goes (from the hero's 64 to 100), so it reads at the bar's size. Its
// bottom edge keeps pace with the page, so the words under it never run into it. Wide screens with motion only: on a
// phone the bar has no room between its two ends, and with reduced motion the hero simply scrolls away.
import type { RefObject } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../motion';

export const DOCK_QUERY = '(prefers-reduced-motion: no-preference) and (min-width: 760px)';
/** The docked title's size, in px: a little bigger on a big screen. */
const dockSize = () => Math.round(Math.min(26, Math.max(20, window.innerWidth * 0.018)));

export function useDock(root: RefObject<HTMLElement | null>, name: RefObject<HTMLElement | null>, slug: string) {
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(DOCK_QUERY, () => {
      const h1 = name.current, fit = h1?.querySelector<HTMLElement>('.dt-fit'), bar = root.current?.querySelector<HTMLElement>('.dt-top');
      if (!h1 || !fit || !bar) return;
      const size = () => parseFloat(getComputedStyle(h1).fontSize);
      /** How wide the words are set open, at their size now (read in passing: the axis is put back before any paint). */
      const openWidth = () => {
        const was = h1.style.getPropertyValue('--wdth');
        h1.style.setProperty('--wdth', '100');
        const w = fit.offsetWidth;
        if (was) h1.style.setProperty('--wdth', was); else h1.style.removeProperty('--wdth');
        return w;
      };
      // held from the very top for the whole page, so where it is held is where it sits in the hero
      const pin = ScrollTrigger.create({ trigger: h1, pin: true, pinSpacing: false, start: 0, end: 'max' });
      /** Where the words go: centred in the bar at the docked size, from where they sit in the hero (layout only). */
      const place = () => {
        const fs = size(), s = dockSize() / fs, h = fit.offsetHeight;
        // The box that sits in the page: the spacer around the title while there is one, else the title. Not the title inside
        // its spacer: in the middle of a refresh the pin has it moved down by what was scrolled, and it docked off the screen.
        const box = h1.parentElement?.classList.contains('pin-spacer') ? h1.parentElement : h1, r = box.getBoundingClientRect();
        const top = r.top + window.scrollY + fit.offsetTop, left = r.left + fit.offsetLeft, mid = bar.offsetHeight / 2;
        return { s, x: window.innerWidth / 2 - left - (openWidth() * s) / 2, y: mid - top - (h * s) / 2, travel: Math.max(1, top + h - mid - (h * s) / 2) };
      };
      gsap.set(fit, { transformOrigin: '0 0' });
      const tl = gsap.timeline({ defaults: { duration: 1, ease: 'none' } })
        .fromTo(fit, { x: 0, y: 0, scale: 1 }, { x: () => place().x, y: () => place().y, scale: () => place().s }, 0)
        .fromTo(h1, { '--wdth': 64 }, { '--wdth': 100 }, 0);
      const dock = ScrollTrigger.create({ start: 0, end: () => place().travel, scrub: true, invalidateOnRefresh: true, animation: tl });
      return () => { dock.kill(); pin.kill(); };
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [slug] });
}
