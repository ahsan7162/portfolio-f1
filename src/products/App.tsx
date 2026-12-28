// The shell: picks the page from the URL, runs smooth scrolling, and wipes a curtain between pages.
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Vitals } from '@/components/Vitals';
import { startLenis } from '@/motion/lenis';
import { markCovered, markRevealed, pageMounted, setDocked } from './arrive';
import { brandVars } from './brand';
import { Cursor } from './Cursor';
import { products } from './data';
import { homeMeta, productMeta, systemMeta } from './seo';
import { Detail, Home } from './load';
import { gsap, reducedMotion, ScrollTrigger } from './motion';
import { hasSeen, markSeen } from './noise';
import { openFromIcon } from './iconOpen';
import { pixelClear, pixelCover } from './pixelCurtain';
import { dockName, dockTarget, startNoise, type Noise } from './noisePlay';
import { parseRoute } from './paths';
import { onLeave, usePath } from './router';
import { focusOn, measureScroll, scrollToEl, scrollToY, setLenis, wheelGate } from './scroll';
import { PLUGIN_ICON_NAMES, type PluginIconName } from './stage/names';
import { PluginIcon } from './stage/pluginIcons';
import './styles/shell.css';

/** The curtain takes a deep shade of the product it opens onto (shell.css); the list's curtain stays dark neutral. */
function tint(curtain: HTMLElement | null, brand?: string) {
  if (!curtain) return;
  curtain.toggleAttribute('data-branded', !!brand);
  if (brand) curtain.style.setProperty('--brand', brand);
}

/** The icon the page opens out of: the product's own, in its colour (iconOpen.ts). */
function showIcon(icon: HTMLElement | null, name?: PluginIconName, brand?: string) {
  if (!icon) return;
  icon.querySelectorAll<HTMLElement>('[data-name]').forEach(g => { g.hidden = g.dataset.name !== name; });
  if (brand) Object.entries(brandVars(brand)).forEach(([k, v]) => icon.style.setProperty(k, String(v)));
}

/**
 * Shrinks the curtain's name to fit between the page's gutters (the curtain's padding): at the CSS size a long name
 * ("OpenUI Live Replies") runs off both sides, while a short one keeps that size. Width scales with font-size, so one
 * measurement gives the size that fits. The name shows only once fitted (data-fit): on a first load the prerendered
 * curtain is up before this script runs.
 */
function fitLabel(label: HTMLElement | null) {
  const box = label?.parentElement;
  if (!label || !box) return;
  label.style.fontSize = '';
  const cs = getComputedStyle(box);
  const room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const width = label.getBoundingClientRect().width;
  if (width > room) label.style.fontSize = `${Math.floor(((parseFloat(getComputedStyle(label).fontSize) * room) / width) * 10) / 10}px`;
  label.dataset.fit = '';
}

/** The design system's reference page: its own chunk, so the main page and the product pages don't carry it. */
const System = lazy(() => import('./system/System').then(m => ({ default: m.System })));

/** Where each page was scrolled to when it was left, so Back returns there. */
const scrollAt = new Map<string, number>();

