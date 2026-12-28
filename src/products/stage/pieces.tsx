// Product drawings the replay block shows, by name (stage/names.ts). A block owns its layout,
// its controls and its motion; the product's own look and rules come from here, drawn with the product's kit.
import type { ReactNode } from 'react';
import { AlertList, AlertToast, RailMe } from './PrView';
import type { SurfacesName } from './names';

export interface Fired { at: string; alerts: { kind: string; headline: string; detail: string }[]; push: { title: string; body: string } | null }
/** How a replay block draws what reached you: the checks that have run so far, and the settings now. */
export type SurfacesDrawer = (p: { fired: Fired[]; on: Record<string, string>; clock: string }) => ReactNode;

export const SURFACES: Record<SurfacesName, SurfacesDrawer> = {
  'pr:alerts': ({ fired, on, clock }) => {
    const alerts = fired.flatMap(c => c.alerts).reverse();
    const pushes = fired.filter(c => c.push).reverse().slice(0, 3);
    return (
      <div className="prd prd-reach">
        <div className="prd-desk">
          <p className="prd-desk-rail"><RailMe badge={on.showBadge === 'On' ? alerts.length : 0} /><span>My PRs</span></p>
          <div className="prd-toasts prd-toasts--flow" aria-hidden={on.showToasts !== 'On'}>
            {on.showToasts === 'On' && alerts.slice(0, 2).reverse().map(a => <AlertToast key={a.headline} a={a} />)}
          </div>
          {alerts.length > 0 ? <AlertList alerts={alerts} /> : <p className="prd-quiet">Nothing new since you last looked.</p>}
        </div>
        <div className="prd-phone" data-off={on.showDesktop !== 'On' || undefined}>
          <p className="prd-phone-t">{clock}</p>
          {on.showDesktop === 'On'
            ? pushes.map(c => <div className="prd-push" key={c.at}><span className="prd-app-ic">bb</span><div><strong>{c.push!.title}</strong><p>{c.push!.body.split('\n').map(l => <span key={l}>{l}<br /></span>)}</p></div><small>{c.at}</small></div>)
            : <p className="prd-quiet">showDesktop is off: nothing leaves your bb server.</p>}
        </div>
      </div>
    );
  },
};
