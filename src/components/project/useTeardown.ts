import { useLayoutEffect, type RefObject } from 'react';
import type { SceneApi } from '@/components/archive/scene';
import type { Teardown } from '@/content/teardown';
import { digitRoll } from '@/motion/digitRoll';
import { ensureGsap, gsap, ScrollTrigger } from '@/motion/gsap';
import { motionEnabled } from '@/motion/prefs';
import { DUR, EASE } from '@/motion/tokens';

const clamp = gsap.utils.clamp(0, 1);
const glide = gsap.parseEase('power2.inOut');
/** The angle the stack is seen from once it is apart. */
const TILT = { x: 55, z: -32 };

/**
 * The page's motion, all of it driven by the pane's scroll (ProjectPage). It opens on a camera
 * shot (desktop): the product edge to edge under its title. Scrolling dissolves the title, and the
 * camera pulls back to the product whole and centred, playing on a loop; then on to the stage,
 * taking the product apart as it lands (plates rise to their heights, the stack tilts to the exploded
 * view); each chapter pins its number to the part or layer it came from (a leader from the
 * number, a crop on the part, a beam through the stack when the result runs through it all) and
 * moves the rail's playhead; the next-project section folds the stack flat again. With motion
 * off the stack stays apart and chapters still pin, with nothing tweened: the shot cuts to the stack, apart.
 */
