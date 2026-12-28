// Path routing for the products pages: /products is the main page, /products/<slug> a product.
import { useSyncExternalStore, type AnchorHTMLAttributes, type ReactNode } from 'react';

export { HOME, productPath } from './paths';

type Leave = (to: string) => Promise<void>;
let leave: Leave | null = null;
/** The shell registers its page-leaving wipe here; navigate() waits for it before the URL changes. */
export function onLeave(fn: Leave | null) { leave = fn; }

let loadPage: (path: string) => Promise<void> = async () => {};
/** What fetches a page's code before it is shown (load.ts). Registered, not imported: the playground's canvas uses these links too, and must not carry the pages. */
export function loadPagesWith(fn: typeof loadPage) { loadPage = fn; }

const listeners = new Set<() => void>();
let busy = false;
/** The path on screen: the address bar's, once its page is loaded. */
let shown = window.location.pathname;
const show = () => { shown = window.location.pathname; listeners.forEach(l => l()); };

export async function navigate(to: string) {
  if (busy || to === window.location.pathname) return;
  busy = true;
  try {
    // fetched while the curtain rises
    await Promise.all([leave?.(to), loadPage(to.split('#')[0])]);
  } catch {
    // its code can't be had (a new version is out, or the network dropped): let the browser open it
    window.location.assign(to);
    return;
  } finally { busy = false; }
  window.history.pushState(null, '', to);
  show();
}

/** Back and Forward: the address has already changed, and the page follows once it is loaded. */
async function onPop() {
  const to = window.location.pathname;
  try { await loadPage(to); } catch { window.location.reload(); return; }
  if (window.location.pathname === to) show();
}

function subscribe(l: () => void) {
  if (!listeners.size) window.addEventListener('popstate', onPop);
  listeners.add(l);
  return () => { listeners.delete(l); if (!listeners.size) window.removeEventListener('popstate', onPop); };
}

export function usePath() {
  return useSyncExternalStore(subscribe, () => shown);
}

/** An in-app link: a real <a href>, so it can be opened in a new tab, that navigates without a reload. */
export function Link({ to, children, onClick, onPointerEnter, ...rest }: { to: string; children: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={to}
      onPointerEnter={e => {
        onPointerEnter?.(e);
        // a head start; if it fails, following the link tries again
        loadPage(to.split('#')[0]).catch(() => {});
      }}
      onClick={e => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        void navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
