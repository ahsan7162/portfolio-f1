import { useLayoutEffect, type RefObject } from 'react';
import type { Teardown } from '@/content/teardown';
import { digitRoll } from '@/motion/digitRoll';
import { ensureGsap, gsap, ScrollTrigger } from '@/motion/gsap';
import { motionEnabled } from '@/motion/prefs';
import { DUR, EASE } from '@/motion/tokens';

const clamp = gsap.utils.clamp(0, 1);
/** The angle the stack is seen from once it is apart. */
const TILT = { x: 55, z: -32 };

/**
 * The page's motion, all of it driven by the pane's scroll (ProjectPage). It opens on a camera
 * shot (desktop): the product edge to edge under its title; scrolling through the intro pulls the
 * camera back to the stage and takes the product apart (plates rise to their heights, the stack tilts to the exploded
 * view); each chapter pins its number to the part or layer it came from (a leader from the
 * number, a crop on the part, a beam through the stack when the result runs through it all) and
 * moves the rail's playhead; the next-project section folds the stack flat again. With motion
 * off the stack stays apart and chapters still pin, with nothing tweened: the shot cuts to the stack, apart.
 */
export function useTeardown(t: Teardown, root: RefObject<HTMLDivElement | null>, delay: number) {
  useLayoutEffect(() => {
    // The pane scrolls the page; its ref isn't attached yet when a child's layout effect runs.
    const el = root.current, scroller = el?.parentElement;
    if (!el || !scroller) return;
    ensureGsap();
    const motion = motionEnabled();
    const one = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const all = <T extends Element = HTMLElement>(s: string) => [...el.querySelectorAll<T>(s)];

    const rig = one('[data-rig]'), cap = one('[data-cap]'), foot = one('[data-foot]');
    const plates = all('[data-plate]'), zs = plates.map(p => Number(p.dataset.z)), top = Math.max(...zs);
    const secs = all('[data-chapter]'), cells = all('[data-cell]');
    const lead = one<SVGPathElement>('[data-lead]'), beam = one<SVGLineElement>('[data-beamline]'), crops = all<SVGRectElement>('[data-crop]');
    const labels = all('[data-lbl]'), lines = all<SVGLineElement>('[data-lblline]');
    const anchors = all('[data-anchor]').sort((a, b) => Number(a.parentElement!.dataset.plate) - Number(b.parentElement!.dataset.plate));

    const fly = rig.parentElement!, cam = fly.parentElement!, shade = el.querySelector<HTMLElement>('[data-shade]'), cue = el.querySelector<HTMLElement>('[data-cue]'), intro = one('[data-intro]');
    // p: through the intro; f: folded back flat (first 60%), then slid off, for the next project.
    const st = { p: 0, f: 0 }, ld = { p: motion ? 0 : 1 };
    // The camera shot needs the full-width title card: desktop only. There the camera pulls back
    // first (c: 1 in on the product, 0 at the stage) and the product comes apart as it lands (e).
    const wide = () => innerWidth >= 1024;
    const camOf = () => (wide() ? 1 - clamp(st.p / 0.55) : 0);
    const pose = () => (wide() ? clamp((st.p - 0.3) / 0.7) : st.p) * (1 - clamp(st.f / 0.6));
    let W = rig.offsetWidth, slid = false, shot = false;
    // The camera's transform that sets the stack's box edge to edge on the screen (cover).
    const cover = (c: number) => {
      const box = cam.getBoundingClientRect(), fw = fly.offsetWidth, fh = fly.offsetHeight;
      const k = Math.max(innerWidth / fw, innerHeight / fh), s = 1 + c * (k - 1);
      const x = (innerWidth - k * fw) / 2 - box.left - k * fly.offsetLeft, y = (innerHeight - k * fh) / 2 - box.top - k * fly.offsetTop;
      return { x: c * x, y: c * y, scale: s };
    };
    const apply = () => {
      const c = camOf();
      if (c > 0 || shot) { shot = c > 0; gsap.set(cam, { transformOrigin: '0 0', ...cover(c) }); }
      if (shade) { shade.style.opacity = String(c); shade.style.visibility = c > 0 ? '' : 'hidden'; }
      if (cue) cue.style.opacity = String(c);
      // The title card dissolves as the camera starts back, so the stack lands on a clear stage.
      intro.style.opacity = wide() ? String(1 - clamp(st.p / 0.35)) : '';
      const e = pose(), gap = W * (t.featured ? 0.3 : 0.26), s = 1 - 0.24 * e;
      const dy = (top * gap * e * Math.sin((TILT.x * Math.PI) / 180) * s) / 2;
      rig.style.transform = `translateY(${dy.toFixed(1)}px) scale(${s.toFixed(4)}) rotateX(${(TILT.x * e).toFixed(2)}deg) rotateZ(${(TILT.z * e).toFixed(2)}deg)`;
      plates.forEach((p, i) => {
        p.style.transform = `translateZ(${(zs[i] * gap * e).toFixed(1)}px)`;
        // Layers and lifted windows appear as they part; the ground dims under its windows.
        if (p.classList.contains('td-ground')) {
          (p.firstElementChild as HTMLElement).style.opacity = String(1 - e);
          (p.lastElementChild as HTMLElement).style.opacity = String(e);
        }
        else if (zs[i] < top || p.classList.contains('td-clip')) p.style.opacity = String(clamp(e * 5));
      });
      cap.style.transform = `translateZ(${(top * gap * e).toFixed(1)}px)`;
      // Only once it slides: the archive's Flip moves this box as the page opens.
      const off = clamp((st.f - 0.6) / 0.4);
      if (off || slid) { slid = off > 0; gsap.set(fly, { xPercent: -off * 18, opacity: 1 - off }); }
    };
    apply();
    const ro = new ResizeObserver(() => { W = rig.offsetWidth; apply(); });
    ro.observe(fly);

    // Where a chapter's number is pinned: the parts it points at, and the plates they sit on.
    const pinOf = (i: number) => {
      const pin = t.chapters[i].pin;
      if ('layers' in pin) {
        const on = pin.layers.map(n => one(`[data-plate="${n}"]`));
        return { on, at: on.map(p => p.querySelector<HTMLElement>('[data-pinpt]')!), point: false };
      }
      const host = one(`[data-plate="${t.featured ? 0 : pin.panel}"]`);
      return { on: [host], at: [host.querySelector<HTMLElement>(pin.el)!], point: true };
    };
    const seen = new Set<number>(), restores: (() => void)[] = [];
    let active = -1, beamOn = false;
    const ctx = gsap.context(() => {}, el);

    const enter = (sec: HTMLElement) => ctx.add(() => {
      const tl = gsap.timeline(), stat = sec.querySelector<HTMLElement>('[data-stat]')!;
      tl.set(stat, { autoAlpha: 1 }, 0);
      if (/^[~\d]/.test(stat.textContent ?? '')) { const r = digitRoll(stat, { timeline: tl, at: 0 }); if (r) restores.push(r); }
      else tl.fromTo(stat, { yPercent: 60 }, { yPercent: 0, duration: DUR.split, ease: EASE.out }, 0);
      sec.querySelectorAll<HTMLElement>('[data-bar]').forEach(b => {
        const k = Number(b.dataset.k);
        tl.fromTo(b, { scaleX: 0 }, { scaleX: k, duration: 1.2 * k, ease: EASE.none }, 0.25);
      });
    });

    const setActive = (i: number) => {
      if (i === active) return;
      active = i;
      const pin = i < 0 ? null : pinOf(i);
      plates.forEach(p => {
        const on = !!pin?.on.includes(p);
        p.classList.toggle('is-pin', on);
        p.classList.toggle('is-dim', !!pin && !on && !p.classList.contains('td-ground'));
      });
      cells.forEach((c, k) => c.toggleAttribute('data-on', k === i));
      beamOn = !!pin && !!t.chapters[i].beam;
      if (pin && beamOn) {
        const b = pin.point ? (pin.at[0] as unknown as SVGGraphicsElement).getBBox() : null;
        const left = b ? `${((b.x + b.width / 2) / 3.2).toFixed(2)}%` : '13%', topAt = b ? `${((b.y + b.height / 2) / 2).toFixed(2)}%` : '50%';
        for (const m of [cap, foot]) { m.style.left = left; m.style.top = topAt; }
      }
      if (!motion) return;
      ctx.add(() => gsap.fromTo(ld, { p: 0 }, { p: 1, duration: 0.7, ease: EASE.out, overwrite: true }));
      if (i >= 0 && !seen.has(i)) { seen.add(i); enter(secs[i]); }
    };

    ctx.add(() => {
      if (motion) {
        // The title rises out of its mask once the page is in.
        gsap.fromTo(one('[data-title]'), { yPercent: 105 }, { yPercent: 0, duration: 1.2, ease: EASE.out, delay: delay * 0.7 });
        gsap.set(all('[data-stat]'), { autoAlpha: 0 });
        gsap.set(all('[data-chapter] [data-bar]'), { scaleX: 0 });
        gsap.to(st, { p: 1, ease: EASE.none, onUpdate: apply, scrollTrigger: { scroller, trigger: one('[data-intro]'), start: 'top top', end: 'bottom 30%', scrub: 0.6 } });
        gsap.to(st, { f: 1, ease: EASE.none, onUpdate: apply, scrollTrigger: { scroller, trigger: one('[data-next]'), start: 'top 95%', end: 'top 35%', scrub: 0.6 } });
      } else {
        // No tweens: the opening shot holds at the top and cuts to the stack, apart, past the intro.
        ScrollTrigger.create({ scroller, trigger: one('[data-intro]'), start: 'top top', end: 'bottom 30%', onUpdate: self => {
          const p = self.progress > 0.5 ? 1 : 0;
          if (p !== st.p) { st.p = p; apply(); }
        } });
      }
      gsap.fromTo(all('[data-head]'), { scaleX: 0 }, { scaleX: 1, ease: EASE.none, scrollTrigger: { scroller, trigger: one('[data-chapters]'), start: 'top 62%', end: 'bottom 38%', scrub: true } });
      secs.forEach((sec, i) => ScrollTrigger.create({
        scroller, trigger: sec, start: 'top 62%', end: 'bottom 38%',
        onToggle: self => { if (self.isActive) setActive(i); else if (active === i) setActive(-1); },
      }));
    });

    // Leaders, crops and plate labels follow the plates every frame: they are 2D over the 3D stack.
    const draw = () => {
      // Leaders need the room beside the stack (desktop), plate labels the room right of it (1280 up).
      const k = innerWidth >= 1280 ? clamp((pose() - 0.75) * 4) : 0;
      labels.forEach((lb, j) => {
        const a = anchors[j].getBoundingClientRect(), l = lb.getBoundingClientRect();
        lb.style.transform = `translateY(${(a.top - l.height / 2).toFixed(1)}px)`;
        lb.style.opacity = String(k);
        const line = lines[j];
        line.setAttribute('x1', a.left.toFixed(1)); line.setAttribute('y1', a.top.toFixed(1));
        line.setAttribute('x2', (l.left - 12).toFixed(1)); line.setAttribute('y2', a.top.toFixed(1));
        line.style.opacity = String(k);
      });
      const pin = active < 0 ? null : pinOf(active);
      crops.forEach((c, j) => {
        const at = pin?.at[j];
        if (!at) { c.style.opacity = '0'; return; }
        const b = at.getBoundingClientRect(), pad = pin.point ? 6 : 4;
        c.setAttribute('x', (b.left - pad).toFixed(1)); c.setAttribute('y', (b.top - pad).toFixed(1));
        c.setAttribute('width', (b.width + pad * 2).toFixed(1)); c.setAttribute('height', (b.height + pad * 2).toFixed(1));
        c.setAttribute('rx', pin.point ? '4' : String((b.width + pad * 2) / 2));
        c.style.opacity = String(ld.p);
      });
      if (beamOn) {
        const a = cap.getBoundingClientRect(), b = foot.getBoundingClientRect();
        beam.setAttribute('x1', a.left.toFixed(1)); beam.setAttribute('y1', a.top.toFixed(1));
        beam.setAttribute('x2', b.left.toFixed(1)); beam.setAttribute('y2', b.top.toFixed(1));
        beam.style.strokeDashoffset = String(1 - ld.p);
      }
      beam.style.opacity = beamOn ? String(clamp(pose() * 2)) : '0';
      const stat = active < 0 ? null : secs[active].querySelector('[data-stat]')!.getBoundingClientRect();
      if (!pin || !stat || !wide() || stat.top < 64 || stat.top > innerHeight) { lead.style.opacity = '0'; return; }
      const b = pin.at[0].getBoundingClientRect(), ax = stat.right + 24, ay = stat.top + stat.height / 2;
      const bx = b.left + b.width / 2 - (pin.point ? b.width / 2 + 6 : 0), by = b.top + b.height / 2;
      lead.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}H${(ax + (bx - ax) * 0.4).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`);
      lead.style.strokeDashoffset = String(1 - ld.p);
      lead.style.opacity = '1';
    };
    gsap.ticker.add(draw);

    return () => {
      gsap.ticker.remove(draw);
      ro.disconnect();
      ctx.revert();
      restores.forEach(r => r());
    };
  }, [t, root, delay]);
}
