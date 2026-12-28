// Small features as a marble run: the product's ring falls and rolls with the scroll through its own controls, and each
// does its job as the ring reaches it. There is nothing to press. While it lasts the frame is held still on the screen, and
// a camera goes from scene to scene, one per feature: it glides to a part, waits while all of its job is done, and goes on.
// It has one pace. Every bit of the way costs the same scroll (PACE), and one push of the wheel plays one feature at one
// speed (SPEED), however hard the push; a key press or the scrollbar let go plays the feature it began to its end. A finger moves it freely.
// Ring, camera and parts all follow one number (`put`), so nothing can slip out of the frame, however fast the scroll, and
// a jump or a scroll back always lands right. The parts are the product's (stage/PrRun.tsx); this block lays them out and
// measures them. With reduced motion nothing is held, nothing rolls and every part stands finished.
import { useId, useRef, useState } from 'react';
import { gsap } from '../../motion';
import type { RunPart } from '../../stage/names';
import { Draft, HITS, JOB, Letters, MARKS, RunArt, RunRing, RunSky, RunTitle, RunTube, toneOf, type Mark } from '../../stage/PrRun';
import { bare } from '../../stop';
import { holdStops } from './stops';
import { Label, useBlockMotion, type BlockProps } from './shared';
import '../../styles/blocks-visual.css';

const TILT = 5;
const between = (c: number, a: number, b: number) => Math.max(0, Math.min(1, (c - a) / (b - a || 1)));

/** The scroll it takes the ring to move by its own width on the screen, in screens: the same all the way down. */
const PACE = 0.036;
/** How fast a push of the wheel plays it, in screens of scroll a second. */
const SPEED = 0.56;

/** The ring's way as points, each with the scroll it is reached at (`cost`), cut into scenes with a glide between them. */
function track(x0: number, y0: number) {
  const xs = [x0], ys = [y0], cost = [0], cams = [0], marks: { m: Mark; k: number }[] = [], scenes: { part: RunPart; from: number; to: number; rest: number }[] = [], holds = new Map<number, number>();
  const last = () => xs.length - 1;
  // until `film` turns it into scroll, `cost` is how far the ring has come
  const push = (x: number, y: number) => { const k = last(); cost.push(cost[k] + Math.hypot(x - xs[k], y - ys[k])); xs.push(x); ys.push(y); };
  return {
    xs, ys, cost, cams, marks, scenes, last,
    line(x: number, y: number) { const k = last(), X = xs[k], Y = ys[k]; for (let i = 1; i <= 20; i++) push(X + ((x - X) * i) / 20, Y + ((y - Y) * i) / 20); },
    /** Thrown `up` first, then falling: across at one speed, down ever faster. */
    fly(x: number, y: number, up = 0) {
      const k = last(), X = xs[k], Y = ys[k], rise = Math.sqrt(up), fall = Math.sqrt(up + y - Y);
      for (let i = 1; i <= 30; i++) { const t = (i / 30) * (rise + fall) - rise; push(X + ((x - X) * i) / 30, Y - up + t * t); }
    },
    /** The ring waits, for a share of a screen. */
    hold(screens: number) { push(xs[last()], ys[last()]); holds.set(last(), screens); },
    mark(m: Mark) { marks.push({ m, k: last() }); },
    /** The mark of a place already gone past: the first point after the last mark for which `is` holds. */
    markAt(m: Mark, is: (x: number, y: number) => boolean) {
      const from = marks.length ? marks[marks.length - 1].k : 0;
      marks.push({ m, k: xs.findIndex((x, k) => k >= from && is(x, ys[k])) });
    },
    open(part: RunPart) { scenes.push({ part, from: last(), to: last(), rest: 0 }); },
    /** A push of the wheel rests as this scene opens, not at its end. */
    early() { const s = scenes[scenes.length - 1]; s.rest = s.from; },
    close() { const s = scenes[scenes.length - 1]; s.to = last(); s.rest ||= s.to; },
    /** Lays the camera's way: still in a scene, or, for a scene taller than the screen, a little way down with the ring's
        first fall; and eased from one to the next. Then gives every step its scroll, by how far the ring, or the picture when
        that goes further, moves on the screen. `fit` says what a scene has to show. */
    film(screen: number, room: { top: number; foot: number }, r: number, fit: (part: RunPart) => { top: number; foot: number }) {
      scenes.forEach(({ part, from, to }, i) => {
        const way = ys.slice(from, to + 1), see = fit(part), top = Math.min(see.top, ...way.map(y => y - r)), foot = Math.max(see.foot, ...way.map(y => y + r)), over = foot - top - (room.foot - room.top);
        let low = ys[from];
        for (let k = from; k <= to; k++) {
          low = Math.max(low, ys[k]);
          // the first one starts at its top: that is where the page comes to it
          cams[k] = top - room.top + (over <= 0 ? (i ? over / 2 : 0) : over * between(low, ys[from], ys[from] + (Math.max(...way) - ys[from]) * 0.4));
        }
        if (!i) return;
        const a = scenes[i - 1].to;
        for (let k = a + 1; k < from; k++) { const f = between(cost[k], cost[a], cost[from]); cams[k] = cams[a] + (cams[from] - cams[a]) * f * f * (3 - 2 * f); }
      });
      for (let k = 1; k <= last(); k++) {
        const cam = cams[k] - cams[k - 1], seen = Math.max(Math.hypot(xs[k] - xs[k - 1], ys[k] - ys[k - 1] - cam), Math.abs(cam), 0.01);
        cost[k] = cost[k - 1] + (holds.get(k) ?? (seen / (2 * r)) * PACE) * screen;
      }
    },
  };
}

