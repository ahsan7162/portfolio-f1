// The tools a product works with, as a grid of tiles that keep moving: the product at the centre of two rings of every
// tool, turning opposite ways; a fanned hand of icons that spreads under the pointer; icons over a sound wave; pictures
// pinned at angles; tools as clips with a playhead running over them; chips drifting sideways; and a row of names.
// The loops are CSS (blocks-apps.css), run only while the block is on screen and only where motion is allowed; the
// entrance is GSAP.
//
// Not registered yet. To register: move `AppsBlock` (and `App`, `AppsTile`) into the `Block` union in types.ts, type the
// props as `BlockProps<'apps'>`, add `apps: Apps` to `registry` in index.tsx, and add it to `CATALOG` (DESIGN.md §11).
import { useId, useRef, type CSSProperties } from 'react';
import { gsap, MOTION, ScrollTrigger } from '../../motion';
import { Shot } from '../../stage/Frames';
import { PluginIcon } from '../../stage/pluginIcons';
import type { Media, Product } from '../../types';
import { everyApp, orbitSpots } from './appsOrbit';
import { Label, useBlockMotion } from './shared';
import '../../styles/blocks-apps.css';

/** A tool the product works with: its name, and its icon (an image path); with no icon, its initials stand in. */
export type App = { name: string; icon?: string };

/** One tile of the grid, with a short title and one sentence. Each kind draws its tools its own way. */
export type AppsTile = { title: string; body: string } & (
  /** Icons fanned like a hand of cards, spreading out under the pointer. Two columns wide; up to 6 read well. */
  | { kind: 'fan'; apps: App[] }
  /** A few icons over a moving sound wave. Up to 4. */
  | { kind: 'wave'; apps: App[] }
  /** Pictures pinned at angles, each tagged with the tool it came from. Up to 3. */
  | { kind: 'pile'; items: { media: Media; app: App }[] }
  /** Tools as clips on a timeline, a playhead running across. Two columns wide. A clip's `at` and `span` are % of its row. */
  | { kind: 'tracks'; rows: { app: App; at: number; span: number }[][] }
  /** Tools as chips drifting sideways. Two columns wide. */
  | { kind: 'drift'; apps: App[] }
);

/** The tools a product works with: the product at the centre of an orbit of all of them, tiles grouping them by job, and an optional row of names under it. */
export type AppsBlock = {
  type: 'apps'; label: string;
  /** The orbit's tile: what the product does across all those tools. Its orbit holds every tool the tiles name. */
  hub: { title: string; body: string };
  tiles: AppsTile[];
  /** A full-width row of names in type (models, partners, platforms). */
  band?: { title: string; body?: string; names: string[] };
};

const tools = (t: AppsTile): App[] => t.kind === 'pile' ? t.items.map(i => i.app) : t.kind === 'tracks' ? t.rows.flat().map(c => c.app) : t.apps;
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
/** A tool's icon on its rounded tile. Always decorative: each tile lists its tools' names for a screen reader. */
const Icon = ({ app }: { app: App }) => (
  <span className="bv-ap-icon">{app.icon ? <img src={app.icon} alt="" loading="lazy" decoding="async" /> : <b>{initials(app.name)}</b>}</span>
);
/** Chips in each half of the drifting belt, at least. */
const BELT = 8;
/** The bars of the sound wave. */
const BARS = Array.from({ length: 28 }, (_, i) => i);
/** The fan's spread at rest, from the middle card out: turned this many degrees, and dropped this far (in card heights). */
const fanAt = (i: number, n: number) => { const off = i - (n - 1) / 2; return { '--turn': `${off * 7}deg`, '--drop': `${Math.abs(off) * 0.13}` } as CSSProperties; };
/** The pile's cards across the tile, left to right: where each sits and how it leans. */
const PILE = [{ left: '10%', top: '2.5rem', turn: '-6deg' }, { left: '39%', top: '2rem', turn: '3deg' }, { left: '66%', top: '2.75rem', turn: '8deg' }];

