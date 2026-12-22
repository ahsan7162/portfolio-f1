/**
 * Run `cb` once the browser is idle, `timeout` ms at the latest; without requestIdleCallback (Safari), after `fallback` ms.
 * Returns what calls it off. Never use requestIdleCallback itself: in Safari it isn't there, and the error blanks the page.
 */
export function whenIdle(cb: () => void, timeout: number, fallback: number) {
  if ('requestIdleCallback' in window) { const id = requestIdleCallback(cb, { timeout }); return () => cancelIdleCallback(id); }
  const id = setTimeout(cb, fallback);
  return () => clearTimeout(id);
}
