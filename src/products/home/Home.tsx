// The main page: the introduction, the featured products, then the whole catalogue.
import { lazy, startTransition, Suspense, useEffect, useRef, useState } from 'react';
import { whenIdle } from '../../lib/idle';
import { onTurn, useParts } from '../arrive';
import { BackToTop } from '../BackToTop';
import { products } from '../data';
import { IconOut as Out } from '../detail/blocks/icons';
import { loadPage } from '../load';
import { productPath } from '../router';
import { Catalogue } from './Catalogue';
import { Featured } from './Featured';
import { SiteHeader } from './Header';
import { HeroCar } from './hero/HeroCar';
import '../styles/home.css';

// The footer room is the heaviest drawing on the page: it loads on its own, only when the footer comes near.
// If it can't be fetched the footer stays empty: without the catch, a failed import takes the whole page down with it.
const Room = lazy(() => import('./room/Room').catch(() => ({ default: EmptyRoom })));

/** The room's exact space, so nothing below it moves. */
const EmptyRoom = () => <div className="rm"><div className="rm-stage" /><div className="rm-bar" /></div>;

export function Home() {
  // the hero's words, its garage, its car, its motion; the featured products; the rest; and last the featured products'
  // motion: its pin moves everything under it, so it is made once that is there
  const parts = useParts(7);
  // most visits go on to a product: its page's code is here before the tap. If it fails, the link tries again.
  useEffect(() => onTurn(() => { whenIdle(() => { loadPage(productPath(products[0].slug)).catch(() => {}); }, 4000, 1500); }), []);
  return (
    <>
      <SiteHeader />
      <main className="home">
        <HeroCar parts={parts} />
        {parts > 4 && <Featured items={products.filter(p => p.featured)} total={products.length} moving={parts > 6} />}
        {parts > 5 && <Catalogue items={products} />}
      </main>
      {parts > 5 && <>
        <footer className="ftr">
          <RoomSlot />
          <div className="ftr-base pp-mono">
            <span>Built by Muhammad Ahsan</span>
            <span><a href="/">Portfolio <Out /></a></span>
          </div>
        </footer>
        {/* from the catalogue on: over the featured screen it would sit on the tally and the strip */}
        <BackToTop from="#all" />
      </>}
    </>
  );
}

/** Holds the room's space until it loads. */
function RoomSlot() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    let drop = () => {};
    // mounted in idle time, as a transition React can split up, so it never lands in a scroll frame
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      drop = whenIdle(() => startTransition(() => setNear(true)), 1500, 200);
    }, { rootMargin: '900px 0px' });
    io.observe(ref.current!);
    return () => { io.disconnect(); drop(); };
  }, []);
  return <div ref={ref}>{near ? <Suspense fallback={<EmptyRoom />}><Room /></Suspense> : <EmptyRoom />}</div>;
}
