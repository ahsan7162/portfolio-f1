// The next product's name at the end of a page with `game`: its letters give under the pointer, on the springs of letters.tsx.
import type { RefObject } from 'react';
import { gsap, ScrollTrigger, useGSAP } from '../motion';
import { awake, springLetters } from './letters';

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
