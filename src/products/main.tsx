import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import { devAgent } from '@/lib/devAgent';
import { App } from './App';
import { loadPage } from './load';
import { loadPagesWith } from './router';

/** The inside of the system page's block frame: one block on a page of its own, no shell around it. */
const BlockView = lazy(() => import('./system/BlockView').then(m => ({ default: m.BlockView })));
const view = new URLSearchParams(location.search).get('view') === 'block';

const root = createRoot(document.getElementById('root')!);
if (view) root.render(<StrictMode><Suspense fallback={null}><BlockView /></Suspense></StrictMode>);
else {
  loadPagesWith(loadPage);
  void loadPage(window.location.pathname).then(() => root.render(<StrictMode><App /></StrictMode>));
  devAgent();
}
