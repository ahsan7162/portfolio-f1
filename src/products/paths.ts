// The products URLs. No browser code here, so the build scripts can import it.
export const HOME = '/products';
export const productPath = (slug: string) => `${HOME}/${slug}`;

/**
 * A half-width copy sits beside every screenshot (`list.jpg` has `list-960.jpg`), so a phone does not
 * download the desktop file. A test fails if a screenshot in data.ts has no copy.
 */
export const srcSet = (src: string) => (src.endsWith('.jpg') ? `${src.slice(0, -4)}-960.jpg 960w, ${src} 1920w` : undefined);

export type Route = { page: 'home' } | { page: 'system' } | { page: 'detail'; slug: string };

/** Paths under /products that are pages of their own, never a product's slug. The playground is its own HTML entry. */
export const RESERVED = ['system', 'playground'];

export function parseRoute(pathname: string): Route {
  const slug = pathname.replace(/\/+$/, '').slice(HOME.length).replace(/^\/+/, '');
  if (slug === 'system') return { page: 'system' };
  return slug ? { page: 'detail', slug } : { page: 'home' };
}
