import { useLayoutEffect, type RefObject } from 'react';
import type { SceneApi } from '@/components/archive/scene';
import type { Teardown } from '@/content/teardown';
import { digitRoll } from '@/motion/digitRoll';
import { ensureGsap, gsap, ScrollTrigger } from '@/motion/gsap';
import { motionEnabled } from '@/motion/prefs';
import { swipeSteps } from '@/motion/swipeSteps';
import { EASE } from '@/motion/tokens';

const clamp = gsap.utils.clamp(0, 1);
const glide = gsap.parseEase('power2.inOut');
const RAD = Math.PI / 180;

/** Sets an attribute only when it changes: the overlay covers the screen, and even the same value set again redraws it. */
const put = (el: Element, name: string, v: string) => { if (el.getAttribute(name) !== v) el.setAttribute(name, v); };

/**
 * How the camera sees the stack in a frame (storyboard d2-d4): its tilt (rx, rz), how far apart
 * its plates stand (g, in the glass case's gaps), how far right it sits (x, of the stage, 1280 up)
 * how far up (y, of the stage), how large (k) and whether its plates are labelled (lab, the overview's).
 */
type Shot = { rx: number; rz: number; g: number; x: number; y: number; k: number; lab: number };
const CASE: Shot = { rx: 55, rz: -32, g: 1, x: 0, y: 0, k: 1, lab: 0 };

