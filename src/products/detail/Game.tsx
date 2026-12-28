// PR Dashboard's hero and the end of its page (`game`), as a board game. Hero: pull requests are pieces that go round a board from opened to merged, a square
// at a time. A piece's ring takes the colour of the square it lands on, and the line beside the board says whose move it is.
// End: a piece hops along YOUR MOVE. and lands by the install command; then the letters are squares too, and a pressed one
// calls it back.
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref, type RefObject } from 'react';
import { onReveal } from '../arrive';
import { gsap, ScrollTrigger, useGSAP } from '../motion';
import { G, Orb, type GlyphName } from '../stage/PrView';
import type { PrStep, Tone } from '../stage/pr';
import { useFit } from './fit';
import { NameLines } from './letters';
import '../styles/pr-game.css';

type Mark = Tone | 'agent';
interface Square { x: number; y: number; t: string[]; mark: Mark; icon: GlyphName; says: string; whole?: boolean }
const PATH: Square[] = [
  { x: 0, y: 0, t: ['Open'], mark: 'neutral', icon: 'pr', says: 'Just opened' },
  { x: 1, y: 0, t: ['CI', 'failing'], mark: 'bad', icon: 'x', says: 'CI failing' },
  { x: 2, y: 0, t: ['Fix with', 'agent'], mark: 'agent', icon: 'zap', says: 'Agent’s move' },
  { x: 3, y: 0, t: ['CI', 'running'], mark: 'warn', icon: 'clock', says: 'CI’s move' },
  { x: 3, y: 1, t: ['Awaiting', 'review'], mark: 'warn', icon: 'eye', says: 'Mina’s move' },
  { x: 3, y: 2, t: ['Open', 'threads'], mark: 'bad', icon: 'msg', says: '2 open threads' },
  { x: 2, y: 2, t: ['Fix with', 'agent'], mark: 'agent', icon: 'zap', says: 'Agent’s move' },
  { x: 1, y: 2, t: ['Approved'], mark: 'good', icon: 'check', says: 'Approved', whole: true },
  { x: 0, y: 2, t: ['Merge'], mark: 'good', icon: 'merge', says: 'Your move', whole: true },
  { x: 0, y: 1, t: ['Merged'], mark: 'merged', icon: 'merge', says: 'Merged', whole: true },
];
const FILL: Record<Mark, string> = { bad: '#ff6b5b', warn: '#f1c96b', good: '#5fe08a', merged: '#ac81fa', agent: '#ece9df', neutral: '#8d8c87' };
const ICONS = [...new Set(PATH.map(p => p.icon))];
const PIECES = [{ id: 'a', at: 1, title: 'Retry failed webhooks' }, { id: 'b', at: 4, title: 'Saved cards first' }, { id: 'c', at: 8, title: 'Refund keys' }];
/** What a piece that has been merged comes back as: the next one of these that isn't on the board. */
const NEXT = [...PIECES.map(p => p.title), 'Offline cart sync', 'Fix the slow tab', 'Order summary', 'Prefetch the next page'];
/** Which piece goes next, over and over. */
const TURNS = [0, 2, 0, 1, 0, 1, 2, 1];

/** One square's side, and the board seen from a corner. */
const S = 150, K = Math.cos(Math.PI / 6);
const iso = (x: number, y: number): [number, number] => [(x - y) * K * S, (x + y) * 0.5 * S];
const down = ([x, y]: [number, number], h: number): [number, number] => [x, y + h];
const line = (...p: [number, number][]) => p.map(v => v.map(n => n.toFixed(1)).join(',')).join(' ');
const shade = (c: string, k: number) => `color-mix(in oklab, ${c} ${k}%, #000)`;
/** Lays what is in it flat on the board. */
const flat = (x: number, y: number) => `matrix(${K} .5 ${-K} .5 ${x} ${y})`;
/** Where a piece stands on a square: in its back corner, clear of its name and of the name behind it. */
const spot = (i: number) => iso(PATH[i].x + 0.32, PATH[i].y + 0.24);

