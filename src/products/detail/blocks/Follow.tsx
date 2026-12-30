// One thing followed through several files. The hero shows it close up (FollowLens.tsx); the first push of the wheel pulls
// back from there to the whole window of the first file, and from then on each push dives into the number that changed until it is all there is, and comes out of it in the next file. The last
// push steps back, and the files stand behind one another. Every window is a photograph of the plugin; the number in
// between is live type, and takes on each file's own look on the way. One camera, worked out from the scroll position
// (render), so it plays the same both ways. Wide screens with a mouse only (LIVE_QUERY, the same as in follow.css):
// elsewhere, and with reduced motion, it is a plain list of the files with their words.
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { onReveal } from '../../arrive';
import { reducedMotion, gsap, ScrollTrigger, useGSAP } from '../../motion';
import { isJumping, scrollToY } from '../../scroll';
import type { BlockOf } from '../../types';
import { pointer } from '../../stage/film';
import { bare } from '../../stop';
import { FollowFiles } from './FollowFiles';
import { FollowLens } from './FollowLens';
import { filePeek } from './followPeek';
import { FollowPlan, type PlanState } from './FollowPlan';
import { Label, type BlockProps } from './shared';
import { ShowHand, ShowPause } from './show';
import { holdStops } from './stops';
import '../../styles/follow.css';

export const LIVE_QUERY = '(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)';
/** One push of the wheel, in seconds, and how far it scrolls, as a share of the screen's height. */
const GLIDE = 1.3, UNIT = 0.95;
/** The share of a move that goes into the number; it holds there, and the same share takes it out again. */
const DIVE = 0.25;
/** How far up a file's bar reaches in its picture: what shows of the ones standing behind. */
const BAR = 0.075;

type Look = BlockOf<'follow'>['files'][number]['look'];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** 0 to 1 while `n` goes from `a` to `b`. */
const part = (n: number, a: number, b: number) => clamp((n - a) / (b - a));