/**
 * The page's motion, all of it driven by the pane's scroll (ProjectPage). It opens on a camera
 * shot (desktop): the product edge to edge under its title. Scrolling dissolves the title, and the
 * camera pulls back to the product whole and centred, playing on a loop; then on to the stage,
 * taking the product apart as it lands. Then the run: one frame held on the screen, stepped by the
 * scroll from the overview (plates labelled) through each chapter to what's next. Each chapter is
 * its own shot: the camera turns, the stack closes up and opens above the layers it isolates, the
 * rest ghost; its number rolls in, and a leader runs from it to the part or layer it came from (a
 * crop on the part, a beam through the stack when the result runs through it all). Up next folds
 * the stack flat and slides it off. With motion off nothing tweens: the shots and frames cut.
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

    // The project's stack is the camera's (data-cam); the next project's waits beside it (data-peek).
    const cam = one('[data-cam]'), inCam = <T extends Element = HTMLElement>(s: string) => cam.querySelector<T>(s)!;
    const rig = inCam('[data-rig]'), cap = inCam('[data-cap]'), foot = inCam('[data-foot]');
    const plates = [...cam.querySelectorAll<HTMLElement>('[data-plate]')], zs = plates.map(p => Number(p.dataset.z)), top = Math.max(...zs);
    // The plate each one's posts run down to (the one under it; an archive window's, the ground), and the posts' length in gaps (Stack's Case).
    const posts = plates.map(p => [...p.querySelectorAll<HTMLElement>(':scope > .td-po')]);
    const under = plates.map((p, i) => (p.classList.contains('td-ground') ? -1 : t.featured ? zs.indexOf(zs[i] - 1) : zs.indexOf(0)));
    const dz = t.featured ? 1 : 1.6;
    const secs = all('[data-chapter]'), cells = all('[data-cell]'), frames = all('[data-frame]');
    const run = one('[data-run]'), overview = el.querySelector<HTMLElement>('[data-overview]'), next = one('[data-next]');
    const lead = one<SVGPathElement>('[data-lead]'), beam = one<SVGLineElement>('[data-beamline]'), crop = one<SVGPathElement>('[data-crop]');
    // Plate labels: this project's (the overview's) and the next project's (what's next).
    const byPlate = (ps: HTMLElement[]) => ps.flatMap(p => [...p.querySelectorAll<HTMLElement>(':scope > [data-anchor]')]).sort((a, b) => Number(a.parentElement!.dataset.plate) - Number(b.parentElement!.dataset.plate));
    const marks = (pre: string, at: HTMLElement[]) => ({ at, labels: all(`[data-${pre}]`), lines: all<SVGPathElement>(`[data-${pre}line]`), rings: all<SVGCircleElement>(`[data-${pre}ring]`), dots: all<SVGCircleElement>(`[data-${pre}dot]`), k: -1 });
    const [ring, dot] = all<SVGCircleElement>('[data-leadpin]'), beamDots = all<SVGCircleElement>('[data-beamdot]');
    const heights = [...new Set(zs)].sort((a, b) => a - b);
    // The next project's stack (what's next, d6): apart, as the case, sliding in as this one slides off.
    const peek = one('[data-peek]'), prig = peek.querySelector<HTMLElement>('[data-rig]')!, pfly = prig.parentElement!;
    const pplates = [...peek.querySelectorAll<HTMLElement>('[data-plate]')], pzs = pplates.map(p => Number(p.dataset.z)), ptop = Math.max(...pzs), pground = peek.querySelector<HTMLElement>('.td-ground');
    const own = marks('lbl', byPlate(plates)), theirs = marks('plbl', byPlate(pplates)), pcrop = one<SVGPathElement>('[data-peekcrop]'), upnext = el.querySelector<HTMLElement>('[data-upnext]'), peeknote = el.querySelector<HTMLElement>('[data-peeknote]');
    // The rail's fill (desktop) and the phone's progress bar; its ticks, and the lines that say which frame is up (phones).
    const heads = all('[data-head]'), pips = all('[data-pip]'), ats = all('[data-at]'), pcts = all('[data-pct]');

    const fly = rig.parentElement!, stage = cam.parentElement!, shade = el.querySelector<HTMLElement>('[data-shade]'), cue = el.querySelector<HTMLElement>('[data-cue]'), intro = one('[data-intro]');
    const tip = el.querySelector<HTMLElement>('[data-tip]'), readout = el.querySelector<HTMLElement>('[data-readout]');
    // p: through the intro; s: through the product's beat (desktop); f: folded back flat (first 60%), then slid off, for what's next.
    const st = { p: 0, s: 0 }, fold = { f: 0 }, nx = { v: 0 }, ld = { p: motion ? 0 : 1 };
    // The shot, and each plate's extra height (in gaps): the stack opens above the layers a chapter isolates.
    const shot: Shot = { ...CASE }, lift = { v: zs.map(() => 0) };
    // The camera shot needs the full-width title card: desktop only. There the title dissolves
    // (p), the camera pulls back to the product whole and centred (p), holds while it plays
    // (s < 0.35), then goes on to the stage (s) as the product comes apart (e). Phones explode on p.
    // (Asked of a media query: innerWidth lays the page out first, and this is asked between writes.)
    const desk = matchMedia('(min-width: 1024px)'), wide = () => desk.matches;
    const pose = () => (wide() ? clamp((st.s - 0.4) / 0.6) : st.p) * (1 - clamp(fold.f / 0.6));
    let W = rig.offsetWidth, slid = false, moved = false, looping = false;
    // The camera's transform that puts the stack's box at scale k, centred across the screen at height cy.
    const frame = (k: number, cy: number) => {
      const box = stage.getBoundingClientRect(), fw = fly.offsetWidth, fh = fly.offsetHeight;
      return { x: (innerWidth - k * fw) / 2 - box.left - k * fly.offsetLeft, y: cy - (k * fh) / 2 - box.top - k * fly.offsetTop, scale: k };
    };
    const camera = () => {
      const fw = fly.offsetWidth, fh = fly.offsetHeight, room = innerHeight - 64 - 110;
      const cover = frame(Math.max(innerWidth / fw, innerHeight / fh), innerHeight / 2);
      const show = frame(Math.min((innerWidth * 0.78) / fw, (room * 0.9) / fh), 64 + room / 2);
      const a = glide(clamp(st.p)), b = glide(clamp((st.s - 0.35) / 0.5));
      const mix = (k: 'x' | 'y' | 'scale', rest: number) => (cover[k] + (show[k] - cover[k]) * a) * (1 - b) + rest * b;
      return { x: mix('x', 0), y: mix('y', 0), scale: mix('scale', 1), b };
    };
    const apply = () => {
      // Read before anything is written, or it lays the page out again.
      const H = stage.offsetHeight;
      if (wide()) {
        const { b, ...at } = camera();
        // On the stage, a chapter's shot sits the stack right, where the plate labels were (1280 up).
        const dx = innerWidth >= 1280 ? shot.x * stage.offsetWidth * b : 0;
        moved = true;
        gsap.set(cam, { transformOrigin: '0 0', x: at.x + dx, y: at.y + shot.y * H * b, scale: at.scale });
      } else if (moved) { moved = false; gsap.set(cam, { x: 0, y: 0, scale: 1 }); }
      // The title card, its light and the cue dissolve as the camera starts back.
      const card = wide() ? 1 - clamp(st.p / 0.45) : 1;
      if (shade) { shade.style.opacity = String(card); shade.style.visibility = card > 0 ? '' : 'hidden'; }
      if (cue) cue.style.opacity = String(card);
      // Once the run starts, the readout takes the cue's place; at its end, what's next takes the readout's.
      if (readout) readout.style.opacity = String((1 - card) * (1 - nx.v));
      if (upnext) upnext.style.opacity = String(nx.v);
      intro.style.opacity = wide() ? String(card) : '';
      // The product's beat: it plays on a loop while it holds the screen alone.
      const beat = motion && wide() && st.p > 0.6 && st.s < 0.45;
      if (beat !== looping) { looping = beat; scenes.forEach(s => s.loop(beat)); }
      // A glass case: wide gaps, closer with more layers and on short screens, so it fits the stage.
      const e = pose(), s = (1 - 0.2 * e) * shot.k, gap = Math.min(W * (t.featured ? 0.34 : 0.3), (0.4 * H) / (top * 0.82 * 0.8)), u = gap * e;
      const h = zs.map((z, i) => z * shot.g + lift.v[i]), tall = Math.max(...h);
      const dy = (tall * u * Math.sin(shot.rx * RAD) * s) / 2;
      rig.style.transform = `translateY(${dy.toFixed(1)}px) scale(${s.toFixed(4)}) rotateX(${(shot.rx * e).toFixed(2)}deg) rotateZ(${(shot.rz * e).toFixed(2)}deg)`;
      plates.forEach((p, i) => {
        p.style.transform = `translateZ(${(h[i] * u).toFixed(1)}px)`;
        // Its posts reach the plate under it, however far that is.
        // (Set on the posts: on the plate, everything drawn on it would be styled again.)
        if (under[i] >= 0) posts[i].forEach(po => po.style.setProperty('--gap', (((h[i] - h[under[i]]) * u) / dz).toFixed(1)));
        // Layers and lifted windows appear as they part; the ground dims under its windows.
        if (p.classList.contains('td-ground')) {
          const face = (p.firstElementChild as HTMLElement).style;
          face.opacity = String(1 - e);
          // Unseen, its scene isn't drawn while it plays.
          face.visibility = e < 1 ? '' : 'hidden';
          p.querySelector<HTMLElement>('.td-sockets')!.style.opacity = String(e);
        }
        else if (zs[i] < top || p.classList.contains('td-clip')) p.style.setProperty('--in', String(clamp(e * 5)));
        // (On its children: opacity on the plate itself would flatten its posts and edges.)
      });
      cap.style.transform = `translateZ(${(tall * u).toFixed(1)}px)`;
      // Only once it slides: the archive's Flip moves this box as the page opens.
      const off = clamp((fold.f - 0.6) / 0.4);
      if (off || slid) { slid = off > 0; gsap.set(fly, { xPercent: -off * 18, opacity: 1 - off }); }
      // The next project's stack, posed as the case at the same size, comes in from the right; until then it's left alone.
      peek.style.visibility = nx.v > 0 ? '' : 'hidden';
      if (nx.v <= 0) return;
      const pg = Math.min(W * (pground ? 0.3 : 0.34), (0.4 * H) / (ptop * 0.82 * 0.8));
      prig.style.setProperty('--gap', pg.toFixed(1));
      prig.style.transform = `translateY(${((ptop * pg * Math.sin(CASE.rx * RAD) * 0.7) / 2).toFixed(1)}px) scale(0.7) rotateX(${CASE.rx}deg) rotateZ(${CASE.rz}deg)`;
      pplates.forEach((p, i) => { p.style.transform = `translateZ(${(pzs[i] * pg).toFixed(1)}px)`; });
      if (pground) { (pground.firstElementChild as HTMLElement).style.opacity = '0'; pground.querySelector<HTMLElement>('.td-sockets')!.style.opacity = '1'; }
      gsap.set(pfly, { xPercent: (1 - nx.v) * 16, opacity: nx.v });
    };
    // The pose is written once a frame, after every tween has moved (draw): tweens only mark it stale.
    let stale = true;
    const mark = () => { stale = true; };
    apply();
    const ro = new ResizeObserver(() => { W = rig.offsetWidth; mark(); });
    ro.observe(fly);

    // Where a chapter's number is pinned: the parts it points at, and the plates they sit on.
    const pinOf = (i: number) => {
      const pin = t.chapters[i].pin;
      if ('layers' in pin) {
        const on = pin.layers.map(n => inCam(`[data-plate="${n}"]`));
        // The crop takes in what the layers hold, not their nameplates.
        return { on, at: on.flatMap(p => [...p.querySelectorAll<HTMLElement>('.td-in > :not(.td-lh)')]), dot: on[0].querySelector<HTMLElement>('[data-pinpt]')!, point: false };
      }
      const host = inCam(`[data-plate="${t.featured ? 0 : pin.panel}"]`);
      const at = host.querySelector<HTMLElement>(pin.el)!;
      return { on: [host], at: [at], dot: at, point: true };
    };
    const restores: (() => void)[] = [], plays = new Map<HTMLElement, gsap.core.Animation>();
    let active = -1, beamOn = false;
    const ctx = gsap.context(() => {}, el);

    // A chapter's pins: its plates lit, the rest ghosted, the rail's cell on, the beam set, the leader drawn.
    const setActive = (i: number) => {
      if (i === active) return;
      active = i;
      const pin = i < 0 ? null : pinOf(i);
      plates.forEach(p => {
        const on = !!pin?.on.includes(p);
        p.classList.toggle('is-pin', on);
        p.classList.toggle('is-dim', !!pin && !on && !p.classList.contains('td-ground'));
      });
      cells.forEach((c, k) => { c.toggleAttribute('data-on', k === i); c.toggleAttribute('data-past', k < i); });
      pips.forEach((c, k) => c.toggleAttribute('data-on', k === i));
      beamOn = !!pin && !!t.chapters[i].beam;
      if (pin && beamOn) {
        const b = pin.point ? (pin.at[0] as unknown as SVGGraphicsElement).getBBox() : null;
        const left = b ? `${((b.x + b.width / 2) / 3.2).toFixed(2)}%` : '13%', topAt = b ? `${((b.y + b.height / 2) / 2).toFixed(2)}%` : '50%';
        for (const m of [cap, foot]) { m.style.left = left; m.style.top = topAt; }
      }
      if (!motion) return;
      // The leader draws once the number has landed.
      ctx.add(() => gsap.fromTo(ld, { p: 0 }, { p: 1, duration: 0.9, delay: 0.7, ease: 'power3.inOut', overwrite: true }));
    };

    // Each frame's shot: the case for the overview and what's next; a chapter closes the stack up and opens it above what it isolates.
    const aim = (f?: HTMLElement) => {
      const i = f ? secs.indexOf(f) : -1, pin = i < 0 ? null : t.chapters[i].pin;
      const zl = pin && 'layers' in pin ? pin.layers.map(n => zs[plates.indexOf(inCam(`[data-plate="${n}"]`))]) : [];
      const open = zl.length > 0 && zl.length < (t.layers?.length ?? 0), per = open ? Math.min(1.1, 1.6 / zl.length) : 0;
      const to: Shot = !pin ? { ...CASE, lab: f === overview ? 1 : 0 }
        : open ? { rx: 60, rz: -42, g: 0.5, x: 0.12, y: 0, k: 1.08, lab: 0 }
        : 'layers' in pin ? { rx: 52, rz: -36, g: 0.8, x: 0.12, y: 0, k: 1.05, lab: 0 }
        : t.featured ? { rx: 52, rz: -36, g: 0.7, x: 0.12, y: 0, k: 1.05, lab: 0 } : { rx: 50, rz: -28, g: 1, x: 0.08, y: 0, k: 1.08, lab: 0 };
      // A before-and-after chapter keeps the foot of the frame for its track.
      if (t.highlights[i]?.delta) Object.assign(to, { k: to.k * 0.9, y: -0.08 });
      const v = zs.map(z => zl.filter(y => y < z).length * per), f1 = f === next ? 1 : 0;
      if (!motion) { Object.assign(shot, to); lift.v = v; fold.f = nx.v = f1; mark(); return; }
      // The shot moves off at once (an out ease): a gesture answered late reads as lag. The fold keeps its in-out, so
      // it doesn't fold flat at once and crawl off.
      ctx.add(() => {
        gsap.to(shot, { ...to, duration: 1.2, ease: 'power3.out', overwrite: true, onUpdate: mark });
        // endArray: a plain array prop would tween as a string ("0,0.5,1"), and the stack's transform go NaN until it lands.
        gsap.to(lift.v, { endArray: v, duration: 1.2, ease: 'power3.out', overwrite: true, onUpdate: mark });
        gsap.to(fold, { f: f1, duration: 1.2, ease: 'power2.inOut', overwrite: true, onUpdate: mark });
        gsap.to(nx, { v: f1, duration: 1.2, delay: f1 ? 0.45 : 0, ease: 'power2.inOut', overwrite: true, onUpdate: mark });
      });
    };

    // A frame comes in as a shot: its lines rise in turn, its number rolls or rises out of its mask, the before is struck, the track runs.
    const reveal = (f: HTMLElement) => ctx.add(() => {
      plays.get(f)?.kill();
      const tl = gsap.timeline();
      plays.set(f, tl);
      tl.set(f, { opacity: 1 }, 0)
        .fromTo(f.querySelectorAll('[data-in]'), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: EASE.out, stagger: 0.07 }, wide() ? 0.1 : 0);
      f.querySelectorAll<HTMLElement>('[data-w]').forEach((w, k) => {
        // On phones a number rises as the words do, and at once: its rolling digits are tall layers, and flash by.
        const at = (wide() ? 0.3 : 0) + k * 0.1;
        if (wide() && /^[~\d]/.test(w.dataset.rollText ?? w.textContent ?? '')) { const r = digitRoll(w, { timeline: tl, at }); if (r) restores.push(r); }
        else tl.fromTo(w, { yPercent: 105 }, { yPercent: 0, duration: 1.1, ease: EASE.out }, at);
      });
      const q = (s: string) => f.querySelectorAll(s);
      tl.fromTo(q('[data-strike]'), { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'power3.inOut' }, 0.7)
        .fromTo(q('[data-sliver]'), { scaleY: 0 }, { scaleY: 1, duration: 0.4, ease: EASE.out }, 0.4)
        .fromTo(q('[data-line]'), { scaleX: 0 }, { scaleX: 1, duration: 2.2, ease: 'power3.out' }, 0.5)
        .fromTo(q('[data-tick]'), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 1.4, ease: 'power3.out', stagger: 0.15 }, 0.7);
    });
    const hide = (f: HTMLElement) => {
      plays.get(f)?.kill();
      // Out at once (an out ease): the new frame's number lands where the old one stood.
      if (motion) ctx.add(() => { plays.set(f, gsap.to(f, { opacity: 0, duration: 0.2, ease: EASE.out })); });
      else f.style.opacity = '0';
    };

    // The frames shown (the overview is desktop's), and the one on the screen.
    let shown: HTMLElement[] = [], cur = -1, left: HTMLElement | undefined;
    const show = (k: number) => {
      if (k === cur) return;
      const was = shown[cur] ?? left, f = shown[k];
      cur = k;
      // Out of the run on a phone, its text scrolls off with it.
      left = f || wide() ? undefined : was;
      if (was && was !== f && !left) hide(was);
      if (f) { if (motion) reveal(f); else f.style.opacity = '1'; }
      // What's next can be tabbed to only while it's on the screen.
      next.inert = f !== next;
      const at = f === next ? secs.length : f ? secs.indexOf(f) : -1;
      ats.forEach(a => { a.hidden = Number(a.dataset.at) !== at; });
      setActive(f ? secs.indexOf(f) : -1);
      aim(f);
    };
    // The run's progress picks the frame (or a step frame to frame has: it's up at once); the rail's playhead
    // runs across the chapters' stretch of it.
    let forced: number | null = null;
    // The stepper's state (below): the run's trigger, a step under way and the stop it's headed for, the wheel's last event.
    let runST: ScrollTrigger | undefined, busy = false, goal = 0, last = -1e9, armed = false, settle = 0, glideTw: gsap.core.Tween | undefined;
    // The last frame drawn, and the last stall (over 100 ms between frames: draw runs every frame).
    let tickAt = performance.now(), stall = [0, 0];
    const step = (self: ScrollTrigger) => {
      const F = shown.length, x = self.progress * F;
      show(forced ?? (self.isActive || self.progress === 1 ? Math.min(F - 1, Math.floor(x)) : -1));
      // A frame rests at its middle (the stepper's stops): there a chapter's playhead stands on its own tick, and the end of the run at the end.
      const r = clamp((x - shown.indexOf(secs[0]) - 0.5) / secs.length);
      heads.forEach(h => { h.style.transform = `scaleX(${r.toFixed(4)})`; });
      if (tip) tip.style.left = `${(r * 100).toFixed(2)}%`;
      pcts.forEach(p => { p.textContent = `${Math.round(r * 100)}%`; });
    };
    next.inert = true;

    ctx.add(() => {
      if (motion) {
        // The title rises out of its mask once the page is in.
        gsap.fromTo(one('[data-title]'), { yPercent: 105 }, { yPercent: 0, duration: 1.2, ease: EASE.out, delay: delay * 0.7 });
        gsap.to(st, { p: 1, ease: EASE.none, onUpdate: mark, scrollTrigger: { scroller, trigger: intro, start: 'top top', end: 'bottom 30%', scrub: true } });
        // It ends as the run starts, so the stack is apart when the overview comes in. No scrub: the stepper
        // already eases the scroll, and a scrub's catch-up would only trail it.
        gsap.to(st, { s: 1, ease: EASE.none, onUpdate: mark, scrollTrigger: { scroller, trigger: one('[data-show]'), start: 'top 30%', end: 'bottom top', scrub: true } });
      } else {
        // No tweens: the opening shot cuts to the product, centred, then to the stack, apart.
        const cut = (k: 'p' | 's', trigger: string, start: string, end: string) => ScrollTrigger.create({ scroller, trigger: one(trigger), start, end, onUpdate: self => {
          const v = self.progress > 0.5 ? 1 : 0;
          if (v !== st[k]) { st[k] = v; mark(); }
        } });
        cut('p', '[data-intro]', 'top top', 'bottom 30%');
        cut('s', '[data-show]', 'top 30%', 'bottom top');
      }
      runST = ScrollTrigger.create({
        scroller, trigger: run, start: 'top top', end: 'bottom bottom', onUpdate: step, onToggle: step,
        // A resize can show or hide the overview: start the frames over.
        onRefresh: self => {
          shown = frames.filter(f => f.getClientRects().length > 0);
          frames.forEach(f => { plays.get(f)?.kill(); f.style.opacity = '0'; });
          cur = -2;
          step(self);
        },
      });
    });

    // One stop a gesture (a wheel's turn, a swipe, a key): the title, the rest of it where it runs past the
    // screen (phones), the product's beat (desktop), then each frame of the run. Frame to frame the new
    // frame is up at once and the scroll only carries the playhead; into and out of the run the scroll
    // plays the shot (the camera pulls back, the product comes apart). A scroll that isn't a step (the
    // scrollbar) settles on the nearest stop.
    const stops = () => {
      const pr = scroller.getBoundingClientRect(), y0 = scroller.scrollTop, vh = scroller.clientHeight;
      const yOf = (e: Element) => e.getBoundingClientRect().top - pr.top + y0;
      const out = [{ y: 0, f: -1 }];
      // Its last line clear of the thumb row, but no further than the title's top under the stage.
      const end = intro.lastElementChild!.getBoundingClientRect().bottom - pr.top + y0, room = vh - (wide() ? 0 : 80);
      if (end > room + 8) out.push({ y: Math.min(end - room, yOf(one('#projTitle')) - (stage.getBoundingClientRect().bottom - pr.top) - 6), f: -1 });
      // The beat stands just short of where the camera moves on (s 0.35), so the next step moves it at once.
      if (wide()) { const sh = one('[data-show]'); out.push({ y: yOf(sh) - 0.3 * vh + 0.32 * (sh.offsetHeight + 0.3 * vh), f: -1 }); }
      const r = yOf(run), span = run.offsetHeight - vh;
      shown.forEach((_, k) => out.push({ y: r + ((k + 0.5) * span) / shown.length, f: k }));
      return out;
    };
    const nearest = (ss: ReturnType<typeof stops>) => ss.reduce((b, x, i) => (Math.abs(x.y - scroller.scrollTop) < Math.abs(ss[b].y - scroller.scrollTop) ? i : b), 0);
    const to = (i: number, ss = stops()) => {
      i = Math.max(0, Math.min(ss.length - 1, i));
      const from = busy ? goal : nearest(ss);
      if (i === from && Math.abs(ss[i].y - scroller.scrollTop) < 2) { busy = false; forced = null; return; }
      glideTw?.kill();
      const inRun = ss[i].f >= 0 && ss[from].f >= 0, y = { v: scroller.scrollTop };
      goal = i; busy = true;
      // On phones the run's first text is up as the run scrolls in, not once it's there.
      forced = inRun || (!wide() && ss[i].f >= 0) ? ss[i].f : null;
      if (runST && forced !== null) step(runST);
      ctx.add(() => { glideTw = gsap.to(y, { v: ss[i].y, duration: motion ? (wide() ? (inRun ? 0.6 : 1.4) : inRun ? 0.9 : 1.8) : 0, ease: inRun ? 'power3.out' : 'power2.out',
        onUpdate: () => { scroller.scrollTop = y.v; }, onComplete: () => { scroller.scrollTop = y.v; busy = false; forced = null; } }); });
    };
    const stepBy = (d: number) => { const ss = stops(); to((busy ? goal : nearest(ss)) + d, ss); };
    // A trackpad's swipe runs on (inertia) long after it starts: one step a gesture, a new one after a pause, at
    // once even mid-step (on from where that step is headed, as keys and swipes go), never held to fire late.
    // The hand's pause is the gap since the last event less any stall in it (the page held its events back,
    // maybe still is): a stall doesn't split a swipe in two.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      e.preventDefault();
      const now = performance.now(), [a, b] = now - tickAt > 100 ? [tickAt, now] : stall;
      if (e.timeStamp - last - Math.max(0, Math.min(e.timeStamp, b) - Math.max(last, a)) > 160) armed = true;
      last = e.timeStamp;
      if (armed && Math.abs(e.deltaY) >= 4) { armed = false; stepBy(Math.sign(e.deltaY)); }
    };
    const onKey = (e: KeyboardEvent) => {
      const on = e.target as HTMLElement;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || on.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      const k = e.key, space = k === ' ' && !on.closest?.('button, a');
      if (k === 'Home' || k === 'End') { e.preventDefault(); const ss = stops(); to(k === 'Home' ? 0 : ss.length - 1, ss); return; }
      const d = k === 'ArrowDown' || k === 'PageDown' || (space && !e.shiftKey) ? 1 : k === 'ArrowUp' || k === 'PageUp' || (space && e.shiftKey) ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      stepBy(d);
    };
    const onScroll = () => {
      if (busy) return;
      clearTimeout(settle);
      settle = window.setTimeout(() => { if (!busy) { const ss = stops(); to(nearest(ss), ss); } }, 200);
    };
    scroller.addEventListener('wheel', onWheel, { passive: false });
    const offSwipe = swipeSteps(scroller, {
      at: () => (busy ? goal : nearest(stops())),
      // A chapter's text stays for as long as the finger does.
      hold: from => { glideTw?.kill(); goal = from; busy = true; const { f } = stops()[from]; forced = f < 0 ? null : f; },
      go: i => to(i),
    });
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);

    // A set of plate labels at opacity k: each name level with its plate's anchor, pushed down clear of the one above it,
    // a ring on the plate's edge and a line across to the label, then level into it.
    const label = (g: ReturnType<typeof marks>, k: number) => {
      if (k <= 0 && g.k <= 0) return;
      g.k = k;
      const at = g.at.map(a => a.getBoundingClientRect()), hs = g.labels.map(lb => lb.offsetHeight), ys: number[] = [];
      at.map((_, j) => j).sort((i, j) => at[i].top - at[j].top).reduce((floor, j) => {
        ys[j] = Math.max(at[j].top - 10, floor);
        return ys[j] + hs[j] + 18;
      }, -Infinity);
      g.labels.forEach((lb, j) => {
        const a = at[j], lx = lb.getBoundingClientRect().left - 12, y = ys[j] + 10;
        lb.style.transform = `translateY(${ys[j].toFixed(1)}px)`;
        lb.style.opacity = String(k);
        put(g.lines[j], 'd', `M${(a.left + 9).toFixed(1)} ${a.top.toFixed(1)}L${Math.max(a.left + 9, lx - 36).toFixed(1)} ${y.toFixed(1)}H${lx.toFixed(1)}`);
        for (const c of [g.rings[j], g.dots[j]]) { put(c, 'cx', a.left.toFixed(1)); put(c, 'cy', a.top.toFixed(1)); }
        g.lines[j].style.opacity = g.rings[j].style.opacity = g.dots[j].style.opacity = String(k);
      });
    };

    // Leaders, crops and plate labels follow the plates every frame: they are 2D over the 3D stack.
    const draw = () => {
      const now = performance.now();
      if (now - tickAt > 100) stall = [tickAt, now];
      tickAt = now;
      if (stale) { stale = false; apply(); }
      // Plate labels need the room right of the stack (1280 up): this project's in the overview, the next one's in what's next.
      const xl = innerWidth >= 1280;
      label(own, xl ? clamp((pose() - 0.75) * 4) * shot.lab : 0);
      label(theirs, xl ? nx.v : 0);
      // The next project's stack in a crop, as the camera found it.
      if (nx.v > 0 && wide()) {
        const rs = pplates.map(p => p.firstElementChild!.getBoundingClientRect()), p = 18, m = 18;
        const x0 = Math.min(...rs.map(r => r.left)) - p, y0 = Math.min(...rs.map(r => r.top)) - p, x1 = Math.max(...rs.map(r => r.right)) + p, y1 = Math.max(...rs.map(r => r.bottom)) + p;
        put(pcrop, 'd', `M${x0} ${y0 + m}V${y0}H${x0 + m}M${x1 - m} ${y0}H${x1}V${y0 + m}M${x1} ${y1 - m}V${y1}H${x1 - m}M${x0 + m} ${y1}H${x0}V${y1 - m}`);
        pcrop.style.opacity = String(nx.v);
        // Its line sits under the crop's corner.
        if (peeknote) { peeknote.style.left = `${x0.toFixed(1)}px`; peeknote.style.top = `${Math.min(y1 + 14, innerHeight - 140).toFixed(1)}px`; }
      } else pcrop.style.opacity = '0';
      const pin = active < 0 ? null : pinOf(active);
      // The crop: a camera's corner brackets around the part, or around all the plates the chapter isolates.
      const rs = pin?.at.map(e => e.getBoundingClientRect()) ?? [];
      if (!pin || !rs.length) crop.style.opacity = '0';
      else {
        const p = pin.point ? 8 : 10, m0 = 14;
        const x0 = Math.min(...rs.map(r => r.left)) - p, y0 = Math.min(...rs.map(r => r.top)) - p, x1 = Math.max(...rs.map(r => r.right)) + p, y1 = Math.max(...rs.map(r => r.bottom)) + p;
        const m = Math.min(m0, (x1 - x0) / 4, (y1 - y0) / 4);
        put(crop, 'd', `M${x0} ${y0 + m}V${y0}H${x0 + m}M${x1 - m} ${y0}H${x1}V${y0 + m}M${x1} ${y1 - m}V${y1}H${x1 - m}M${x0 + m} ${y1}H${x0}V${y1 - m}`);
        crop.style.opacity = String(clamp(ld.p * 1.6));
      }
      if (beamOn) {
        const a = cap.getBoundingClientRect(), b = foot.getBoundingClientRect();
        put(beam, 'x1', a.left.toFixed(1)); put(beam, 'y1', a.top.toFixed(1));
        put(beam, 'x2', b.left.toFixed(1)); put(beam, 'y2', b.top.toFixed(1));
        beam.style.strokeDashoffset = String(1 - ld.p);
        // A light where the beam passes each plate, lit as the beam reaches it (it drops from the top).
        const hz = (z: number) => zs.indexOf(z), h = zs.map((z, i) => z * shot.g + lift.v[i]), tall = Math.max(...h) || 1;
        beamDots.forEach((d, j) => {
          const z = heights[j];
          if (z === undefined) { d.style.opacity = '0'; return; }
          const f = h[hz(z)] / tall;
          put(d, 'cx', (b.left + (a.left - b.left) * f).toFixed(1)); put(d, 'cy', (b.top + (a.top - b.top) * f).toFixed(1));
          d.style.opacity = ld.p >= 1 - f - 0.02 ? '1' : '0';
        });
      } else beamDots.forEach(d => { d.style.opacity = '0'; });
      beam.style.opacity = beamOn ? String(clamp(pose() * 2)) : '0';
      // The leader starts from the number's first word.
      const w = active < 0 ? null : secs[active].querySelector('[data-w]')!.getBoundingClientRect();
      if (!pin || !w || w.top < 64 || w.top > innerHeight) { lead.style.opacity = ring.style.opacity = dot.style.opacity = '0'; return; }
      const b = pin.dot.getBoundingClientRect(), bx = pin.point ? b.left - 8 : b.left + b.width / 2, by = b.top + b.height / 2;
      // Desktop: level out of the number, then across to the part's left edge or the layer's pin, a red ring and dot on it.
      // Phones (d7): out of the number's top and straight up to it, or up from over the note when it's above the number.
      const ax = w.right + 16, ay = wide() ? w.top + w.height / 2 : w.top + w.height * 0.2;
      const nt = secs[active].querySelector('[class*="@container"]')!.getBoundingClientRect().top - 10;
      put(lead, 'd', wide() ? `M${ax.toFixed(1)} ${ay.toFixed(1)}H${(ax + 36).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`
        : bx > ax + 12 && nt > w.top - 20 ? `M${ax.toFixed(1)} ${ay.toFixed(1)}H${bx.toFixed(1)}V${by.toFixed(1)}` : `M${bx.toFixed(1)} ${nt.toFixed(1)}V${by.toFixed(1)}`);
      lead.style.strokeDashoffset = String(1 - ld.p);
      lead.style.opacity = '1';
      for (const c of [ring, dot]) { put(c, 'cx', bx.toFixed(1)); put(c, 'cy', by.toFixed(1)); c.style.opacity = String(clamp(ld.p * 3 - 2)); }
    };
    gsap.ticker.add(draw);

    return () => {
      scroller.removeEventListener('wheel', onWheel);
      offSwipe();
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
      clearTimeout(settle);
      gsap.ticker.remove(draw);
      ro.disconnect();
      ctx.revert();
      restores.forEach(r => r());
    };
  }, [t, root, delay, scenes]);
}