export function App() {
  const path = usePath();
  const route = parseRoute(path);
  const product = route.page === 'detail' ? products.find(p => p.slug === route.slug) : undefined;
  const curtain = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const icon = useRef<HTMLElement>(null);
  /** The arrival playing now, so a page change can stop it. */
  const lifting = useRef<gsap.core.Animation | null>(null);
  /** Counts page changes begun: an arrival still waiting on fonts when a link is followed stands down. */
  const leaves = useRef(0);
  /** The curtain is covering the page: on first load, and after a link's leaving wipe. */
  const covered = useRef(true);
  /** False until the first page has been shown: focus is only moved on a change of page, never on load. */
  const arrived = useRef(false);
  /** A first visit's field, laid on the curtain as it rises, found and grown once the page behind has mounted. */
  const noise = useRef<Noise | null>(null);
  /** The page the visit starts on: its name and colour go on the first curtain. */
  const [first] = useState(() => ({ name: product?.name ?? 'Products', brand: product?.brand, icon: product?.icon }));

  // The first name is on screen from the start: fit it now, again once the display font is in, and when the screen changes.
  useLayoutEffect(() => {
    const fit = () => fitLabel(label.current);
    fit();
    let live = true;
    void document.fonts.ready.then(() => { if (live) fit(); });
    addEventListener('resize', fit);
    return () => { live = false; removeEventListener('resize', fit); };
  }, []);

  useEffect(() => {
    if (reducedMotion()) return;
    // A light touch: enough to take the steps out of a mouse wheel without the page trailing behind the hand.
    const { lenis, stop } = startLenis({ lerp: 0.13, virtualScroll: wheelGate });
    setLenis(lenis);
    return () => { stop(); setLenis(null); };
  }, []);

  // Leaving by a link: the curtain rises over the page, carrying the name of where it goes.
  useEffect(() => {
    onLeave(to => new Promise(resolve => {
      scrollAt.set(window.location.pathname, window.scrollY);
      const next = parseRoute(to.split('#')[0]);
      const target = next.page === 'detail' ? products.find(p => p.slug === next.slug) : undefined;
      leaves.current++;
      // an opening still under way hands the curtain back whole
      lifting.current?.kill();
      if (curtain.current) curtain.current.style.clipPath = '';
      gsap.set(label.current, { autoAlpha: 1, scale: 1 });
      gsap.set(icon.current, { autoAlpha: 0, scale: 1 });
      showIcon(icon.current, target?.icon, target?.brand);
      if (label.current) label.current.textContent = target?.name ?? 'All products';
      fitLabel(label.current);
      tint(curtain.current, target?.brand);
      // A first visit to a product: the rising curtain already carries that product's field (one loader, not two).
      noise.current?.kill();
      noise.current = target && !reducedMotion() && curtain.current && label.current && !hasSeen(target.slug) ? startNoise(curtain.current, label.current, target) : null;
      covered.current = true;
      markCovered();
      // the cells fill in the destination's shade; the name (or a first visit's field) comes up as they land
      if (curtain.current && !reducedMotion()) {
        const show = [curtain.current.querySelector('.pp-noise'), noise.current ? null : label.current].filter((e): e is HTMLElement => !!e);
        pixelCover(curtain.current, show, resolve);
      } else gsap.fromTo(curtain.current, { yPercent: 100 }, { yPercent: 0, duration: 0, onComplete: resolve });
    }));
    return () => onLeave(null);
  }, []);

  // Arriving: a link lands at the top and the curtain lifts; Back and Forward return to where you were.
  useLayoutEffect(() => {
    document.title = (product ? productMeta(product) : route.page === 'system' ? systemMeta : homeMeta).title;
    scrollToY(covered.current ? 0 : scrollAt.get(path) ?? 0, true);
    if (!covered.current) {
      const refresh = requestAnimationFrame(() => ScrollTrigger.refresh());
      markRevealed();
      return () => cancelAnimationFrame(refresh);
    }
    let lift: gsap.core.Animation | undefined;
    let cancelled = false;
    const leaving = leaves.current;
    // Wait for the display font (the first thing seen is a name set huge), and for the new page: all of it
    // mounted, then its first two frames, so its layout work is done before the curtain starts to move.
    let measured = false;
    const settled = pageMounted().then(() => {
      // measured at once: left to the next frame, each new pin and timeline measures for itself, and then the whole page
      ScrollTrigger.refresh();
      measured = document.fonts.status === 'loaded';
      return new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    });
    void Promise.all([Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]), settled]).then(async () => {
      // gone again before this page was shown: the curtain belongs to the next page change now
      if (cancelled || leaves.current !== leaving) return;
      // The name is found only now, with the page mounted behind the curtain: a page still mounting would make the
      // find skip to its end. Then the curtain lifts as it always does.
      const n = noise.current;
      // Back or Forward while it played: it belongs to the page left behind
      if (n && n.slug !== product?.slug) { n.kill(); noise.current = null; }
      let found = false;
      if (n && product && n.slug === product.slug) {
        await n.reveal();
        if (cancelled) return;
        noise.current = null;
        markSeen(product.slug);
        found = true;
      }
      if (!measured) ScrollTrigger.refresh();
      measureScroll();
      // that measured the whole page: the lift starts in a task of its own
      await new Promise(r => setTimeout(r));
      if (cancelled || leaves.current !== leaving) return;
      covered.current = false;
      // The page's own entrance starts with the lift, so the two read as one movement. A found name is docked onto the
      // title, so the title skips its own entrance (worked out here, before the page hears it is revealed).
      const dockTo = document.querySelector<HTMLElement>('h1.dt-name');
      setDocked(found && !!dockTo && !!label.current && !!dockTarget(label.current, dockTo));
      // A product with its own icon (and no first-visit field) opens out of that icon, and the page hears it is
      // revealed only as it opens, so it fills in as it lands.
      const opens = !found && !!product?.icon && !reducedMotion() && !!curtain.current && !!label.current && !!icon.current;
      if (!opens) markRevealed();
      // A new page: keyboard and screen-reader focus starts at its heading, as it would after a real page load.
      if (arrived.current) focusOn(document.querySelector('h1'));
      arrived.current = true;
      // A link to a place on the page (#film): be there before the curtain lifts. The blocks have just
      // set up their pins, so measure again first.
      if (window.location.hash) {
        ScrollTrigger.refresh();
        measureScroll();
        scrollToEl(document.getElementById(window.location.hash.slice(1)), 24, true);
      }
      // A found name flies onto the page title instead, and the curtain fades around it (the board's "settle").
      const title = document.querySelector<HTMLElement>('h1.dt-name');
      const dock = found && title && label.current ? dockTarget(label.current, title) : null;
      lift = dock && curtain.current && label.current
        ? dockName(curtain.current, label.current, title!, dock)
        : opens ? openFromIcon(curtain.current!, label.current!, icon.current!, markRevealed)
          : curtain.current && label.current && !reducedMotion() ? pixelClear(curtain.current, label.current)
            : gsap.to(curtain.current, { yPercent: -100, duration: 0 });
      lifting.current = lift;
    });
    return () => { cancelled = true; lift?.kill(); };
  }, [path, product, route.page]);

  return (
    <>
      <a className="pp-skip pp-mono" href="#content" onClick={e => { e.preventDefault(); scrollToEl(document.querySelector('h1'), 24, true); }}>Skip to content</a>
      {product ? <Detail key={product.slug} product={product} /> : route.page === 'system' ? <Suspense fallback={null}><System /></Suspense> : <Home />}
      <div className="pp-curtain" ref={curtain} aria-hidden="true" data-branded={first.brand ? '' : undefined} style={first.brand ? brandVars(first.brand) : undefined}><span className="pp-display" ref={label}>{first.name}</span></div>
      <i className="pp-curtain-icon" ref={icon} aria-hidden="true" style={first.brand ? brandVars(first.brand) : undefined}>
        {PLUGIN_ICON_NAMES.map(n => <span key={n} data-name={n} hidden={n !== first.icon}><PluginIcon name={n} /></span>)}
      </i>
      <Cursor />
      <Vitals />
    </>
  );
}
