// How the product makes its thing, as a film in steps under one stage. Everything on the stage is worked out from
// two numbers, the step and the time into it, so a pause holds any frame and reduced motion is each step's last one.
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { Toggle } from '@ui-sdk/react/toggle';
import { reducedMotion } from '../../motion';
import { Shot } from '../../stage/Frames';
import { bare } from '../../stop';
import type { Box, Media, PlayerStep } from '../../types';
import { IconPlayPause } from './icons';
import { Label, useBlockMotion, usePreload, type BlockProps } from './shared';
import { headIn, travel } from './storyMotion';
import '../../styles/blocks-story.css';

const TICK = 40;
const TYPE = 34, TYPE_CODE = 38; // ms a letter: the ask, the formula
const LANE = 1100, PART = 500, PICK = 1750;
const plain = (ask: string) => ask.replace(/\*/g, '');

/** How long a step plays, in ms: long enough for everything in it to land and be read. */
export function stepMs(s: PlayerStep) {
  switch (s.kind) {
    case 'ask': return 250 + plain(s.ask).length * TYPE + 1150 + Math.floor(s.ask.split('*').length / 2) * 450 + 1200;
    case 'read': return 500 + s.items.length * LANE + 1500;
    case 'work': return 900 + s.text.length * TYPE_CODE + 2700;
    case 'build': return 800 + s.parts.length * PART + 1100;
    case 'pick': return 700 + s.picks.length * PICK + 900;
    case 'change': return 5600;
  }
}

/** The picture a step leaves in the window, for the next one to start from. */
const left = (x: PlayerStep) => (x.kind === 'build' ? x.media : x.kind === 'change' ? x.to : x.kind === 'pick' ? x.picks.at(-1)?.media : undefined);
/** When a build step's line `k` is written. */
const lineAt = (k: number) => (k === 0 ? 400 : 800 + (k - 1) * PART);
const keyOf = (m: Media) => ('src' in m ? m.src : JSON.stringify(m));
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
const at = (b: Box): CSSProperties => ({ left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h) });
/** The whole picture, placed so that only `b` of it shows through a box the size of `b`. */
const inside = (b: Box): CSSProperties => ({ left: pct(-b.x / b.w), top: pct(-b.y / b.h), width: pct(1 / b.w), height: pct(1 / b.h) });

