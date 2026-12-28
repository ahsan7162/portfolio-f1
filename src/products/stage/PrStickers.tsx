// The stickers block's drawing: a pull request with everything that holds it up stuck on it. Peel a sticker off, by a
// press or by dragging it away, and the ring, the headline and the count follow the plugin's own rules (pr.ts).
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Toggle } from '@ui-sdk/react/toggle';
import { gsap, reducedMotion } from '../motion';
import { blockersOf, blockerTone, leadBlocker, prSteps, readyLabel, stickerText, STICKERS, stuckWith, type StickerId as Id } from './pr';
import { G, Orb, Route, Sparks, type GlyphName } from './PrView';

const ICON: Record<Id, GlyphName> = { draft: 'draft', stacked: 'layers', conflicts: 'cross', failing: 'x', running: 'refresh', changes: 'fix', comments: 'msg', awaiting: 'clock' };
// where each one is stuck on the pull request, its tilt, and where on a phone; in percent of the stage
const AT: Record<Id, [x: number, y: number, tilt: number, px: number, py: number]> = {
  draft: [13, 13, -8, 14, 9], failing: [48, 8, 4, 66, 5], comments: [84, 15, 9, 80, 16], conflicts: [16, 58, 6, 14, 47], stacked: [83, 45, -7, 82, 50], changes: [50, 61, -4, 40, 57], running: [47, 9, -5, 62, 5], awaiting: [51, 60, 6, 42, 57],
};

export function Stickers() {
  const stage = useRef<HTMLDivElement>(null);
  const [on, set] = useState<Id[]>(['draft', 'stacked', 'conflicts', 'failing', 'changes', 'comments']);
  const hold = useRef<{ x: number; y: number; far: boolean } | null>(null);
  const facts = stuckWith(on), blockers = blockersOf(facts), lead = leadBlocker(blockers), tone = lead ? blockerTone(lead) : 'good';
  // CI has one state and so has the review: a new one knocks the other off
  const put = (id: Id, want: boolean) => set(s => (want ? [...s.filter(x => STICKERS.find(k => k.id === x)?.group !== STICKERS.find(k => k.id === id)?.group), id] : s.filter(x => x !== id)));

  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const h = hold.current;
    if (!h) return;
    const x = e.clientX - h.x, y = e.clientY - h.y;
    if (Math.hypot(x, y) > 6) h.far = true;
    if (h.far) gsap.set(e.currentTarget, { x, y, rotation: gsap.utils.clamp(-24, 24, x / 9) });
  };
  const drop = (e: PointerEvent<HTMLButtonElement>, id?: Id) => {
    const h = hold.current;
    if (!h?.far) { hold.current = null; return; }
    // where it is let go decides: over the pull request it sticks, anywhere else it is off. A cancelled drag goes back
    const card = stage.current?.querySelector('.prd-stk-card')?.getBoundingClientRect();
    if (id && card) put(id, e.clientX > card.left && e.clientX < card.right && e.clientY > card.top && e.clientY < card.bottom);
    gsap.to(e.currentTarget, { x: 0, y: 0, rotation: 0, duration: reducedMotion() ? 0 : 0.7, ease: 'elastic.out(1, 0.6)', clearProps: 'transform' });
    // the click that ends a drag is not a press; it comes right after this
    window.setTimeout(() => { hold.current = null; }, 0);
  };

  return (
    <div className="prd prd-stk" ref={stage} data-tone={tone}>
      <div className="prd-stk-card" data-tone={tone} aria-live="polite">
        <Orb big steps={prSteps(facts, blockers)} tone={tone} />
        {!lead && <Sparks n={20} />}
        <div>
          <p className="prd-stk-pr">acme/payments-api#479 · Add idempotency keys to the refund endpoint</p>
          <p className="prd-stk-lead" key={lead ?? 'ready'}>{lead ?? readyLabel(facts)}</p>
          <Route steps={prSteps(facts, blockers)} />
        </div>
      </div>
      <p className="prd-stk-n" aria-hidden="true"><b key={blockers.length}>{blockers.length}</b>{blockers.length === 1 ? 'thing in the way' : blockers.length ? 'things in the way' : 'in the way'}</p>
      {STICKERS.map((k, i) => {
        const stuck = on.includes(k.id), [x, y, r, px, py] = AT[k.id];
        return (
          <Toggle key={k.id} className="prd-stk-one" data-tone={blockerTone(stickerText(k.id))} data-on={stuck || undefined} pressed={stuck}
            style={{ '--x': stuck ? x : 12.5 + (i % 4) * 25, '--y': stuck ? y : i < 4 ? 83 : 94, '--px': stuck ? px : i % 2 ? 76 : 24, '--py': stuck ? py : 76 + Math.floor(i / 2) * 7, '--r': `${stuck ? r : (i % 3) - 1}deg`, '--i': i } as CSSProperties}
            onPressedChange={() => { if (!hold.current?.far) put(k.id, !stuck); }}
            onPointerDown={e => { if (e.button === 0) { hold.current = { x: e.clientX, y: e.clientY, far: false }; e.currentTarget.setPointerCapture(e.pointerId); } }}
            onPointerMove={move} onPointerUp={e => drop(e, k.id)} onPointerCancel={e => drop(e)}>
            <span className="prd-stk-face"><G n={ICON[k.id]} />{stickerText(k.id)}</span>
          </Toggle>
        );
      })}
      <p className="prd-stk-acts">
        {on.length
          ? <button type="button" className="prd-btn prd-btn--solid prd-big-btn" onClick={() => set([])}>Peel them all off</button>
          : <button type="button" className="prd-btn prd-btn--solid prd-big-btn" onClick={() => set(['draft', 'stacked', 'conflicts', 'running', 'awaiting', 'comments'])}>Stick some back on</button>}
      </p>
    </div>
  );
}
