import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { RUN } from '@/content/run';
import type { Teardown } from '@/content/teardown';
import { twoDigits as nn } from '@/lib/format';
import { ensureGsap, gsap } from '@/motion/gsap';
import { motionEnabled } from '@/motion/prefs';
import { swipeSteps } from '@/motion/swipeSteps';
import type { SceneApi } from './scene';

const N = RUN.length;
/** A row's height in storyboard pixels (run.css --row on a desktop): its name, its scene's frame and the gap under it. */
const RH = 560;

/** The part a project's lead number is pinned to on its flat scene: its first chapter's (a layer's pin names the part of the product that shows its number). */
function pinOf(fly: HTMLElement, t: Teardown) {
  const { el } = t.chapters[0].pin;
  return el ? fly.querySelector<HTMLElement>(`[data-plate="${t.featured ? 0 : 'ground'}"] ${el}`) : null;
}

type Ctl = { activate: (i: number) => void; hold: () => void; land: (i: number) => void; resume: () => void; go: (i: number) => void; handOver: () => gsap.core.Timeline | null };

/**
 * The run's motion (All projects, storyboard C with D's one row height). The dialog's scroll is the
 * playhead: the rows snap a project a step under the needle while the rail slides a tick a step (CSS,
 * on the scroll's timeline). The project at the needle (`at`) is live: the readout scrambles to its year
 * and swaps its place, and once the scroll rests a leader runs from what it achieved to the part of its
 * scene that number came from, and its scene plays. Coming back from its page, it lands under the needle
 * (land) and plays again once the page has gone (resume). With motion off nothing tweens.
 */