export function useTeardown(t: Teardown, root: RefObject<HTMLDivElement | null>, delay: number, scenes: Set<SceneApi>) {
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
    const lead = one<SVGPathElement>('[data-lead]'), beam = one<SVGLineElement>('[data-beamline]'), crop = one<SVGPathElement>('[data-crop]');
    const labels = all('[data-lbl]'), lines = all<SVGLineElement>('[data-lblline]'), rings = all<SVGCircleElement>('[data-lblring]');
    const [ring, dot] = all<SVGCircleElement>('[data-leadpin]'), beamDots = all<SVGCircleElement>('[data-beamdot]');
    const heights = [...new Set(zs)].sort((a, b) => a - b);
    const anchors = all('[data-anchor]').sort((a, b) => Number(a.parentElement!.dataset.plate) - Number(b.parentElement!.dataset.plate));

    const fly = rig.parentElement!, cam = fly.parentElement!, stage = cam.parentElement!, shade = el.querySelector<HTMLElement>('[data-shade]'), cue = el.querySelector<HTMLElement>('[data-cue]'), intro = one('[data-intro]');
    const tip = el.querySelector<HTMLElement>('[data-tip]'), readout = el.querySelector<HTMLElement>('[data-readout]');
    // p: through the intro; s: through the product's beat (desktop); f: folded back flat (first 60%), then slid off, for the next project.
    const st = { p: 0, s: 0, f: 0 }, ld = { p: motion ? 0 : 1 };
    // The camera shot needs the full-width title card: desktop only. There the title dissolves
    // (p), the camera pulls back to the product whole and centred (p), holds while it plays
    // (s < 0.35), then goes on to the stage (s) as the product comes apart (e). Phones explode on p.
    const wide = () => innerWidth >= 1024;
    const pose = () => (wide() ? clamp((st.s - 0.4) / 0.6) : st.p) * (1 - clamp(st.f / 0.6));
    let W = rig.offsetWidth, slid = false, shot = false, looping = false;
    // The camera's transform that puts the stack's box at scale k, centred across the screen at height cy.
    const frame = (k: number, cy: number) => {
      const box = stage.getBoundingClientRect(), fw = fly.offsetWidth, fh = fly.offsetHeight;
      return { x: (innerWidth - k * fw) / 2 - box.left - k * fly.offsetLeft, y: cy - (k * fh) / 2 - box.top - k * fly.offsetTop, scale: k };
    };
    const camera = () => {
      const fw = fly.offsetWidth, fh = fly.offsetHeight, room = innerHeight - 64 - 110;
      const cover = frame(Math.max(innerWidth / fw, innerHeight / fh), innerHeight / 2);
      const show = frame(Math.min((innerWidth * 0.78) / fw, (room * 0.9) / fh), 64 + room / 2);
      const a = glide(clamp((st.p - 0.1) / 0.9)), b = glide(clamp((st.s - 0.35) / 0.5));
      const mix = (k: 'x' | 'y' | 'scale', rest: number) => (cover[k] + (show[k] - cover[k]) * a) * (1 - b) + rest * b;
      return { x: mix('x', 0), y: mix('y', 0), scale: mix('scale', 1), b };
    };
    const apply = () => {
      if (wide()) {
        const { b, ...at } = camera();
        if (b < 1 || shot) { shot = b < 1; gsap.set(cam, { transformOrigin: '0 0', ...at }); }
      } else if (shot) { shot = false; gsap.set(cam, { x: 0, y: 0, scale: 1 }); }
      // The title card, its light and the cue dissolve as the camera starts back.
      const card = wide() ? 1 - clamp(st.p / 0.45) : 1;
      if (shade) { shade.style.opacity = String(card); shade.style.visibility = card > 0 ? '' : 'hidden'; }
      if (cue) cue.style.opacity = String(card);
      // Once the run starts, the readout takes the cue's place.
      if (readout) readout.style.opacity = String(1 - card);
      intro.style.opacity = wide() ? String(card) : '';
      // The product's beat: it plays on a loop while it holds the screen alone.
      const beat = motion && wide() && st.p > 0.6 && st.s < 0.45;
      if (beat !== looping) { looping = beat; scenes.forEach(s => s.loop(beat)); }
      // A glass case: wide gaps, closer with more layers and on short screens, so it fits the stage.
      const e = pose(), s = 1 - 0.2 * e, gap = Math.min(W * (t.featured ? 0.34 : 0.3), (0.4 * stage.offsetHeight) / (top * 0.82 * 0.8));
      rig.style.setProperty('--gap', `${(gap * e).toFixed(1)}px`);
      const dy = (top * gap * e * Math.sin((TILT.x * Math.PI) / 180) * s) / 2;
      rig.style.transform = `translateY(${dy.toFixed(1)}px) scale(${s.toFixed(4)}) rotateX(${(TILT.x * e).toFixed(2)}deg) rotateZ(${(TILT.z * e).toFixed(2)}deg)`;
      plates.forEach((p, i) => {
        p.style.transform = `translateZ(${(zs[i] * gap * e).toFixed(1)}px)`;
        // Layers and lifted windows appear as they part; the ground dims under its windows.
        if (p.classList.contains('td-ground')) {
          (p.firstElementChild as HTMLElement).style.opacity = String(1 - e);
          p.querySelector<HTMLElement>('.td-sockets')!.style.opacity = String(e);
        }
        else if (zs[i] < top || p.classList.contains('td-clip')) p.style.setProperty('--in', String(clamp(e * 5)));
        // (On its children: opacity on the plate itself would flatten its posts and edges.)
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
        return { on, at: on.map(p => p.querySelector<HTMLElement>('.td-in')!), dot: on[0].querySelector<HTMLElement>('[data-pinpt]')!, point: false };
      }
      const host = one(`[data-plate="${t.featured ? 0 : pin.panel}"]`);
      const at = host.querySelector<HTMLElement>(pin.el)!;
      return { on: [host], at: [at], dot: at, point: true };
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
        // It ends as the first chapter pins (top 62%), so the stack is apart when the numbers start.
        gsap.to(st, { s: 1, ease: EASE.none, onUpdate: apply, scrollTrigger: { scroller, trigger: one('[data-show]'), start: 'top 30%', end: 'bottom 62%', scrub: 0.6 } });
        gsap.to(st, { f: 1, ease: EASE.none, onUpdate: apply, scrollTrigger: { scroller, trigger: one('[data-next]'), start: 'top 95%', end: 'top 35%', scrub: 0.6 } });
      } else {
        // No tweens: the opening shot cuts to the product, centred, then to the stack, apart.
        const cut = (k: 'p' | 's', trigger: string, start: string, end: string) => ScrollTrigger.create({ scroller, trigger: one(trigger), start, end, onUpdate: self => {
          const v = self.progress > 0.5 ? 1 : 0;
          if (v !== st[k]) { st[k] = v; apply(); }
        } });
        cut('p', '[data-intro]', 'top top', 'bottom 30%');
        cut('s', '[data-show]', 'top 30%', 'bottom 62%');
      }
      gsap.fromTo(all('[data-head]'), { scaleX: 0 }, { scaleX: 1, ease: EASE.none, scrollTrigger: { scroller, trigger: one('[data-chapters]'), start: 'top 62%', end: 'bottom 38%', scrub: true } });
      // The playhead's tip rides the end of the run; the readout counts it.
      const parts = t.featured ? `${top + 1} layers` : `${t.panels!.length} panels`;
      ScrollTrigger.create({ scroller, trigger: one('[data-chapters]'), start: 'top 62%', end: 'bottom 38%', onUpdate: self => {
        if (tip) tip.style.left = `${(self.progress * 100).toFixed(2)}%`;
        if (readout) readout.textContent = `Run ${Math.round(self.progress * 100)}% · ${parts}`;
      } });
      secs.forEach((sec, i) => ScrollTrigger.create({
        scroller, trigger: sec, start: 'top 62%', end: 'bottom 38%',
        onToggle: self => { if (self.isActive) setActive(i); else if (active === i) setActive(-1); },
      }));
    });

    // Leaders, crops and plate labels follow the plates every frame: they are 2D over the 3D stack.
    const draw = () => {
      // Leaders need the room beside the stack (desktop), plate labels the room right of it (1280 up).
      const k = innerWidth >= 1280 ? clamp((pose() - 0.75) * 4) : 0;
      // Each label level with its plate's anchor, pushed down clear of the one above it.
      const at = anchors.map(a => a.getBoundingClientRect()), hs = labels.map(lb => lb.offsetHeight), ys: number[] = [];
      at.map((_, j) => j).sort((i, j) => at[i].top - at[j].top).reduce((floor, j) => {
        ys[j] = Math.max(at[j].top - hs[j] / 2, floor);
        return ys[j] + hs[j] + 14;
      }, -Infinity);
      labels.forEach((lb, j) => {
        const a = at[j], l = lb.getBoundingClientRect(), y = ys[j] + Math.min(hs[j] / 2, 12);
        lb.style.transform = `translateY(${ys[j].toFixed(1)}px)`;
        lb.style.opacity = String(k);
        const line = lines[j], r = rings[j];
        line.setAttribute('x1', (a.left + 6).toFixed(1)); line.setAttribute('y1', a.top.toFixed(1));
        line.setAttribute('x2', (l.left - 12).toFixed(1)); line.setAttribute('y2', y.toFixed(1));
        r.setAttribute('cx', a.left.toFixed(1)); r.setAttribute('cy', a.top.toFixed(1));
        line.style.opacity = r.style.opacity = String(k);
      });
      const pin = active < 0 ? null : pinOf(active);
      // The crop: a camera's corner brackets around the part, or around all the plates the chapter isolates.
      const rs = pin?.at.map(e => e.getBoundingClientRect()) ?? [];
      if (!pin || !rs.length) crop.style.opacity = '0';
      else {
        const p = pin.point ? 8 : 10, m0 = 14;
        const x0 = Math.min(...rs.map(r => r.left)) - p, y0 = Math.min(...rs.map(r => r.top)) - p, x1 = Math.max(...rs.map(r => r.right)) + p, y1 = Math.max(...rs.map(r => r.bottom)) + p;
        const m = Math.min(m0, (x1 - x0) / 4, (y1 - y0) / 4);
        crop.setAttribute('d', `M${x0} ${y0 + m}V${y0}H${x0 + m}M${x1 - m} ${y0}H${x1}V${y0 + m}M${x1} ${y1 - m}V${y1}H${x1 - m}M${x0 + m} ${y1}H${x0}V${y1 - m}`);
        crop.style.opacity = String(ld.p);
      }
      if (beamOn) {
        const a = cap.getBoundingClientRect(), b = foot.getBoundingClientRect();
        beam.setAttribute('x1', a.left.toFixed(1)); beam.setAttribute('y1', a.top.toFixed(1));
        beam.setAttribute('x2', b.left.toFixed(1)); beam.setAttribute('y2', b.top.toFixed(1));
        beam.style.strokeDashoffset = String(1 - ld.p);
        // A light where the beam passes each plate, lit as the beam reaches it (it drops from the top).
        beamDots.forEach((d, j) => {
          const z = heights[j];
          if (z === undefined) { d.style.opacity = '0'; return; }
          const f = z / top;
          d.setAttribute('cx', (b.left + (a.left - b.left) * f).toFixed(1)); d.setAttribute('cy', (b.top + (a.top - b.top) * f).toFixed(1));
          d.style.opacity = ld.p >= 1 - f - 0.02 ? '1' : '0';
        });
      } else beamDots.forEach(d => { d.style.opacity = '0'; });
      beam.style.opacity = beamOn ? String(clamp(pose() * 2)) : '0';
      const stat = active < 0 ? null : secs[active].querySelector('[data-stat]')!.getBoundingClientRect();
      if (!pin || !stat || !wide() || stat.top < 64 || stat.top > innerHeight) { lead.style.opacity = ring.style.opacity = dot.style.opacity = '0'; return; }
      // The leader lands on a part's left edge, or on a layer's pin, with a red ring and dot.
      const b = pin.dot.getBoundingClientRect(), ax = stat.right + 24, ay = stat.top + stat.height / 2;
      const bx = pin.point ? b.left - 8 : b.left + b.width / 2, by = b.top + b.height / 2;
      lead.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}H${(ax + (bx - ax) * 0.4).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`);
      lead.style.strokeDashoffset = String(1 - ld.p);
      lead.style.opacity = '1';
      for (const c of [ring, dot]) { c.setAttribute('cx', bx.toFixed(1)); c.setAttribute('cy', by.toFixed(1)); c.style.opacity = String(clamp(ld.p * 3 - 2)); }
    };
    gsap.ticker.add(draw);

    return () => {
      gsap.ticker.remove(draw);
      ro.disconnect();
      ctx.revert();
      restores.forEach(r => r());
    };
  }, [t, root, delay, scenes]);
}
