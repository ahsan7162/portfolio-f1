// Facts as tiles, each a drawing that fills it. With a count: a bento around one big number, the rest of the names as a
// band under it. With `shapes` too, the bento is where a short film ends: twelve pieces turn from one named chart into
// the next while the number climbs, and come to rest as the tiles. Pinned on desktop with a mouse, a chart a push of
// the wheel (stops.ts); elsewhere the pieces play in a box of their own over the bento, tied to the scroll. With
// reduced motion there is only the bento.
import { useId, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../../motion';
import { PieceSvg, pen } from '../../pieces/draw';
import { BOX, clamp01, fitInto, inTurn, PIECES, rect, SHAPES, still, type Piece, type Rect, type Sway } from '../../pieces/pieces';
import { bare } from '../../stop';
import { Draw, useOnScreen } from './diagramDraw';
import { countUp, Label, useBlockMotion, type BlockProps, type Motion } from './shared';
import { holdStops, underBar } from './stops';
import { headIn, travel } from './storyMotion';
import '../../styles/blocks-story.css';

/** The tiles cut into twelve: whichever would be left with the largest pieces is cut again, along its longer side. */
function cut(tiles: { box: Rect; tone: number }[]) {
  const n = tiles.map(() => 1), size = (i: number) => (tiles[i].box.w * tiles[i].box.h) / n[i];
  for (let left = PIECES - tiles.length; left > 0; left--) n[tiles.map((_, i) => i).reduce((a, b) => (size(b) > size(a) ? b : a))]++;
  return tiles.flatMap(({ box: { x, y, w, h }, tone }, i) => Array.from({ length: n[i] }, (_, k) => rect({ x: x + (w * k) / n[i], y, w: w / n[i] + 1, h }, tone, 14)));
}

/** The film. `setAt` is told which chart the pieces are now (the number of charts once they are the tiles). */
function film({ q, qa, pin }: Motion, root: HTMLElement, shapes: { shape: keyof typeof SHAPES }[], total: number, setAt: (i: number) => void) {
  const svg = q('.bs-dg-film .pp-pieces'), box = q('.bs-dg-pin'), inner = q('.bs-dg-box'), count = q('[data-count]'), grid = q('.bs-dg-grid');
  const tiles = qa('.bs-dg-tile:not(.bs-dg-count)');
  if (!(svg instanceof SVGSVGElement) || !box || !inner || !grid) return;
  root.dataset.film = pin ? 'pin' : 'pass';
  const draw = pen(svg), n = shapes.length, last = pin ? n : n - 1;
  let area: Rect = { x: 0, y: 0, w: BOX.w, h: BOX.h }, ends: Piece[] = [], line: Piece[] = [];
  const measure = () => {
    if (!pin) { area = { x: 0, y: 0, w: svg.clientWidth, h: svg.clientHeight }; line = fitInto(SHAPES.rule(), area); return; }
    const o = inner.getBoundingClientRect(), local = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; };
    const g = local(grid), c = count ? local(count.parentElement!) : { x: 0, y: 0, w: 0, h: 0 }, gap = 24;
    area = { x: c.w + gap, y: g.y, w: g.w - c.w - gap, h: g.h };
    ends = cut(tiles.map(t => ({ box: local(t), tone: t.dataset.tone === 'ink' ? 1 : -0.76 })));
    line = fitInto(SHAPES.rule(), area);
  };

  // `p`: -1 a line of ticks, 0 the first chart, and so on; the last is the tiles
  let p = -1, sway = 0, shown = -2;
  const alive: Sway = i => (sway ? sway * Math.sin(performance.now() / 620 + i * 1.7) : 0);
  const at = (i: number): Piece[] => (i < 0 ? line : i < n ? fitInto(SHAPES[shapes[i].shape](sway ? alive : still), area) : ends);
  const frame = () => {
    const a = Math.floor(p), t = p - a, from = at(a), to = t ? at(a + 1) : from;
    const gone = p >= n;
    for (let i = 0; i < PIECES; i++) draw(i, gone ? null : from[i], to[i], inTurn(t, i, 0.3));
    if (count) count.textContent = String(Math.max(1, Math.round((total * clamp01(p + 1)) * ((Math.min(last, Math.max(0, p)) + 1) / (last + 1)))));
    const now = Math.min(n, Math.max(0, Math.round(p)));
    if (now !== shown) { shown = now; setAt(now); }
    // the pieces under a tile that isn't there yet still take the pointer
    if (pin) gsap.set(tiles, { opacity: i => clamp01((p - n + 0.34 - i * 0.02) / 0.2), pointerEvents: p < n ? 'none' : 'auto' });
  };
  // a chart comes alive as it lands and is still again a few seconds later
  const breathe = gsap.timeline({ paused: true }).to({}, { duration: 0.01 }).add(gsap.fromTo({ s: 0 }, { s: 0 }, { s: 1, duration: 0.8, onUpdate() { sway = this.targets()[0].s; } })).add(gsap.fromTo({ s: 1 }, { s: 1 }, { s: 0, duration: 1.2, immediateRender: false, onUpdate() { sway = this.targets()[0].s; } }), 3.2);
  breathe.eventCallback('onUpdate', () => { if (p >= 0 && p < n) frame(); });
  const go = (to: number) => { p = to; sway = 0; frame(); breathe.pause(0); wake.restart(true); };
  const wake = gsap.delayedCall(0.12, () => { if (p >= 0 && p < n && Math.abs(p - Math.round(p)) < 0.01) breathe.restart(); }).pause();

  measure();
  const stops = pin ? holdStops(n + 1, 1.1) : null;
  // coming up the screen, the line stands up into the first chart; then a push a chart
  const enter = ScrollTrigger.create({ trigger: pin ? box : svg, start: pin ? 'top 80%' : 'top 95%', end: pin ? underBar(box) : 'top 45%', scrub: true, onUpdate: s => { if (window.scrollY <= s.end) go(s.progress - 1); }, onRefresh: s => { if (s.progress < 1) go(s.progress - 1); } });
  const main = pin
    ? ScrollTrigger.create({ trigger: box, pin: box, start: underBar(box), end: () => `+=${window.innerHeight * 0.55 * n}`, invalidateOnRefresh: true, onUpdate: s => { stops?.moved(); go(s.progress * last); }, onRefresh: s => { measure(); if (enter.progress === 1) go(s.progress * last); } })
    : ScrollTrigger.create({ trigger: svg, start: 'top 45%', end: 'bottom 30%', onUpdate: s => { if (s.progress > 0) go(s.progress * last); }, onRefresh: s => { measure(); if (enter.progress === 1) go(s.progress * last); } });
  stops?.hold(main);
  return () => {
    stops?.kill(); enter.kill(); main.kill(); breathe.kill(); wake.kill();
    delete root.dataset.film;
    if (count) count.textContent = String(total);
    gsap.set(tiles, { clearProps: 'opacity,pointerEvents' });
  };
}