export function Apps({ block, product }: { block: AppsBlock; product: Product }) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const all = everyApp(block.tiles.map(tools));
  const spots = orbitSpots(all.length);

  useBlockMotion(root, ({ q, qa, enter }) => {
    const el = root.current, grid = q('.bv-ap-grid');
    if (!el || !grid) return;
    // GSAP only moves elements whose rotate, translate and scale CSS leaves alone: tweening one CSS owns would bake its
    // current angle or offset into an inline transform (the rings' turn, the fan's spread, the pile's lean).
    const tl = gsap.timeline({ scrollTrigger: enter(grid), defaults: { ease: MOTION.easeOut } });
    tl.from(qa('.bv-ap-tile'), { y: 40, autoAlpha: 0, duration: MOTION.enter, stagger: MOTION.stagger })
      .from(q('.bv-ap-orbit'), { scale: 0.82, duration: 0.9, ease: 'back.out(1.6)' }, 0.1)
      .from(qa('.bv-ap-ring'), { autoAlpha: 0, duration: 1.1, stagger: 0.12, ease: MOTION.ease }, 0.15)
      .from(qa('.bv-ap-spot .bv-ap-icon'), { scale: 0, duration: 0.5, stagger: { each: 0.025, from: 'random' }, ease: 'back.out(1.7)' }, 0.3)
      .from(qa('.bv-ap-fc .bv-ap-icon'), { y: 36, autoAlpha: 0, duration: 0.6, stagger: 0.06, ease: 'back.out(1.4)' }, 0.25)
      .from(qa('.bv-ap-wave'), { scaleY: 0, duration: 0.6, ease: MOTION.ease }, 0.3)
      .from(qa('.bv-ap-pic > *'), { y: 30, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, 0.3)
      .fromTo(qa('.bv-ap-clip'), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', clearProps: 'clipPath', duration: 0.7, stagger: 0.05, ease: MOTION.ease }, 0.3)
      .from(qa('.bv-ap-names li'), { y: 16, autoAlpha: 0, filter: 'blur(8px)', duration: 0.7, stagger: 0.03 }, 0.35);
    // the loops run only while the block is on screen
    const st = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: s => el.toggleAttribute('data-run', s.isActive) });
    el.toggleAttribute('data-run', st.isActive);
    return () => el.removeAttribute('data-run');
  });

  return (
    <section className="dt-block dt-sec pp-wrap bv-ap" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <ul className="bv-ap-grid">
        <li className="bv-ap-tile" data-kind="hub">
          <div className="bv-ap-art" aria-hidden="true">
            <div className="bv-ap-orbit">
              {(['out', 'in'] as const).map(ring => (
                <div key={ring} className="bv-ap-ring" data-ring={ring}>
                  {spots.map((s, i) => s.ring === ring && (
                    <span key={all[i].name} className="bv-ap-spot" style={{ left: `${s.left}%`, top: `${s.top}%` }}><Icon app={all[i]} /></span>
                  ))}
                </div>
              ))}
              <span className="bv-ap-core">
                {product.icon ? <PluginIcon name={product.icon} /> : <b>{initials(product.name)}</b>}
              </span>
            </div>
          </div>
          <Words title={block.hub.title} body={block.hub.body} />
        </li>
        {block.tiles.map(t => (
          <li key={t.title} className="bv-ap-tile" data-kind={t.kind}>
            <div className="bv-ap-art" aria-hidden="true"><Art tile={t} product={product} /></div>
            <Words title={t.title} body={t.body} names={tools(t).map(a => a.name)} />
          </li>
        ))}
        {block.band && (
          <li className="bv-ap-tile bv-ap-band" data-kind="band">
            <Words title={block.band.title} body={block.band.body} />
            <ul className="bv-ap-names pp-display">{block.band.names.map(n => <li key={n}>{n}</li>)}</ul>
          </li>
        )}
      </ul>
    </section>
  );
}

function Words({ title, body, names }: { title: string; body?: string; names?: string[] }) {
  return (
    <div className="bv-ap-words">
      <h3 className="bv-ap-title pp-lede">{title}</h3>
      {body && <p className="bv-ap-body">{body}</p>}
      {names && <ul className="pp-sr">{[...new Set(names)].map(n => <li key={n}>{n}</li>)}</ul>}
    </div>
  );
}

function Art({ tile: t, product }: { tile: AppsTile; product: Product }) {
  switch (t.kind) {
    case 'fan':
      return <div className="bv-ap-fan">{t.apps.map((a, i) => <span key={a.name} className="bv-ap-fc" style={fanAt(i, t.apps.length)}><Icon app={a} /></span>)}</div>;
    case 'wave':
      return (
        <div className="bv-ap-sound">
          <div className="bv-ap-row">{t.apps.map(a => <Icon key={a.name} app={a} />)}</div>
          <div className="bv-ap-wave">{BARS.map(i => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>
        </div>
      );
    case 'pile':
      return (
        <div className="bv-ap-pile">
          {t.items.slice(0, PILE.length).map((it, i) => (
            <span key={it.app.name} className="bv-ap-pic" style={{ left: PILE[i].left, top: PILE[i].top, '--turn': PILE[i].turn, '--i': i } as CSSProperties}>
              <span className="bv-ap-shot"><Shot media={it.media} kind={product.kind} /></span>
              <Icon app={it.app} />
            </span>
          ))}
        </div>
      );
    case 'tracks':
      return (
        <div className="bv-ap-tracks">
          {t.rows.map(row => (
            <div key={row.map(c => c.app.name).join()} className="bv-ap-track">
              {row.map(c => <span key={c.app.name} className="bv-ap-clip" style={{ left: `${c.at}%`, width: `${c.span}%` }}><Icon app={c.app} /><span>{c.app.name}</span></span>)}
            </div>
          ))}
          <span className="bv-ap-head" />
        </div>
      );
    case 'drift': {
      // each half of the belt holds the chips enough times to be wider than the tile, so the loop never shows a gap
      const run = Array.from({ length: Math.ceil(BELT / Math.max(1, t.apps.length)) }, (_, c) => t.apps.map(a => ({ a, id: `${c}-${a.name}` }))).flat();
      return (
        <div className="bv-ap-drift">
          <div className="bv-ap-belt">
            {[0, 1].map(half => (
              <span key={half} className="bv-ap-half">{run.map(({ a, id }) => <span key={id} className="bv-ap-chip"><Icon app={a} /><span>{a.name}</span></span>)}</span>
            ))}
          </div>
        </div>
      );
    }
  }
}
