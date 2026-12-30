// Names whose letters give under the pointer, on the springs of letters.tsx: the next product's at the end of a page with
// `game`, and the page's own in a hero with a follow block.
import type { RefObject } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../motion';
import { awake, springLetters } from './letters';

/** The page's own name, on such a page: its letters give under the pointer too, and a press sends a knock along them. A `hero`'s only while the page is at its top: in the bar it is a title. */
export function useSpringName(name: RefObject<HTMLElement | null>, on: boolean, hero = true) {
  useGSAP(() => {
    const fit = name.current?.querySelector<HTMLElement>('.dt-fit');
    if (!on || !fit) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
      const names = springLetters(fit), { wake, stop } = awake(names.step);
      const move = (e: PointerEvent) => {
        if ((hero && window.scrollY > 4) || !names.all.length) return;
        const b = fit.getBoundingClientRect(), { top, low } = names.all[0];
        names.stand(e.clientX - b.left, top, (low - top) * 0.42);
        wake();
      };
      const leave = () => { names.stand(null); wake(); };
      const press = (e: PointerEvent) => { if ((hero && window.scrollY > 4) || !names.all.length) return; names.knock(e.clientX - fit.getBoundingClientRect().left, names.all[0].top, 9); wake(); };
      // measured as the pointer arrives: the fonts are in and the entrance is over
      const enter = () => names.measure();
      fit.addEventListener('pointerenter', enter); fit.addEventListener('pointermove', move); fit.addEventListener('pointerleave', leave); fit.addEventListener('pointerdown', press);
      return () => { fit.removeEventListener('pointerenter', enter); fit.removeEventListener('pointermove', move); fit.removeEventListener('pointerleave', leave); fit.removeEventListener('pointerdown', press); stop(); names.still(); };
    });
    return () => mm.revert();
  }, { dependencies: [on, hero] });
}

/** The next product's band on such a page: its letters sink under the pointer, wherever in the band it is, and its picture rises with the scroll and leans to the pointer. */
export function useSpringNext(name: RefObject<HTMLElement | null>, on: boolean | undefined) {
  useGSAP(() => {
    const fit = name.current?.querySelector<HTMLElement>('.dt-fit'), band = fit?.closest<HTMLElement>('.dt-next'), shot = band?.querySelector<HTMLElement>('.dt-next-thumb');
    if (!on || !fit || !band) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const names = springLetters(fit), { wake, stop } = awake(names.step);
      const cap = () => names.all[0].low - names.all[0].top;
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const b = fit.getBoundingClientRect(), a = band.getBoundingClientRect();
        names.stand(e.clientX - b.left, names.all[0].top, cap() * 0.5);
        if (shot) gsap.to(shot, { rotationY: ((e.clientX - a.left) / a.width - 0.5) * 14, rotationX: (0.5 - (e.clientY - a.top) / a.height) * 10, transformPerspective: 900, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
        wake();
      };
      const leave = () => { names.stand(null); if (shot) gsap.to(shot, { rotationX: 0, rotationY: 0, duration: 0.8, ease: 'power3.out', overwrite: 'auto' }); wake(); };
      // it comes in with a knock that runs from its first letter to its last
      const st = ScrollTrigger.create({ trigger: band, start: 'top 80%', onRefresh: () => { names.measure(); }, onEnter: () => { names.all.forEach((c, i) => { gsap.delayedCall(i * 0.045, () => { c.v += 13; wake(); }); }); } });
      const rise = shot && gsap.fromTo(shot, { yPercent: 46 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: band, start: 'top bottom', end: 'max', scrub: 0.6 } });
      names.measure();
      band.addEventListener('pointermove', move);
      band.addEventListener('pointerleave', leave);
      return () => { band.removeEventListener('pointermove', move); band.removeEventListener('pointerleave', leave); st.kill(); rise?.scrollTrigger?.kill(); stop(); names.still(); };
    });
    return () => mm.revert();
  }, { dependencies: [on] });
}
