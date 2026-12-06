// The project page (Playhead teardown): every project as one page that scroll plays and takes apart.
// Its stack is either the system data.ts states (the three flagships: the product on top, the
// layers under it) or, for the archive, the product's own panels lifted off its ground. Every
// label on a layer restates data.ts (teardown.test.ts checks it); panels are the scenes' own.
import { archive, projects, type ArchiveItem, type Highlight, type Project } from './data';

export type WorkId = Project['id'] | ArchiveItem['id'];

/**
 * A layer under a flagship's product, drawn as a working piece of it: its name and what it does,
 * then what its plate shows: the parts it holds (tiles), the steps it runs (flow), what it
 * handles (chips) and a line about it (note). Every string restates data.ts.
 */
export type Layer = { name: string; role?: string; items?: string[]; flow?: string[]; chips?: string[]; note?: string };
/** A panel of an archive scene, in the scene's 320 × 200 units, and the title its window shows, if any. */
export type Panel = { x: number; y: number; w: number; h: number; name?: string };

/**
 * Where a chapter's number is pinned. `el`: a part of the product (a data-* hook in its scene),
 * on the top plate or, for the archive, on panel `panel`. `layers`: the plates data.ts names,
 * counted from the product (0) down, so 1 is `layers[0]`; its `el`, if any, is the part of the product that
 * shows the same number, for where the plates lie flat as one picture (All projects).
 */
export type Pin = { el: string; panel?: number } | { layers: number[]; el?: string };
export type Chapter = {
  pin: Pin;
  /** A red line drops through the whole stack as it lands. */
  beam?: boolean;
  /** A before-and-after chapter's to-scale track: the ticks spread across the before (its unit). */
  scale?: string[];
};

export type Teardown = {
  id: WorkId;
  featured: boolean;
  /** The page's display name ("SuperAgent"). */
  name: string;
  /** Its full name in data.ts. */
  full: string;
  headline: string;
  lede: string;
  when: string;
  where: string;
  stack: string[];
  highlights: Highlight[];
  /** The plate under the product (flagships), top first. */
  layers?: Layer[];
  /** The top plate's label (flagships). */
  top?: string;
  /** The archive scene's own windows, lifted off its ground. */
  panels?: Panel[];
  chapters: Chapter[];
};

const FLAGSHIP: Record<Project['id'], Pick<Teardown, 'name' | 'top' | 'layers' | 'chapters'>> = {
  agents: {
    name: 'SuperAgent',
    top: 'React front end',
    layers: [
      { name: 'Go services', role: 'platform core', flow: ['Create', 'Version', 'Deploy'], note: 'Versioning built in from day one' },
      { name: 'Python', role: 'agent runtime', chips: ['chat interface', 'semantic search', 'Slack integration'], note: 'Custom AI assistants' },
      { name: 'Deployment targets', items: ['CI/CD pipelines', 'Slack channels and threads', 'Jira automation', 'in-platform chat'] },
    ],
    chapters: [
      { pin: { el: '[data-live]' } },
      { pin: { el: '[data-ten]' }, beam: true, scale: ['Day 1', 'Day 2'] },
      { pin: { layers: [3] }, beam: true },
      { pin: { layers: [1, 2] } },
    ],
  },
  'partner-ops': {
    name: 'Dineout',
    top: 'React microfrontend',
    layers: [
      { name: 'OpenSearch', chips: ['Real-time booking', 'walk-in visibility'] },
      { name: 'Kafka', role: 'Events stream', flow: ['Kafka', 'OpenSearch'], note: 'Events stream through Kafka into OpenSearch' },
      { name: 'DynamoDB', role: 'source of truth' },
    ],
    chapters: [
      { pin: { el: '[data-bk]' } },
      { pin: { el: '[data-sup]' } },
      { pin: { layers: [3, 2, 1] }, beam: true },
      { pin: { el: '[data-exp]' } },
    ],
  },
  'llm-server': {
    name: 'Multi-LLM API',
    top: 'single FastAPI contract',
    layers: [
      { name: 'FastAPI', items: ['Streaming responses', 'image input and output', 'Pydantic'] },
      { name: 'Jinja2 prompt generation', role: 'Multi-step AI flows', note: 'for reliable outputs' },
      { name: 'LangChain and LangGraph agents', role: 'tuned RAG pipeline', chips: ['LangChain', 'LangGraph', 'RAG'] },
      { name: 'LLM providers', items: ['OpenAI', 'Anthropic', 'Llama', 'HuggingFace'] },
    ],
    chapters: [
      { pin: { layers: [4], el: '[data-four]' }, beam: true },
      { pin: { el: '[data-out]' } },
      { pin: { layers: [2] } },
      { pin: { layers: [3] } },
    ],
  },
};

