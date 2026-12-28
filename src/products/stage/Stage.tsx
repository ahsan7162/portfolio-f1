// The stage shows a product the way its kind calls for: a live demo, phones, or a browser.
import { lazy, Suspense } from 'react';
import { whenIdle } from '../../lib/idle';
import { afterEntrance } from '../arrive';
import type { DemoProps, Media, Product, StageKind } from '../types';
import { DashDemo } from './DashDemo';
import { BrowserFrame, PhoneFrame, Shot, WindowFrame } from './Frames';
import '../styles/stage.css';
import '../styles/jira-demo.css';
// Loaded eagerly so a lazy demo's placeholder (its own empty window) already has the demo's exact size.
import '../styles/md-demo.css';
import '../styles/pr-demo.css';
import '../styles/usage-demo.css';

// The Jira Board demo and its invented site load on their own, on idle, so the other pages don't carry them.
const loadJira = () => import('./JiraDemo');
const JiraDemo = lazy(afterEntrance(() => loadJira().then((m) => ({ default: m.JiraDemo }))));
if (typeof window !== 'undefined') whenIdle(() => void loadJira(), 10000, 1500);
/** The panel's own box while its code loads, sized by the same stylesheet, so nothing moves when it arrives. */
const JiraHold = () => <div className="jbd" aria-hidden="true"><div className="jbd-cam"><div className="jbd-win" /></div></div>;

// The OpenUI demo carries the drawing kit, the heaviest code on these pages: it loads on its own, behind a
// placeholder of exactly its size (stage.css), so nothing moves when it arrives.
const OpenUiDemo = lazy(afterEntrance(() => import('./OpenUiDemo')));
const OUI_HOLD = <div className="oud" aria-hidden="true"><div className="oud-cam"><div className="oud-win" /></div></div>;

// A demo whose window has a fixed size loads on its own, after the page: the placeholder is that window, empty.
// (Demos sized by their content stay in the bundle: an empty box would jump when they arrive.)
const MdDemo = lazy(afterEntrance(() => import('./MdDemo').then(m => ({ default: m.MdDemo }))));
const MD_HOLD = <div className="mwd"><div className="mwd-cam"><div className="mwd-win" /></div></div>;
const PrDemo = lazy(afterEntrance(() => import('./PrDemo').then(m => ({ default: m.PrDemo }))));
const PR_HOLD = <div className="prd"><div className="prd-cam"><div className="prd-win" /></div></div>;
const UsageDemo = lazy(afterEntrance(() => import('./UsageDemo').then(m => ({ default: m.UsageDemo }))));
const USAGE_HOLD = <div className="ued"><div className="ued-win" /><div className="ued-week" /></div>;

/** What a live demo's number counts, as two short lines. A demo without an entry shows no number. */
export const TALLY: Partial<Record<StageKind, [string, string]>> = { 'pr-demo': ['blockers', 'left'], 'dash-demo': ['model calls', 'so far'], 'md-demo': ['lines changed', 'in the file'], 'jira-demo': ['tickets', 'open'], 'openui-demo': ['words sent', 'without typing'] };

/** A demo's tally words for a number: "1 line changed", "4 lines changed" (the first plural loses its s at 1). */
export function tallyWords(stage: StageKind, n: number | null | undefined): [string, string] | undefined {
  const w = TALLY[stage];
  return w && n === 1 ? [w[0].replace(/s\b/, ''), w[1]] : w;
}

export function Stage({ product, active, onTally, scene, fresh }: { product: Product } & DemoProps) {
  const v = product.variant ?? 0;
  /** The product's own picture for a slot on the stage, or the sample screen that stands in for it. */
  const shot = (i: number, standIn: Media) => <Shot media={product.shots?.[i] ?? standIn} kind={product.kind} />;
  switch (product.stage) {
    case 'pr-demo': return <Suspense fallback={PR_HOLD}><PrDemo active={active} onTally={onTally} scene={scene} fresh={fresh} /></Suspense>;
    case 'jira-demo': return <Suspense fallback={<JiraHold />}><JiraDemo active={active} onTally={onTally} scene={scene} /></Suspense>;
    case 'openui-demo': return <Suspense fallback={OUI_HOLD}><OpenUiDemo active={active} onTally={onTally} scene={scene} /></Suspense>;
    case 'dash-demo': return <DashDemo active={active} onTally={onTally} scene={scene} />;
    case 'md-demo': return <Suspense fallback={MD_HOLD}><MdDemo active={active} onTally={onTally} scene={scene} /></Suspense>;
    case 'usage-demo': return <Suspense fallback={USAGE_HOLD}><UsageDemo active={active} /></Suspense>;
    case 'window':
      return <WindowFrame className="stg-window" title={product.name}>{shot(0, { sample: v })}</WindowFrame>;
    case 'phone':
      return (
        <div className="stg-phones">
          <PhoneFrame className="stg-phone stg-phone--a">{shot(0, { sample: v })}</PhoneFrame>
          <PhoneFrame className="stg-phone stg-phone--b">{shot(1, { sample: v + 1, dark: true })}</PhoneFrame>
        </div>
      );
    case 'browser':
      return (
        <div className="stg-site">
          <BrowserFrame className="stg-browser" url={`${product.slug}.example`}>{shot(0, { sample: v })}</BrowserFrame>
          <PhoneFrame className="stg-phone stg-phone--site">{shot(1, { sample: v, dark: true })}</PhoneFrame>
        </div>
      );
  }
}