function Tile({ x, y, w = 0.94, fill, t, i }: { x: number; y: number; w?: number; fill: string; t: string[]; i?: number }) {
  const h = 0.34 * S, a = iso(x, y), b = iso(x + w, y), c = iso(x + w, y + 0.94), e = iso(x, y + 0.94), m = iso(x + w / 2, y + (w > 1 ? 0.47 : 0.68)), size = S * (t.some(s => s.length > 6) ? 0.182 : 0.215);
  return (
    <g className="gm-sq" data-i={i}><g className="gm-fall"><g className="gm-dip">
      <polygon points={line(e, c, down(c, h), down(e, h))} fill={shade(fill, 62)} /><polygon points={line(c, b, down(b, h), down(c, h))} fill={shade(fill, 42)} /><polygon points={line(a, b, c, e)} fill={fill} />
      <g transform={flat(...m)} fontSize={size} fill={w > 1 ? '#6d6c66' : '#0b0b0b'}>{t.map((s, n) => <text key={s} textAnchor="middle" y={(n - (t.length - 1) / 2) * size * 0.92 + size * 0.35}>{s.toUpperCase()}</text>)}</g>
    </g></g></g>
  );
}

function Piece({ id, at }: { id: string; at: number }) {
  const r = 0.215 * S, k = r * 1.225, h = 0.2 * S, [x, y] = spot(at);
  return (
    <g className="gm-piece" data-piece={id} data-tone={PATH[at].mark} data-whole={PATH[at].whole} transform={`translate(${x} ${y})`}>
      <ellipse className="gm-wave" rx={k} ry={k * 0.577} /><ellipse className="gm-shade" rx={k} ry={k * 0.577} />
      <g className="gm-up"><g className="gm-body">
        <path d={`M${-k} ${-h} V0 A${k} ${k * 0.577} 0 0 0 ${k} 0 V${-h} Z`} fill="#2a2a27" /><path className="gm-rim" d={`M${-k} ${-h * 0.42} A${k} ${k * 0.577} 0 0 0 ${k} ${-h * 0.42}`} /><ellipse cy={-h} rx={k} ry={k * 0.577} fill="#0c0c0b" />
        <g transform={`${flat(0, -h)} scale(${r / 24}) translate(-24 -24)`}>
          <g className="gm-ring">{[0, 1, 2, 3].map(n => <circle key={n} cx="24" cy="24" r="19" pathLength="100" transform={`rotate(${n * 90} 24 24)`} />)}</g>
          {ICONS.map(g => <g key={g} className="gm-icon" data-icon={g} style={{ display: g === PATH[at].icon ? undefined : 'none' }} transform="translate(13.5 13.5)"><svg width="21" height="21" viewBox="0 0 24 24"><G n={g} /></svg></g>)}
        </g>
      </g></g>
    </g>
  );
}

interface Said { title: string; at: number; n: number }
function Note({ ref }: { ref: Ref<(title: string, at: number) => void> }) {
  const [s, set] = useState<Said>({ title: PIECES[0].title, at: PIECES[0].at, n: 0 });
  useImperativeHandle(ref, () => (title, at) => set(o => ({ title, at, n: o.n + 1 })), []);
  return <p className="gm-note" data-tone={PATH[s.at].mark} key={s.n}><small>{s.title}</small><b>{PATH[s.at].says}</b></p>;
}

