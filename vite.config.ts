import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { existsSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { playground } from './scripts/playground';

/**
 * Preloads the fonts in src/assets/fonts, so they download with the HTML, not after the CSS.
 * Vite hashes their names in the build, so the links are written here, not in index.html.
 */
function preloadFonts(files: string[]): Plugin {
  const link = (href: string) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href, crossorigin: true }, injectTo: 'head' as const });
  return {
    name: 'preload-fonts',
    transformIndexHtml(_html, ctx) {
      // The products pages bring their own fonts, and open once both are in: the display face, and the mono of the labels.
      if (ctx.filename.includes('/products/')) {
        return Object.values(ctx.bundle ?? {}).filter(o => o.type === 'asset' && /(archivo-latin-wdth|jetbrains-mono-latin-wght)-normal-.*\.woff2$/.test(o.fileName)).map(o => link(`../${o.fileName}`));
      }
      if (!ctx.bundle) return files.map(f => link(`/src/assets/fonts/${f}`));
      const assets = Object.values(ctx.bundle).filter(o => o.type === 'asset');
      return files.map(f => {
        const asset = assets.find(a => a.originalFileNames.some(n => n.endsWith(`assets/fonts/${f}`)));
        if (!asset) throw new Error(`preload-fonts: ${f} is not in the build`);
        return link(`./${asset.fileName}`);
      });
    },
  };
}

/**
 * /products/<slug> in dev is the one products page. The build gives each product its own file
 * (scripts/products-seo.ts): preview serves that, as the rewrite in vercel.json does on Vercel.
 */
function productsFallback(): Plugin {
  const rewrite = (built: boolean) => (req: { url?: string }, _res: unknown, next: () => void) => {
    const slug = /^\/products(?:\/([^./]*))?\/?$/.exec(req.url?.split('?')[0] ?? '');
    if (slug) {
      const own = `/products/${slug[1]}/index.html`;
      // the playground is its own page (products/playground/index.html), in dev as in the build
      if (slug[1] === 'playground') req.url = own;
      else req.url = built && slug[1] && existsSync(fileURLToPath(new URL(`./dist${own}`, import.meta.url))) ? own : '/products/index.html';
    }
    next();
  };
  return {
    name: 'products-fallback',
    configureServer(server) { server.middlewares.use(rewrite(false)); },
    configurePreviewServer(server) { server.middlewares.use(rewrite(true)); },
  };
}

export default defineConfig({
  base: './',
  // The build's year in both bundles, so the prerendered footer and the client always agree
  // (a live new Date() would differ once the year turns: a hydration error).
  define: { 'import.meta.env.BUILD_YEAR': JSON.stringify(String(new Date().getFullYear())) },
  plugins: [productsFallback(), playground(fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '')), react(), tailwindcss(), preloadFonts(['hubot-sans.woff2', 'mona-sans.woff2', 'monaspace-krypton.woff2'])],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5174, strictPort: true },
  build: {
    // which files each products page needs, for its HTML to preload (scripts/products-seo.ts, which deletes it after)
    manifest: true,
    rollupOptions: {
      // Two pages: the portfolio, and the products section with its own look and bundle.
      input: { main: fileURLToPath(new URL('./index.html', import.meta.url)), products: fileURLToPath(new URL('./products/index.html', import.meta.url)), playground: fileURLToPath(new URL('./products/playground/index.html', import.meta.url)) },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          // Plugins only the portfolio uses (DrawSVG, MotionPath, ScrambleText) stay with it, out of the products pages' download.
          if (/node_modules\/gsap\/(DrawSVGPlugin|MotionPathPlugin|utils\/paths|ScrambleTextPlugin|utils\/strings)\.js/.test(id)) return;
          if (id.includes('node_modules/gsap') || id.includes('node_modules/lenis')) return 'motion-core';
        },
      },
    },
  },
});