export function Follow({ block }: BlockProps<'follow'>) {
  const root = useRef<HTMLElement>(null);
  const pick = useRef<(file: number) => void>(() => {});
  const show = useRef<(file: number, talk?: boolean) => void>(() => {});
  const id = useId();
  const [at, setAt] = useState(0);
  const [away, setAway] = useState(false);
  const [off, setOff] = useState(false); // the hero's close-up is gone
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState(0); // in the plain list: the file on the screen
  const [stood, setStood] = useState<number[]>([]); // the files the camera has stood at
  const [over, setOver] = useState(false); // the visitor is pointing at the list of files
  const [knows, setKnows] = useState(false); // and has used it: no need to offer it any more
  const [stay, setStay] = useState(0); // the stop the camera rests at, 0 while it moves
  const [paused, setPaused] = useState(false);
  const [mine, setMine] = useState(0); // the visitor's own last Keep or Undo: it is theirs for a while
  const [plan, setPlan] = useState<PlanState>('changed');
  const [shot, setShot] = useState<number | null>(null); // which of a file's `acts` its window shows
  const { files, end } = block, n = files.length;

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(LIVE_QUERY, () => {
      const box = root.current, name = box?.closest('.dt')?.querySelector<HTMLElement>('.dt-hero .dt-fit'), text = box?.closest('.dt')?.querySelector<HTMLElement>('.dt-hero .dt-row');
      if (!box || !name || !text || box !== box.parentElement?.firstElementChild) return;
      const q = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)!, qa = <T extends HTMLElement>(s: string) => [...box.querySelectorAll<T>(s)];
      const stage = q('.fl-stage'), slot = q('.fl-slot'), num = q('.fl-num'), sans = q('.fl-roll b'), mono = q('.fl-roll i'), lens = q('.ln'), view = q('.ln-view'), close = q('.ln-cell > [data-shot]'), nav = q('.fl-nav'), glow = q('.fl-glow');
      const items = qa('.fl-file'), wins = qa('.fl-win'), caps = qa('.fl-cap'), words = qa('.fl-words'), says = caps.map(c => [...c.querySelectorAll<HTMLElement>('.fl-word')]);
      box.dataset.live = ''; setLive(true);

      // Where things rest, in the stage's own pixels: the close-up (its corner, where the date is in it, how much larger than the window it is), the place every file is shown.
      let W = 0, H = 0, R = { x: 0, y: 0, w: 1, h: 1 }, from = { left: 0, top: 0, x: 0, y: 0, z: 1 }, big = 1, back = { s: 1, step: 0, x: 0, y: 0 };
      const measure = () => {
        const s = stage.getBoundingClientRect(), r = slot.getBoundingClientRect();
        W = s.width; H = s.height;
        // the close-up hangs under the name, wherever the name's size puts that (layout only: the name may be docked)
        const title = name.closest<HTMLElement>('.dt-name')!, bar = box.closest('.dt')?.querySelector<HTMLElement>('.dt-top')?.offsetHeight ?? 0;
        const holder = title.parentElement?.classList.contains('pin-spacer') ? title.parentElement : title;
        lens.style.setProperty('--top', `${holder.getBoundingClientRect().top + window.scrollY - bar + name.offsetHeight}px`);
        R = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
        // the last picture is the one this window shows: where the date is in it, wherever the reel has got to
        const f = block.near.files[0], v = view.getBoundingClientRect(), w = lens.getBoundingClientRect(), cell = close.parentElement!.getBoundingClientRect(), c = close.getBoundingClientRect(), u = c.width / f.w;
        from = { left: w.left - s.left, top: w.top - s.top, x: c.left - s.left + f.x * u, y: v.top - s.top + c.top - cell.top + f.y * u, z: (u * 960) / R.w };
        big = Math.min(H * 0.62, W * 0.4);
        const size = Math.min(0.84, (H - 48) / (R.h * (1 + BAR * (n - 1))));
        back = { s: size, step: R.h * size * BAR, x: R.x + (R.w * (1 - size)) / 2, y: (H + R.h * size * BAR * (n - 1) - R.h * size) / 2 };
        num.style.fontSize = `${big}px`;
        for (const { style } of wins) { style.left = `${R.x}px`; style.top = `${R.y}px`; style.width = `${R.w}px`; style.height = `${R.h}px`; }
      };

      /** Where the number sits in file `i` at rest, and how far the camera goes in until it is as large as the screen's. */
      const spot = (i: number) => {
        const f = files[i];
        return { x: R.x + f.at.x * R.w, y: R.y + f.at.y * R.h, size: (f.at.size / 960) * R.w, far: Math.log(big / ((f.at.size / 960) * R.w)) };
      };
      const place = (el: HTMLElement, x: number, y: number, s: number, o: number) => {
        el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
        el.style.opacity = String(o);
        el.style.visibility = o > 0.002 ? 'visible' : 'hidden';
      };
      const look = (a: Look, b: Look, t: number) => {
        sans.style.fontVariationSettings = `'wdth' ${mix(a.wdth, b.wdth, t)}, 'wght' ${mix(a.wght, b.wght, t)}`;
        num.style.color = t < 0.01 ? a.colour : t > 0.99 ? b.colour : gsap.utils.interpolate(a.colour, b.colour, t);
        const m = mix(a.mono ? 1 : 0, b.mono ? 1 : 0, t);
        // from one face to the other the digits roll, as on a counter: one goes up out of its line as the next comes in
        sans.style.transform = `translateY(${m * (b.mono ? -105 : 105)}%)`;
        mono.style.transform = `translateY(${(1 - m) * (b.mono ? 105 : -105)}%)`;
        mono.style.visibility = m > 0 ? 'inherit' : 'hidden';
      };

      /** On the way from file `a` to the next one, `t` of the way: file `i` with the camera `u` of the way (0 at rest, 1 all the way) into its number, and the number over it. */
      const dive = (i: number, u: number, a: number, t: number) => {
        const s = spot(i), z = Math.exp(s.far * u), f = 1 - (1 - u) ** 2;
        const cx = mix(s.x, W / 2, f), cy = mix(s.y, H / 2, f);
        // the window grows about its number
        place(wins[i], cx - R.x - files[i].at.x * R.w * z, cy - R.y - files[i].at.y * R.h * z, z, 1 - part(z, 1.7, 5));
        const o = part(z, 1.35, 2.6);
        num.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%) scale(${(s.size * z) / big})`;
        num.style.opacity = String(o);
        num.style.visibility = o > 0 ? 'visible' : 'hidden';
        if (o <= 0) return;
        look(files[a].look, files[a + 1].look, smooth(part(t, 0.36, 0.64)));
        // each file writes the date its own way: the words beside the number roll on while it stays
        const near = part(z, 2.4, 6), out = smooth(part(t, 0.34, 0.54)), come = smooth(part(t, 0.46, 0.66));
        words.forEach((w, k) => {
          const on = k === a ? 1 - out : k === a + 1 ? come : 0;
          w.style.opacity = String(on * near); w.style.visibility = on * near > 0 ? 'visible' : 'hidden';
          w.style.transform = `translateY(${k === a ? out * -0.5 : (1 - come) * 0.5}em)`;
        });
      };

      let shown = -1, left = false, last = 0, gone = false, rests = 0, picked = false;
      const pile = (i: number) => {
        const deep = n - 1 - i, s = back.s * (1 - deep * 0.028);
        return { x: back.x + (R.w * (back.s - s)) / 2 - R.x, y: back.y - back.step * deep * 0.98 - R.y, s };
      };
      const peek = filePeek({ nav, wins, caps, says, rest: () => rests, pile, draw: () => render(last) });
      /** `p` counts stops: 0 the hero, 1 to n the files, n + 1 all of them. */
      const render = (p: number) => {
        const stop = Math.round(p);
        for (const w of wins) w.style.visibility = 'hidden';
        num.style.visibility = 'hidden';
        const near = 1 - part(p, 0.015, 0.12);
        lens.style.opacity = String(near); lens.style.visibility = near > 0 ? '' : 'hidden';
        text.style.opacity = String(1 - part(p, 0.04, 0.3));
        if (gone !== near < 1) { gone = !gone; setOff(gone); }
        const rest = Math.abs(p - stop) < 0.004 ? stop : 0;
        if (rest !== rests) { if (!picked) peek.drop(); rests = rest; setStay(rest); if (rest && rest <= n) setStood(s => (s.includes(rest) ? s : [...s, rest])); }
        if (p <= 1) {
          // pulling back: the whole window, at first exactly as large as the close-up and cut to its frame
          const t = smooth(p), z = from.z ** (1 - t), s = spot(0), x = mix(from.x, s.x, t) - files[0].at.x * R.w * z, y = mix(from.y, s.y, t) - files[0].at.y * R.h * z;
          place(wins[0], x - R.x, y - R.y, z, p > 0 ? 1 : 0);
          const shut = 1 - smooth(part(p, 0.12, 0.62));
          wins[0].style.clipPath = shut > 0 ? `inset(${(Math.max(0, from.top - y) / z) * shut}px 0 0 ${(Math.max(0, from.left - x) / z) * shut}px round ${16 / z}px)` : '';
        } else if (p < n) {
          const i = Math.floor(p) - 1, t = p - Math.floor(p);
          if (t <= 0.5) dive(i, smooth(part(t, 0, DIVE)), i, t); else dive(i + 1, smooth(part(1 - t, 0, DIVE)), i, t);
        } else {
          // the last file steps back, and the ones it hid stand up behind it
          const t = smooth(p - n);
          wins.forEach((w, i) => {
            const deep = n - 1 - i, to = pile(i);
            place(w, mix(0, to.x, t), mix(0, to.y, deep ? t * smooth(part(p - n, 0.1 + deep * 0.03, 1)) : t), mix(1, to.s, t), deep ? part(p - n, 0.05, 0.3) : 1);
          });
        }
        caps.forEach((c, i) => {
          // a headline's words come up one after another, and go the same way
          const d = p - (i + 1), far = Math.abs(d);
          c.style.visibility = far < 0.2 ? 'visible' : 'hidden';
          if (far < 0.24) says[i].forEach((w, k) => { const late = k * 0.012, o = 1 - part(far, 0.008 + late, 0.08 + late); w.style.opacity = String(o); w.style.transform = `translateY(${(1 - o) * (d < 0 ? 0.7 : -0.5)}em)`; });
        });
        nav.style.visibility = p > 0.6 ? 'visible' : 'hidden';
        peek.list(p);
        peek.over();
        glow.style.opacity = String(p <= 1 || p >= n ? 1 : 1 - part(Math.min(p % 1, 1 - (p % 1)), 0, DIVE) * 0.7);
        if (left !== p > 1.004) { left = !left; setAway(left); }
        if (stop !== shown) {
          shown = stop;
          setAt(stop);
          box.toggleAttribute('data-end', stop > n);
          items.forEach((it, i) => { it.inert = i !== 0 || stop > 1; });
        }
      };

      measure();
      /** Crossed in a jump (a link, Home, the scrollbar), the files in between are not played: large numbers would flash by. The stage goes dark, and shows where it lands. */
      const follow = (p: number) => {
        const far = !picked && (isJumping() || Math.abs(p - last) > 0.3);
        last = p;
        stage.style.opacity = far ? '0' : '';
        if (!far) render(p);
      };
      const land = () => { picked = false; last = trig.progress * (n + 1); render(last); stage.style.opacity = ''; };
      const stops = holdStops(n + 2, GLIDE);
      const trig = ScrollTrigger.create({
        trigger: box, start: () => `top ${box.closest('.dt')?.querySelector<HTMLElement>('.dt-top')?.offsetHeight ?? 0}px`, end: () => `+=${box.offsetHeight - stage.offsetHeight}`,
        onUpdate: self => { follow(self.progress * (n + 1)); stops.moved(); },
        onRefresh: self => { measure(); last = self.progress * (n + 1); render(last); },
      });
      stops.hold(trig);
      render(trig.progress * (n + 1));
      ScrollTrigger.addEventListener('scrollEnd', land);
      const go = (stop: number) => scrollToY(trig.start + ((trig.end - trig.start) * stop) / (n + 1), true, land);
      show.current = (i, talk) => peek.show(i, talk);
      // a picked file is brought up first, and then the page goes to it underneath
      pick.current = i => {
        if (!rests) go(i + 1);
        else if (rests !== i + 1) peek.show(i, true, () => { const piled = rests > n; picked = true; last = i + 1; peek.settle(i, piled); render(last); go(i + 1); });
      };

      // the close-up comes up with the words beside it
      const up = gsap.from(q('.ln-win'), { yPercent: 14, opacity: 0, duration: 0.9, ease: 'expo.out', paused: true, clearProps: 'transform,opacity' });
      const cancel = onReveal(() => { if (window.scrollY > 4) up.progress(1); else up.delay(0.2).restart(true); });
      return () => {
        cancel(); up.progress(1).kill(); stops.kill(); peek.kill(); trig.kill(); ScrollTrigger.removeEventListener('scrollEnd', land);
        delete box.dataset.live; box.removeAttribute('data-end'); setLive(false);
        for (const el of [stage, lens, text, ...wins, ...caps, ...says.flat(), ...words, num, sans, mono, nav, glow]) el.removeAttribute('style');
        items.forEach(it => { it.inert = false; });
        setAt(0); setAway(false); setOff(false); setStay(0); setStood([]); setOver(false);
      };
    });
    return () => mm.revert();
  }, { scope: root });

  // While the camera rests at a file, the drawn pointer uses it: what the headline says, done in the real window. The
  // window's inside comes nearer for the press, and back for what the press did. (An effect, not useGSAP: leaving, the
  // inside goes back in a moment instead of at once.)
  useEffect(() => {
    const stage = root.current?.querySelector<HTMLElement>('.fl-stage'), arrow = stage?.querySelector<HTMLElement>(':scope > [data-hand]'), win = stage?.querySelectorAll<HTMLElement>('.fl-win')[stay - 1];
    if (paused && stay > files.length) show.current(-1, false);
    if (!stay || paused || mine || over || !stage || !arrow) return;
    const acts = files[stay - 1]?.acts ?? [], keys: [number, number][] = [[0.744, 0.496], [0.813, 0.496]], inside = [...win?.children ?? []], rows = [...stage.querySelectorAll<HTMLElement>('.fl-row')];
    let [ox, oy, near] = [0.5, 0.5, 1];
    // the places it goes to, by name: a and b of an act, the plan's two keys (k0 is Keep), or a row of the list (r)
    const point = (name: string) => {
      const i = Number(name.slice(1));
      if (name[0] === 'r' || !win) { const nav = rows[i].parentElement!; return { x: nav.offsetLeft + rows[i].offsetWidth * 0.84, y: nav.offsetTop + rows[i].offsetTop + rows[i].offsetHeight * 0.5 }; }
      const [x, y] = name[0] === 'k' ? keys[i] : name[0] === 'b' ? acts[i].to ?? acts[i].press : acts[i].press;
      return { x: win.offsetLeft + (ox + (x - ox) * near) * win.offsetWidth, y: win.offsetTop + (oy + (y - oy) * near) * win.offsetHeight };
    };
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5, delay: 0.3 }), lens = { s: 1 };
    const hand = pointer(tl, { hand: arrow, win: stage, cam: stage, amp: 1, at: point });
    const closer = (to: [number, number], s: number, t: number) => {
      if (s > 1) tl.call(() => { [ox, oy] = to; near = s; gsap.set(inside, { transformOrigin: `${to[0] * 100}% ${to[1] * 100}%` }); }, undefined, t);
      tl.to(inside, { scale: s, duration: 0.7, ease: 'power2.inOut' }, t + 0.01);
      if (s === 1) tl.call(() => { near = 1; }, undefined, t + 0.7);
    };
    /** The list is for the visitor to use: the pointer waits on a file of it, for `d` seconds. */
    const offer = (i: number, t: number, d: number) => {
      tl.call(() => { arrow.setAttribute('data-turn', ''); rows[i].setAttribute('data-ask', ''); }, undefined, t);
      for (let k = 0; k < Math.floor(d); k++) hand.press(`r${i}`, t + 0.5 + k, () => {}, 0.3);
      tl.call(() => { arrow.removeAttribute('data-turn'); rows[i].removeAttribute('data-ask'); }, undefined, t + d);
      hand.leave(t + d);
      tl.to(lens, { s: 1, duration: 0.6 }, t + d);
    };
    if (stay > files.length) {
      // down the list: each file comes to the front of the pile as the pointer gets to its name
      const each = 0.8, last = 1.6 + rows.length * each;
      hand.enter('r0', 0.9);
      rows.forEach((_, i) => { hand.move(`r${i}`, 1.1 + i * each, 0.4); tl.call(() => show.current(i, false), undefined, 1.4 + i * each); });
      tl.call(() => show.current(-1, false), undefined, last + 0.3);
      if (knows) { hand.leave(last + 0.4); tl.to(lens, { s: 1, duration: 3 }, last + 0.4); }
      else { hand.move('r1', last + 0.2, 0.6); offer(1, last + 0.8, 3.4); }
    } else if (stay === 1) {
      closer(keys[0], 1.45, 0.1); hand.enter('k0', 0.15); hand.press('k0', 1.1, () => setPlan('kept'), 0.8); hand.leave(1.9); closer(keys[0], 1, 2.3);
      tl.call(() => setPlan('changed'), undefined, 4);
      closer(keys[1], 1.45, 5.3); hand.enter('k1', 5.4); hand.press('k1', 6.3, () => setPlan('undone'), 0.8); hand.leave(7.1); closer(keys[1], 1, 7.5);
      tl.call(() => setPlan('changed'), undefined, 9.1).to(lens, { s: 1, duration: 1 }, 9.4);
      if (!knows) { hand.enter('r1', 9.5); offer(1, 9.8, 3.4); }
    } else {
      let t = 0;
      acts.forEach((a, i) => {
        // a drag stays as it is: its two ends would not both fit closer
        const s = a.to ? 1 : a.near ?? 1.35;
        if (s > 1) closer(a.press, s, t);
        hand.enter(`a${i}`, t + 0.05);
        t += 1;
        hand.press(`a${i}`, t, () => { if (!a.to) setShot(i); }, 0.8);
        if (s > 1) { hand.leave(t + 0.45); closer(a.press, 1, t + 0.4); }
        else {
          // held down to its end
          tl.to(arrow, { scale: 0.86, duration: 0.1 }, t + 0.18);
          hand.move(`b${i}`, t + 0.2, 0.7);
          tl.call(() => setShot(i), undefined, t + 0.74).to(arrow, { scale: 1, duration: 0.15 }, t + 1);
          hand.leave(t + 1.6); t += 0.7;
        }
        t += 2.7;
        if (acts[i + 1]?.to) tl.call(() => setShot(null), undefined, t - 0.4);
      });
      tl.call(() => setShot(null), undefined, t).to(lens, { s: 1, duration: 1 }, t);
      if (!knows) { const next = stay % files.length; hand.enter(`r${next}`, t + 0.1); offer(next, t + 0.4, 3.4); }
    }
    return () => { tl.kill(); gsap.killTweensOf(inside); gsap.set(arrow, { autoAlpha: 0, scale: 1 }); arrow.removeAttribute('data-turn'); for (const row of rows) row.removeAttribute('data-ask'); gsap.to(inside, { scale: 1, duration: 0.16, overwrite: true }); setShot(null); if (stay === 1) setPlan('changed'); };
  }, [stay, paused, mine, over, knows, files]);
  // where the files are a plain list (a phone), each window does what its headline says as it comes onto the screen, once
  useEffect(() => {
    if (live || reducedMotion()) return;
    const wins = [...root.current?.querySelectorAll<HTMLElement>('.fl-win') ?? []], shown = wins.map(() => 0);
    let on = 0, timers: number[] = [];
    const io = new IntersectionObserver(es => {
      for (const e of es) shown[wins.indexOf(e.target as HTMLElement)] = e.intersectionRatio;
      const most = Math.max(...shown), next = most > 0.75 ? shown.indexOf(most) + 1 : on;
      if (next === on) return;
      on = next; setSeen(next); setShot(null);
      for (const t of timers) clearTimeout(t);
      timers = (files[next - 1].acts ?? []).filter(a => a.crop !== false).map((_, k) => window.setTimeout(() => setShot(k), 1300 + k * 1900));
    }, { threshold: [0, 0.25, 0.5, 0.76, 1] });
    for (const w of wins) io.observe(w);
    return () => { io.disconnect(); for (const t of timers) clearTimeout(t); setSeen(0); setShot(null); };
  }, [live, files]);

  useEffect(() => {
    if (!mine) return;
    const t = window.setTimeout(() => { setMine(0); setPlan('changed'); }, 8000);
    return () => clearTimeout(t);
  }, [mine]);

  return (
    <section className="dt-block fl" ref={root} aria-labelledby={id} style={{ '--stops': n + 1, '--unit': UNIT } as CSSProperties}>
      <div className="fl-stage">
        <div className="fl-title pp-wrap"><Label id={id}>{block.label}</Label></div>
        <span className="fl-glow" aria-hidden="true" />
        <span className="fl-slot" aria-hidden="true" />
        <FollowLens near={block.near} ask={block.ask} off={off} />
        <ol className="fl-files pp-wrap">
          {files.map((f, i) => (
            <li className="fl-file" key={f.file} style={{ '--x': f.at.x, '--y': f.at.y } as CSSProperties}>
              {/* the row of files (fl-nav) is the keyboard's way to the same places */}
              {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
              <figure className="fl-win" onClick={at > n ? () => pick.current(i) : undefined}>
                {i === 0 ? <FollowPlan src={f.src} alt={f.alt} is={away ? 'changed' : plan} onPick={(to) => { setMine(m => m + 1); setPlan(to); }} /> : <img src={f.src} alt={f.alt} width={1920} height={1200} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />}
                {(live ? Math.abs(at - i - 1) < 2 : seen === i + 1) && f.acts?.map((a, k) => <img key={a.src} className="fl-act" data-on={((live ? at : seen) === i + 1 && shot === k) || undefined} style={a.crop ? { '--x': a.crop[0], '--y': a.crop[1] } as CSSProperties : undefined} src={a.src} alt="" width={1920} height={1200} decoding="async" />)}
              </figure>
              <div className="fl-cap"><Head text={f.head} /></div>
            </li>
          ))}
        </ol>
        <div className="fl-cap fl-end">
          <Head text={end} />
        </div>
        <span className="fl-num" aria-hidden="true"><span className="fl-roll"><b>{block.mark}</b><i>{block.mark}</i></span>
          {files.map(f => (
            <span key={f.file} className="fl-words" data-mono={f.look.mono || undefined} style={{ fontVariationSettings: f.look.mono ? undefined : `'wdth' ${f.look.wdth}, 'wght' ${f.look.wght}`, color: f.look.colour }}>
              <span>{f.around[0]}</span><span>{f.around[1]}</span>
            </span>
          ))}
        </span>
        <FollowFiles label={block.label} files={files} at={at} seen={stood} onShow={i => { setOver(i >= 0); if (i >= 0) setKnows(true); show.current(i); }} onPick={i => pick.current(i)} />
        <ShowPause show={{ live: live && at > 0, paused, toggle: () => setPaused(p => !p) }} />
        <ShowHand turn="Your turn: pick a file" />
      </div>
    </section>
  );
}

/** A headline whose words move one by one. */
const Head = ({ text }: { text: string }) => <h3 className="fl-head pp-lede">{bare(text).split(' ').map((w, i, all) => <span key={all.slice(0, i + 1).join(' ')}><span className="fl-word">{w}</span>{i < all.length - 1 ? ' ' : ''}</span>)}</h3>;