export function Player({ block, product }: BlockProps<'player'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const steps = block.steps, n = steps.length;
  const still = reducedMotion();
  const [clock, setClock] = useState({ at: 0, ms: still ? Infinity : 0 });
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  // a pick the visitor pressed, in the step it belongs to, and the one it took over from
  const [hand, setHand] = useState<{ at: number; i: number; from: number } | null>(null);
  usePreload(root);
  // scrolling in: the stage opens like a screen coming up, and the steps follow
  useBlockMotion(root, (m) => {
    const undo = headIn(m), stage = m.q('.bs-play-stage'), row = m.q('.bs-play-foot');
    if (stage) travel(stage, stage, { scale: 0.8, y: 70, clipPath: 'inset(10% 6% 10% 6% round 2em)' });
    // the steps come up with the stage, not at their own place: under a tall stage they would wait below the screen
    if (row && stage) travel(stage, m.qa('.bs-play-hold, .bs-play-step'), { y: 26, autoAlpha: 0 }, { each: 0.08 });
    return undo;
  });

  useEffect(() => {
    const el = root.current?.querySelector('.bs-play-stage');
    if (!el) return;
    const io = new IntersectionObserver(es => setSeen(es[es.length - 1].isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (still || paused || !seen) return;
    const t = setInterval(() => setClock(c => (c.ms + TICK >= stepMs(steps[c.at]) ? { at: (c.at + 1) % n, ms: 0 } : { at: c.at, ms: c.ms + TICK })), TICK);
    return () => clearInterval(t);
  }, [still, paused, seen, steps, n]);

  const go = (i: number) => { setClock({ at: i, ms: still ? Infinity : 0 }); setHand(null); };
  const s = steps[clock.at], ms = clock.ms;
  const base = s.kind === 'build' ? s.media : s.kind === 'change' ? s.from : left(steps.slice(0, clock.at).reverse().find(left) ?? steps.find(left) ?? s);
  const ratio = base && 'width' in base && base.width && base.height ? `${base.width} / ${base.height}` : '16 / 10';
  const inWindow = s.kind === 'build' || s.kind === 'pick' || s.kind === 'change';

  // the read step's bars stay on stage while the next step works out what was missing
  const read = steps.slice(0, clock.at + 1).reverse().find(x => x.kind === 'read');
  const showFlow = !!read && (s.kind === 'read' || s.kind === 'work');
  const workEnd = s.kind === 'work' ? 900 + s.text.length * TYPE_CODE : 0;
  const calc = s.kind === 'work' && ms > 500 && ms < workEnd + 1000;
  const fixed = s.kind === 'work' && ms > workEnd + 1400;
  const lane = (k: number, missing?: boolean) => {
    if (s.kind === 'work') return missing ? (fixed ? 'fixed' : 'bad') : 'ok';
    const t0 = 500 + k * LANE;
    return ms < t0 ? '' : ms < t0 + 1000 ? 'run' : missing ? 'bad' : 'ok';
  };

  // ask: the sentence types, then the things asked for are marked one by one
  const askLen = s.kind === 'ask' ? plain(s.ask).length : 0;
  const askEnd = 250 + askLen * TYPE;
  const askBare = s.kind === 'ask' && ms > askEnd + 350;

  const pressed = s.kind === 'pick' ? (hand?.at === clock.at ? hand.i : still ? 0 : Math.min(s.picks.length, Math.floor((ms - 700) / PICK) + 1) - 1) : -1;
  const before = hand?.at === clock.at ? hand.from : pressed - 1;
  const edit = s.kind === 'change' && ms > 700;
  const swapped = s.kind === 'change' && ms > 2600;
  const tag = s.kind === 'pick' ? s.tag : s.kind === 'change' && swapped ? s.tag : undefined;

  return (
    <Tabs value={String(clock.at)} onValueChange={v => go(Number(v))} render={<section ref={root} />} className="dt-block dt-sec pp-wrap bs-play" aria-labelledby={id} data-paused={paused || undefined}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-top">
        <p className="bs-head pp-lede">{bare(block.head)}</p>
        <p className="bs-play-line pp-cap">{bare(s.line)}</p>
      </div>
      <div className="bs-stage">
        <div className="bs-in bs-surface bs-play-stage" id={`${id}-p`} role="tabpanel" aria-labelledby={`${id}-t${clock.at}`} data-kind={s.kind} data-calc={calc || undefined} data-edit={edit || undefined}>
          {steps.map((x, i) => x.kind === 'ask' && (
            <p key={x.tab} className="bs-play-ask" data-on={i === clock.at || undefined}>
              <span className="pp-sr">{plain(x.ask)}</span>
              <b aria-hidden="true">
                {i === clock.at && askBare
                  ? x.ask.split('*').map((w, k) => (k % 2 ? <mark key={w} data-on={ms > askEnd + 800 + ((k - 1) / 2) * 450 || undefined}>{w}</mark> : w))
                  : <>{plain(x.ask).slice(0, i === clock.at ? Math.max(0, Math.floor((ms - 250) / TYPE)) : 0)}<i /></>}
              </b>
            </p>
          ))}

          {read?.kind === 'read' && (
            <div className="bs-play-flow" data-on={showFlow || undefined} aria-hidden={!showFlow}>
              <ul className="bs-play-lanes">
                {read.items.map((x, k) => <li key={x.name} data-s={lane(k, x.missing)}><b>{x.name}</b><span>{x.missing && fixed && s.kind === 'work' ? s.fills : x.via}</span></li>)}
              </ul>
              <div className="bs-play-src"><i aria-hidden="true">{read.source.mark}</i><b>{read.source.name}</b><small>{read.source.note}</small></div>
            </div>
          )}
          {s.kind === 'work' && (
            <div className="bs-play-calc" data-done={ms > workEnd + 200 || undefined}>
              <header>{s.title}<span>{ms > workEnd + 200 ? 'Done' : 'Working'}</span></header>
              <pre>{s.text.slice(0, Math.max(0, Math.floor((ms - 900) / TYPE_CODE)))}</pre>
            </div>
          )}

          {s.kind === 'build' && (
            <ol className="bs-play-side bs-play-code">
              {s.lines.map((l, k) => <li key={l} data-on={ms > lineAt(k) || undefined} data-now={(ms > lineAt(k) && ms <= lineAt(k + 1)) || undefined}>{l}</li>)}
            </ol>
          )}
          {s.kind === 'pick' && (
            <div className="bs-play-side" role="group" aria-label={s.title}>
              <h3 className="pp-meta">{s.title}</h3>
              <div className="bs-play-keys">
                {s.picks.map((p, k) => (
                  <Toggle
                    key={p.name} className="bs-key" pressed={k === pressed} onPressedChange={() => { setHand({ at: clock.at, i: k, from: pressed }); setPaused(true); }}
                  >
                    {p.colour && <i className="bs-play-dot" style={{ background: p.colour }} aria-hidden="true" />}{p.name}
                  </Toggle>
                ))}
              </div>
            </div>
          )}

          {s.kind === 'change' && <div className="bs-play-side" aria-hidden="true"><h3 className="pp-meta">You say</h3><p className="bs-play-big" data-on={edit || undefined}>{s.say}</p></div>}

          <div className="bs-play-win" data-on={inWindow || undefined} aria-hidden={!inWindow}>
            <div className="bs-play-bar">
              <b>{(s.kind === 'pick' && s.picks[pressed]?.title) || block.window.title}</b>
              {tag && <em>{tag}</em>}
              {block.window.tools?.map(t => <i key={t} data-lit={('tool' in s && s.tool === t) || undefined}>{t}</i>)}
            </div>
            <div className="bs-play-view" style={{ aspectRatio: ratio }}>
              {base && <div className="bs-pic"><Shot media={base} kind={product.kind} /></div>}
              {/* a pick wipes in over the one before it. All of them are here from the start, so each has loaded by its turn */}
              {s.kind === 'pick' && s.picks.map((p, k) => (
                <div key={keyOf(p.media)} className={k === pressed ? 'bs-pic bs-play-wipe' : 'bs-pic'} data-wait={(k !== pressed && k !== before) || undefined}><Shot media={p.media} kind={product.kind} /></div>
              ))}
              {s.kind === 'build' && s.parts.map((b, k) => <span key={`${b.x} ${b.y}`} className="bs-play-sk" style={at(b)} data-off={ms > 800 + k * PART || undefined} aria-hidden="true" />)}
              {s.kind === 'change' && (
                <>
                  <div className="bs-play-spot" style={at(s.part)}>
                    <div className="bs-play-crop" style={inside(s.part)}><Shot media={s.from} kind={product.kind} /></div>
                    <div className="bs-play-crop" style={inside(s.part)} data-on={swapped || undefined}><Shot media={s.to} kind={product.kind} /></div>
                  </div>
                  <span className="bs-play-say" style={{ left: pct(s.part.x + 0.02), top: pct(s.part.y + 0.03) }}>{s.say}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="bs-play-foot">
        <Toggle className="bv-rot-btn pp-ib bs-play-hold" pressed={paused} aria-label="Pause the film" data-tip={paused ? 'Play' : 'Pause'} onPressedChange={setPaused} disabled={still} data-off={still || undefined}>
          <IconPlayPause paused={paused} />
        </Toggle>
        <TabsList className="bs-play-steps">
          {steps.map((x, i) => (
            <TabsTab key={x.tab} value={String(i)} id={`${id}-t${i}`} aria-controls={`${id}-p`} className="bs-play-step" data-on={i === clock.at || undefined} onClick={() => go(i)}>
              <span className="bs-play-fill" aria-hidden="true" style={{ transform: `scaleX(${i === clock.at ? Math.min(1, ms / stepMs(x)) : 0})` }} />
              {x.tab}
            </TabsTab>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}
