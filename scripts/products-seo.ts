// Gives every products URL its own HTML file after the build: its own title, description, canonical,
// link-preview tags and structured data, and its words as plain HTML inside #root. A crawler that
// runs no JavaScript reads the page from that; in a browser the app replaces it as soon as it starts.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { products } from '../src/products/data';
import { HOME, productPath } from '../src/products/paths';
import { homeMeta, productMeta, systemMeta, type PageMeta } from '../src/products/seo';
import { CATALOG } from '../src/products/playground/catalog';
import { KINDS, findBlock, type BlockOf, type Product } from '../src/products/types';

const ME = 'Muhammad Ahsan';
const real = products.filter(p => !p.sample);

const esc = (s: unknown) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** `<` escaped, so no string in the data can close the script tag. */
const ld = (graph: object[]) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;

/** Fields that are settings or file paths, not words to read. */
const NOT_COPY = new Set(['type', 'label', 'side', 'src', 'poster', 'hex', 'sample', 'dark', 'warn', 'max', 'kind', 'live', 'focus', 'before', 'after', 'file', 'proof', 'pass', 'pick', 'source', 'sig', 'set', 'surfaces', 'outputs', 'options', 'now', 'start', 'width', 'height']);
/** Fields that are settings in one block type and copy in another, by the types they are settings in: a route's
    `from` and `to` are stop numbers, a morph's are its two sides in words; replay's `runs` are
    worked-out data, anatomy's and route's are copy; a replay setting's `line` is config, a specimen's
    is what it does; the ids of Your turn's goals and of anatomy's parts tie them to code, a replay setting's is its name; a statement's `chips` names its live chips' drawing, a chapters block's `scene` its product's drawing, a strike's `as` how its old way is drawn, a toy's `toy` its drawing, a journey's `stop` its quarter. */
const NOT_COPY_IN: Partial<Record<string, string[]>> = { follow: ['at', 'look', 'around', 'mark', 'kind', 'near', 'acts'], ask: ['start', 'rows', 'sheet'], saves: ['before', 'ways'], scenes: ['id'], anatomy: ['id'], route: ['from', 'to'], replay: ['runs', 'line'], custom: ['name'], statement: ['chips'], chapters: ['scene'], strike: ['as', 'was'], toys: ['toy'], journey: ['stop'],
  // places, shares and numbers that set a drawing up are not words
  fit: ['span', 'share', 'scrolls'], changes: ['was', 'now'], feeds: ['value', 'by', 'trend'], player: ['parts', 'part', 'colour'], lift: ['counts', 'days'], diagrams: ['bars', 'wide', 'big', 'tone', 'shape', 'line', 'looks'] };