export function GameHero() {
  const root = useRef<HTMLDivElement>(null), say = useRef<(title: string, at: number) => void>(null);

  useGSAP(() => {
    // the box itself has no size: its parts sit in the hero's grid
    const el = root.current?.querySelector('svg');
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', ctx => {
      const squares = PATH.map((_, i) => el.querySelector<SVGGElement>(`.gm-sq[data-i="${i}"] .gm-dip`)!), dips = [...el.querySelectorAll<SVGGElement>('.gm-dip')];
      const men = PIECES.map(p => ({ ...p, el: el.querySelector<SVGGElement>(`[data-piece=${p.id}]`)! }));
      let next = 0, dealt = PIECES.length, goal = -1, call: gsap.core.Tween | null = null, seen = false, begun = false;
      const part = (m: (typeof men)[number], s: string) => m.el.querySelector<SVGGElement>(s)!;

      /** The square it is on now, on its ring, its icon and beside the board. */
      function wear(m: (typeof men)[number]) {
        const sq = PATH[m.at];
        if (!m.at) do m.title = NEXT[dealt++ % NEXT.length]; while (men.some(o => o !== m && o.title === m.title));
        m.el.dataset.tone = sq.mark;
        m.el.toggleAttribute('data-whole', !!sq.whole);
        m.el.querySelectorAll<SVGGElement>('.gm-icon').forEach(g => { g.style.display = g.dataset.icon === sq.icon ? '' : 'none'; });
        say.current?.(m.title, m.at);
      }
      const hop = ctx.add('hop', (m: (typeof men)[number], quick: boolean) => {
        const a = spot(m.at), to = (m.at + 1) % PATH.length, b = spot(to), o = { t: 0 }, time = quick ? 0.3 : 0.6;
        const up = part(m, '.gm-up'), dark = part(m, '.gm-shade'), wave = part(m, '.gm-wave');
        m.at = to;
        gsap.timeline()
          .to(o, { t: 1, duration: time, ease: 'power1.inOut', onUpdate: () => {
            const high = Math.sin(o.t * Math.PI);
            m.el.setAttribute('transform', `translate(${a[0] + (b[0] - a[0]) * o.t} ${a[1] + (b[1] - a[1]) * o.t})`);
            up.setAttribute('transform', `translate(0 ${-high * S * 0.6})`);
            dark.setAttribute('transform', `scale(${1 - high * 0.45})`);
          } })
          .call(() => {
            wear(m);
            // nearer the reader is drawn later
            men.slice().sort((p, q) => PATH[p.at].x + PATH[p.at].y - PATH[q.at].x - PATH[q.at].y).forEach(p => p.el.parentElement!.append(p.el));
          })
          .fromTo(part(m, '.gm-body'), { scaleY: 0.74, scaleX: 1.12 }, { scaleY: 1, scaleX: 1, duration: 0.6, ease: 'elastic.out(1.1, 0.42)', transformOrigin: '50% 100%' }, time)
          .fromTo(wave, { scale: 1, opacity: 0.9 }, { scale: 2.1, opacity: 0, duration: 0.8, ease: 'power2.out', transformOrigin: '50% 50%' }, time)
          .to(squares[to], { y: 13, duration: 0.09, ease: 'power2.out' }, time).to(squares[to], { y: 0, duration: 0.6, ease: 'elastic.out(1.1, 0.4)' }, time + 0.09)
          .call(() => { if (seen) turn(); }, [], time + 0.02);
      });
      /** Whoever's turn it is, unless a piece stands on the square it needs. A pressed square calls the first piece to it. */
      function step() {
        const free = (m: (typeof men)[number]) => !men.some(o => o !== m && o.at === (m.at + 1) % PATH.length);
        if (goal >= 0) {
          if (men[0].at === goal) goal = -1;
          else { hop(free(men[0]) ? men[0] : men.find(m => m.at === (men[0].at + 1) % PATH.length && free(m)) ?? men[0], true); return; }
        }
        let m = men[TURNS[next++ % TURNS.length]];
        for (let i = 1; !free(m) && i < men.length; i++) m = men[(men.indexOf(m) + 1) % men.length];
        hop(m, false);
      }
      const turn = () => { call?.kill(); call = gsap.delayedCall(goal >= 0 ? 0.02 : 1.05, step); };

      const enter = gsap.timeline({ paused: true })
        .from(dips, { y: 300, opacity: 0, duration: 0.8, ease: 'back.out(1.2)', stagger: 0.045 })
        .from(men.map(m => part(m, '.gm-body')), { y: -760, duration: 0.85, ease: 'bounce.out', stagger: 0.16 }, 0.55);
      const cancel = onReveal(() => { enter.play(); });
      const io = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting;
        call?.kill();
        if (seen) { call = gsap.delayedCall(begun ? 0.6 : 2.6, step); begun = true; }
      }, { threshold: 0.35 });
      io.observe(el);
      const press = (e: MouseEvent) => {
        const i = Number((e.target as Element).closest<SVGGElement>('.gm-sq')?.dataset.i ?? NaN);
        if (Number.isNaN(i) || i === men[0].at) return;
        goal = i;
        if (call?.isActive() || (call && call.progress() < 1)) { call.kill(); step(); }
      };
      el.addEventListener('click', press);
      // with the scroll the squares drop away one after another, with the pieces on them
      const deep = window.innerWidth < 900 ? 70 : 420; // in one column the words are right under it
      const out = gsap.timeline({ scrollTrigger: { trigger: el, start: 'clamp(bottom 88%)', end: 'bottom 12%', scrub: 0.4 } })
        .to(el.querySelectorAll('.gm-fall'), { y: deep, opacity: 0, ease: 'power2.in', stagger: 0.06, duration: 0.5 })
        .to(el.querySelector('.gm-men'), { y: deep, opacity: 0, ease: 'power2.in', duration: 0.5 }, 0.3);
      return () => { cancel(); io.disconnect(); call?.kill(); el.removeEventListener('click', press); out.scrollTrigger?.kill(); };
    });
    return () => mm.revert();
  }, { scope: root });

  // back to front, so a nearer square covers the side of the one behind it
  const back = PATH.map((_, i) => i).sort((a, b) => PATH[a].x + PATH[a].y - PATH[b].x - PATH[b].y), tile = (i: number) => { const p = PATH[i]; return <Tile key={i} x={p.x} y={p.y} fill={FILL[p.mark]} t={p.t} i={i} />; };
  return (
    <div className="gm prd-ink" ref={root} aria-hidden="true">
      <Note ref={say} />
      <svg viewBox="-392 -50 914 632">{back.slice(0, 5).map(tile)}<Tile x={1} y={1} w={1.94} fill="#262623" t={['main']} />{back.slice(5).map(tile)}<g className="gm-men">{PIECES.map(p => <Piece key={p.id} {...p} />)}</g></svg>
    </div>
  );
}

