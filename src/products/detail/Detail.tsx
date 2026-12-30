// A product's own page: the furniture (top bar, hero, next product) around the blocks the product lists.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { onReveal, takeDocked, useParts } from '../arrive';
import { BackToTop } from '../BackToTop';
import { brandVars } from '../brand';
import { products } from '../data';
import { pad } from '../format';
import { gsap, reducedMotion, ScrollTrigger, useGSAP } from '../motion';
import { HOME, Link, productPath } from '../router';
import { scrollToEl } from '../scroll';
import { FILM_ID, findBlock, KINDS, type Product } from '../types';
import { Blocks, listed } from './blocks';
import { IconBack, IconCaret, IconCopy, IconNext, IconPlay, IconPrev } from './blocks/icons';
import { CopyStatus, Out, StoreButtons, SwapLabel, useCopy } from './blocks/shared';
import { useDock } from './dock';
import { heroPieces } from './heroPieces';
import { PieceSvg } from '../pieces/draw';
import { useFit } from './fit';
import { NameLines } from './letters';
import { useSpringNext } from './nextName';
import { GameHero } from './Game';
import '../styles/detail.css';
import { Stop } from '../stop';

/** `blocks` replaces the page's own blocks: the playground's canvas draws them itself, each behind its own error boundary. */
export function Detail({ product, blocks }: { product: Product; blocks?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const piecesRef = useRef<SVGSVGElement>(null);
  const nextRef = useRef<HTMLSpanElement>(null);
  const jump = useRef<HTMLDivElement>(null);
  const [copied, copy] = useCopy();
  // the hero first, then a block at a time
  const parts = useParts(1 + product.blocks.length), whole = parts > product.blocks.length;

  useFit(nameRef, 36);
  useDock(root, nameRef, product.slug);
  useFit(nextRef, 30);
  useSpringNext(nextRef, product.game);

  // Hero intro and the Next band. Each block owns its own motion. The intro is built paused (its
  // from-states hold the hero hidden under the curtain) and starts as the curtain lifts; it is
  // brisk, so the name and everything under it read within about 0.8 s of the reveal (a name built of pieces settles a little after the lines under it).
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const fit = nameRef.current?.querySelector<HTMLElement>('.dt-fit'), svg = piecesRef.current;
      const made = fit && svg ? heroPieces(fit, svg) : null, built = made?.arrive();
      const name = built ?? gsap.from('.dt-hero .dt-ch', { yPercent: 118, duration: 0.55, ease: 'expo.out', stagger: { amount: 0.2 } }).pause();
      // The button row moves as one: .pp-btn has its own transform transition and :active scale.
      const rest = gsap.from('[data-in]', { y: 20, autoAlpha: 0, duration: 0.45, ease: 'expo.out', stagger: 0.04, paused: true });
      const untouch = made && nameRef.current && matchMedia('(hover: hover) and (pointer: fine)').matches ? made.touch(nameRef.current) : null;
      let later: gsap.core.Tween | null = null, wave: gsap.core.Tween | null = null;
      const cancel = onReveal(() => {
        // a first visit's curtain flies the name onto this title (Name in the noise), and a page opened part-way down has
        // it in the top bar: either way the title is already in place
        const docked = takeDocked(), placed = docked || window.scrollY > 4;
        if (placed) name.progress(1).kill(); else name.play();
        if (placed) made?.rest();
        if (docked) wave = made?.ripple() ?? null;
        later = gsap.delayedCall(built && !placed ? 0.55 : 0.1, () => rest.play()); // as the pieces rise off it: the pitch is the largest paint, so it cannot wait for the last one
        gsap.delayedCall(1.5, () => made?.free());
      });
      const next = nextRef.current;
      if (next) {
        gsap.from(next, {
          y: 40, opacity: 0, duration: 0.55,
          scrollTrigger: { trigger: next, start: 'top 96%', once: true, fastScrollEnd: true, onEnterBack: self => { self.animation?.progress(1); } },
        });
      }
      return () => { cancel(); later?.kill(); wave?.kill(); untouch?.(); made?.rest(); };
    });
    return () => mm.revert();
  }, { scope: root });

  // Blocks set up their triggers top to bottom as the page is revealed, so they are already in page
  // order. Once the curtain is up, measure everything once more (fonts, fitted names, images).
  useEffect(() => {
    if (!whole) return;
    let t = 0;
    const cancel = onReveal(() => { t = window.setTimeout(() => { ScrollTrigger.sort(); ScrollTrigger.refresh(); }, 650); }, nextRef.current ?? undefined);
    return () => { cancel(); clearTimeout(t); };
  }, [whole]);

  const kind = KINDS[product.kind];
  const total = products.length;
  const at = products.findIndex(p => p.slug === product.slug);
  // Not in the list (or the list is empty): no position, no prev/next.
  const prev = at < 0 ? undefined : products[(at - 1 + total) % total];
  const next = at < 0 || total < 2 ? undefined : products[(at + 1) % total];
  const spec = product.facts.at(-1);
  const strip = product.facts.slice(0, -1);
  const via = findBlock(product, 'get')?.via;
  const film = findBlock(product, 'film');
  const [first] = product.blocks, follow = first?.type === 'follow' ? first : null;

  // The page's own outline: its labelled blocks in order, so the arrangement is visible (and reachable) from anywhere on the page.
  // A block with no label has no number on the page either, so it is left out; `place` is where it sits among all the blocks.
  const outline = listed(product.blocks).map((it, place) => ({ key: it.key, label: it.label, place })).filter(it => it.label);
  // Where a jump lands, the block says so: its rule draws in again in the product's colour and fades back to a rule,
  // and the film's play button gives one beat.
  const landed = (el: Element) => {
    if (reducedMotion()) return;
    const line = el.querySelector('.dt-label-line'), play = el.querySelector('.dt-play');
    if (line) {
      // the colour is a class with a CSS fade back: the rule is a color-mix(), which GSAP cannot blend to
      line.classList.add('dt-lit');
      gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'expo.out', clearProps: 'transform' });
      gsap.delayedCall(1.1, () => line.classList.remove('dt-lit'));
    }
    // through --beat, not scale: a GSAP transform would drop the CSS translate that centres the button
    if (play) gsap.fromTo(play, { '--beat': 1 }, { '--beat': 1.12, duration: 0.2, ease: 'power2.out', yoyo: true, repeat: 1, delay: 0.15, clearProps: '--beat' });
  };
  const jumpTo = (el: Element | null | undefined) => { if (el) scrollToEl(el, 24, reducedMotion(), () => landed(el)); };
  const toBlock = (i: number) => jumpTo(root.current?.querySelectorAll('.dt-block')[i]);
  const toFilm = () => jumpTo(document.getElementById(FILM_ID));

  // The rail marks the last labelled block whose top has passed the middle of the screen (none above the first).
  // Worked out from the scroll position each time, so a jump (Home, a rail click) lands on the right one.
  const [here, setHere] = useState(-1);
  // The bars stand in for the scrollbar while a detail page is open.
  useEffect(() => {
    document.documentElement.classList.add('dt-bars');
    return () => document.documentElement.classList.remove('dt-bars');
  }, []);
  useGSAP(() => {
    if (!whole) return;
    const labelled = new Set(outline.map(o => o.place));
    const tops = [...(root.current?.querySelectorAll('.dt-blocks > .dt-block') ?? [])].map(el => ScrollTrigger.create({ trigger: el, start: 'top 50%' }));
    const mark = (y: number) => setHere(tops.reduce((h, st, place) => (labelled.has(place) && st.start <= y ? place : h), -1));
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: self => mark(self.scroll()), onRefresh: self => mark(self.scroll()) });
  }, { scope: root, dependencies: [product.slug, whole] });

  return (
    <div className="dt pp-branded" ref={root} style={brandVars(product.brand)}>
      <nav className="dt-top pp-wrap pp-mono" aria-label="Products" data-sticky>
        <Link to={HOME} className="dt-top-link dt-back"><IconBack /> All products</Link>
        {prev && next && (
          <span className="dt-top-right">
            {/* a long page keeps its one action near: it comes into the bar once the hero's own button is gone */}
            {follow && via?.kind === 'command' && (
              <button type="button" className="dt-top-get" onClick={() => copy(via.command)} aria-label="Copy install command"><IconCopy done={copied} /><SwapLabel on={copied} off="Install" onText="Copied" /></button>
            )}
            {/* a pager: back, where you are (it opens the list), on; the tips name the product either side */}
            <Link to={productPath(prev.slug)} className="dt-top-link pp-ib" aria-label={`Previous: ${prev.name}`} data-tip={prev.name} data-tip-under=""><IconPrev /></Link>
            <button type="button" className="dt-top-link dt-pos pp-mono" popoverTarget="dt-jump" aria-label={`Product ${at + 1} of ${total}. Jump to a product`}>
              {at + 1} / {total} <IconCaret />
            </button>
            {/* A native popover: Escape and a click outside close it. data-lenis-prevent lets a long list scroll. */}
            <div id="dt-jump" popover="auto" className="dt-jump" ref={jump} data-lenis-prevent>
              <ol>
                {products.map((p, i) => (
                  <li key={p.slug}>
                    <Link to={productPath(p.slug)} className="dt-jump-item" style={brandVars(p.brand)} aria-current={p.slug === product.slug ? 'page' : undefined} onClick={() => { if (jump.current && 'hidePopover' in jump.current) jump.current.hidePopover(); }}>
                      <b className="pp-mono">{pad(i + 1)}</b>
                      <span className="dt-jump-name">{p.name}</span>
                      <span className="pp-mono">{KINDS[p.kind].label}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
            <Link to={productPath(next.slug)} className="dt-top-link pp-ib" aria-label={`Next: ${next.name}`} data-tip={next.name} data-tip-under=""><IconNext /></Link>
          </span>
        )}
      </nav>

      <main>
      <header className="dt-hero pp-wrap" data-game={product.game || undefined} data-follow={follow ? '' : undefined}>
        {/* only what the facts grid below doesn't say: no kind, year or licence twice, no list number (the top bar has it) */}
        {(strip.length > 0 || product.sample) && (
          <p className="dt-meta pp-mono pp-dots" data-in>
            {strip.map(f => <span className="pp-dot" key={f}>{f}</span>)}
            {product.sample && <span className="pp-sample">Sample</span>}
          </p>
        )}
        <h1 className="dt-name pp-display" ref={nameRef} aria-label={product.name}>
          <span className="dt-fit" aria-hidden="true">
            <NameLines lines={product.lines} />
            {product.pieces && <PieceSvg ref={piecesRef} />}
          </span>
        </h1>
        {product.game && <GameHero />}
        <div className="dt-row">
          <div>
            <p className="dt-pitch pp-lede" data-in>{product.line}</p>
            {product.sub && <p className="dt-sub" data-in>{product.sub}</p>}
            <div className="dt-cta" data-in>
              {via?.kind === 'command' && (
                <button type="button" className="pp-btn pp-btn--acc" onClick={() => copy(via.command)}>
                  <IconCopy done={copied} /><SwapLabel on={copied} off="Copy install command" onText="Copied" />
                </button>
              )}
              {via?.kind === 'stores' && <StoreButtons className="pp-btn pp-btn--ghost" />}
              {via?.kind === 'link' && <a className="pp-btn pp-btn--acc" href={via.href} target="_blank" rel="noopener noreferrer">{via.label} <Out /></a>}
              {film && <button type="button" className="pp-btn pp-btn--ghost" onClick={toFilm}><IconPlay />Watch the film · {film.duration}</button>}
            </div>
            {/* two buttons at most, so they never wrap; the product's links sit under them as plain links */}
            {product.links.length > 0 && (
              <p className="dt-links" data-in>
                {product.links.map(l => <a key={l.href} className="dt-link" href={l.href} target="_blank" rel="noopener noreferrer">{l.label} <Out /></a>)}
              </p>
            )}
            <CopyStatus copied={copied} />
          </div>
          {/* the follow block's window starts here, beside the pitch (Follow.tsx) */}
          {follow && <div className="dt-peek" aria-hidden="true"><img src={follow.files[0].src} alt="" width={1920} height={1200} /></div>}
          {!product.game && !follow && (
            <dl className="dt-facts" data-in>
              <div><dt className="pp-mono">Kind</dt><dd>{kind.label}</dd></div>
              <div><dt className="pp-mono">Year</dt><dd>{product.year}</dd></div>
              <div><dt className="pp-mono">Built with</dt><dd>{product.stack.join('\u00a0· ')}</dd></div>
              {spec && <div><dt className="pp-mono">{kind.fact}</dt><dd>{spec}</dd></div>}
            </dl>
          )}
        </div>
      </header>

      {blocks ?? <Blocks product={product} upTo={whole ? undefined : parts - 1} />}
      </main>

      {/* The outline as a bar per section at the right edge, standing in for the scrollbar on wide screens (see detail.css). */}
      {outline.length > 1 && (
        <nav className="dt-rail pp-mono" aria-label="On this page">
          <ol>
            {outline.map(o => (
              <li key={o.key}>
                <button type="button" className="dt-rail-item" aria-current={o.place === here ? 'true' : undefined} onClick={() => toBlock(o.place)}>
                  <span className="dt-rail-label">{o.label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {next && (
        <footer>
          {/* a cross-sell, in the next product's colour: its name, its hook and a picture of it */}
          <Link to={productPath(next.slug)} className="dt-next pp-branded" style={brandVars(next.brand)}>
            <span className="dt-next-in pp-wrap">
              <span className="pp-mono">Next · {((at + 1) % total) + 1} / {total}</span>
              <span className="dt-next-name pp-display" ref={nextRef}>
                <span className="dt-fit">{product.game ? <><span className="pp-sr">{next.name}</span><span className="dt-next-text" aria-hidden="true"><NameLines lines={[next.name]} /></span></> : <span className="dt-next-text">{next.name}</span>} <span className="dt-arrow" aria-hidden="true">→</span></span>
              </span>
              {next.hook && <span className="dt-next-hook pp-lede"><Stop text={next.hook} /></span>}
            </span>
            {next.thumb && <img className="dt-next-thumb" src={next.thumb} alt="" loading="lazy" decoding="async" />}
          </Link>
        </footer>
      )}

      <BackToTop key={String(whole)} from={follow ? '.dt-blocks > .fl' : '.dt-blocks'} past={!!follow} />
    </div>
  );
}