/** A tile; its drawing plays again when a mouse comes onto it. */
function Tile({ t, run }: { t: BlockProps<'diagrams'>['block']['tiles'][number]; run: boolean }) {
  const [again, setAgain] = useState(0);
  return (
    <li className="bs-dg-tile" data-wide={t.wide || undefined} data-big={t.big || undefined} data-tone={t.tone} onPointerEnter={e => { if (e.pointerType === 'mouse') setAgain(n => n + 1); }}>
      <div className="bs-dg-pic" data-kind={t.draw.kind}><Draw d={t.draw} run={run} again={again} /></div>
      <h3 className="bs-dg-name">{t.name}</h3>
      {t.body && <p className="bs-dg-body">{t.body}</p>}
    </li>
  );
}

export function Diagrams({ block }: BlockProps<'diagrams'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const run = useOnScreen(root);
  const { count, names, shapes } = block;
  const [at, setAt] = useState(0);

  useBlockMotion(root, (m) => {
    const { q, qa, enter } = m, grid = q('.bs-dg-grid');
    if (!grid || !root.current) return;
    const undoHead = headIn(m);
    const total = Number(count?.value);
    const undoFilm = shapes && total ? film(m, root.current, shapes, total, setAt) : undefined;
    // without the film the tiles come up from below, small, and settle into the grid one after another
    if (!undoFilm || !m.pin) travel(grid, qa('.bs-dg-tile'), { y: (i: number) => 90 + i * 22, scale: 0.84, opacity: 0 }, { each: 0.07 });
    const n = q('[data-count]');
    const undoCount = !undoFilm && n && countUp(n, { scrollTrigger: enter(grid) });
    return () => { undoHead(); undoFilm?.(); if (undoCount) undoCount(); };
  });

  return (
    <section className="dt-block dt-sec pp-wrap bs-dg" ref={root} aria-labelledby={id} data-run={run || undefined}>
      <div className="bs-dg-pin">
        <Label id={id}>{block.label}</Label>
        <p className="bs-head pp-lede">{bare(block.head)}</p>
        {block.body && <p className="bs-body">{block.body}</p>}
        <div className="bs-stage"><div className="bs-in">
          <div className="bs-dg-box">
          {shapes && (
            <div className="bs-dg-film" aria-hidden="true">
              <PieceSvg />
              <p className="bs-dg-now">{shapes.map((s, i) => <span key={s.name} data-on={i === at || undefined} data-past={i < at || undefined}>{s.name}</span>)}</p>
            </div>
          )}
          <ul className="bs-dg-grid" data-bento={count ? '' : undefined}>
            {count && <li className="bs-dg-tile bs-dg-count"><b className="pp-display" data-count>{count.value}</b><span>{count.label}</span></li>}
            {block.tiles.map(t => (
              <Tile key={t.name} t={t} run={run} />
            ))}
          </ul>
          </div>
          {names && (
            <>
              <ul className="pp-sr">{names.map(n => <li key={n}>{n}</li>)}</ul>
              <div className="bs-dg-names" aria-hidden="true"><div>{names.map(n => <span key={n}>{n}</span>)}{names.map(n => <span key={`${n} again`}>{n}</span>)}</div></div>
            </>
          )}
        </div></div>
      </div>
    </section>
  );
}