/** Plays the end of the page once most of its frame is on the screen, from the start each time the reader comes down to it. `build` measures, so it runs as it starts and again when the width changes. */
function usePlay(root: RefObject<HTMLElement | null>, build: (el: HTMLElement) => gsap.core.Timeline, reset?: () => void) {
  useGSAP(() => {
    const el = root.current, hold = el?.parentElement;
    if (!el || !hold) return;
    // the back-to-top button would sit on the ticket
    const clear = ScrollTrigger.create({ trigger: hold, start: 'top 45%', end: 'bottom bottom-=160', toggleClass: { targets: document.documentElement, className: 'gm-held' } });
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      let tl: gsap.core.Timeline | null = null, wide = window.innerWidth;
      const off = () => { tl?.revert(); tl = null; reset?.(); };
      const first = build(el).pause(0);
      tl = first;
      const st = ScrollTrigger.create({
        trigger: hold, start: 'top 40%', end: 'max',
        onEnter: () => { off(); tl = build(el); },
        onLeaveBack: () => { off(); tl = build(el).pause(0); },
      });
      const again = () => { if (window.innerWidth === wide || !tl) return; wide = window.innerWidth; const at = tl.time(), still = tl.paused(); off(); tl = build(el).time(at); if (still) tl.pause(); };
      ScrollTrigger.addEventListener('refresh', again);
      return () => { ScrollTrigger.removeEventListener('refresh', again); st.kill(); off(); };
    });
    return () => { mm.revert(); clear.kill(); document.documentElement.classList.remove('gm-held'); };
  }, { scope: root });
}

const all = (tone: Tone): PrStep[] => (['checks', 'review', 'comments', 'merge'] as const).map(key => ({ key, tone: tone === 'merged' ? 'good' : tone, text: '' }));
/** The ring's colour on each letter of YOUR MOVE. */
const ALONG: Tone[] = ['bad', 'bad', 'warn', 'warn', 'warn', 'good', 'good', 'good', 'good'];
/** How long it stays on a pressed letter before it goes back to the command. */
const STAY = 2.4;