// The windows each archive scene draws (components/archive/scenes), and the part each result is pinned to.
const ARCHIVE: Record<ArchiveItem['id'], Pick<Teardown, 'panels' | 'chapters'>> = {
  notify: {
    panels: [{ x: 14, y: 14, w: 130, h: 172, name: 'NEW UPDATE' }, { x: 152, y: 14, w: 154, h: 172, name: 'PARTNERS' }],
    chapters: [{ pin: { el: '[data-reach]', panel: 1 } }, { pin: { el: '[data-send]', panel: 0 } }],
  },
  booking: {
    panels: [{ x: 14, y: 14, w: 292, h: 124, name: 'booking #4821' }, { x: 14, y: 146, w: 292, h: 40 }],
    chapters: [{ pin: { el: '[data-tx]', panel: 1 } }, { pin: { el: '[data-paid]', panel: 1 } }],
  },
  react19: {
    panels: [{ x: 14, y: 14, w: 184, h: 124, name: 'package.json' }, { x: 206, y: 14, w: 100, h: 70, name: 'openapi.yaml' },
      { x: 206, y: 92, w: 100, h: 46 }, { x: 14, y: 146, w: 292, h: 40 }],
    chapters: [{ pin: { el: '[data-ver]', panel: 0 } }, { pin: { el: '[data-gen]', panel: 3 } }, { pin: { el: '[data-tests]', panel: 2 } }],
  },
  xtel: {
    panels: [{ x: 14, y: 14, w: 292, h: 100, name: 'contract_2025.docx' }, { x: 14, y: 122, w: 292, h: 64 }],
    chapters: [{ pin: { el: '[data-x8]', panel: 0 } }, { pin: { el: '[data-check]', panel: 1 } }, { pin: { el: '[data-bar]', panel: 0 } }],
  },
  etl: {
    panels: [{ x: 14, y: 14, w: 292, h: 112, name: 'workflow · partner_sync' }, { x: 14, y: 134, w: 292, h: 52 }],
    chapters: [{ pin: { el: '[data-pub]', panel: 0 } }, { pin: { el: '[data-lock]', panel: 1 } }],
  },
  catalog: {
    panels: [{ x: 14, y: 14, w: 128, h: 172, name: 'CATALOG' }, { x: 150, y: 14, w: 156, h: 172, name: 'SHARE · sales_2023' }],
    chapters: [{ pin: { el: '[data-share]', panel: 1 } }, { pin: { el: '[data-role]', panel: 1 } }],
  },
  wpf: {
    panels: [{ x: 14, y: 14, w: 292, h: 172, name: 'MainWindow.xaml' }],
    chapters: [{ pin: { el: '[data-frame]', panel: 0 } }, { pin: { el: '[data-tech]', panel: 0 } }],
  },
  telemetry: {
    panels: [{ x: 14, y: 14, w: 292, h: 118, name: 'TRACE · GET /catalog' }, { x: 164, y: 142, w: 142, h: 44 }, { x: 14, y: 142, w: 142, h: 44, name: 'ROOT CAUSE' }],
    chapters: [{ pin: { el: '[data-less]', panel: 2 } }, { pin: { el: '[data-alert]', panel: 1 } }],
  },
  i18n: {
    panels: [{ x: 34, y: 14, w: 252, h: 172, name: 'resources.resx' }],
    chapters: [{ pin: { el: '[data-mark]', panel: 0 } }],
  },
  weather: {
    panels: [{ x: 14, y: 14, w: 188, h: 172, name: 'FORECAST' }, { x: 210, y: 14, w: 96, h: 172, name: 'RESULTS' }],
    chapters: [{ pin: { el: '[data-ours]', panel: 1 } }],
  },
};

/** Flagships first, then the archive, newest first: the order Next and Previous walk. */
export const TEARDOWNS: Teardown[] = [
  ...projects.map((p): Teardown => Object.assign({
    id: p.id, featured: true, full: p.company, headline: p.headline, lede: p.summary,
    when: p.dates, where: p.loc, stack: p.stack, highlights: p.highlights,
  }, FLAGSHIP[p.id])),
  ...archive.map((a): Teardown => Object.assign({
    id: a.id, featured: false, name: a.name, full: a.name, headline: a.note, lede: '',
    when: a.year, where: a.ctx, stack: a.stack.split(', '), highlights: a.highlights,
  }, ARCHIVE[a.id])),
];

export const teardownOf = (id: WorkId) => TEARDOWNS.find(t => t.id === id)!;
export const ARCHIVE_IDS = archive.map(a => a.id);
export const ALL_IDS = TEARDOWNS.map(t => t.id);
/** A project's id from its name in data.ts (find-in-page hands over a Breakdown). */
export const idOfName = (name: string) => TEARDOWNS.find(t => t.full === name)?.id;
