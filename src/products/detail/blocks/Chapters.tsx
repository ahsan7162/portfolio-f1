// One product frame held still while a verb beside it changes, chapter by chapter. The frame is the product's own
// interface (a named scene in stage/chapters/), drawn as it is at each chapter, with a count or the product's own
// words for that chapter under the verb. Cards break out of the frame's top edge to name what was done, and the last
// chapter floods the frame and lands a stamp. On desktop with a mouse the section pins and the scroll plays it; the
// chapter bar under it shows how much is left, and a press or a drag on the bar scrolls there. Elsewhere it plays
// as it passes. With reduced motion (and before any script runs) it is simply the last chapter.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap, reducedMotion, ScrollTrigger } from '../../motion';
import { scrollToY } from '../../scroll';
import { CHAPTER_SCENES, type ChapterScene } from '../../stage/chapters';
import { DESIGN_W, frameScale } from './chapterFit';
import { Label, SAMPLE, useBlockMotion, type BlockProps } from './shared';
import '../../styles/blocks-visual.css';

/** A chapter's frame takes over this far into its turn, as its verb lands. */
const LANDS = 0.3;
/** Screen height kept clear around the pinned block: above it, and under it for the back-to-top button. */
const CLEAR = 160;

export function Chapters({ block, product }: BlockProps<'chapters'>) {
  const root = useRef<HTMLElement>(null);
  const span = useRef<{ start: number; end: number; dur: number } | null>(null);
  const id = useId();
  const last = block.chapters.length - 1;
  // the first chapter while the scroll can tell the story; the last with reduced motion
  const [at, setAt] = useState(() => (reducedMotion() ? last : 0));
  const [scene, setScene] = useState<ChapterScene | null>(null);
  const stamp = block.chapters.find(c => c.stamp)?.stamp;
  const name = block.scene;

  useEffect(() => {
    let live = true;
    void CHAPTER_SCENES[name]().then(m => {
      if (!live) return;
      setScene(m.default);
      // the drawing changes the section's height, and the pin measures it
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    return () => { live = false; };
  }, [name]);

  // The frame is drawn at a desktop width and scaled into its column, no taller than the screen leaves room for.
  useLayoutEffect(() => {
    const sec = root.current;
    const pinEl = sec?.querySelector<HTMLElement>('.bv-ch-pin'), stage = sec?.querySelector<HTMLElement>('.bv-ch-stage');
    const frame = sec?.querySelector<HTMLElement>('.bv-ch-frame'), box = sec?.querySelector<HTMLElement>('.bv-ch-scene'), fit = sec?.querySelector<HTMLElement>('.bv-ch-fit');
    if (!pinEl || !stage || !frame || !box || !fit || !scene) return;
    let lastH = -1, raf = 0;
    const measure = () => {
      const tracks = getComputedStyle(stage).gridTemplateColumns.split(' ').map(parseFloat);
      const col = tracks[tracks.length - 1] || stage.clientWidth;
      fit.style.width = `${DESIGN_W}px`;
      const k = frameScale(col, fit.offsetHeight, window.innerHeight - CLEAR - (pinEl.offsetHeight - box.offsetHeight));
      if (k === null) {
        fit.style.width = fit.style.transform = box.style.height = frame.style.width = '';
      } else {
        fit.style.transform = `scale(${k})`;
        box.style.height = `${fit.offsetHeight * k}px`;
        frame.style.width = `${DESIGN_W * k}px`;
      }
      // a new height moves everything the pin placed: measure it again
      if (Math.abs(box.offsetHeight - lastH) > 1) { lastH = box.offsetHeight; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => ScrollTrigger.refresh()); }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); cancelAnimationFrame(raf); };
  }, [scene]);

  useBlockMotion(root, ({ pin, q, qa }) => {
    const sec = root.current, pinEl = q('.bv-ch-pin'), stage = q('.bv-ch-stage'), bar = q('.bv-ch-bar');
    if (!sec || !pinEl || !stage || !bar) return;
    const verbs = qa('.bv-ch-verb'), pops = qa('.bv-ch-pop'), segs = qa('.bv-ch-seg'), fills = qa('.bv-ch-seg i'), knob = q('.bv-ch-knob');
    const pop = (i: number) => pops.find(p => p.dataset.at === String(i));
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.set(verbs, { yPercent: i => (i ? 110 : 0), autoAlpha: 1 }, 0)
      .set([...pops, q('.bv-ch-stamp'), q('.bv-ch-flood')], { autoAlpha: 0 }, 0)
      .set(fills, { scaleX: 0 }, 0);
    const p0 = pop(0);
    if (p0) tl.fromTo(p0, { autoAlpha: 0, y: 14, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, immediateRender: false }, 0.45);
    block.chapters.forEach((c, i) => {
      // a chapter's segment fills over its own turn, and the knob rides the end of that fill, across that segment
      // only, so the two never part (the segments have gaps between them, and the story holds after the last)
      const seg = segs[i];
      tl.fromTo(fills[i], { scaleX: 0 }, { scaleX: 1, duration: 1, ease: 'none', immediateRender: false }, i)
        .fromTo(knob, { x: () => seg.offsetLeft }, { x: () => seg.offsetLeft + seg.offsetWidth, duration: 1, ease: 'none', immediateRender: !i }, i);
      if (!i) return;
      const prev = pop(i - 1), now = pop(i);
      // the old verb has left the slot before the new one enters, so a scroll stopped halfway never shows both
      tl.to(verbs[i - 1], { yPercent: -110, duration: 0.28, ease: 'power2.in' }, i)
        .fromTo(verbs[i], { yPercent: 110 }, { yPercent: 0, duration: 0.42, immediateRender: false }, i + 0.28);
      if (prev) tl.to(prev, { autoAlpha: 0, duration: 0.25 }, i);
      if (now) tl.fromTo(now, { autoAlpha: 0, y: 14, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.4, immediateRender: false }, i + 0.45);
      if (c.stamp) {
        tl.fromTo(q('.bv-ch-flood'), { autoAlpha: 1, clipPath: 'circle(0% at 72% 40%)' }, { clipPath: 'circle(150% at 72% 40%)', duration: 0.6, ease: 'power2.inOut', immediateRender: false }, i + 0.5)
          .fromTo(q('.bv-ch-stamp'), { autoAlpha: 0, scale: 2.4, rotate: -24 }, { autoAlpha: 1, scale: 1, rotate: -9, duration: 0.35, ease: 'power4.out', immediateRender: false }, i + 0.75);
      }
    });
    tl.to({}, { duration: 0.45 });
    // the frame redraws as each verb lands
    tl.eventCallback('onUpdate', () => {
      const t = tl.time();
      let i = 0;
      for (let k = 1; k <= last; k++) if (t >= k + LANDS) i = k;
      setAt(i);
    });
    setAt(0);

    const st = pin
      ? { trigger: pinEl, pin: pinEl, start: () => (pinEl.offsetHeight > window.innerHeight ? 'top top' : 'center center'), end: () => `+=${block.chapters.length * window.innerHeight * 0.7}` }
      : { trigger: stage, start: 'top 80%', end: 'bottom 35%' };
    const trig = ScrollTrigger.create({ ...st, scrub: true, invalidateOnRefresh: true, animation: tl, onRefresh: self => { span.current = { start: self.start, end: self.end, dur: tl.duration() }; } });
    return () => { trig.kill(); span.current = null; setAt(last); };
  });

  // A press or drag on the chapter bar scrolls to that point of the story: a point along a chapter's segment is
  // that far into its turn, as the knob and the fill draw it.
  const seek = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = span.current;
    if (!s) return;
    const boxes = [...e.currentTarget.querySelectorAll('.bv-ch-seg')].map(g => g.getBoundingClientRect());
    const i = Math.max(0, boxes.filter(b => b.left <= e.clientX).length - 1);
    const t = i + Math.max(0, Math.min(1, (e.clientX - boxes[i].left) / boxes[i].width));
    scrollToY(s.start + (s.end - s.start) * (t / s.dur), e.type === 'pointermove');
  };

  const count = scene?.count?.(at);
  const caption = scene?.caption?.(at, product);
  return (
    <section className="dt-block dt-sec bv-ch pp-wrap" ref={root} aria-labelledby={id}>
      <div className="bv-ch-pin">
      <Label id={id} aside={SAMPLE}>{block.label}</Label>
      {block.head && <h3 className="bv-ch-head pp-lede">{block.head}</h3>}
      <ol className="pp-sr">{block.chapters.map(c => <li key={c.verb}>{c.verb}{c.pop ? ` ${c.pop}.` : ''}{c.stamp ? ` ${c.stamp}.` : ''}</li>)}</ol>
      <div className="bv-ch-stage" aria-hidden="true">
        <div className="bv-ch-side">
          <div className="bv-ch-verbs pp-display" style={{ '--len': Math.max(...block.chapters.map(c => c.verb.length)) } as CSSProperties}>{block.chapters.map((c, i) => <span className="bv-ch-verb" key={c.verb} data-last={i === last ? '' : undefined}>{c.verb}</span>)}</div>
          {count && <p className="bv-ch-count" key={`n${at}`}><b className="pp-display">{count.n}</b><span className="pp-meta">{count.words[0]}<br />{count.words[1]}</span></p>}
          {caption && <p className="bv-ch-cap" key={`c${at}`}><b className="pp-mono">{caption.name}</b><span>{caption.body}</span></p>}
        </div>
        <div className="bv-ch-frame pp-branded">
          <div className="bv-ch-scene"><div className="bv-ch-fit">{scene ? <scene.Draw at={at} product={product} /> : null}</div></div>
          {stamp && <><div className="bv-ch-flood" /><b className="bv-ch-stamp pp-display">{stamp}</b></>}
          {block.chapters.map((c, i) => c.pop && <span className="bv-ch-pop" key={c.verb} data-at={i} data-side={i % 2 ? 'right' : 'left'} data-last={i === last ? '' : undefined}>{c.pop}</span>)}
        </div>
      </div>
      <div className="bv-ch-bar" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); seek(e); }} onPointerMove={e => { if (e.buttons) seek(e); }}>
        {block.chapters.map(c => <span className="bv-ch-seg" key={c.verb}><i /><b className="pp-mono">{c.verb.replace(/\.$/, '')}</b></span>)}
        <span className="bv-ch-knob" />
      </div>
      {block.note && <p className="bv-ch-note pp-mono">{block.note}</p>}
      </div>
    </section>
  );
}
