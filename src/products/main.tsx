import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import { devAgent } from '@/lib/devAgent';
import { loadPage } from './load';
import { loadPagesWith } from './router';

/** The inside of the system page's block frame: one block on a page of its own, no shell around it. */
const BlockView = lazy(() => import('./system/BlockView').then(m => ({ default: m.BlockView })));
const view = new URLSearchParams(location.search).get('view') === 'block';

const root = createRoot(document.getElementById('root')!);
if (view) root.render(<StrictMode><Suspense fallback={null}><BlockView /></Suspense></StrictMode>);
else {
  loadPagesWith(loadPage);
  // Both faces are preloaded, but the browser only takes one up once text asks for it: asked now, the page is laid out
  // once in its own fonts, not in stand-ins first. A slow font does not hold the page up for long.
  const fonts = Promise.all(['900 1em "Archivo Variable"', '500 1em "JetBrains Mono Variable"'].map(f => document.fonts.load(f))).catch(() => {});
  const slow = new Promise(r => setTimeout(r, 300));
  // the shell apart from this file, so the code of both does not start up in one long task
  void Promise.all([import('./App'), loadPage(window.location.pathname), Promise.race([fonts, slow])]).then(([{ App }]) => root.render(<StrictMode><App /></StrictMode>));
  devAgent();
}
