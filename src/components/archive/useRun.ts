import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { RUN } from '@/content/run';
import type { Teardown } from '@/content/teardown';
import { twoDigits as nn } from '@/lib/format';
import { ensureGsap, gsap } from '@/motion/gsap';
import { motionEnabled } from '@/motion/prefs';
import type { SceneApi } from './scene';

const N = RUN.length, RAD = Math.PI / 180;
/** Closed, a case is a slab: each plate this much of its width over the one under it. Open, its plates stand this much of its width apart in all (B: 9 and 180 on a 640 build). */
const SLAB = 9 / 640, LIFT = 180 / 640;
/** A case's pose. e: how far it has come apart; f: how far it has folded flat to face the camera (a project opening from it). */
type Pose = { e: number; f: number };

/** Writes a case's pose (Stack's plates): tilted on the floor, its plates as high as `e` lifts them. */
function pose(fly: HTMLElement, t: Teardown, { e, f }: Pose) {
  const rig = fly.firstElementChild as HTMLElement, w = fly.offsetWidth, slab = w * SLAB, lift = w * LIFT;
  const plates = [...rig.querySelectorAll<HTMLElement>(':scope > [data-plate]')];
  let top = 0;
  if (t.featured) {
    // The product over its layers; the gap over the pinned plate opens a little wider, to show it (B: 1 : 1 : 1.4).
    top = t.layers!.length;
    const pin = t.chapters[0].pin, pz = 'layers' in pin ? top - pin.layers[0] : top, wide = Math.min(top, pz + 1);
    const z = [0];
    for (let g = 1; g <= top; g++) z[g] = z[g - 1] + slab + (((g === wide ? 1.4 : 1) / (top + 0.4)) * lift - slab) * e;
    for (const p of plates) {
      const k = Number(p.dataset.z);
      p.style.transform = `translateZ(${z[k].toFixed(1)}px)`;
      if (k) p.style.setProperty('--gap', `${(z[k] - z[k - 1]).toFixed(1)}px`);
    }
  } else {
    // The windows rise off the ground; the ground gives up its scene for the sockets they left.
    for (const p of plates) {
      if (p.classList.contains('td-ground')) {
        (p.firstElementChild as HTMLElement).style.opacity = String(1 - e);
        p.querySelector<HTMLElement>('.td-sockets')!.style.opacity = String(e);
        continue;
      }
      const z = 1 + lift * e;
      p.style.transform = `translateZ(${z.toFixed(1)}px)`;
      p.style.setProperty('--gap', `${(z / 1.6).toFixed(1)}px`);
      p.style.setProperty('--in', String(Math.min(1, e * 5)));
    }
  }
  const rx = 55 * (1 - f), rz = -32 * (1 - f);
  rig.style.transform = `translateY(${((-top * slab * Math.sin(rx * RAD)) / 2).toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;
}

/** The plate a project's lead mark is pinned to (its first chapter's), and the part on it: a scene's hook, or a layer's nameplate dot. */
function pinOf(fly: HTMLElement, t: Teardown) {
  const pin = t.chapters[0].pin;
  if ('layers' in pin) {
    const plate = fly.querySelector<HTMLElement>(`[data-plate="${pin.layers[0]}"]`)!;
    return { plate, at: plate.querySelector<HTMLElement>('[data-pinpt]')!, part: false };
  }
  const plate = fly.querySelector<HTMLElement>(`[data-plate="${t.featured ? 0 : (pin.panel ?? 0)}"]`)!;
  return { plate, at: plate.querySelector<HTMLElement>(pin.el)!, part: true };
}

type Ctl = { activate: (i: number) => void; fold: (i: number, then: () => void) => void; land: (i: number) => void; resume: () => void; go: (i: number) => void; handOver: () => gsap.core.Timeline | null };

/**
 * The run's motion (All projects, storyboard d2-d5). The dialog's scroll is the playhead: the rows
 * snap a project a step under the needle while the rail slides a tick a step (CSS, on the scroll's
 * timeline). The project at the needle (`at`) is live: its case lifts apart and its scenes play, the
 * readout scrambles to its year and swaps its place, and once the scroll rests a leader runs from its
 * lead mark to the part the number came from. The rest stay closed and still. A project opening
 * folds its case flat first (fold); coming back, it lands under the needle flat (land) and lifts
 * again once the page has gone (resume). With motion off nothing tweens.
 */
export function useRun(root: RefObject<HTMLDivElement | null>, boxes: RefObject<(HTMLDivElement | null)[]>, scenes: Set<SceneApi>[]) {
  const [at, setAt] = useState(0);
  const [poses] = useState<Pose[]>(() => RUN.map(() => ({ e: 0, f: 0 })));
  const ctl = useRef<Ctl | null>(null);
  const posed = useCallback((i: number) => { const fly = boxes.current[i]; if (fly) pose(fly, RUN[i].t, poses[i]); }, [boxes, poses]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    ensureGsap();
    const motion = motionEnabled(), ctx = gsap.context(() => {}, el);
    const one = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
    const rows = [...el.querySelectorAll<HTMLElement>('[data-runrow]')], places = [...el.querySelectorAll<HTMLElement>('[data-stint]')];
    const tracks = [...el.querySelectorAll<HTMLElement>('[data-trk]')], yy = one('[data-yy]'), pp = one('[data-pp]'), no = one('[data-no]');
    const years = [...el.querySelectorAll<HTMLElement>('[data-yr]')], needle = one('.run-nd'), red = one('.run-dn');
    // The phone's run (d7): the rail is a strip, the label under the case.
    const phone = matchMedia('(max-width: 1023px)');
    const lead = one<SVGGElement>('[data-leads]'), [crop, path, ring, dot] = [...lead.children] as SVGElement[];
    const css = CSS.supports('animation-timeline: scroll()');
    // R: a row (a step of the scroll). cur: the row at the needle; live: the one lifted; lifted: the one whose lift has landed.
    let R = rows[0].offsetHeight, cur = 0, live = -1, lifted = -1, held = false, settled = true, first = true, year = yy.textContent, timer = 0;
    let pinned: HTMLElement | null = null, played = -1;
    const lp = { p: 0 };

    const paint = () => {
      path.style.strokeDashoffset = String(1 - lp.p);
      crop.style.opacity = String(Math.max(0, lp.p * 2 - 1));
      for (const c of [ring, dot]) c.style.opacity = String(Math.max(0, lp.p * 3 - 2));
    };
    const unlead = () => {
      gsap.killTweensOf(lp);
      lead.style.opacity = '0';
      pinned?.classList.remove('is-pin');
      pinned = null;
    };
    // The leader: square turns from the lead mark, over at the gap before the cases, to a ring on the part (cropped) or the layer's dot.
    // On a phone it runs up from the mark under the case: straight when the part is over the mark, else one turn above the label.
    const draw = (i: number) => {
      const fly = boxes.current[i], mark = rows[i].querySelector<HTMLElement>('[data-lm]');
      if (!fly || !mark) return;
      const { plate, at: part, part: crops } = pinOf(fly, RUN[i].t);
      plate.classList.add('is-pin');
      pinned = plate;
      const m = mark.getBoundingClientRect(), h = part.getBoundingClientRect(), u = R / 345, ph = phone.matches;
      // ring radius, crop margin and arm, ring and crop offsets left of the part (B's sizes; d7's on a phone)
      const [r, gap, a, ro, co] = ph ? [8, 5, 6, 10, 21] : [11, 7, 9, 13, 27], by = (h.top + h.bottom) / 2, bx = crops ? h.left - ro : h.left + h.width / 2;
      if (!ph) path.setAttribute('d', `M${m.right + 16 * u} ${(m.top + m.bottom) / 2}H${720 * u}V${by}H${bx - r}`);
      else if (bx > m.left + 6 && bx < m.right - 6) path.setAttribute('d', `M${bx} ${m.top - 5}V${by + r}`);
      else path.setAttribute('d', `M${(m.left + m.right) / 2} ${m.top - 5}V${mark.parentElement!.getBoundingClientRect().top - 7}H${bx}V${by + r}`);
      ring.setAttribute('r', String(r));
      dot.setAttribute('r', String(ph ? 3.5 : 4.5));
      const x0 = h.left - co, y0 = h.top - gap, x1 = h.right + gap, y1 = h.bottom + gap;
      crop.setAttribute('d', crops ? `M${x0} ${y0 + a}V${y0}H${x0 + a}M${x1 - a} ${y0}H${x1}V${y0 + a}M${x1} ${y1 - a}V${y1}H${x1 - a}M${x0 + a} ${y1}H${x0}V${y1 - a}` : '');
      for (const c of [ring, dot]) { c.setAttribute('cx', String(bx)); c.setAttribute('cy', String(by)); }
      lead.style.opacity = '1';
      // Its product plays once the leader has its part's place (a scene playing starts with its parts unset), and once
      // it has lifted: a scene's first play builds its timeline (a long frame), so not while the run moves.
      if (played !== i) { played = i; scenes[i].forEach(s => s.play()); }
      if (!motion) { lp.p = 1; paint(); return; }
      ctx.add(() => gsap.fromTo(lp, { p: 0 }, { p: 1, duration: 0.9, ease: 'power3.inOut', overwrite: true, onUpdate: paint }));
    };

    const lift = (i: number) => {
      lifted = -1;
      played = -1;
      const done = () => { lifted = i; if (settled && live === i && !held) draw(i); };
      if (!motion) { Object.assign(poses[i], { e: 1, f: 0 }); posed(i); done(); return; }
      // The first lift waits for the screen to be in.
      ctx.add(() => gsap.to(poses[i], { e: 1, f: 0, duration: 0.9, delay: first ? 0.35 : 0, ease: 'power3.out', overwrite: true, onUpdate: () => posed(i), onComplete: done }));
      first = false;
    };
    const shut = (i: number) => {
      if (!motion) { Object.assign(poses[i], { e: 0, f: 0 }); posed(i); return; }
      ctx.add(() => gsap.to(poses[i], { e: 0, f: 0, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => posed(i) }));
    };
    // The readout: the year scrambles to the new one, the place swaps, the count steps; the rail lights its place.
    const readout = (i: number) => {
      const { year: y, place } = RUN[i];
      if (String(y) !== year) {
        year = String(y);
        if (motion) gsap.to(yy, { scrambleText: { text: year, chars: '0123456789' }, duration: 0.5, ease: 'none', overwrite: true });
        else yy.textContent = year;
      }
      if (pp.textContent !== place) {
        pp.textContent = place;
        if (motion) gsap.fromTo(pp, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', overwrite: true });
      }
      no.textContent = `${nn(i + 1)} / ${nn(N)}`;
      for (const p of places) p.toggleAttribute('data-on', p.dataset.stint === place);
      for (const b of years) b.toggleAttribute('data-on', b.dataset.yr === year);
    };
    const activate = (i: number) => {
      cur = i;
      readout(i);
      if (held || live === i) return;
      unlead();
      if (live >= 0) shut(live);
      live = i;
      lift(i);
    };

    const onScroll = () => {
      const p = el.scrollTop / R;
      // Without scroll timelines (CSS), the rail follows here (on a phone, the needle along its strip).
      if (!css) {
        const ph = phone.matches, q = p / (N - 1);
        for (const tk of tracks) tk.style.translate = ph ? '' : `0 ${(-p * R * 36 / 345).toFixed(1)}px`;
        needle.style.translate = ph ? `${(q * 100).toFixed(2)}% 0` : '';
        red.style.scale = ph ? `${q.toFixed(4)} 1` : '';
      }
      const i = Math.max(0, Math.min(N - 1, Math.round(p)));
      if (i !== cur) { cur = i; setAt(i); }
      // The leader goes while the run moves, and comes back once it rests.
      if (settled) { settled = false; unlead(); }
      clearTimeout(timer);
      timer = window.setTimeout(() => { settled = true; goal = -1; if (!held && live >= 0 && lifted === live) draw(live); }, 140);
    };
    const go = (i: number) => el.scrollTo({ top: i * R, behavior: motion ? 'smooth' : 'auto' });
    // A trackpad's swipe runs on (inertia) long after it starts, and the snap alone would let it run several rows:
    // the wheel steps a row a gesture, a new gesture after a pause in its events (160 ms, as the project page), at
    // once even mid-step (on from the row that step is headed for). A stalled frame held the events back, so its
    // time isn't the hand's pause (rAF watches for stalls while the wheel turns). Keys and swipes step on the snap.
    let goal = -1, last = -1e9, armed = false, tickAt = 0, stall = [0, 0], beat = 0, turned = 0;
    const tick = () => {
      const now = performance.now();
      if (now - tickAt > 100) stall = [tickAt, now];
      tickAt = now;
      beat = now - turned < 500 ? requestAnimationFrame(tick) : 0;
    };
    const onWheel = (e: WheelEvent) => {
      // The page over the run has its own stepper.
      if (held || e.defaultPrevented || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      e.preventDefault();
      const now = performance.now(), [a, b] = now - tickAt > 100 ? [tickAt, now] : stall;
      if (e.timeStamp - last - Math.max(0, Math.min(e.timeStamp, b) - Math.max(last, a)) > 160) armed = true;
      last = e.timeStamp;
      turned = now;
      if (!beat) { tickAt = now; beat = requestAnimationFrame(tick); }
      if (!armed || Math.abs(e.deltaY) < 4) return;
      armed = false;
      goal = Math.max(0, Math.min(N - 1, (goal >= 0 ? goal : cur) + Math.sign(e.deltaY)));
      go(goal);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    const ro = new ResizeObserver(() => {
      R = rows[0].offsetHeight;
      RUN.forEach((_, i) => posed(i));
      if (!held && settled && lifted === live && live >= 0) { unlead(); draw(live); }
    });
    ro.observe(el);

    ctl.current = {
      activate,
      fold: (i, then) => {
        held = true;
        unlead();
        if (!motion) { then(); return; }
        ctx.add(() => gsap.to(poses[i], { e: 0, f: 1, duration: 0.35, ease: 'power2.inOut', overwrite: true, onUpdate: () => posed(i), onComplete: then }));
      },
      land: i => {
        held = true;
        for (const k of new Set([live, i])) {
          if (k < 0) continue;
          gsap.killTweensOf(poses[k]);
          Object.assign(poses[k], { e: 0, f: k === i && motion ? 1 : 0 });
          posed(k);
        }
        live = -1;
        el.scrollTop = i * R;
        cur = i;
        flushSync(() => setAt(i));
      },
      resume: () => { if (!held) return; held = false; activate(cur); },
      go,
      // The hand-over (d6, desktop): the career rail swings down from upright about its foot onto the page's chapter rail.
      handOver: () => {
        if (!motion || innerWidth < 1024) return null;
        const u = R / 345, line = document.createElement('i'), len = innerWidth - 160;
        line.className = 'run-swing';
        el.append(line);
        return gsap.timeline({ onComplete: () => line.remove() })
          .fromTo(line, { x: 272 * u - 80, rotation: -90, scaleX: (innerHeight - 50 - 136 * u) / len }, { x: 0, rotation: 0, scaleX: 1, duration: 0.6, ease: 'power3.inOut' })
          .to(line, { opacity: 0, duration: 0.25, ease: 'power1.out' });
      },
    };
    return () => {
      ctl.current = null;
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(beat);
      ro.disconnect();
      clearTimeout(timer);
      gsap.killTweensOf([lp, yy, pp, ...poses]);
      ctx.revert();
    };
  }, [root, boxes, scenes, poses, posed]);

  useEffect(() => { ctl.current?.activate(at); }, [at]);

  return {
    at, posed,
    fold: useCallback((i: number, then: () => void) => { if (ctl.current) ctl.current.fold(i, then); else then(); }, []),
    land: useCallback((i: number) => ctl.current?.land(i), []),
    resume: useCallback(() => ctl.current?.resume(), []),
    go: useCallback((i: number) => ctl.current?.go(i), []),
    handOver: useCallback(() => ctl.current?.handOver() ?? null, []),
  };
}
