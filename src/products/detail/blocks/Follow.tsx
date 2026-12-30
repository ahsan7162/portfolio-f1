// One thing followed through several files. The hero's window comes to the middle of the screen; from there each push of
// the wheel dives into the number that changed until it is all there is, and comes out of it in the next file. The last
// push steps back, and the files stand behind one another. Every window is a photograph of the plugin; the number in
// between is live type, and takes on each file's own look on the way. One camera, worked out from the scroll position
// (render), so it plays the same both ways. Wide screens with a mouse only (LIVE_QUERY, the same as in follow.css):
// elsewhere, and with reduced motion, it is a plain list of the files with their words.
import { useId, useRef, useState, type CSSProperties } from 'react';
import { onReveal } from '../../arrive';
import { gsap, ScrollTrigger, useGSAP } from '../../motion';
import { isJumping, scrollToY } from '../../scroll';
import type { BlockOf } from '../../types';
import { FileTile } from './fileTiles';
import { FollowPlan } from './FollowPlan';
import { Coded, Label, type BlockProps } from './shared';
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
  const jump = useRef<(stop: number) => void>(() => {});
  const id = useId();
  const [at, setAt] = useState(0);
  const [away, setAway] = useState(false);
  const { files, end } = block, n = files.length;

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(LIVE_QUERY, () => {
      const box = root.current, hero = box?.closest('.dt')?.querySelector<HTMLElement>('.dt-peek');
      if (!box || !hero || box !== box.parentElement?.firstElementChild) return;
      const q = <T extends HTMLElement>(s: string) => box.querySelector<T>(s)!, qa = <T extends HTMLElement>(s: string) => [...box.querySelectorAll<T>(s)];
      const stage = q('.fl-stage'), slot = q('.fl-slot'), num = q('.fl-num'), sans = q('.fl-roll b'), mono = q('.fl-roll i'), ask = q('.fl-ask'), nav = q('.fl-nav'), glow = q('.fl-glow');
      const items = qa('.fl-file'), wins = qa('.fl-win'), caps = qa('.fl-cap'), words = qa('.fl-words');
      box.dataset.live = '';

      // Where things rest, in the stage's own pixels: the hero's window, the place every file is shown, the screen's middle.
      let W = 0, H = 0, R = { x: 0, y: 0, w: 1, h: 1 }, from = { x: 0, y: 0, s: 1 }, big = 1, back = { s: 1, step: 0, x: 0, y: 0 };
      const measure = () => {
        const s = stage.getBoundingClientRect(), r = slot.getBoundingClientRect(), h = hero.getBoundingClientRect();
        const top = box.getBoundingClientRect().top; // the hero scrolls away with the page, the section's top with it
        W = s.width; H = s.height;
        R = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
        from = { x: h.left - s.left, y: h.top - top, s: h.width / R.w };
        big = Math.min(H * 0.62, W * 0.4);
        const size = Math.min(0.84, (H - 48) / (R.h * (1 + BAR * (n - 1))));
        back = { s: size, step: R.h * size * BAR, x: R.x + (R.w * (1 - size)) / 2, y: (H + R.h * size * BAR * (n - 1) - R.h * size) / 2 };
        num.style.fontSize = `${big}px`;
        ask.style.left = `${from.x + R.w * from.s - ask.offsetWidth - 28}px`; ask.style.top = `${from.y - ask.offsetHeight - 14}px`;
        for (const w of wins) { w.style.left = `${R.x}px`; w.style.top = `${R.y}px`; w.style.width = `${R.w}px`; w.style.height = `${R.h}px`; }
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

      let shown = -1, left = false, last = 0;
      /** `p` counts stops: 0 the hero, 1 to n the files, n + 1 all of them. */
      const render = (p: number) => {
        const stop = Math.round(p);
        for (const w of wins) w.style.visibility = 'hidden';
        num.style.visibility = 'hidden';
        if (p <= 1) {
          const t = smooth(p);
          place(wins[0], (from.x - R.x) * (1 - t), (from.y - R.y) * (1 - t), mix(from.s, 1, t), 1);
        } else if (p < n) {
          const i = Math.floor(p) - 1, t = p - Math.floor(p);
          if (t <= 0.5) dive(i, smooth(part(t, 0, DIVE)), i, t); else dive(i + 1, smooth(part(1 - t, 0, DIVE)), i, t);
        } else {
          // the last file steps back, and the ones it hid stand up behind it
          const t = smooth(p - n);
          wins.forEach((w, i) => {
            const deep = n - 1 - i, small = back.s * (1 - deep * 0.028);
            const s = mix(1, small, t), y = back.y - back.step * deep * 0.98, x = back.x + (R.w * (back.s - small)) / 2;
            place(w, mix(0, x - R.x, t), mix(0, y - R.y, i === n - 1 ? t : t * smooth(part(p - n, 0.1 + deep * 0.03, 1))), s, i === n - 1 ? 1 : part(p - n, 0.05, 0.3));
          });
        }
        caps.forEach((c, i) => {
          const d = p - (i + 1), o = 1 - part(Math.abs(d), 0.01, 0.075);
          c.style.opacity = String(o); c.style.visibility = o ? 'visible' : 'hidden';
          c.style.transform = `translateY(${d * -90}px)`;
        });
        ask.style.opacity = String(1 - part(p, 0.12, 0.45)); ask.style.visibility = p < 0.45 ? 'visible' : 'hidden';
        nav.style.opacity = String(part(p, 0.7, 0.95)); nav.style.visibility = p > 0.7 ? 'visible' : 'hidden';
        glow.style.opacity = String(p <= 1 || p >= n ? 1 : 1 - part(Math.min(p % 1, 1 - (p % 1)), 0, DIVE) * 0.7);
        box.toggleAttribute('data-small', p < 0.2);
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
        const far = isJumping() || Math.abs(p - last) > 0.3;
        last = p;
        stage.style.opacity = far ? '0' : '';
        if (!far) render(p);
      };
      const land = () => { last = trig.progress * (n + 1); render(last); stage.style.opacity = ''; };
      const stops = holdStops(n + 2, GLIDE);
      const trig = ScrollTrigger.create({
        trigger: box, start: () => `top ${box.closest('.dt')?.querySelector<HTMLElement>('.dt-top')?.offsetHeight ?? 0}px`, end: () => `+=${box.offsetHeight - stage.offsetHeight}`,
        onUpdate: self => { follow(self.progress * (n + 1)); stops.moved(); },
        onRefresh: self => { measure(); last = self.progress * (n + 1); render(last); },
      });
      stops.hold(trig);
      render(trig.progress * (n + 1));
      ScrollTrigger.addEventListener('scrollEnd', land);
      jump.current = stop => scrollToY(trig.start + ((trig.end - trig.start) * stop) / (n + 1), true, land);

      // the hero's window comes up with the words beside it
      const up = gsap.from([q('.fl-files'), ask], { y: 36, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.12, paused: true, clearProps: 'transform' });
      const cancel = onReveal(() => { if (window.scrollY > 4) up.progress(1); else up.delay(0.25).restart(true); });
      return () => {
        cancel(); up.progress(1).kill(); stops.kill(); trig.kill(); ScrollTrigger.removeEventListener('scrollEnd', land);
        delete box.dataset.live; box.removeAttribute('data-end'); box.removeAttribute('data-small');
        for (const el of [stage, ...wins, ...caps, ...words, num, sans, mono, ask, nav, glow]) el.removeAttribute('style');
        items.forEach(it => { it.inert = false; });
        setAt(0); setAway(false);
      };
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <section className="dt-block fl" ref={root} aria-labelledby={id} style={{ '--stops': n + 1, '--unit': UNIT } as CSSProperties}>
      <div className="fl-stage">
        <div className="fl-title pp-wrap"><Label id={id}>{block.label}</Label></div>
        <span className="fl-glow" aria-hidden="true" />
        <span className="fl-slot" aria-hidden="true" />
        <p className="fl-ask"><b>You</b>{block.ask}</p>
        <ol className="fl-files pp-wrap">
          {files.map((f, i) => (
            <li className="fl-file" key={f.file} style={{ '--x': f.at.x, '--y': f.at.y } as CSSProperties}>
              {/* the row of files (fl-nav) is the keyboard's way to the same places */}
              {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
              <figure className="fl-win" onClick={at > n ? () => jump.current(i + 1) : undefined}>
                {i === 0 ? <FollowPlan src={f.src} alt={f.alt} away={away} /> : <img src={f.src} alt={f.alt} width={1920} height={1200} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" />}
              </figure>
              <div className="fl-cap">
                <p className="fl-name pp-meta"><FileTile kind={f.kind} />{f.file}</p>
                <h3 className="fl-head pp-lede"><Coded text={f.head} /></h3>
                <p className="fl-body"><Coded text={f.body} /></p>
              </div>
            </li>
          ))}
        </ol>
        <div className="fl-cap fl-end">
          <h3 className="fl-head pp-lede">{end.head}</h3>
          <p className="fl-body">{end.body}</p>
        </div>
        <span className="fl-num" aria-hidden="true"><span className="fl-roll"><b>{block.mark}</b><i>{block.mark}</i></span>
          {files.map(f => (
            <span key={f.file} className="fl-words" data-mono={f.look.mono || undefined} style={{ fontVariationSettings: f.look.mono ? undefined : `'wdth' ${f.look.wdth}, 'wght' ${f.look.wght}`, color: f.look.colour }}>
              <span>{f.around[0]}</span><span>{f.around[1]}</span>
            </span>
          ))}
        </span>
        {/* the files as one row: where you are, and a way to any of them */}
        <nav className="fl-nav" aria-label={block.label}>
          {files.map((f, i) => (
            <button key={f.file} type="button" aria-current={at === i + 1 || undefined} aria-label={f.file} data-tip={f.file} onClick={() => jump.current(i + 1)}><FileTile kind={f.kind} /></button>
          ))}
        </nav>
      </div>
    </section>
  );
}