/** The other way round: a setting everywhere else, but words here (what a strike writes in the old way's place). */
const COPY_IN: Partial<Record<string, string[]>> = { strike: ['now'] };
/** The words in a value, in order: a block's copy without knowing the block. `*accents*` and `` `code` `` lose their marks. */
function words(value: unknown, skip = NOT_COPY): string {
  if (Array.isArray(value)) return value.map(v => words(v, skip)).filter(Boolean).join(' · ');
  if (value && typeof value === 'object') return Object.entries(value).filter(([k]) => !skip.has(k)).map(([, v]) => words(v, skip)).filter(Boolean).join(' · ');
  // a morph line's `{key}` ties it to a part of the screen, and a statement head's `{0}` places a live chip: not copy
  return typeof value === 'string' || typeof value === 'number' ? String(value).replace(/[*`]/g, '').replace(/^\{[\w-]+\}/, '').replace(/ ?\{\d+\}/g, '') : '';
}

/** A block as a plain HTML section: its label as a heading, then each field as a paragraph or a list. Works for any block type. */
function blockHtml(block: object) {
  const out: string[] = [];
  const type = 'type' in block ? String(block.type) : '';
  const skip = new Set([...NOT_COPY, ...(NOT_COPY_IN[type] ?? [])].filter(k => !COPY_IN[type]?.includes(k)));
  if ('label' in block && block.label) out.push(`<h2>${esc(block.label)}</h2>`);
  for (const [key, value] of Object.entries(block)) {
    if (skip.has(key)) continue;
    if (key === 'head') out.push(`<h3>${esc(words(Array.isArray(value) ? value.join(' ') : value, skip))}</h3>`);
    else if (Array.isArray(value)) out.push(`<ul>${value.map(v => `<li>${esc(words(v, skip))}</li>`).join('')}</ul>`);
    else if (words(value, skip)) out.push(`<p>${esc(words(value, skip))}</p>`);
  }
  return out.length ? `<section>${out.join('')}</section>` : '';
}

/** What is in #root before the app starts: the page-change curtain the app opens under, then the page's words,
    between a header with the site's links and a footer, so a reader without JavaScript gets the page's landmarks too. */
function body(curtain: string, brand: string | undefined, main: string) {
  const tint = brand ? ` data-branded style="--brand:${esc(brand)}"` : '';
  return `<div class="pp-curtain" aria-hidden="true"${tint}><span class="pp-display">${esc(curtain)}</span></div>`
    + `<header><nav aria-label="Site"><a href="/">Portfolio of ${ME}, full stack and AI developer</a> · <a href="${HOME}">All products by ${ME}</a></nav></header>`
    + `<main>${main}</main>`
    + `<footer><p>Plugins, apps and websites built by ${ME}.</p></footer>`;
}

const homeBody = () => body('Products', undefined, [
  `<h1>Products by ${ME}</h1>`,
  `<p>${esc(homeMeta.description)}</p>`,
  `<section><h2>All products</h2><ul>${real.map(p => `<li><a href="${productPath(p.slug)}">${esc(p.name)}</a>: ${esc(KINDS[p.kind].label)}, ${p.year}. ${esc(p.line)}</li>`).join('')}</ul></section>`,
].join(''));

const systemBody = () => body('The system', undefined, [
  '<h1>The products design system</h1>',
  `<p>${esc(systemMeta.description)}</p>`,
  '<p>Colour, type, space, corners, lines, depth, layers and motion, each a named scale in one tokens file; the components the pages are made of; and every block a detail page can be built from.</p>',
  `<section><h2>Blocks</h2><ul>${CATALOG.map(e => `<li>${esc(e.name)}: ${esc(e.use)}.</li>`).join('')}</ul></section>`,
  `<p><a href="${HOME}/playground">Build a page with them in the playground</a></p>`,
].join(''));

const productBody = (p: Product) => body(p.name, p.brand, [
  `<h1>${esc(p.name)}</h1>`,
  `<p>${esc(p.line)}</p>`,
  `<p>${esc(p.hook)}</p>`,
  `<p>${esc([KINDS[p.kind].label, ...p.facts, p.year].join(' · '))}. Built with ${esc(p.stack.join(', '))}.</p>`,
  p.links.length ? `<ul>${p.links.map(l => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('')}</ul>` : '',
  ...p.blocks.map(b => (b.type === 'faq' ? faqHtml(b) : blockHtml(b))),
].join(''));

/** Questions keep their shape, a heading each with its answer under it, so the FAQPage data (productData) matches the page word for word. */
const faqHtml = (b: BlockOf<'faq'>) => `<section><h2>${esc(b.label ?? 'Questions')}</h2>${b.items.map(i => `<h3>${esc(i.q)}</h3><p>${esc(i.a)}</p>`).join('')}</section>`;

function homeData(site: string, url: string, builtAt: string) {
  return [
    { '@type': 'CollectionPage', '@id': `${url}#page`, url, name: homeMeta.title, description: homeMeta.description, inLanguage: 'en', dateModified: builtAt,
      isPartOf: { '@id': `${site}/#website` }, author: { '@type': 'Person', '@id': `${site}/#person`, name: ME, url: `${site}/` },
      mainEntity: { '@type': 'ItemList', itemListElement: real.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: site + productPath(p.slug) })) } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Portfolio', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Products', item: url },
    ] },
  ];
}

function productData(p: Product, m: PageMeta, site: string, url: string, builtAt: string) {
  const openSource = p.facts.includes('MIT');
  const repo = p.links.find(l => l.label === 'GitHub')?.href;
  const faq = findBlock(p, 'faq');
  return [
    { '@type': 'WebPage', '@id': `${url}#page`, url, name: m.title, description: m.description, inLanguage: 'en', dateModified: builtAt,
      isPartOf: { '@id': `${site}/#website` }, mainEntity: { '@id': `${url}#product` } },
    { '@type': p.kind === 'site' ? 'WebSite' : 'SoftwareApplication', '@id': `${url}#product`, name: p.name, description: p.line, url,
      ...(p.kind === 'plugin' && { applicationCategory: 'DeveloperApplication' }),
      ...(m.image && { image: site + m.image }),
      ...(p.seo && { keywords: p.seo.keywords.join(', ') }),
      ...(repo && { sameAs: [repo] }),
      // An MIT-licensed product is free to install: say so, since Google asks for a price on software.
      ...(openSource && p.kind !== 'site' && { license: 'https://opensource.org/licenses/MIT', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }),
      author: { '@type': 'Person', '@id': `${site}/#person`, name: ME, url: `${site}/` } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Portfolio', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: 'Products', item: site + HOME },
      { '@type': 'ListItem', position: 3, name: p.name, item: url },
    ] },
    // Exactly the questions the page shows (faqHtml), in the same words.
    ...(faq ? [{ '@type': 'FAQPage', '@id': `${url}#faq`, isPartOf: { '@id': `${url}#page` },
      mainEntity: faq.items.map(i => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })) }] : []),
  ];
}

