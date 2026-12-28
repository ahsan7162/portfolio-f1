// The two big pages, the list and a product, each in a chunk of its own with its own styles: a visit downloads the one
// it opens on (its HTML preloads it, scripts/products-seo.ts), and the other when a link to it is about to be followed.
import { products } from './data';
import { parseRoute } from './paths';

export let Home: typeof import('./home/Home').Home;
export let Detail: typeof import('./detail/Detail').Detail;

/** Fetches the page a path shows, if it isn't here yet. App.tsx draws a path only after this. */
export async function loadPage(path: string) {
  const route = parseRoute(path);
  if (route.page === 'system') return;
  // a slug that is no product shows the list, as App.tsx does
  if (route.page === 'detail' && products.some(p => p.slug === route.slug)) Detail ??= (await import('./detail/Detail')).Detail;
  else Home ??= (await import('./home/Home')).Home;
}
