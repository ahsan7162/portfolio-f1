import { useMemo, type CSSProperties, type Ref } from 'react';
import type { SceneApi, SceneProps } from '@/components/archive/scene';
import { SCENES as ARCHIVE_SCENES } from '@/components/archive/scenes';
import { SCENES as FEATURED_SCENES } from '@/components/projects/ProjectVisual';
import type { ArchiveItem, Project } from '@/content/data';
import type { Layer, Panel, Teardown } from '@/content/teardown';
import { twoDigits as nn } from '@/lib/format';

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
const CORNERS = [[0, 0], [1, 0], [0, 1], [1, 1]];

/** A plate's case: its edges, and posts at the corners of `at` (a panel, else the plate) down `dz` gaps to the plate under it. */
function Case({ edges = false, posts, at }: { edges?: boolean; posts?: number; at?: Panel }) {
  return (
    <>
      {edges && <><i className="td-eb" /><i className="td-el" /></>}
      {posts !== undefined && CORNERS.map(([x, y]) => (
        <i key={`${x}${y}`} className="td-po" style={{ '--dz': posts, left: at ? pct(at.x + x * at.w, 320) : `${x * 100}%`, top: at ? pct(at.y + y * at.h, 200) : `${y * 100}%` } as CSSProperties} />
      ))}
    </>
  );
}
const rect = (p: Panel): CSSProperties => ({ top: pct(p.y, 200), left: pct(p.x, 320), width: pct(p.w, 320), height: pct(p.h, 200) });

/**
 * The product as a stack of plates, top first; `data-z` is each plate's height in gaps when
 * exploded. A flagship: its scene on top, the layers data.ts names under it. An archive
 * project: each of its scene's windows lifted off a ground that is the whole scene, dimmed.
 * At rest (every height 0) it is the card's scene, flat. useTeardown poses it. `windows` false: an
 * archive project's ground alone, its windows not built (a closed case in All projects shows only that).
 */
export function Stack({ t, autoplay, fly, flipId, scenes, windows = true }: { t: Teardown; autoplay?: number; fly?: Ref<HTMLDivElement>; flipId?: string; scenes: Set<SceneApi>; windows?: boolean }) {
  // Every copy of the scene on the plates hands its controls to `scenes` (useTeardown loops them).
  const n = t.featured ? 1 : 1 + t.panels!.length;
  const handles = useMemo(() => Array.from({ length: n }, () => {
    let mine: SceneApi | null = null;
    return (api: SceneApi | null) => { if (mine) scenes.delete(mine); mine = api; if (api) scenes.add(api); };
  }), [n, scenes]);
  const play = (i: number): SceneProps => ({ autoplay, handle: handles[i] });
  return (
    <div ref={fly} className="td-fly" data-flip-id={flipId}>
      <div data-rig className="td-rig">
        {/* Where the beam meets the top of the stack and its floor (useTeardown draws it in 2D between them). */}
        <span data-cap className="td-mark" /><span data-foot className="td-mark" />
        {t.featured ? <Featured t={t} play={play} /> : <Archive t={t} play={play} windows={windows} />}
      </div>
    </div>
  );
}

function Featured({ t, play }: { t: Teardown; play: (i: number) => SceneProps }) {
  const S = FEATURED_SCENES[t.id as Project['id']], layers = t.layers!;
  return (
    <>
      {layers.map((l, i) => (
        <div key={l.name} data-plate={i + 1} data-z={layers.length - 1 - i} className="td-plate td-layer">
          <div className="td-face"><LayerFace l={l} i={i} /></div>
          <Case edges posts={i < layers.length - 1 ? 1 : undefined} />
          <span data-anchor className="td-anchor" />
        </div>
      ))}
      <div data-plate={0} data-z={layers.length} className="td-plate td-product">
        <div className="td-face"><S {...play(0)} /></div>
        <Case edges posts={1} />
        <span data-anchor className="td-anchor" />
      </div>
    </>
  );
}

function Archive({ t, play, windows }: { t: Teardown; play: (i: number) => SceneProps; windows: boolean }) {
  const S = ARCHIVE_SCENES[t.id as ArchiveItem['id']];
  return (
    <>
      <div data-plate="ground" data-z={0} className="td-plate td-ground">
        <div className="td-face"><S {...play(0)} /></div>
        <div className="td-sockets">{t.panels!.map(p => <span key={`${p.x} ${p.y}`} style={rect(p)} />)}</div>
        <Case edges />
      </div>
      {windows && t.panels!.map((p, i) => {
        const box = { '--t': pct(p.y, 200), '--l': pct(p.x, 320), '--b': pct(200 - p.y - p.h, 200), '--r': pct(320 - p.x - p.w, 320) } as CSSProperties;
        return (
          <div key={`${p.x} ${p.y}`} data-plate={i} data-z={1.6} className="td-plate td-clip" style={box}>
            <div className="td-face"><S {...play(i + 1)} /></div>
            <span className="td-edge" style={rect(p)} />
            <Case posts={1.6} at={p} />
            <span data-anchor className="td-anchor" style={{ left: pct(p.x + p.w, 320), top: pct(p.y + p.h / 2, 200), right: 'auto' }} />
          </div>
        );
      })}
    </>
  );
}

/** A layer's plate as a working piece of the product: what it holds or runs, over its nameplate. */
function LayerFace({ l, i }: { l: Layer; i: number }) {
  const shows = l.items ?? l.flow ?? l.chips;
  return (
    <div className="td-in">
      {l.items && <ul className="td-tiles">{l.items.map((s, k) => <li key={s}><small>{nn(k + 1)}</small>{s}</li>)}</ul>}
      {l.flow && <ol className="td-flow">{l.flow.map((s, k) => <li key={s}><small>{nn(k + 1)}</small>{s}</li>)}</ol>}
      {l.chips && <ul className="td-chips">{l.chips.map(s => <li key={s}>{s}</li>)}</ul>}
      {!shows && <span className="td-lname">{l.name}</span>}
      {l.note && <p className="td-note">{l.note}</p>}
      <p className="td-lh"><span data-pinpt className="td-pinpt" />{shows ? <>{l.name}{l.role && ` · ${l.role}`}</> : l.role}<u>L{i + 1}</u></p>
    </div>
  );
}