type Manifest = Record<string, { file: string; imports?: string[]; css?: string[] }>;
/** The tags that fetch chunks imported later (the shell's App, a page's own from src/products/load.ts) with the HTML's, not after them: their styles, and they and what they import. What the HTML already asks for is left out. */
function preloads(manifest: Manifest, entries: string[], shell: string) {
  const files = new Set<string>(), css = new Set<string>();
  const add = (key: string) => {
    const chunk = manifest[key];
    if (!chunk) throw new Error(`products-seo: ${key} is not in the build's manifest`);
    if (files.has(chunk.file)) return;
    files.add(chunk.file);
    chunk.imports?.forEach(add);
    chunk.css?.forEach(f => css.add(f));
  };
  entries.forEach(add);
  const fresh = (f: string) => !shell.includes(f);
  return [
    ...[...files].filter(fresh).map(f => `<link rel="modulepreload" crossorigin href="/${f}">`),
    ...[...css].filter(fresh).map(f => `<link rel="stylesheet" crossorigin href="/${f}">`),
  ].join('\n    ');
}

function page(shell: string, m: PageMeta, site: string, graph: object[], root: string, links = '') {
  const url = site + m.path;
  const tags = [
    `<meta name="robots" content="${m.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    `<meta name="author" content="${ME}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${ME}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    ...(site ? [
      `<link rel="canonical" href="${url}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:image" content="${site}${m.image ?? '/og.jpg'}" />`,
      `<meta name="twitter:image" content="${site}${m.image ?? '/og.jpg'}" />`,
      ...(m.noindex ? [] : [ld(graph)]),
    ] : []),
  ].join('\n    ');
  // Function replacements: a string one would read `$&` in the page's text as a pattern.
  return shell
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(m.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(m.description)}" />`)
    .replace('</head>', () => `  ${links}\n    ${tags}\n  </head>`)
    // Without JavaScript nothing lifts the curtain, so it is not shown.
    .replace('<div id="root"></div>', () => `<div id="root">${root}</div>\n    <noscript><style>.pp-curtain{display:none}</style></noscript>`)
    // A product's file sits one folder deeper than the shell, so its assets are addressed from the root.
    .replaceAll('"../', '"/');
}

/** Writes dist/products/index.html and dist/products/<slug>/index.html. Returns the paths that belong in the sitemap. */
export function writeProductPages(dist: string, site: string, builtAt: string) {
  const shell = readFileSync(resolve(dist, 'products/index.html'), 'utf8');
  for (const slot of ['</head>', '<div id="root"></div>']) if (!shell.includes(slot)) throw new Error(`products-seo: ${slot} missing from products/index.html`);
  const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8')) as Manifest;
  rmSync(resolve(dist, '.vite'), { recursive: true });
  const [home, detail, system] = ['home/Home', 'detail/Detail', 'system/System'].map(f => preloads(manifest, ['src/products/App.tsx', `src/products/${f}.tsx`], shell));
  writeFileSync(resolve(dist, 'products/index.html'), page(shell, homeMeta, site, homeData(site, site + HOME, builtAt), homeBody(), home));
  for (const p of products) {
    const m = productMeta(p);
    mkdirSync(resolve(dist, 'products', p.slug), { recursive: true });
    writeFileSync(resolve(dist, 'products', p.slug, 'index.html'), page(shell, m, site, productData(p, m, site, site + m.path, builtAt), productBody(p), detail));
  }
  // the design system's page, and the playground (its own entry, a folder deeper: its assets from the root too)
  mkdirSync(resolve(dist, 'products/system'), { recursive: true });
  writeFileSync(resolve(dist, 'products/system/index.html'), page(shell, systemMeta, site, [], systemBody(), system));
  const playground = resolve(dist, 'products/playground/index.html');
  writeFileSync(playground, readFileSync(playground, 'utf8').replace(/"(?:\.\.\/)+/g, '"/'));
  return [homeMeta, systemMeta, ...real.map(productMeta)].map(m => m.path);
}