export function useRun(within: RefObject<HTMLElement | null>, boxes: RefObject<(HTMLDivElement | null)[]>, scenes: Set<SceneApi>[]) {
  const [at, setAt] = useState(0);
  const ctl = useRef<Ctl | null>(null);

  useLayoutEffect(() => {
    // The dialog that scrolls, found from inside the run (its own ref is attached after the run's effects run).
    const el = within.current?.closest<HTMLElement>('.run');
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
    // R: a row (a step of the scroll). cur: the row at the needle; live: the one whose leader and scene are up.
    let R = rows[0].offsetHeight, cur = 0, live = -1, held = false, settled = true, year = yy.textContent, timer = 0;
    let played = -1, first = true;
    const lp = { p: 0 };

    const paint = () => {
      path.style.strokeDashoffset = String(1 - lp.p);
      crop.style.opacity = String(Math.max(0, lp.p * 2 - 1));
      for (const c of [ring, dot]) c.style.opacity = String(Math.max(0, lp.p * 3 - 2));
    };
    const unlead = () => {
      gsap.killTweensOf(lp);
      lead.style.opacity = '0';
    };
    // The leader: square turns from what the project achieved, over at the gap before the scenes, to a ring on the
    // part (cropped). On a phone the ring and crop alone: the label is under the scene, its name between.
    const draw = (i: number) => {
      const fly = boxes.current[i], got = rows[i].querySelector<HTMLElement>('[data-lm]'), part = fly && pinOf(fly, RUN[i].t);
      if (!got || !part) return;
      const m = got.getBoundingClientRect(), h = part.getBoundingClientRect(), u = R / RH, ph = phone.matches;
      // ring radius, crop margin and arm, ring and crop offsets left of the part (B's sizes; d7's on a phone)
      const [r, gap, a, ro, co] = ph ? [8, 5, 6, 10, 21] : [11, 7, 9, 13, 27], by = (h.top + h.bottom) / 2, bx = h.left - ro;
      path.setAttribute('d', ph ? '' : `M${m.right + 16 * u} ${(m.top + m.bottom) / 2}H${788 * u}V${by}H${bx - r}`);
      ring.setAttribute('r', String(r));
      dot.setAttribute('r', String(ph ? 3.5 : 4.5));
      const x0 = h.left - co, y0 = h.top - gap, x1 = h.right + gap, y1 = h.bottom + gap;
      crop.setAttribute('d', `M${x0} ${y0 + a}V${y0}H${x0 + a}M${x1 - a} ${y0}H${x1}V${y0 + a}M${x1} ${y1 - a}V${y1}H${x1 - a}M${x0 + a} ${y1}H${x0}V${y1 - a}`);
      for (const c of [ring, dot]) { c.setAttribute('cx', String(bx)); c.setAttribute('cy', String(by)); }
      lead.style.opacity = '1';
      // Its scene plays once the leader has its part's place (a scene playing starts with its parts unset), and once
      // the run rests: a scene's first play builds its timeline (a long frame), so not while the run moves.
      if (played !== i) { played = i; scenes[i].forEach(s => s.play()); }
      if (!motion) { lp.p = 1; paint(); return; }
      ctx.add(() => gsap.fromTo(lp, { p: 0 }, { p: 1, duration: 0.9, ease: 'power3.inOut', overwrite: true, onUpdate: paint }));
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
    // Off the needle, or under an open page, a scene still playing would redraw every frame unseen.
    const finish = () => { if (live >= 0) scenes[live].forEach(s => s.finish()); };
    const activate = (i: number) => {
      cur = i;
      readout(i);
      if (held || live === i) return;
      unlead();
      finish();
      live = i;
      played = -1;
      // The first waits for the screen to be in.
      if (settled) window.setTimeout(() => { if (settled && live === i && !held) draw(i); }, first ? 400 : 0);
      first = false;
    };

    const onScroll = () => {
      const p = el.scrollTop / R;
      // Without scroll timelines (CSS), the rail follows here (on a phone, the needle along its strip).
      if (!css) {
        const ph = phone.matches, q = p / (N - 1);
        for (const tk of tracks) tk.style.translate = ph ? '' : `0 ${(-p * R * 36 / RH).toFixed(1)}px`;
        needle.style.translate = ph ? `${(q * 100).toFixed(2)}% 0` : '';
        red.style.scale = ph ? `${q.toFixed(4)} 1` : '';
      }
      const i = Math.max(0, Math.min(N - 1, Math.round(p)));
      if (i !== cur) { cur = i; setAt(i); }
      // The leader goes while the run moves, and comes back once it rests.
      if (settled) { settled = false; unlead(); }
      clearTimeout(timer);
      timer = window.setTimeout(() => { settled = true; goal = -1; if (!held && live >= 0) draw(live); }, 140);
    };
    // A swipe (swipeSteps) eases to its row by script, with the snap off until it's there.
    let glide: gsap.core.Tween | undefined;
    const drop = () => { glide?.kill(); el.style.scrollSnapType = ''; };
    const go = (i: number) => { drop(); el.scrollTo({ top: i * R, behavior: motion ? 'smooth' : 'auto' }); };
    const ease = (i: number) => {
      goal = Math.max(0, Math.min(N - 1, i));
      const y = { v: el.scrollTop };
      ctx.add(() => { glide = gsap.to(y, { v: rows[goal].offsetTop - rows[0].offsetTop, duration: motion ? 0.8 : 0, ease: 'power2.out',
        onUpdate: () => { el.scrollTop = y.v; }, onComplete: () => { el.scrollTop = y.v; drop(); } }); });
    };
    // A trackpad's swipe runs on (inertia) long after it starts, and the snap alone would let it run several rows:
    // the wheel steps a row a gesture, a new gesture after a pause in its events (160 ms, as the project page), at
    // once even mid-step (on from the row that step is headed for). A stalled frame held the events back, so its
    // time isn't the hand's pause (rAF watches for stalls while the wheel turns). Keys step on the snap.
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
    const offSwipe = swipeSteps(el, {
      off: () => held,
      at: () => (goal >= 0 ? goal : cur),
      hold: from => { glide?.kill(); goal = from; el.style.scrollSnapType = 'none'; },
      go: ease,
    });
    const ro = new ResizeObserver(() => {
      R = rows[0].offsetHeight;
      if (!held && settled && live >= 0) { unlead(); draw(live); }
    });
    ro.observe(el);

    ctl.current = {
      activate,
      hold: () => { held = true; drop(); unlead(); finish(); },
      land: i => {
        held = true;
        unlead();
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
        const u = R / RH, line = document.createElement('i'), len = innerWidth - 160;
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
      offSwipe();
      drop();
      cancelAnimationFrame(beat);
      ro.disconnect();
      clearTimeout(timer);
      gsap.killTweensOf([lp, yy, pp]);
      ctx.revert();
    };
  }, [within, boxes, scenes]);

  useEffect(() => { ctl.current?.activate(at); }, [at]);

  return {
    at,
    /** A project opening: the run lets go of its leader and holds until the page has gone. */
    hold: useCallback(() => ctl.current?.hold(), []),
    land: useCallback((i: number) => ctl.current?.land(i), []),
    resume: useCallback(() => ctl.current?.resume(), []),
    go: useCallback((i: number) => ctl.current?.go(i), []),
    handOver: useCallback(() => ctl.current?.handOver() ?? null, []),
  };
}