/** Stops that stand on the right of a wide screen, with the ring's lane on their left. */
const FLIP: readonly RunPart[] = ['pr:keys', 'pr:ask'];

export function Run({ block }: BlockProps<'run'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const cut = block.head.lastIndexOf('o'), before = block.head.slice(0, cut), after = bare(block.head.slice(cut + 1));
  // finished until the motion takes it over: what a reader without scripts or motion sees
  const [at, setAt] = useState<number>(MARKS.length);

  useBlockMotion(root, ({ q, qa }) => {
    const frame = q('.bv-run-frame'), run = q('.bv-run'), move = q('.bv-run-move'), ball = q('.bv-run-ball'), ring = q('.prd-run-ring'), spin = q('.prd-run-spin'), burst = q('.bv-run-burst'), address = q('[data-p="link"]'), title = q('[data-p="title"]'), sparks = qa('.bv-run-spark');
    const rails = qa('.bv-run-rails g'), trail = qa('.bv-run-trail').map(el => ({ el, x: 0, y: 0 }));
    // the system page shows a block in a frame that never scrolls: there it stands finished
    if (document.documentElement.classList.contains('sy-view') || !frame || !run || !move || !ball || !ring || !spin || !burst || !address || !title) return;
    const letter = (el: HTMLElement) => ({ el, x: 0, y: 0, near: 0 });
    const says = qa('.prd-run-say').map(el => ({ el, part: el.dataset.say as RunPart, letters: Array.from(el.querySelectorAll('i'), letter) }));
    const top = q('.bv-run-head'), head = qa('.bv-run-head .prd-run-word i').map(letter);
    /** Every part swings up into its place while the camera comes to it. The layout stays, so the track never minds. */
    const stops = qa('.bv-run-stop').map((el, i) => {
      const side = i % 2 ? 1 : -1, art = el.querySelector<HTMLElement>('.bv-run-art'), words = el.querySelector('.bv-run-words'), enter = gsap.timeline({ paused: true });
      if (i && el.dataset.part !== 'pr:new') enter.fromTo(art, { y: 120, rotation: side * 8, rotationX: -34, scale: 0.8, transformPerspective: 1100, transformOrigin: side > 0 ? '100% 100%' : '0% 100%' }, { y: 0, rotation: 0, rotationX: 0, scale: 1, ease: 'back.out(1.4)', duration: 1 }, 0);
      if (i) enter.fromTo(words, { x: () => window.innerWidth * 0.12 * (el.dataset.flip ? -1 : 1) }, { x: 0, ease: 'power2.out', duration: 1 }, 0);
      return { el, art, enter, come: -1, gone: -1 };
    });
    /** Where a part lies in the run, by its layout: what moves it later does not count. */
    const box = (what: string | HTMLElement) => {
      const el = typeof what === 'string' ? q(what) : what;
      let x = 0, y = 0;
      for (let e: HTMLElement | null = el; e && e !== move; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
      const w = el?.offsetWidth ?? 0, h = el?.offsetHeight ?? 0;
      return { el, x, y, w, h, cx: x + w / 2, cy: y + h / 2, end: x + w, foot: y + h };
    };
    type Box = ReturnType<typeof box>;
    const part = (p: string) => box(`[data-p="${p}"]`), foot = (p: string) => box(`[data-part="pr:${p}"]`).foot;
    let t = track(0, 0), r = 0;
    /** What gives way under the ring, and how far; one that `stays` never comes back up. */
    let pads: { p: Box; deep: number; stays?: number }[] = [];
    let ramps: { from: number; to: number; top: number; foot: number; end: number }[] = [];
    let sizes: { k: number; s: number }[] = [];

    const build = () => {
      for (const l of [...head, ...says.flatMap(s => s.letters)]) { const { cx, cy } = box(l.el); l.x = cx; l.y = cy; }
      const b = ball.offsetWidth, wide = window.innerWidth >= 900;
      r = b / 2; pads = []; ramps = []; sizes = [];
      const screen = run.offsetHeight, bar = document.querySelector<HTMLElement>('.dt-top')?.offsetHeight ?? 0;
      const size = (s: number) => { sizes.push({ k: t.last(), s }); };
      const lane = (stop: string, p: Box) => (wide && FLIP.some(x => x === `pr:${stop}`) ? p.x - b * 0.95 : p.end + b * 0.95);
      const rail = (x: number, y: number, X: number, Y: number) => {
        const way = Math.sign(X - x), drop = r + 4;
        for (const p of rails[ramps.length]?.querySelectorAll('path') ?? []) p.setAttribute('d', `M${x - way * r * 1.15} ${y - r * 0.4}Q${x - way * r * 1.15} ${y + drop} ${x} ${y + drop}L${X} ${Y + drop}`);
        ramps.push({ from: x, to: X, top: y, foot: Y, end: t.last() + 20 });
      };
      /** From a stop, `up` and into its lane, where the scene ends, then down a rail to over the next part. Too near for a
          rail, the scene ends at once and it is thrown straight there: then the next one starts as it lands. */
      let thrown = 0;
      const go = (x: number, under: number, to: number, over: number, up: number) => {
        const y = under + b * 0.3 + r, X = to - Math.sign(to - x) * b * 0.8, Y = Math.max(y + b * 0.3, over - b * 1.05 - r);
        thrown = Math.abs(to - x) < b * 1.5 ? up : 0;
        if (!thrown) t.fly(x, y, up);
        t.hold(0.14); t.close();
        if (thrown) return;
        rail(x, y, X, Y); t.line(X, Y);
      };
      const come = (scene: RunPart, x: number, y: number) => { if (!thrown) t.open(scene); t.fly(x, y, thrown); if (thrown) t.open(scene); };
      const land = (p: Box, x: number, deep: number, m: Mark) => {
        if (!pads.some(d => d.p.el === p.el)) pads.push({ p, deep });
        t.line(x, p.y - r + deep); t.mark(m); t.line(x, p.y - r);
      };

      // it is the headline's O until it drops out of it, and shrinks to its own size on the way down
      const o = part('o'), ready = part('ready');
      t = track(o.cx, o.cy); t.open('pr:ready'); size(o.w / b);
      t.fly(ready.cx, ready.y - r); size(1); land(ready, ready.cx, b * 0.18, 'ready');

      const field = part('field'), first = field.x + b * 1.1, gap = (field.w - b * 1.8) / 3;
      go(lane('ready', ready), foot('ready'), first, field.y, b * 2.2);
      come('pr:find', first, field.y - r);
      (['r', 'e', 'f', 'u'] as const).forEach((m, i) => { if (i) t.fly(first + gap * i, field.y - r, b * 0.95); land(field, first + gap * i, b * 0.09, m); });

      const keys = (['k0', 'k1', 'k2', 'k3'] as const).map(k => ({ k, p: part(k) }));
      go(lane('find', field), foot('find'), keys[0].p.cx, keys[0].p.y, b * 1.2);
      come('pr:keys', keys[0].p.cx, keys[0].p.y - r);
      keys.forEach(({ k, p }, i) => { if (i) t.fly(p.cx, p.y - r, b * 0.9); land(p, p.cx, b * 0.17, k); });

      const stack = part('stack'), flat = stack.h - b * 1.3;
      go(lane('keys', keys[3].p), foot('keys'), stack.cx, stack.y, b * 1.2);
      come('pr:fold', stack.cx, stack.y - r);
      t.line(stack.cx, stack.y - r + flat); t.mark('fold'); t.hold(0.08);
      pads.push({ p: stack, deep: flat, stays: t.last() });

      const menu = part('menu'), hatch = part('hatch'), hour = part('hour'), morning = part('morning'), monday = part('monday'), tube = part('tube');
      go(lane('fold', stack), foot('fold'), hatch.cx, menu.y, b * 1.7);
      come('pr:snooze', hatch.cx, monday.y - r);
      t.markAt('hour', (_, y) => y + r > hour.y); t.markAt('morning', (_, y) => y + r > morning.y); t.mark('monday'); t.hold(0.12);
      const turn = (TILT * Math.PI) / 180, out = tube.x + tube.w * Math.cos(turn), floor = (x: number) => tube.cy + (x - tube.x) * Math.tan(turn) + (tube.h - b) / 2 - 5;
      t.fly(hatch.cx, floor(hatch.cx)); t.mark('fri');
      t.line(out, floor(out));
      const along = (f: number) => (x: number, y: number) => y > tube.y && x >= tube.x + (out - tube.x) * f;
      t.markAt('sat', along(0.42)); t.markAt('sun', along(0.64)); t.markAt('mon', along(0.86)); t.hold(0.08); t.close();

      // the timeline is a rail itself, and what happened hangs from it
      const line = part('line'), x0 = line.end - b * 0.3, x1 = line.x + b * 0.1;
      t.fly(x0, line.y - r - 4); t.open('pr:new');
      const from = t.last();
      rail(x0, line.y - r - 4, x1, line.foot - r - 4); t.line(x1, line.foot - r - 4);
      (['n0', 'n1', 'n2', 'n3', 'n4'] as const).forEach((m, i) => t.marks.push({ m, k: from + Math.round(20 * (0.12 + i * 0.185)) }));
      t.hold(0.16); t.close();

      const jira = part('jira'), hit = jira.x + b * 1.2;
      t.fly(hit, jira.y - r); t.open('pr:jira'); t.mark('jira');

      const ask = part('ask');
      go(lane('jira', jira), foot('jira'), ask.cx, ask.y, b * 2.6);
      come('pr:ask', ask.cx, ask.y - r);
      land(ask, ask.cx, b * 0.16, 'ask'); t.hold(0.22); t.mark('said');

      const link = part('link'), hole = part('in'), exit = part('out'), slot = part('slot');
      // how far each letter is from its hoop: the address falls in from the nearest letter on
      for (const [of, hoop] of [[address, hole], [title, exit]] as const) {
        const letters = Array.from(of.querySelectorAll('i'), i => box(i)), far = Math.max(...letters.map(l => Math.abs(l.cx - hoop.cx)), 1);
        for (const l of letters) { l.el?.style.setProperty('--dx', `${hoop.cx - l.cx}px`); l.el?.style.setProperty('--dy', `${hoop.cy - l.cy}px`); l.el?.style.setProperty('--far', String(Math.abs(l.cx - hoop.cx) / far)); }
      }
      go(lane('ask', ask), foot('ask'), hole.cx, link.y - b, b * 2);
      // into the link, and the address after it; then out over the list. Between the two there is no ring
      come('pr:link', hole.cx, hole.cy - r); t.mark('in'); t.early(); size(1);
      t.line(hole.cx, hole.cy); size(0); t.hold(0.36); t.close();
      t.line(exit.cx, exit.cy); t.open('pr:home'); t.mark('out'); size(0);
      t.line(exit.cx, exit.cy + r); size(1);
      t.fly(slot.cx, slot.cy); t.mark('home'); t.hold(0.26); t.close();

      const fit = (p: RunPart) => {
        const seen = ['art', 'words', 'under'].map(w => box(`[data-part="${p}"] .bv-run-${w}`)).filter(a => a.el);
        if (p === 'pr:ready') seen.push(box('.bv-run-head'));
        return { top: Math.min(...seen.map(a => a.y)), foot: Math.max(...seen.map(a => a.foot)) };
      };
      t.film(screen, { top: bar + 14, foot: screen - 32 }, r, fit);
      frame.style.height = `${t.cost[t.last()] + screen}px`;
    };

    const roll = { p: 0 };
    let seen = 0, x = 0, y = 0, now = 1;
    /** How near the ring is to each letter: it swells beside it. */
    const feel = (letters: ReturnType<typeof letter>[], much: number) => {
      for (const l of letters) {
        const near = Math.max(0, 1 - Math.hypot(l.x - x, l.y - y) / (r * 8.4)) ** 1.5 * much;
        if (Math.abs(near - l.near) > 0.01 || (near === 0 && l.near !== 0)) { l.near = near; l.el.style.setProperty('--near', near.toFixed(2)); }
      }
    };
    const put = () => {
      const { xs, ys, cost, cams, marks, scenes } = t, screen = run.offsetHeight, c = roll.p * cost[cost.length - 1], when = (m: Mark) => cost[marks.find(k => k.m === m)?.k ?? 0];
      let lo = 0, hi = cost.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cost[mid] <= c) lo = mid; else hi = mid; }
      const f = between(c, cost[lo], cost[hi]), n = marks.filter(m => c >= cost[m.k] - 0.01).length;
      x = xs[lo] + (xs[hi] - xs[lo]) * f; y = ys[lo] + (ys[hi] - ys[lo]) * f;
      const next = sizes.findIndex(z => cost[z.k] > c), a = sizes[next < 0 ? sizes.length - 1 : Math.max(0, next - 1)], z = next < 0 ? a : sizes[next];
      now = a.s + (z.s - a.s) * between(c, cost[a.k], cost[z.k]);
      gsap.set(move, { y: -(cams[lo] + (cams[hi] - cams[lo]) * f) });
      gsap.set(ball, { x: x - r, y: y - r, scale: now });
      // it turns as far as it has gone across, so on a rail it never slips
      gsap.set(spin, { rotation: ((x - xs[0]) / r) * 57.2958 });
      for (const { p, deep, stays } of pads) {
        const push = stays !== undefined && c >= cost[stays] ? deep : x > p.x && x < p.end && y < p.foot ? Math.max(0, Math.min(deep, y + r - p.y)) : 0;
        p.el?.style.setProperty('--push', `${push}px`); p.el?.style.setProperty('--k', String(push / deep));
      }
      ramps.forEach((k, i) => { rails[i]?.style.setProperty('--lit', String(y < k.top - 1 ? 0 : y > k.foot + 1 ? 1 : between(x, k.from, k.to))); if (rails[i]) rails[i].style.opacity = String(1 - between(c, cost[k.end], cost[k.end] + 0.2 * screen)); });
      run.style.setProperty('--night', String(between(c, when('monday'), when('fri')) * (1 - between(c, when('sun'), when('mon') + 120))));
      run.style.setProperty('--dawn', String(between(c, when('sun'), when('mon')) * (1 - between(c, when('n0'), when('n3')))));
      run.style.setProperty('--moon', String(between(c, when('monday'), when('mon'))));
      scenes.forEach(({ part: p, from, to }, i) => {
        const stop = stops[i], say = says[i], [a1, early, b1, late] = JOB[p], end = cost[to];
        const come = i ? between(c, cost[scenes[i - 1].to], cost[from]) : 1, gone = scenes[i + 1] ? between(c, end, cost[scenes[i + 1].from]) : 0;
        if (come !== stop.come || gone !== stop.gone) {
          stop.come = come; stop.gone = gone;
          stop.enter.progress(Math.min(1, come / 0.92));
          // out of 3D once it stands, so its words are sharp
          if (come === 1 && stop.art) stop.art.style.transform = 'none';
          const seenAt = String(between(come, 0.08, 0.5) * (1 - between(gone, 0.3, 0.85)));
          stop.el.style.opacity = seenAt;
          if (!i && top) top.style.opacity = seenAt;
        }
        if (come === 0 || gone === 1) return;
        say.el.style.setProperty('--go', between(c, when(a1) + early * screen, Math.min(when(b1) + late * screen, end - 0.03 * screen)).toFixed(3));
        say.el.style.setProperty('--here', (come * (1 - between(gone, 0, 0.7))).toFixed(3));
        feel(say.letters, Math.min(1, now));
      });
      if (c < when('r')) feel(head, between(c, 0, 90));
      address.style.setProperty('--fall', between(c, when('in') + r * 0.6, cost[scenes[8].to] - 0.04 * screen).toFixed(3));
      title.style.setProperty('--rise', between(c, when('out'), when('home') + 0.2 * screen).toFixed(3));
      if (n > seen && HITS.includes(MARKS[n - 1])) {
        gsap.set(burst, { x, y: y + r });
        burst.animate([{ transform: `${burst.style.transform} scale(0.3)`, opacity: 0.5 }, { transform: `${burst.style.transform} scale(2.3)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
        sparks.forEach((s, i) => {
          const turn = Math.PI * (1 + (i + 0.5) / sparks.length), far = r * (1.6 + ((i * 7) % 5) * 0.42), X = x + Math.cos(turn) * far, Y = y + r + Math.sin(turn) * far;
          s.animate([{ transform: `translate(${x}px, ${y + r}px) scale(1)`, opacity: 1 }, { transform: `translate(${X}px, ${Y}px) scale(0.9)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x + (X - x) * 1.25}px, ${Y + r * 0.9}px) scale(0)`, opacity: 0 }], { duration: 560 + i * 22, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' });
        });
        ring.animate([{ transform: 'scale(1.24, 0.74)' }, { transform: 'scale(0.9, 1.12)' }, { transform: 'scale(1.05, 0.96)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      }
      seen = n;
      setAt(n);
    };
    /** A tail of light: each dot runs after the one before it, so it is long at speed and gone at rest. */
    const chase = () => {
      let px = x, py = y;
      trail.forEach((d, i) => { d.x += (px - d.x) * 0.42; d.y += (py - d.y) * 0.42; px = d.x; py = d.y; gsap.set(d.el, { x: d.x - r, y: d.y - r, scale: now * (0.86 - i * 0.09) }); });
    };

    run.dataset.live = '';
    build();
    // the top, then where every scene rests: its job is done and its words are up. A finger on the screen goes freely
    const steps = window.matchMedia('(pointer: fine)').matches ? holdStops(t.scenes.length + 1, 0, { place: i => (i ? t.cost[t.scenes[i - 1].rest] / t.cost[t.last()] : 0), speed: () => SPEED * run.offsetHeight }) : null;
    const { scrollTrigger: trig } = gsap.fromTo(roll, { p: 0 }, {
      p: 1, ease: 'none', onUpdate: put,
      scrollTrigger: {
        trigger: frame, start: () => { build(); return 'top top'; }, end: () => `+=${t.cost[t.last()]}`, scrub: true, invalidateOnRefresh: true, onRefresh: put,
        onUpdate: () => steps?.moved(), onEnter: () => steps?.meet(1), onEnterBack: () => steps?.meet(t.scenes.length),
        onToggle: s => { if (s.isActive) gsap.ticker.add(chase); else gsap.delayedCall(1, () => { if (!s.isActive) gsap.ticker.remove(chase); }); },
      },
    });
    if (trig) steps?.hold(trig);
    put();
    for (const d of trail) { d.x = x; d.y = y; }
    chase();
    return () => { steps?.kill(); gsap.ticker.remove(chase); delete run.dataset.live; frame.style.height = ''; for (const { el } of stops) el.style.opacity = ''; if (top) top.style.opacity = ''; setAt(MARKS.length); };
  });

  return (
    <section className="dt-block dt-sec pp-wrap bv-run-sec" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="bv-run-frame"><div className="prd bv-run" data-tone={toneOf(at)}>
        <RunSky at={at} />
        <div className="bv-run-move">
        <p className="bv-run-head pp-display"><span className="pp-sr">{bare(block.head)}</span><span aria-hidden="true"><Letters text={before} /><i data-p="o"><Draft /></i><Letters text={after} /></span></p>
        <svg className="bv-run-rails" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => `rail${i}`).map(k => <g key={k}><path /><path pathLength={1} /></g>)}</svg>
        {block.items.map(s => (
          <div key={s.part} className="bv-run-stop" data-part={s.part} data-flip={FLIP.includes(s.part) || undefined}>
            <div className="bv-run-art" aria-hidden="true"><RunArt part={s.part} at={at} /></div>
            <div className="bv-run-words">
              <h3><span className="pp-sr">{s.title}</span><RunTitle part={s.part} text={s.title} /></h3>
              <p>{s.body}</p>
            </div>
            {s.part === 'pr:snooze' && <div className="bv-run-under" aria-hidden="true"><RunTube at={at} /></div>}
          </div>
        ))}
        {Array.from({ length: 7 }, (_, i) => `dot${i}`).map(k => <i key={k} className="bv-run-trail" aria-hidden="true" />)}
        <i className="bv-run-burst" aria-hidden="true" />
        {Array.from({ length: 7 }, (_, i) => `spark${i}`).map(k => <i key={k} className="bv-run-spark" aria-hidden="true" />)}
        <span className="bv-run-ball" aria-hidden="true"><RunRing at={at} /></span>
        </div>
      </div></div>
    </section>
  );
}