/** The end of the page, around the section's heading (`label`) and the install `ticket`. */
export function GameEnd({ label, ticket, copied }: { label: ReactNode; ticket: ReactNode; copied: boolean }) {
  const root = useRef<HTMLDivElement>(null), name = useRef<HTMLParagraphElement>(null), [tone, setTone] = useState<Tone>('good');
  /** Its part in the game once it has played: a letter calls it, and it jumps on the spot. */
  const piece = useRef<{ call: (i: number) => void; jump: (high: number) => void; off: () => void }>(null);
  useFit(name, 40);
  usePlay(root, el => {
    const puck = el.querySelector<HTMLElement>('.gm-puck')!, cmd = el.querySelector<HTMLElement>('.dt-cmd')!, button = cmd.querySelector<HTMLElement>('.dt-get-btn')!;
    const letters = [...el.querySelectorAll<HTMLElement>('.dt-ch')].filter(l => l.textContent.trim()), box = el.getBoundingClientRect(), r = puck.offsetWidth / 2;
    const at = letters.map((l, i) => { const b = l.getBoundingClientRect(), cap = parseFloat(getComputedStyle(l).fontSize) * 0.7; return { x: b.left + b.width / 2 - box.left - r, y: b.top + b.height / 2 - box.top - (i === letters.length - 1 ? -cap * 0.32 : cap / 2) - r * 1.94 }; });
    // last, on the ticket: over its button, or at its corner where the button is below
    const c = cmd.getBoundingClientRect(), g = button.getBoundingClientRect(), home = letters.length;
    at.push({ x: (g.left - c.left > c.width / 2 ? g.left + g.width / 2 : c.right - 24 - r) - box.left - r, y: c.top - box.top - r * 1.97 });

    /** From one place to another in an arc; when it lands. */
    const hop = (tl: gsap.core.Timeline, from: number, to: number, start: number, time: number) => {
      const a = at[from], b = at[to], o = { t: 0 }, land = start + time;
      tl.to(o, { t: 1, duration: time, ease: 'none', onUpdate: () => { gsap.set(puck, { x: a.x + (b.x - a.x) * o.t, y: a.y + (b.y - a.y) * o.t - Math.sin(o.t * Math.PI) * r * 1.9, rotation: (from + (to - from) * o.t) * 80 }); } }, start);
      return land;
    };
    /** It lands on `i`: the ring takes that letter's colour and the letter gives. */
    const thud = (tl: gsap.core.Timeline, i: number, land: number) => {
      const l = letters[i];
      if (l) {
        tl.call(() => setTone(ALONG[i]), [], land)
          .to(l, { scaleY: 0.84, duration: 0.08, transformOrigin: '50% 100%' }, land).to(l, { scaleY: 1, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' }, land + 0.08);
      }
      tl.fromTo(puck, { scaleY: 0.8, scaleX: 1.13 }, { scaleY: 1, scaleX: 1, duration: 0.28, ease: 'back.out(2)', immediateRender: false }, land);
    };

    const tl = gsap.timeline().set(puck, { x: at[0].x, y: at[0].y - 420, autoAlpha: 1 }).to(puck, { y: at[0].y, duration: 0.5, ease: 'power2.in' }, 0.25);
    tl.call(() => cmd.removeAttribute('data-closed'), [], 0);
    at.forEach((_, i) => {
      const land = 0.75 + i * 0.34;
      if (i) hop(tl, i - 1, i, land - 0.31, 0.31);
      thud(tl, i, land);
      if (i < home) tl.fromTo(letters[i], { color: 'var(--ink)' }, { color: 'var(--acc)', duration: 0.25 }, land);
      else tl.call(() => cmd.setAttribute('data-closed', ''), [], land);
    });

    let here = home, goal = home, move: gsap.core.Timeline | null = null, back: gsap.core.Tween | null = null;
    const go = () => {
      if (tl.progress() < 1 || move?.isActive()) return;
      if (here === goal) { if (here !== home) back = gsap.delayedCall(STAY, () => { goal = home; go(); }); return; }
      const from = here;
      here += Math.sign(goal - here);
      move = gsap.timeline();
      thud(move, here, hop(move, from, here, 0, 0.2));
      // the next hop starts as it lands, not once the letter is still
      move.call(() => { move = null; go(); }, [], 0.24);
    };
    piece.current = {
      call: i => { back?.kill(); goal = i; go(); },
      jump: high => {
        if (tl.progress() < 1 || move) return;
        const o = { t: 0 }, p = at[here];
        move = gsap.timeline({ onComplete: () => { move = null; go(); } })
          .to(o, { t: 1, duration: 0.24 + high * 0.13, ease: 'none', onUpdate: () => { gsap.set(puck, { y: p.y - Math.sin(o.t * Math.PI) * r * high, rotation: here * 80 + (high > 1 ? 360 * o.t : 0) }); } });
        thud(move, here, 0.24 + high * 0.13);
      },
      off: () => { move?.kill(); back?.kill(); },
    };
    return tl.eventCallback('onComplete', go);
  }, () => { piece.current?.off(); setTone('good'); });

  useEffect(() => { if (copied) piece.current?.jump(3); }, [copied]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const letter = (e: Event) => { const l = (e.target as Element).closest('.dt-ch'); return l ? [...el.querySelectorAll('.dt-ch')].filter(x => x.textContent.trim()).indexOf(l) : -1; };
    const press = (e: MouseEvent) => {
      const i = letter(e);
      if (i >= 0) piece.current?.call(i); else if ((e.target as Element).closest('.gm-puck')) piece.current?.jump(2.2);
    };
    // it gives a start as the pointer comes to the button under it
    const over = (e: PointerEvent) => { if (e.pointerType === 'mouse' && (e.target as Element).closest('.dt-get-btn') && !(e.relatedTarget as Element | null)?.closest('.dt-get-btn')) piece.current?.jump(0.6); };
    el.addEventListener('click', press);
    el.addEventListener('pointerover', over);
    return () => { el.removeEventListener('click', press); el.removeEventListener('pointerover', over); };
  }, []);
  const now = copied ? 'merged' : tone;
  return (
    <div className="gm-end" ref={root}>
      {label}
      <p className="gm-end-name pp-display" ref={name} aria-label="Your move."><span className="dt-fit" aria-hidden="true"><NameLines lines={['Your', 'move.']} /></span></p>
      {ticket}
      <span className="gm-puck prd-ink" aria-hidden="true"><Orb steps={all(now)} tone={now} merged={copied} icon={now === 'bad' ? 'x' : now === 'warn' ? 'clock' : 'check'} /></span>
    </div>
  );
}
