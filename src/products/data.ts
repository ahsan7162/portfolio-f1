import { ROW_STATES } from './stage/jiraRowData';
import { MW_DIFF } from './stage/mwData.gen';
import { OUI_GROUPS, OUI_OPENUI } from './stage/oui/catalog.gen';
import { ASK_COPY, CI_TEXT } from './stage/oui/copy';
import { DOCUMENT_TEMPLATES, fillTemplate } from './stage/mdTemplates';
import { PR_RUNS } from './stage/prData.gen';
import { MORNING, OPEN, PR } from './stage/prSample';
import { AROUND, kindName, PART_SOURCES } from './stage/dash';
import { OUI_UNDRAWN, type LiveName } from './stage/names';
import { LIFTS } from './lifts';
import type { Product } from './types';
import { pages } from './pages';

const pr = '/products-media/pr-dashboard';
const jira = '/products-media/jira-board';
const usage = '/products-media/usage-explorer';
const openui = '/products-media/openui-live-replies';
const dash = '/products-media/bb-dashboards';
/** 0.2's pictures: the plugin's own renderer, photographed in its preview (motion-lab/bbd-v020-live). */
const v020 = `${dash}/v020`;
const shot = (name: string, alt: string, height: number, width = 1600) => ({ src: `${v020}/${name}.jpg`, alt, width, height });
/** The agent runs dashboard under one look, 1600 x 1010. */
const runs = (look: string, alt: string) => shot(look ? `runs-${look}` : 'runs', alt, 1010);
/** A dashboard in the player's Style step, 1600 x 1008. */
const styled = (name: string, alt: string) => shot(`style-${name}`, alt, 1008);
const mw = '/products-media/markwright';
/** 0.6's own windows, photographed in bb with one small project, Orbit 2.0 (motion-lab/products-directions/markwright/v06). */
const mw6 = `${mw}/v06`;

// PR Dashboard's replay: the morning in prSample.ts, and what the plugin's own code made of it for every setting
// (prData.gen.ts). An event that never alerted says why, from the rules the plugin applied.
const onOff = (b: string) => (b === '1' ? 'On' : 'Off');
const repoOf = (n: number) => OPEN.find(g => g.prs.some(p => p.number === n))!.repo;
const prRuns = Object.fromEntries(Object.entries(PR_RUNS).map(([key, checks]) => {
  const [flags, ignore, every] = key.split('|');
  const skipped = Object.fromEntries(MORNING.events.flatMap((e, i) => {
    const alerted = checks.some(c => c.alerts.some(a => a.headline.startsWith(e.fails ? 'CI failing' : `${e.who} commented`) && a.headline.endsWith(`#${e.pr}`)));
    if (alerted) return [];
    const why = 'bot' in e ? 'a bot' : e.who === PR.author ? 'your own' : e.who === ignore ? 'ignored' : e.fails ? 'notifyCi is off' : 'notifyComments is off';
    return [[i, why]];
  }));
  return [[onOff(flags[0]), onOff(flags[1]), ignore, every].join('|'), { checks, skipped }];
}));
const cfg = (key: string) => `bb plugin config bb-github-pr-dashboard set ${key} {}`;

/** OpenUI Live Replies components for its wall: the ones that read at card size, each drawn from its own example. */
const OUI_WALL = ['Decision', 'Pipeline', 'Gauge', 'Board', 'Quiz', 'Heatmap', 'Roadmap', 'Diff', 'Estimate', 'Calendar', 'Funnel', 'Tests',
  'Flashcards', 'Treemap', 'Timer', 'Benchmark', 'CalendarHeatmap', 'Plan', 'Coverage', 'Swatches', 'Waterfall', 'PullRequest', 'Rating', 'Timeline'];
/** What floats around a dashboard on the orbit: four other parts that kind of dashboard could hold, named by their kind. */
const around = (key: string) => AROUND[key].map((p) => ({
  title: kindName(p),
  media: { live: `dash-part:${key}.${p.id}` as LiveName, alt: `${'title' in p && p.title ? p.title : 'Tiles'}, a ${kindName(p).toLowerCase()} the same dashboard could also hold` },
}));

/** Each dashboard's signature panel: what its orbit card shows, and where on the wall that card lands. */
const SIGNATURE: Record<string, string> = { sales: 't', branch: 'k', bench: 'd', orders: 'f', pricing: 'w' };
/**
 * bb Dashboards panels for its wall, taken from each dashboard in turn so one dashboard's never sit side by side, with
 * the signature panels first: dealt into the rows they then sit near the middle, where the orbit's cards land.
 * Tabs and callouts are strips, not panels.
 */
const DASH_WALL = (() => {
  const each = Object.entries(PART_SOURCES).map(([key, d]) =>
    d.parts.filter((p) => p.kind !== 'tabs' && p.kind !== 'callout').sort((a, b) => Number(b.id === SIGNATURE[key]) - Number(a.id === SIGNATURE[key])).map((p) => ({ key, d, p })));
  return Array.from({ length: Math.max(...each.map((e) => e.length)) }, (_, i) => each.map((e) => e[i])).flat().filter(Boolean).map(({ key, d, p }) => ({
    title: d.title,
    media: { live: `dash-part:${key}.${p.id}` as LiveName, alt: `${'title' in p && p.title ? p.title : 'The headline numbers'}, a panel from the ${d.title} dashboard` },
  }));
})();

export const products: Product[] = [
  {
    slug: 'bb-dashboards',
    brand: '#8A68F5',
    name: 'bb Dashboards',
    lines: ['bb', 'Dashboards'],
    kind: 'plugin',
    year: 2026,
    facts: ['for bb', 'any agent', 'v0.2', 'MIT'],
    line: 'Ask any agent in bb for any kind of dashboard and keep it: Claude, Codex, Qwen, DeepSeek or any open model you run there.',
    hook: 'Ask once. Keep the dashboard.',
    hint: 'Filter it and recolour it, then press Edit and click the chart. Only the edit costs a model call.',
    stack: ['TypeScript', 'React', 'OpenUI Lang', 'MCP', 'Zod'],
    stage: 'dash-demo',
    icon: 'LayoutDashboard',
    pieces: true,
    featured: true,
    seo: {
      title: 'bb Dashboards: AI Dashboards You Keep, a Plugin for bb',
      description: 'Ask an agent for a dashboard and keep it. It opens in bb’s side panel, answers filters with no model call and refreshes its own live data. MIT licence.',
      keywords: ['AI dashboards', 'OpenUI Lang', 'bb plugin', 'live data', 'no model call', 'MCP'],
    },
    thumb: `${dash}/thumb.jpg`,
    links: [
      { label: 'GitHub', href: 'https://github.com/ahsan7162/bb-plugin-dashboards' },
      { label: 'bb', href: 'https://getbb.app' },
      { label: 'OpenUI', href: 'https://www.openui.com' },
    ],
    blocks: [
      {
        type: 'orbit',
        label: 'What you can ask',
        head: 'Ask for a dashboard of',
        examples: [
          {
            word: 'this week’s sales', title: 'Harbor Coffee, weekly sales',
            ask: 'Build me a dashboard of this week’s sales.',
            media: { live: 'dash:sales', alt: 'A weekly sales dashboard: tiles for revenue, orders, average order value and new customers, revenue by week as an area, orders by week as columns, and revenue by product as bars' },
            card: { live: 'dash-part:sales.t', alt: '' },
            around: around('sales'),
            caption: 'A prompt becomes a checked, saved dashboard that refreshes itself. A second ask added the orders chart.',
          },
          {
            word: 'this branch', title: 'This branch',
            ask: 'Make a dashboard for this branch: its commits since main and the changed files. Keep it refreshing.',
            media: { live: 'dash:branch', alt: 'A branch dashboard that refreshes itself: the commits as a line of nodes, tiles for commits, checks passed as a strip of blocks, files reviewed as a progress bar and lines added, and a treemap of lines changed by file' },
            card: { live: 'dash-part:branch.k', alt: '' },
            around: around('branch'),
            caption: 'Reads the branch’s commits and changed files, and refreshes itself while you work.',
          },
          {
            word: 'a benchmark', title: 'Latency benchmark',
            ask: 'Read bench/results.json and compare p50 and p95 latency per endpoint with the previous run, worst regressions first.',
            media: { live: 'dash:bench', alt: 'A benchmark dashboard: p95 per endpoint as bars with the difference from the previous run marked, a heatmap of p95 over the last eight runs, and a tile for each of the four worst regressions' },
            card: { live: 'dash-part:bench.d', alt: '' },
            around: around('bench'),
            caption: 'Reads a results file and shows p50 and p95 per endpoint against the previous run, worst regressions first.',
          },
          {
            word: 'open orders', title: 'Open orders',
            ask: 'Using the shop connection, build a board of open orders, with a list I can click for details.',
            media: { live: 'dash:orders', alt: 'A board of open orders: tabs with counts, a note about orders on hold, the order list with one order picked and its details in a drawer, and a funnel of how far today’s orders got' },
            card: { live: 'dash-part:orders.f', alt: '' },
            around: around('orders'),
            caption: 'Reads a read-only tool of an MCP connection, refreshes on a timer with no model call, and gives a list you can click.',
          },
          {
            word: 'a what-if', title: 'Café pricing, what-if',
            ask: 'Build a small pricing tool for a café: sliders for the price of a coffee, cups sold per day and monthly rent, showing monthly profit and how many cups a day it takes to break even.',
            media: { live: 'dash:pricing', alt: 'A café pricing tool: sliders for price, cups a day and rent with the profit and break-even they give, a waterfall from revenue to profit, and two gauges for cups a day and the day the rent is paid off' },
            card: { live: 'dash-part:pricing.w', alt: '' },
            around: around('pricing'),
            caption: 'Sliders set the numbers and the program computes the profit, with no data source at all.',
          },
        ],
        wall: {
          head: 'Tiles, trends, funnels and goals: the parts of a dashboard.',
          cards: DASH_WALL,
        },
      },
      {
        type: 'lift',
        label: 'Why',
        head: ['A chart in a reply', 'scrolls away.', 'A dashboard stays,', 'and answers without the model.'],
        counts: [
          { value: '1', label: 'model turn' },
          { value: '3', label: 'model turns, one question' },
          { value: '1', label: 'dashboard, saved' },
          { value: '0', label: 'model calls to filter it' },
        ],
        ask: 'How are sales this week?',
        days: ['Monday', 'Tuesday', 'Wednesday'],
        body: 'Asking the agent the same question each day costs a model turn and the time to rebuild the answer. bb Dashboards is a bb plugin that saves what the agent builds, opens it in the side panel, and answers filters and drill-down at once.',
        points: [
          'Turns a prompt into a saved dashboard in its own side-panel tab',
          'Keeps its versions, and the newest 100 can be restored',
          'Filters, tabs, search and drill-down need no model call',
          'Loads live data and refreshes it without the agent',
          'Lists every dashboard on a Dashboards page',
          'Read-only by design: a dashboard has no way to write',
        ],
      },
      {
        type: 'build',
        label: 'Box and Text',
        head: 'It builds the parts it needs.',
        body: 'Two plain blocks the agent arranges over your data and styles with the dashboard’s own CSS. A part you can pick writes a variable the rest of the dashboard reads.',
        title: 'openui-lang',
        code: [
          'Box("grid", @Each(courts, "c",',
          '  Box("court", [Box("fill", [], null, null,',
          '      {h: c.booked + "%"}),',
          '    Text("name", c.name),',
          '    Text("pct", c.booked, "percent")],',
          '  $picked, c.name)))',
        ].join('\n'),
        media: { live: 'dash-box:courts', alt: 'Four courts seen from above, built from Box and Text, each filled as far as it is booked today; picking one writes $picked and the hours chart under them follows' },
        caption: 'Pick a court: the pick writes `$picked`, and the hours follow.',
      },
      {
        type: 'player',
        label: 'How one gets built',
        head: 'From a sentence to a dashboard you keep.',
        window: { title: 'Agent runs, this week', tools: ['Edit', 'Colours', 'What changed', 'Export', 'Full page'] },
        steps: [
          { kind: 'ask', tab: 'Ask', line: 'Say what you want in one sentence, to any agent in bb.', ask: 'Build a dashboard of this week’s agent *runs*, *spend* and *cost per run*' },
          {
            kind: 'read', tab: 'Read', line: 'The agent finds each number in the data you connected.',
            items: [{ name: 'Runs', via: 'field status' }, { name: 'Spend', via: 'field cost' }, { name: 'Cost per run', via: 'no such field', missing: true }],
            source: { mark: 'log', name: 'runs.jsonl', note: 'a file you connected' },
          },
          { kind: 'work', tab: 'Work out', line: 'What the data lacks, a formula in the program works out.', title: 'Formula', text: 'perRun = @Round(\n  spend / runs, 2)\n\n0.32', fills: 'formula' },
          {
            kind: 'build', tab: 'Build', line: 'Each part appears as its line of the program arrives.',
            lines: ['root = Dashboard([…])', 'Kpi("Runs", …)', 'Kpi("Spend", …)', 'Kpi("Cost per run", …)', 'Kpi("Budget used", …)', 'Kpi("Runs that finished", …)', 'TimeSeries(days, …)', 'Sunburst(tokens, …)', 'Heatmap(day, hour, …)', 'Log(lines, …)'],
            media: runs('', 'A jet black dashboard of agent runs and cost in one purple: a solid tile for 1,284 runs, four more numbers and a budget bar, spend by agent as solid stacked areas, a sunburst of where tokens go, a heatmap of when runs start, and a live log'),
            parts: [
              { x: 0.02, y: 0.0211, w: 0.282, h: 0.198 }, ...[0.3104, 0.4798, 0.6493, 0.8188].map(x => ({ x, y: 0.0211, w: 0.1612, h: 0.198 })),
              { x: 0.02, y: 0.2535, w: 0.4758, h: 0.734 }, { x: 0.5042, y: 0.2535, w: 0.2338, h: 0.3604 }, { x: 0.7462, y: 0.2535, w: 0.2338, h: 0.3604 }, { x: 0.5042, y: 0.6271, w: 0.4758, h: 0.3604 },
            ],
          },
          {
            kind: 'change', tab: 'Change', line: 'Point at one part and say what to change. Only that part does.', tool: 'Edit', say: 'Show this as bars', tag: 'v2',
            part: { x: 0.02, y: 0.2535, w: 0.4758, h: 0.734 },
            from: runs('', 'The dashboard before the change: spend by agent as stacked areas'),
            to: shot('runs2', 'The dashboard after the change: spend by agent as stacked bars', 1010),
          },
          {
            kind: 'pick', tab: 'Colour', line: 'Pick your own accent and chart colours. No model call.', title: 'Colours, by you', tool: 'Colours', tag: '0 model calls',
            picks: [
              { name: 'Teal', colour: '#14b8a6', media: runs('teal', 'The changed dashboard, bars and all, with a teal accent') },
              { name: 'Amber', colour: '#f59e0b', media: runs('amber', 'The changed dashboard, bars and all, with an amber accent') },
              { name: 'Pink', colour: '#ec4899', media: runs('pink', 'The changed dashboard, bars and all, with a pink accent') },
            ],
          },
          {
            kind: 'pick', tab: 'Style', line: 'The agent dresses each one to fit its subject, or you name a style.', title: 'Style, by the agent',
            picks: [
              { name: 'Match day', colour: '#2fe36c', title: 'Harbour FC, full time', media: styled('match', 'A match dashboard in black and green: a striped pitch with 3 and 1 set across it, over head to head bars, expected goals and the table') },
              { name: 'Cat’s day', colour: '#ff9ec7', title: 'Mochi, Saturday', media: styled('cute', 'A cat’s day in black and pink: a black cat looking out of a pink tile, the day as a row of pills, 15 hours asleep, three of five treats and one broken vase') },
              { name: 'Server rack', colour: '#35dcff', title: 'Row C, rack 12', media: styled('rack', 'A server rack in black and cyan: twelve units with their load in lamps, the busiest in white, beside power, heat and the log') },
              { name: 'Solar roof', colour: '#ffb20f', title: 'The roof, today', media: styled('solar', 'A solar roof in black and amber: a sun whose rays are the hours, each as long as what the roof made, over where the power goes') },
              { name: 'Boarding pass', colour: '#4c8dff', title: 'Lisbon to Tokyo', media: styled('trip', 'A trip in black and blue: a boarding pass over 70 days on a flap board, spending as tiles and a budget 68% used') },
              { name: 'Record shop', colour: '#ff4b2e', title: 'Records, this week', media: styled('vinyl', 'A record shop in black and red: a record with a groove for each title, as long as it sold, beside six sleeves and the formats') },
            ],
          },
        ],
      },
      {
        type: 'diagrams',
        label: 'Components',
        head: 'Over a hundred parts.',
        count: { value: '104', label: 'parts the agent can place today' },
        names: ['Gauge', 'Radar', 'CalendarHeatmap', 'WordCloud', 'Tree', 'Timeline', 'Steps', 'Board', 'Gantt', 'Countdown', 'Clock', 'Log', 'Collapsible', 'SparkCard', 'Rings', 'LiquidGauge', 'Bullet', 'Counter', 'Compare', 'Meter', 'Icon', 'Sunburst', 'CirclePack', 'Chord', 'Bump', 'Streamgraph', 'Ridgeline', 'Rose', 'Waffle', 'Candlestick', 'Network', 'People', 'Podium', 'Agenda', 'Hero', 'Quote', 'Tiles', 'Bento'],
        shapes: [
          { name: 'Podium', shape: 'podium' },
          { name: 'Candlestick', shape: 'candles' },
          { name: 'Rose', shape: 'rose' },
          { name: 'Streamgraph', shape: 'stream' },
          { name: 'Sunburst', shape: 'sunburst' },
        ],
        tiles: [
          { name: 'Gauge', big: true, draw: { kind: 'gauge' } },
          { name: 'Waffle', draw: { kind: 'waffle' } },
          { name: 'Rings', tone: 'ink', draw: { kind: 'rings' } },
          { name: 'Countdown', wide: true, draw: { kind: 'countdown' } },
          { name: 'Gantt', wide: true, draw: { kind: 'gantt' } },
          { name: 'Candlestick', wide: true, draw: { kind: 'candles' } },
          { name: 'Bump', wide: true, draw: { kind: 'bump' } },
        ],
      },
      {
        type: 'feeds',
        label: 'Live data',
        head: 'It keeps itself current.',
        body: 'A watched file, a web address you added, and a history that keeps the trend. A refresh costs no model call.',
        title: 'Harbor Coffee, today',
        tag: '0 model calls',
        feeds: [
          { source: 'sales.csv', note: 'A file. Refreshes when it is saved.', tile: 'Revenue', value: 2318, by: [40, 130] },
          { source: 'api.example.com/orders', note: 'A web API. HTTPS GET only, 1 MB cap.', tile: 'Open orders', value: 14, by: [-2, 2] },
          { source: 'history', note: 'Keeps each value, so a number has a trend.', tile: 'Revenue, last refreshes', value: 12, by: [-1, 4], trend: true },
        ],
      },
      {
        type: 'diagrams',
        label: 'Trust',
        head: 'Built to be trusted.',
        tiles: [
          {
            name: 'Any agent in bb', body: 'Claude, Codex, Qwen, DeepSeek or any open model you run there can build one.', wide: true,
            draw: { kind: 'fan', from: 'One dashboard', to: [{ name: 'Claude', note: 'Claude Code' }, { name: 'Codex', note: 'OpenAI' }, { name: 'Qwen', note: 'open model' }, { name: 'DeepSeek', note: 'open model' }, { name: 'Your own', note: 'any model you run in bb' }] },
          },
          { name: 'Read-only tools', body: 'A dashboard can read what you connected. It has nothing that writes.', draw: { kind: 'tally', rows: [{ name: 'read a file', count: 1 }, { name: 'GET an address', count: 1 }, { name: 'write or delete', count: 0 }] } },
          { name: 'Its style stays inside', body: 'A dashboard’s CSS is scoped and contained. It cannot reach bb or load anything.', draw: { kind: 'contain', outer: 'bb', inner: 'its own CSS', looks: ['runs-pastel', 'runs-editorial', 'runs-mono'].map(n => ({ src: `${v020}/${n}.jpg` })) } },
          {
            name: 'Checked before it saves', body: 'A program that would not draw is refused with the reason, so the agent fixes it.', wide: true,
            // the reason is the plugin's own wording (server/validate.ts)
            draw: {
              kind: 'gate', gate: 'save check', after: 'Saved',
              lines: ['runs = Query("runs", {}, {rows: []}, 30)', 'spend = @Sum(runs.rows.cost)', 'top = Section("This week", [Kpis([', '  Kpi("Spend", spend)])])', 'root = Dashboard([top])'],
              wrong: { line: 3, text: '  Kpi("Spend", spent)])])', why: 'Undefined names: spent.' },
            },
          },
        ],
      },
      {
        type: 'code',
        label: 'What the agent writes',
        note: 'Programs are checked before they are stored, then parsed and drawn by OpenUI’s renderer, never run as JavaScript.',
        title: 'openui-lang',
        parts: true,
        code: [
          'root = Dashboard([top])',
          '$picked = "Court 2"',
          'top = Section("", [Row([',
          '  Card("Booked today", [',
          '    Box("grid", @Each(courts, "c",',
          '      Box("court", [',
          '        Box("fill", [], null, null, {h: c.booked + "%"}),',
          '        Text("name", c.name),',
          '        Text("pct", c.booked, "percent")',
          '      ], $picked, c.name)))',
          '  ], "full", "Pick a court")',
          '])])',
          'courts = [',
          '  {name: "Court 1", booked: 92}, {name: "Court 2", booked: 64},',
          '  {name: "Court 3", booked: 31}, {name: "Court 4", booked: 78}',
          ']',
        ].join('\n'),
      },
      {
        type: 'turntable',
        label: 'Any kind',
        head: 'Any kind of dashboard.',
        body: 'Name a subject and a style. Six that share nothing but the plugin.',
        lead: 'You ask your agent for',
        items: [
          { name: 'Sporty', ask: 'last night’s match, seen from above', note: 'Players and passes are Boxes on a pitch of CSS, thicker where a pair passed more', lifts: LIFTS.match, media: shot('kind-match', 'A football dashboard drawn on a pitch in low sun: eleven numbered players joined by their passes, three goals curving into the net, a slim 3 1 score and who had the push along the bottom', 1210, 1920) },
          { name: 'Cute', ask: 'my cat’s day, like a picture book', note: 'A mark for each of her 24 hours, and a cat drawn with clip-paths in the theme’s CSS', lifts: LIFTS.cute, media: shot('kind-cute', 'A pastel picture-book page: a ginger cat asleep on a lilac cushion under an arch of 24 marks, beside her sleep, treats, one vase and the week’s zoomies', 1210, 1920) },
          { name: 'Techy', ask: 'rack 12 as an old amber terminal', note: 'Hairline traces cut from CSS, a tick for each minute of power from Box, and a Log', lifts: LIFTS.rack, media: shot('kind-rack', 'A server rack dashboard in thin amber lines on black: twelve units with their load traces, one bracketed at 83%, beside a dial of the last hour’s power and a log', 1210, 1920) },
          { name: 'Solar', ask: 'the roof’s day as a calm sky', note: 'The day’s output is one curve cut from CSS, with the sun on it at ten past two', lifts: LIFTS.solar, media: shot('kind-solar', 'A solar roof dashboard in a hazy blue to peach sky: a large light 18.4, the sun riding the day’s curve, and four frosted cards for the battery, house and grid', 1210, 1920) },
          { name: 'Travel', ask: 'our Tokyo trip, like an old engraving', note: 'A globe of hatched clip-paths with the great circle in red, and a budget typeset from Text', lifts: LIFTS.trip, media: shot('kind-trip', 'A trip dashboard engraved on ivory paper: a hatched globe with a red route from Lisbon to Tokyo, a postmark, and the budget set as a ledger with dotted leaders', 1210, 1920) },
          { name: 'Record shop', ask: 'the record shop’s week on a turntable', note: 'Wood, vinyl and brass from CSS gradients; each title’s band on the record is as wide as it sold', lifts: LIFTS.vinyl, media: shot('kind-vinyl', 'A record shop dashboard as a turntable on walnut: a record with a terracotta label, a brass tonearm, two lit meters for formats and a card of the week’s titles', 1210, 1920) },
        ],
      },
      {
        type: 'specs',
        label: 'Before you install',
        rows: [
          { name: 'bb', value: '0.49 or later', note: 'Plugin SDK 0.6.132 or later.' },
          { name: 'Agent', value: 'Any agent provider in bb', note: 'Tried so far with the Claude Code provider.' },
          { name: 'Git and pull requests', value: 'bb’s built-in plugins', note: 'Git and GitHub pull request status, for those sources.' },
          { name: 'View, filter, refresh', value: 'No model call' },
          { name: 'Change, Edit, AskAgent', value: 'One agent turn each', note: 'Each change, Edit request, AskAgent click or agent-source refresh.' },
        ],
      },
      {
        // no label: the questions sit under the requirements, the first four shown
        type: 'faq',
        show: 4,
        items: [
          { q: 'Can a dashboard change my data?', a: 'No. A dashboard has no way to write, and only MCP tools the server marks read-only can be called. That mark is the server’s own claim, so read-only credentials are the real guarantee.' },
          { q: 'Is an approved script sandboxed?', a: 'No. A script runs only after you read and approve its exact text, but approval is not a sandbox: the script can do anything your user account can. An agent allowed to run shell commands could also approve one without the dialog.' },
          { q: 'Where has it been tested?', a: 'On macOS. Windows, Linux and installing from git are untested, and script sources are not supported on Windows.' },
          { q: 'What costs a model call?', a: 'Building or changing a dashboard is an agent turn. Filters, tabs, search, drill-down, colours, old versions and refreshing a declared source cost none. Data only the agent can reach is refreshed by asking the agent, one turn per refresh.' },
          { q: 'Does anything leave my machine?', a: 'Nothing the plugin keeps leaves your machine, and it has no telemetry of its own. Secrets are stored only in the operating system’s secure store.' },
          { q: 'Which agents can build one?', a: 'Any agent provider in bb: the plugin gives each one the same skill and tools, whether the model is Claude, Codex, Qwen, DeepSeek or another open model. So far it has been run for real with the Claude Code provider only.' },
          { q: 'How many versions are kept?', a: 'The newest 100, to view or restore in the panel. A save past that deletes the oldest for good.' },
          { q: 'Can I export or share a dashboard?', a: 'Export saves a version as a static web page you can send. The snapshot uses the system font, and it does not refresh.' },
          { q: 'Can a dashboard’s CSS change bb?', a: 'No. A dashboard’s CSS is renamed, scoped to the dashboard’s content and contained, so it cannot reach bb, the header or the plugin’s controls, and nothing in it can load anything.' },
          { q: 'Where do the typefaces come from?', a: 'They are bundled with the plugin: Archivo, Bricolage Grotesque, Fraunces, Space Grotesk and JetBrains Mono, Latin characters only. Nothing is fetched from outside.' },
        ],
      },
      {
        type: 'get',
        label: 'Install',
        note: 'Installs from its GitHub repository.',
        via: { kind: 'command', command: 'bb plugin install git:https://github.com/ahsan7162/bb-plugin-dashboards.git@v0.2.0' },
      },
    ],
  },
  {
    slug: 'markwright',
    brand: '#2F81F7',
    name: 'Markwright',
    lines: ['Markwright'],
    kind: 'plugin',
    year: 2026,
    facts: ['for bb', 'v0.6', 'MIT'],
    line: 'Review and edit the files your agents write.',
    hook: 'Your agents write. You decide.',
    hint: 'Tick a box, or type / on an empty line, and watch the file it writes.',
    stack: ['TypeScript', 'React', 'Tiptap 3', 'ProseMirror', 'highlight.js'],
    stage: 'md-demo',
    icon: 'FileText',
    featured: true,
    thumb: `${mw}/thumb.jpg`,
    share: `${mw}/share.jpg`,
    seo: {
      title: 'Markwright for bb: Edit Markdown, Excel and Word Files',
      description: 'A free bb plugin. See what your agent changed in Markdown, sheets, Word files and slides, fix it by hand, and undo what you don’t want.',
      keywords: ['bb plugin', 'Markdown', 'Excel', 'Word', 'PowerPoint', 'JSON', 'SQLite', 'templates'],
    },
    links: [
      { label: 'GitHub', href: 'https://github.com/ahsan7162/markwright' },
      { label: 'bb’s store', href: 'https://getbb.app/marketplace/markwright' },
    ],
    blocks: [
      {
        type: 'follow',
        label: 'Seven kinds of files',
        ask: 'The launch moves to March 21. Update everything.',
        mark: '21',
        near: {
          files: [
            { file: 'launch-plan.md', kind: 'markdown', src: [`${mw6}/near-plan-14.avif`, `${mw6}/near-plan-21.avif`], w: 616, h: 371, x: 347.2, y: 196, digits: [17.5, 18] },
            { file: 'launch-budget.xlsx', kind: 'sheet', src: [`${mw6}/near-sheet-14.avif`, `${mw6}/near-sheet-21.avif`], w: 616, h: 371, x: 347.2, y: 196, digits: [16, 17] },
            { file: 'press-release.docx', kind: 'word', src: [`${mw6}/near-word-14.avif`, `${mw6}/near-word-21.avif`], w: 616, h: 371, x: 347.2, y: 196, digits: [17.8, 18] },
            { file: 'launch-deck.pptx', kind: 'slides', src: [`${mw6}/near-present-14.avif`, `${mw6}/near-present-21.avif`], w: 1600, h: 900, x: 869.7, y: 459.4, digits: [218.7, 212] },
          ],
          marks: { src: `${mw6}/near-marks-21.avif`, alt: 'The launch plan in Markwright, close up: the line with March 14 is red and struck through, and under it the line with March 21 is green' },
        },
        files: [
          {
            file: 'launch-plan.md', kind: 'markdown', src: `${mw6}/plan.avif`, alt: 'A launch plan open in Markwright. The old line, March 14, is red and struck through; the new one, March 21, is green, with Keep and Undo above them',
            at: { x: 0.367, y: 0.6498, size: 15 }, look: { wdth: 100, wght: 700, colour: '#f3f2ee' }, around: ['March ', '. It brings'],
            head: 'Keep the change, or undo it',
          },
          {
            file: 'launch-budget.xlsx', kind: 'sheet', src: `${mw6}/sheet.avif`, alt: 'A budget sheet in Markwright with the cell C7 selected: launch day, Mar 21. A bar says the file was changed, with See what changed and Undo',
            at: { x: 0.3619, y: 0.5474, size: 14.7 }, look: { wdth: 92, wght: 440, colour: '#f3f2ee' }, around: ['Mar ', ''],
            head: 'See what changed in a sheet',
            acts: [{ press: [0.3854, 0.1134], src: `${mw6}/sheet-diff.avif` }, { press: [0.43, 0.3715], to: [0.55, 0.5548], src: `${mw6}/sheet-sum.avif` }],
          },
          {
            file: 'press-release.docx', kind: 'word', src: `${mw6}/word.avif`, alt: 'A Word document in Markwright. In its first line 14 is struck out and 21 is added; beside the page both changes can be accepted or rejected',
            at: { x: 0.2641, y: 0.5399, size: 16 }, look: { wdth: 96, wght: 380, colour: '#7fd6a0' }, around: ['March ', ', keeps'],
            head: 'Accept edits in a Word file',
            acts: [{ press: [0.8737, 0.5628], src: `${mw6}/word-accepted.avif` }],
          },
          {
            file: 'launch-deck.pptx', kind: 'slides', src: `${mw6}/slides.avif`, alt: 'A slide in Markwright: March 21 in large white letters on purple, selected, with the other slides at the left',
            at: { x: 0.6263, y: 0.6242, size: 73.6 }, look: { wdth: 98, wght: 720, colour: '#ffffff' }, around: ['March ', ''],
            head: 'Fix a slide, then present it',
            acts: [{ press: [0.943, 0.1866], src: `${mw6}/slides-present.avif` }],
          },
          {
            file: 'orbit.config.json', kind: 'json', src: `${mw6}/json.avif`, alt: 'A JSON file in Markwright as a tree, with launch, date, 2027-03-21 picked',
            at: { x: 0.2076, y: 0.4659, size: 13 }, look: { wdth: 92, wght: 460, colour: '#59b571', mono: true }, around: ['2027-03-', ''],
            head: 'See JSON as a tree, or as text',
            acts: [{ press: [0.8475, 0.0367], near: 1.12, src: `${mw6}/json-source.avif` }],
          },
          {
            file: 'orbit.sqlite', kind: 'database', src: `${mw6}/database.avif`, alt: 'A SQLite database in Markwright: the table releases, with the cell 2027-03-21 of Orbit 2.0 picked, marked read-only',
            at: { x: 0.7166, y: 0.5017, size: 12.5 }, look: { wdth: 100, wght: 430, colour: '#f3f2ee' }, around: ['2027-03-', ''],
            head: 'Look inside a SQLite database',
            acts: [{ press: [0.7944, 0.0367], src: `${mw6}/database-structure.avif` }, { press: [0.8562, 0.0367], src: `${mw6}/database-sql.avif` }],
          },
          {
            file: 'launch-day.log', kind: 'log', src: `${mw6}/log.avif`, alt: 'A log in Markwright on launch day, 2027-03-21, with one error and one warning marked and the line Orbit 2.0 is out',
            at: { x: 0.1267, y: 0.6025, size: 13 }, look: { wdth: 92, wght: 460, colour: '#a5a298', mono: true }, around: ['2027-03-', ' 09:00:00'],
            head: 'Find the error in a log',
            acts: [{ press: [0.045, 0.9742], src: `${mw6}/log-error.avif` }],
          },
        ],
        end: 'Seven kinds of files. One place to check them.',
      },
      {
        type: 'duet',
        label: 'You and your agent',
        head: 'Type while it types.',
        body: 'In Markdown, you and an agent can work in one document at the same time. Both changes stay. Where you both changed the same line, you choose.',
        mine: 'Orbit 2.0 works without a connection.',
        theirs: 'Edit on a train, and nothing is lost.',
        both: { mine: 'The beta starts with 200 people', theirs: 'The beta starts with 250 people', why: 'You both changed this line. Nothing is saved until you have chosen.' },
      },
      {
        type: 'ask',
        label: 'Exact places',
        head: 'Point at the cells you mean.',
        body: 'Select cells, a paragraph or a shape and ask. Your agent gets the exact place, so it changes the right thing.',
        file: 'launch-budget.xlsx',
        sheet: 'Budget',
        rows: [
          ['Workstream', 'Owner', 'Planned', 'Spent', 'Left', 'Used'],
          ['Offline sync', 'Ada', '$42,000', '$38,600', '$3,400', '92%'],
          ['Dashboard', 'Lin', '$31,000', '$17,450', '$13,550', '56%'],
          ['Load testing', 'Noor', '$18,000', '$16,900', '$1,100', '94%'],
          ['Docs and guides', 'Sam', '$12,500', '$6,100', '$6,400', '49%'],
          ['Launch video', 'Kai', '$22,000', '$8,250', '$13,750', '38%'],
          ['Launch day', 'Ada', '$9,500', '$2,100', '$7,400', '22%'],
        ],
        start: [5, 2, 5, 4],
        question: 'How much of this can move to load testing?',
        before: ['The launch moves to March 21. Update everything.', 'Done. The new date is in the plan, the budget, the press release, the deck, the settings and the database.'],
        empty: 'Ask for a follow-up',
      },
      {
        type: 'tasks',
        label: 'A plan that runs',
        head: 'Send it one task at a time.',
        body: 'Every open box in a plan has a paper plane. Press it, and the agent does that task, checks it and ticks the box.',
        file: 'launch-plan.md',
        items: [
          { text: 'Freeze the sync protocol', done: true },
          { text: 'Load test with 10k devices', reply: 'Done. 10,000 devices, no lost edits. I ticked its box.' },
          { text: 'Publish the migration guide', reply: 'Done. The guide is in docs/migration.md. I ticked its box.' },
          { text: 'Tell the beta testers', reply: 'Done. The message is ready in drafts/beta.md. I ticked its box.' },
        ],
        empty: 'Your chat with the agent. Press a paper plane.',
      },
      {
        type: 'scenes',
        label: 'Writing by hand',
        scenes: [
          { tab: 'Slash menu', head: 'Type / and pick.', cost: '3 lines added', caption: 'Tables, checklists, callouts, diagrams, formulas and templates. A callout is written as GitHub writes one, and nothing else moves.' },
          { tab: 'Diagrams', head: 'Draw with text.', cost: '8 lines added', caption: 'A Mermaid diagram is a few lines in the file. Edit diagram shows them, and the diagram follows as you type.' },
          { tab: 'Checklists', head: 'Click, don’t type.', cost: '1 line changed', caption: 'A tick in the document is one line in the file: `- [ ]` becomes `- [x]`.' },
        ],
      },
      {
        type: 'saves',
        label: 'Your file stays yours',
        head: 'Fix one line, and git sees one line.',
        body: 'A save writes only what you edited, in the style the file already has. In Excel, Word and PowerPoint files, the parts you never touched are copied over as they are.',
        file: 'rollout-notes.md',
        before: MW_DIFF.before,
        ways: [
          { name: 'Markwright', after: MW_DIFF.markwright },
          { name: 'Written out whole', after: MW_DIFF.rewrite },
        ],
        note: 'One sentence was added. The second way is the same edit, written back by a plain Markdown writer. In a test, 226 of 226 READMEs, changelogs and guides from popular GitHub projects opened and were saved back exactly when nothing was changed.',
      },
      {
        type: 'strike',
        label: 'Privacy',
        lead: 'Your files live on',
        was: 'our server',
        now: 'your own machine',
      },
      {
        type: 'deck',
        label: 'Templates',
        head: 'Seventeen ways to begin, six of them for agents.',
        note: 'A new file offers them all: a README, a postmortem, an AGENTS.md, a skill, a spec in three parts.',
        views: ['Rich', 'Source'],
        cards: DOCUMENT_TEMPLATES.map((t, i) => ({
          title: t.label,
          body: t.description,
          media: { live: `md:tpl-${t.id}` as LiveName, alt: `The ${t.label} template as it opens: ${t.description.toLowerCase()}` },
          source: (t.frontMatter ?? '') + fillTemplate(t.markdown),
          mark: i > 10, // the last six are written for agents
        })),
      },
      {
        type: 'timeline',
        label: 'What is new',
        events: [
          { when: 'November', title: 'Markdown, like a document', body: '0.1: a menu for every block, live diagrams, and saves that leave the rest of the file alone.' },
          { when: '28 December', title: 'Agents in the document', body: '0.4: their changes in green and red, with Keep and Undo, suggestions, notes and history.' },
          { when: '29 December', title: 'Seven kinds of files', body: '0.5 and 0.6: sheets, Word documents, slides, JSON, databases and logs, each with an editor of its own.' },
        ],
      },
      {
        type: 'specs',
        label: 'Which editor fits the job',
        rows: [
          { name: 'Check and correct', value: 'Markwright', note: 'What an agent did to your Markdown, sheets, Word files, slides or JSON.' },
          { name: 'Simple Markdown in bb', value: 'bb’s Docs plugin', note: 'A simple editor by the makers of bb, in the same store.' },
          { name: 'PDFs, pictures and video', value: 'Office Viewer or Doc Review', note: 'Two other plugins in bb’s store. Markwright opens none of these.' },
          { name: 'Code', value: 'bb’s code editor' },
          { name: 'Pivot tables, macros, exact pages', value: 'Excel, Word, PowerPoint', note: 'Markwright keeps them in the file, but can’t edit them.' },
        ],
      },
      {
        type: 'specs',
        label: 'Before you install',
        rows: [
          { name: 'bb', value: '0.49 or later', note: 'The free app Markwright runs in. Ready for macOS; Windows and Linux are in alpha.' },
          { name: 'Edits', value: 'Markdown, sheets, Word, slides, JSON, text and logs', note: '.md .mdx .mdc .xlsx .csv .tsv .docx .pptx .json .jsonl .txt .log' },
          { name: 'Looks into', value: 'SQLite databases', note: 'It never changes them.' },
          { name: 'Account', value: 'None', note: 'No API key and no server of ours. What you send to your agent goes to its provider.' },
          { name: 'Licence', value: 'MIT' },
        ],
      },
      {
        // no label: the questions sit under the requirements, the first four shown
        type: 'faq',
        show: 4,
        items: [
          { q: 'I installed it, and my file still opens in something else. Why?', a: 'When several plugins can open a file, bb takes the first one. Go to Settings, File openers, and pick Markwright for md, xlsx, docx and the others you want. For one file, right-click its link and choose Open with.' },
          { q: 'Can it damage my file?', a: 'Opening a file never changes it. In Markdown, every save is read back before it is written, and a change that would read differently is held until you decide. Before each build about 7,500 edits are made to real documents and read back.' },
          { q: 'Where do I get Keep and Undo?', a: 'On each change in Markdown, while the file is open. Sheets, Word files, slides, JSON and text show one bar instead: see what changed, or undo all of it. Word files also have Accept and Reject for tracked changes.' },
          { q: 'Does anything leave my machine?', a: 'Markwright has no server and no account. Earlier versions, drafts and notes stay in bb’s data folder on your machine. What you put in the chat goes to your agent’s provider, as always.' },
          { q: 'What can’t it edit?', a: 'Pivot tables, macros, SmartArt and equations stay in the file as they are. The older .doc, .xls and .ppt aren’t opened, nor a file with a password or a PDF. A file can be up to 25 MB, a database any size; of a Markdown file over 4 MB you edit one section at a time.' },
          { q: 'Can I still edit the Markdown itself?', a: 'Yes. Source shows the raw text with its own find and replace, also side by side with the page, and Markdown shortcuts work as you type.' },
          { q: 'How do I go back to an earlier version?', a: 'History lists them, with what changed since. It keeps up to 100 versions of a file for 30 days, from the first change Markwright saves or sees.' },
          { q: 'Can I turn a kind of file off?', a: 'Yes, each one, in the plugin’s settings. bb then shows those files itself. An editor’s code is only loaded when you open a file of its kind.' },
        ],
      },
      {
        type: 'get',
        label: 'Install',
        note: 'Run it in a terminal on the machine that runs bb. Then open a file in a thread’s side panel.',
        via: { kind: 'command', command: 'bb plugin install markwright' },
        host: { ask: 'New to bb?', say: 'It is a free app where you run coding agents such as Claude Code and Codex. Get it first, then come back for this line.', label: 'Get bb', href: 'https://getbb.app' },
      },
    ],
  },
  {
    slug: 'pr-dashboard',
    brand: '#3DDC84',
    name: 'PR Dashboard',
    lines: ['PR', 'Dashboard'],
    kind: 'plugin',
    year: 2026,
    facts: ['for bb', 'any agent', 'v0.3', 'MIT'],
    line: 'Always know whose move it is. Then let an agent make it.',
    hook: 'Close the ring on every pull request.',
    hint: 'Open the stuck pull request, press Fix with agent on everything that blocks it, send it to the agent, then merge.',
    stack: ['TypeScript', 'React', 'GraphQL', 'GitHub REST', 'Zod'],
    featured: true,
    stage: 'pr-demo',
    icon: 'GitPullRequest',
    game: true,
    seo: {
      title: 'PR Dashboard: GitHub Pull Request Dashboard Plugin for bb',
      description: 'See why each GitHub pull request is stuck, send failing CI and review comments to an AI agent, and merge, without leaving bb. Free, open-source bb plugin.',
      keywords: ['GitHub pull request dashboard', 'bb plugin', 'AI agent', 'failing CI', 'code review', 'pull request alerts'],
    },
    thumb: `${pr}/thumb.jpg`,
    links: [
      { label: 'GitHub', href: 'https://github.com/ahsan7162/bb-github-pr-dashboard' },
      { label: 'bb', href: 'https://getbb.app' },
    ],
    blocks: [
      {
        type: 'journey',
        label: 'Four stops to a merge',
        open: ['Four stops', 'to a merge'],
        end: ['Nothing', 'in the way'],
        stops: [
          { stop: 'checks', title: 'The error, not the log', body: 'Every check by pipeline and job, the failing ones first, with what went wrong already on the page and its log one press away. Restart the failed ones from here.' },
          { stop: 'review', title: 'Drag, comment, approve', body: 'Code review without leaving bb: press a line of the diff, or drag across a few, to comment on them. Start a review and only you see it until you finish it with a verdict. If the author pushes after that, the pull request turns amber and comes back to you.' },
          { stop: 'comments', title: 'Nobody left waiting', body: 'Unresolved threads come first, each with its code, every reply and whose turn it is. Reply and resolve without opening GitHub.' },
          { stop: 'merge', title: 'Even the last button', body: 'Update the branch, merge it with a method the repository allows, and delete it after. Not ready yet? Merge when ready leaves GitHub to do it once its rules are met. Each asks you to confirm.' },
        ],
      },
      {
        type: 'scenes',
        label: 'Demo',
        scenes: [
          { tab: 'The list', head: 'Which one is stuck?', cost: '2 requests', caption: 'Every row has its ring. Press a tile, like CI failing, and only those pull requests stay. The list costs one GraphQL request for the tab and its counts, and one for every 10 open pull requests.' },
          { tab: 'Your move', head: 'Whose move is it?', cost: '1 more request', caption: 'Your move says what a pull request needs from you in plain words, and Waiting on others what it needs from everyone else. Press a line to go there, and Fix with agent to pick it.' },
          { tab: 'Hand-off', head: 'Hand it to an agent.', cost: '0 writes to GitHub', caption: 'Send to agent writes one prompt and sends it to the bb thread already on the branch, queued if it is busy. bb is asked which thread, not GitHub.' },
          { tab: 'The merge', head: 'The ring closes.', cost: '1 write to GitHub', caption: 'Every 5 minutes the plugin checks your pull requests, so mina-k’s answer arrives as an alert. With nothing in the way, Merge asks you to confirm, then uses a merge method the repository allows.' },
        ],
        turn: {
          tab: 'Your turn',
          head: 'Now you merge one.',
          caption: 'The scenes stop here and the pull request is yours. Each goal ticks when you do it, and the count keeps your keys and clicks.',
          goals: [
            { id: 'pick', text: 'Open the red one and pick a finding' },
            { id: 'send', text: 'Send your picks to the agent' },
            { id: 'merge', text: 'Close its ring and merge it' },
          ],
        },
      },
      {
        type: 'stickers',
        label: 'Every reason it is stuck',
        head: 'Peel it off',
        body: 'Eight things can hold a pull request up. The list names the one that matters most in a word or two, so you never open one to find out why it is waiting. Press them, or drag them away.',
      },
      {
        type: 'replay',
        label: 'Notifications',
        head: 'Every five minutes it looks. You hear only *what changed*.',
        from: MORNING.from,
        to: MORNING.to,
        surfaces: 'pr:alerts',
        events: MORNING.events.map(e => ({ at: e.at, who: e.who, what: `${e.what} on ${repoOf(e.pr)}#${e.pr}` })),
        settings: [
          { id: 'notifyCi', label: 'notifyCi', line: cfg('notifyCi'), options: ['Off', 'On'], now: 'On', run: true },
          { id: 'notifyComments', label: 'notifyComments', line: cfg('notifyComments'), options: ['Off', 'On'], now: 'On', run: true },
          { id: 'ignoreAuthors', label: 'ignoreAuthors', line: cfg('ignoreAuthors'), options: ['', 'ci-helper'], now: '', run: true },
          { id: 'checkEveryMinutes', label: 'checkEveryMinutes', line: cfg('checkEveryMinutes'), options: ['5', '10'], now: '5', run: true },
          { id: 'showToasts', label: 'showToasts', line: cfg('showToasts'), options: ['Off', 'On'], now: 'On' },
          { id: 'showBadge', label: 'showBadge', line: cfg('showBadge'), options: ['Off', 'On'], now: 'On' },
          { id: 'showDesktop', label: 'showDesktop', line: cfg('showDesktop'), options: ['Off', 'On'], now: 'On' },
        ],
        runs: prRuns,
      },
      {
        type: 'run',
        label: 'And the small things',
        head: 'Let it roll',
        items: [
          { part: 'pr:ready', title: 'Draft, then ready', body: 'One press, without leaving bb.' },
          { part: 'pr:find', title: 'Half a word finds it', body: 'Title, number, repository or author.' },
          { part: 'pr:keys', title: 'Hands on the keys', body: 'Down the list, into one, on to the next comment.' },
          { part: 'pr:fold', title: 'Fold what can wait', body: 'A repository you close stays closed.' },
          { part: 'pr:snooze', title: 'Gone until Monday', body: 'Snooze it, and it comes back by itself.' },
          { part: 'pr:new', title: 'What’s new lights up', body: 'Commits pushed since your review come marked.' },
          { part: 'pr:jira', title: 'Jira, one press away', body: 'The key in the title opens the ticket.' },
          { part: 'pr:ask', title: 'Too big to read?', body: 'Have an agent explain it in a new thread.' },
          { part: 'pr:link', title: 'Links land in bb', body: 'A pull request link in a thread opens right here.' },
          { part: 'pr:home', title: 'Back in its place', body: 'Right where you left it, and ready to merge.' },
        ],
      },
      {
        type: 'specs',
        label: 'Before you install',
        rows: [
          { name: 'bb', value: '0.48 or later', note: 'Plugin SDK 0.6.94 or later.' },
          { name: 'GitHub', value: 'An account on github.com', note: 'GitHub Enterprise Server is not supported yet.' },
          { name: 'Sign-in', value: 'Your gh login, or a token', note: 'A classic token needs repo; a fine-grained one needs Pull requests read and write and Checks read, plus Actions write to re-run jobs and Contents write to merge or delete a branch.' },
          { name: 'Requests', value: 'Only for what you open', note: 'One GraphQL request for a tab and one for every 10 open pull requests on it, one for a pull request (again every 30 seconds while its checks run), two for its Files tab, and one per alert check.' },
          { name: 'Writes', value: 'Only when you click', note: 'Comments, reviews, edits, re-runs, Viewed ticks, branches and merges. Closing, merging and deleting a branch ask you to confirm.' },
          { name: 'Alerts', value: 'Every 5 minutes, while bb runs', note: 'Kept in the plugin’s storage on your bb server.' },
          { name: 'Phone', value: 'Through Push notifications', note: 'Each check’s headline and pull request title. showDesktop off keeps them on the server.' },
          { name: 'Page weight', value: '46 KB of script, gzipped', note: 'And 13 KB of CSS. An install takes about 11 MB on disk.' },
          { name: 'Licence', value: 'MIT' },
        ],
      },
      {
        // no label: the questions sit under the requirements, the first four shown
        type: 'faq',
        show: 4,
        items: [
          { q: 'How does it sign in?', a: 'By default it uses the GitHub CLI login on the machine running bb, so each person sees their own pull requests. With several gh accounts, a picker on My PRs chooses one. A personal access token works too.' },
          { q: 'Will it ever merge by itself?', a: 'Not unless you ask. Merge shows once every required check is green, no review is missing or asks for changes and GitHub reports nothing in the way, and it asks you to confirm. It is refused if new commits landed after the checks you saw. Merge when ready hands the wait to GitHub’s own auto-merge, and you can cancel it.' },
          { q: 'Will pull request alerts flood me when I install it?', a: 'No. The first check only records where things stand, so alerts start with the next change. Bots and your own comments never alert, and you can add names to ignore.' },
          { q: 'Which agent gets the fix?', a: 'The bb thread already working on the pull request’s branch, whichever agent runs it: Claude, Codex, Qwen, DeepSeek or an open model. It is queued if the thread is busy. With no such thread, bb’s New thread screen opens in the pull request’s project with the prompt filled in, so you choose where it runs.' },
          { q: 'What does the agent see?', a: 'One prompt with the pull request’s link, repository and branch, then each finding you picked in the pull request’s order: a review comment with its file, line and every reply, or a failed job with its errors and its log link. It is asked to say why if a comment is wrong, instead of changing the code.' },
          { q: 'Does anything reach my phone?', a: 'Only through bb’s Push notifications plugin: each check sends one notification with the alert’s headline and the pull request’s title, and it forwards them to registered phones through its push relay (Expo by default). Turn showDesktop off to keep them on your bb server.' },
          { q: 'Does it work with GitHub Enterprise Server?', a: 'Not yet. It needs a GitHub account on github.com.' },
          { q: 'Does hiding a repository mute its alerts?', a: 'No. Hiding a repository in the list does not mute its alerts.' },
        ],
      },
      {
        type: 'get',
        label: 'Install',
        note: 'Or install GitHub PR Dashboard from bb’s plugin store.',
        via: { kind: 'command', command: 'bb plugin install git:https://github.com/ahsan7162/bb-github-pr-dashboard.git@^0.3.0' },
      },
    ],
  },
  {
    slug: 'jira-board',
    brand: '#5AA2FF',
    name: 'Jira Board',
    lines: ['Jira', 'Board'],
    kind: 'plugin',
    year: 2026,
    facts: ['for bb', 'v0.5', 'MIT'],
    line: 'The Jira tickets assigned to you, in one calm list inside bb. Filter it, group it, open a ticket beside it, and move or assign it in place.',
    hook: 'Close the Jira tabs.',
    hint: 'Press J and K to move, Enter to open, S to change the status.',
    stack: ['TypeScript', 'React', 'OAuth + PKCE', 'Atlassian Rovo MCP'],
    featured: true,
    stage: 'jira-demo',
    icon: 'Columns2',
    seo: {
      title: 'Jira Board: Your Jira Cloud Tickets Inside bb, a bb Plugin',
      description: 'Every Jira ticket assigned to you in one list inside bb: filter, group, change status and assign tickets by keyboard. A free, open-source bb plugin.',
      keywords: ['Jira Cloud', 'Jira tickets', 'Jira board', 'bb plugin', 'keyboard shortcuts', 'assign tickets'],
    },
    thumb: `${jira}/thumb.jpg`,
    links: [
      { label: 'GitHub', href: 'https://github.com/ahsan7162/bb-plugin-my-jira' },
      { label: 'bb', href: 'https://getbb.app' },
    ],
    blocks: [
      {
        type: 'scenes',
        label: 'Demo',
        scenes: [
          { tab: 'One list', head: 'One list.', cost: '1 tab', caption: 'Every ticket assigned to you, from every board and epic, in one tab in bb’s rail. Open and Done, 50 to a page.' },
          { tab: 'J and K', head: 'Hands on the keys.', cost: '0 clicks', caption: 'J and K move, Enter opens a ticket beside the list, ] goes to the next one, and U opens its parent: the epic, then the initiative.' },
          { tab: 'Status', head: 'Only the moves you can make.', cost: '1 click', caption: 'S shows only the moves this ticket’s workflow allows. Done takes it out of your open list.' },
          { tab: 'Assign', head: 'The right Alex.', cost: '1 ticket handed off', caption: 'New in 0.5. Search the people Jira lets you assign this ticket to. It assigns by account, not by name, and the ticket leaves your list.' },
        ],
        turn: {
          tab: 'Your turn',
          head: 'Your turn.',
          caption: 'The scenes stop here and the panel is yours. Each goal ticks when you do it, and the count keeps your keys and clicks.',
          goals: [
            { id: 'review', text: 'Open a ticket in review', keys: 'J · K · Enter' },
            { id: 'epic', text: 'Go up to its epic', keys: 'U' },
            { id: 'done', text: 'Move a ticket to Done', keys: 'S' },
            { id: 'search', text: 'Open ACME-160 from search', keys: '/ then the key' },
          ],
        },
      },
      {
        type: 'statement',
        label: 'Why',
        head: 'Your tickets are spread across boards, epics and tabs. Here they are *one calm list* you work through {0} from the keyboard {1}.',
        chips: 'jira:head',
        body: 'Jira Board puts every Jira ticket assigned to you in a My Tickets tab in bb’s rail. Filter it, group it four ways, open a ticket beside it, move it through your workflow and, new in 0.5, hand it to someone else, without opening Jira.',
        points: [
          'New in 0.5: assign or reassign in place',
          'Status chips, a Type menu and search',
          'Group by status, initiative, epic or board',
          'A ticket opens beside the list',
          'Only the moves your workflow allows',
          'Any Jira Cloud site',
        ],
      },
      {
        type: 'chapters',
        label: 'One ticket, start to finish',
        scene: 'jira:chapters',
        chapters: [
          { verb: 'Find it.', pop: 'J and K walk the list' },
          { verb: 'Open it.', pop: 'Beside the list, no Jira tab' },
          { verb: 'Move it.', pop: 'S · To Do allows In Progress or Blocked' },
          { verb: 'Start it.', pop: 'The row follows it to In Progress' },
          { verb: 'Assign it.', pop: 'Two Alex Kims, told apart by email' },
        ],
      },
      {
        type: 'anatomy',
        label: 'Read a row',
        head: 'Every colour on a row means one thing.',
        media: { live: 'jira:row', alt: 'One Jira Board row: a bug, ACME-124, Promo code field clears when the address changes, in the One-page checkout epic, in progress, Highest priority, 35 minutes old' },
        start: 'status',
        parts: [
          { id: 'type', name: 'Type', body: 'Each issue type keeps Jira’s own hue and its own glyph, so a bug reads as a bug before you read a word.', states: ROW_STATES.type },
          { id: 'key', name: 'Key', body: 'In mono, so keys line up down the list. Type one that isn’t listed into search and it offers to open it anyway.' },
          { id: 'title', name: 'Title', body: 'The loudest thing on the row. Everything else steps back, so the list reads top to bottom.' },
          { id: 'parent', name: 'Parent', body: 'A subtask names its task, a task its epic, an epic its initiative. Grouped by board, a ticket no board lists names the parent that put it there.', states: ROW_STATES.parent },
          { id: 'status', name: 'Status', body: 'A ring for each category: empty for to do, half for in progress, filled with a check for done. Click it, or press S, for the moves your workflow allows.', states: ROW_STATES.status },
          { id: 'priority', name: 'Priority', body: 'Highest and High as a tinted tag with their name; Medium, Low and Lowest as the coloured glyph alone, named on hover.', states: ROW_STATES.priority },
          { id: 'age', name: 'Age', body: 'Minutes, then hours, then days, then the date. A ticket from last year shows the year.', states: ROW_STATES.age },
        ],
      },
      {
        type: 'route',
        label: 'Where your data goes',
        head: 'From bb to Atlassian, and nowhere else.',
        stops: [
          { name: 'Your browser', where: 'Connect only', holds: ['Where you sign in with Atlassian'] },
          { name: 'bb', where: 'On your machine', holds: ['The refresh token, in a secret setting', 'The access token, in memory only'] },
          { name: 'Atlassian', where: 'mcp.atlassian.com', holds: ['Its sign-in server', 'Rovo MCP, v2'] },
          { name: 'Your Jira site', where: 'Read by Atlassian, not by bb', holds: ['Jira Cloud'] },
        ],
        never: 'Any other server',
        runs: [
          {
            name: 'Connect',
            hops: [
              { from: 1, to: 2, says: 'Registers itself once, as BB Jira Board: no app to create, and no client secret' },
              { from: 1, to: 0, says: 'Opens Atlassian’s sign-in page, with a PKCE challenge' },
              { from: 0, to: 1, says: 'Atlassian sends you back to bb on localhost, with a one-time code' },
              { from: 1, to: 2, says: 'Swaps the code and its PKCE verifier for a refresh and an access token' },
            ],
          },
          {
            name: 'Every list',
            hops: [
              { from: 1, to: 2, says: 'tools/call searchJiraIssuesUsingJql · assignee = currentUser() AND statusCategory != Done ORDER BY updated DESC · 50 at a time' },
              { from: 2, to: 3, says: 'Rovo MCP runs the search on your site' },
              { from: 2, to: 1, says: 'Your tickets come back, and become rows on your machine' },
            ],
          },
          {
            name: 'A status change',
            hops: [
              { from: 1, to: 2, says: 'getTransitionsForJiraIssue · the moves this ticket’s workflow allows' },
              { from: 1, to: 2, says: 'transitionJiraIssue · the move you picked, sent only when you click' },
              { from: 2, to: 3, says: 'The ticket moves on your site' },
            ],
          },
          {
            name: 'An assignment',
            hops: [
              { from: 1, to: 2, says: 'listJiraIssueAssignableUsers · by issue, so Jira’s permission rules apply' },
              { from: 1, to: 2, says: 'editJiraIssue · assignee set to the account you picked, never a name' },
              { from: 2, to: 3, says: 'The ticket is assigned on your site' },
            ],
          },
        ],
      },
      {
        type: 'tour',
        label: 'Screenshots',
        steps: [
          {
            title: 'Your tickets, one list',
            body: 'Open and Done, with status chips, a Type menu and search beside the tabs. Grouped by status, in workflow order.',
            media: { src: `${jira}/list.jpg`, alt: 'My Tickets in bb: twelve open tickets grouped by status, with chips for In Progress, To Do and In Review', width: 1920, height: 1200 },
            focus: { x: 0.3, y: 0.2, zoom: 1.25 },
          },
          {
            title: 'A ticket beside the list',
            body: 'Its lineage as links, facts, description, subtasks and comments, with Previous, Next and Up to its parent.',
            media: { src: `${jira}/ticket.jpg`, alt: 'ACME-121 open beside the list: its epic and initiative above the title, In Review, High, Jane Doe, and its description', width: 1920, height: 1200 },
            focus: { x: 0.68, y: 0.35, zoom: 1.3 },
          },
          {
            title: 'Only the moves allowed',
            body: 'Click a status, or press S, and Move to offers only what this ticket’s workflow allows.',
            media: { src: `${jira}/move-to.jpg`, alt: 'The Move to strip under ACME-121: Done, Changes needed to In Progress, and Blocked', width: 1920, height: 1200 },
            focus: { x: 0.2, y: 0.76, zoom: 1.5 },
          },
          {
            title: 'Assign the right person',
            body: 'New in 0.5: search the people Jira lets you assign this ticket to. The email tells two Alex Kims apart.',
            media: { src: `${jira}/assign.jpg`, alt: 'The assignee search on ACME-147 with “alex” typed: two Alex Kims with different emails, and Alexandra Ruiz', width: 1920, height: 1200 },
            focus: { x: 0.72, y: 0.55, zoom: 1.45 },
          },
          {
            title: 'Grouped by board',
            body: 'Each ticket under the boards that list it. One no board lists sits on its parent’s board, marked via.',
            media: { src: `${jira}/board.jpg`, alt: 'Tickets grouped by board: Checkout squad, Mobile and Platform, with ACME-125 on Checkout squad via its parent story', width: 1920, height: 1200 },
            focus: { x: 0.4, y: 0.4, zoom: 1.3 },
          },
        ],
      },
      {
        type: 'keys',
        label: 'Keyboard',
        note: 'All eight keyboard shortcuts. They work when the panel has focus, and never while you type in a field.',
        keys: [
          { keys: ['J', 'K'], does: 'Move through the list. With a ticket open, open the next one.' },
          { keys: ['Enter'], does: 'Open the selected ticket.' },
          { keys: ['[', ']'], does: 'Previous and next ticket.' },
          { keys: ['U'], does: 'Up to the open ticket’s parent.' },
          { keys: ['S'], does: 'Change the status of the selected ticket.' },
          { keys: ['/'], does: 'Search.' },
          { keys: ['Esc'], does: 'Close a menu, then the ticket, then clear search.' },
          { keys: ['?'], does: 'Show or hide the list of shortcuts.' },
        ],
      },
      {
        type: 'showcase',
        label: 'Light and dark',
        media: [
          { src: `${jira}/list-light.jpg`, alt: 'The list in bb’s light mode', width: 1920, height: 1200 },
          { src: `${jira}/ticket.jpg`, alt: 'A ticket beside the list in bb’s dark mode', width: 1920, height: 1200 },
          { src: `${jira}/ticket-light.jpg`, alt: 'The One-page checkout epic open in light mode, with the issues in it', width: 1920, height: 1200 },
        ],
        caption: 'It follows bb’s theme, light or dark. Colour only where it means something: the type, the status, the priority.',
      },
      {
        type: 'specs',
        label: 'Before you install',
        rows: [
          { name: 'Jira', value: 'Jira Cloud', note: 'Data Center and Server are not supported.' },
          { name: 'Your organization', value: 'Allows Atlassian’s Rovo MCP server', note: 'It does if Claude or other AI tools can already reach your Jira.' },
          { name: 'bb', value: '0.48 or later', note: 'Plugin SDK 0.6.94 or later.' },
          { name: 'Account', value: 'Your Atlassian sign-in', note: 'Nothing to configure, no app to create.' },
          { name: 'Licence', value: 'MIT' },
        ],
      },
      {
        // no label: the questions sit under the requirements, the first four shown
        type: 'faq',
        show: 4,
        items: [
          { q: 'What do I have to set up?', a: 'Nothing. Click Connect Jira and sign in with Atlassian in the browser. Each install registers itself, so there is no app to create and no secret in the code. Your organization must allow Atlassian’s Rovo MCP server; it does if Claude or other AI tools can already reach your Jira.' },
          { q: 'Whose tickets does it show?', a: 'Only yours: everything assigned to you, open or done. Open a key from search, or a parent or child from a ticket, to see others.' },
          { q: 'Where is my token kept?', a: 'The refresh token is kept in a secret plugin setting on the machine running bb, and the access token only in memory. Requests go from bb to Atlassian and nowhere else. Disconnect removes the token.' },
          { q: 'Can I assign tickets?', a: 'Yes, from 0.5. In an open ticket, click the assignee to search the people Jira lets you assign that ticket to, or unassign it. It assigns by account, not by name, since names repeat on a site. A ticket you hand to someone else leaves your list.' },
          { q: 'Can I create tickets or comment?', a: 'Create ticket opens your Jira boards in the browser. A ticket’s comments show in the ticket, and you reply in Jira.' },
          { q: 'Does it work with Jira Data Center or Server?', a: 'No. It works with Jira Cloud only.' },
          { q: 'Can I use more than one Jira site?', a: 'Yes. If your account grants several, the site name becomes a menu to switch.' },
          { q: 'Are there limits?', a: 'It shows 50 tickets a page, and counts, filters and groups cover the page you are on. A ticket shows its first 50 comments and first 100 children. Grouping by board checks up to 100 boards per project.' },
        ],
      },
      {
        type: 'film',
        label: 'Film',
        src: `${jira}/film-keys.mp4`,
        poster: `${jira}/poster-keys.jpg`,
        duration: '0:20',
        title: 'Jira Board, worked from the keyboard',
      },
      {
        type: 'get',
        label: 'Install',
        note: 'Or install Jira Board from bb’s plugin store. Then click Connect Jira.',
        via: { kind: 'command', command: 'bb plugin install git:https://github.com/ahsan7162/bb-plugin-my-jira.git@^0.5.0' },
      },
    ],
  },

  {
    slug: 'usage-explorer',
    brand: '#D97757',
    name: 'Usage Explorer',
    lines: ['Usage', 'Explorer'],
    kind: 'plugin',
    year: 2026,
    facts: ['for bb', 'v0.1', 'MIT'],
    line: 'What your AI coding costs by session, day and model, with your Claude plan limits and the pace you are spending them at.',
    hook: 'Is there room for a big task?',
    hint: 'Play the sample week or drag it.',
    stack: ['TypeScript', 'React', 'ccusage'],
    stage: 'usage-demo',
    icon: 'Gauge',
    seo: {
      title: 'Usage Explorer: Claude Code Usage & Cost Tracker for bb',
      description: 'Track AI coding cost by session, day and model across Claude Code, Codex and Gemini CLI, with your Claude plan limits. A free bb plugin built on ccusage.',
      keywords: ['Claude Code usage', 'AI coding cost', 'plan limits', 'ccusage', 'Codex', 'Gemini CLI', 'bb plugin'],
    },
    shots: [{ src: `${usage}/limits.jpg`, alt: 'The limits page: session, weekly and per-model windows, then cost by provider and a daily cost chart', width: 1920, height: 1270 }],
    thumb: `${usage}/thumb.jpg`,
    links: [
      { label: 'GitHub', href: 'https://github.com/ahsan7162/bb-plugin-claude-usage' },
      { label: 'bb', href: 'https://getbb.app' },
      { label: 'ccusage', href: 'https://ccusage.com' },
    ],
    blocks: [
      // the product itself, its week played by the scroll (Week.tsx), in the stage's place
      { type: 'week', label: 'One week' },
      {
        type: 'statement',
        label: 'Why',
        head: 'Know whether there is *room for a big task* {0} before you start one {1}.',
        chips: 'usage:head',
        body: 'Usage Explorer opens on your plan limits: how much of each window is left, when it resets, and where you will land at the pace you are going. A plain verdict says whether to go ahead or ease off for the rest of the week.',
        points: ['Session (5-hour) window', 'Weekly window', 'Per-model weekly window', 'Live burn rate', 'Cost of the current block'],
      },
      {
        type: 'split',
        label: 'Sessions',
        side: 'right',
        media: { src: `${usage}/sessions.jpg`, alt: 'The sessions list sorted by cost, with one session open to show its models', width: 1920, height: 1270 },
        head: 'Every session, with what it cost.',
        body: 'Each session shows its title and project, its cost and its tokens. Sort by cost or by recency, or search. Open one to see its models and its cost by token type.',
        points: ['Sorted by cost or recency', 'Searchable by title, project and model', 'A bb thread’s session opens its thread'],
      },
      {
        type: 'features',
        label: 'What you get',
        items: [
          { title: 'Plan limits first', body: 'A calm page that only turns amber or red when a window needs you.' },
          { title: 'Spend by day', body: 'A daily cost or token chart for today, 7, 30 or 90 days, or all time, and an activity calendar where a click opens that day.' },
          { title: 'Spend by session', body: 'Every session with its title, project, cost and tokens.' },
          { title: 'Spend by model', body: 'Each model’s cost, share and tokens; click a model to filter the whole page to it.' },
          { title: 'One colour per provider', body: 'With several providers on, each gets its own line on the daily chart and its own colour in every breakdown.' },
          { title: 'Totals that add up', body: 'Processed, cached and uncached input, output, and what caching saved.' },
        ],
      },
      {
        type: 'film',
        label: 'Film',
        src: `${usage}/film.mp4`,
        poster: `${usage}/poster.jpg`,
        duration: '0:20',
        title: 'A 20-second look, with demo data',
      },
      {
        type: 'chips',
        label: 'Works with',
        note: 'Pick one or several providers from the header. It also covers the other CLIs ccusage reads.',
        items: ['Claude Code', 'Codex', 'Gemini CLI', 'OpenCode', 'Copilot CLI'],
      },
      {
        type: 'film',
        label: 'Every agent',
        src: `${usage}/film-agents.mp4`,
        poster: `${usage}/poster-agents.jpg`,
        duration: '0:20',
        title: 'Adding providers to the page, with demo data',
      },
      {
        type: 'specs',
        label: 'Requirements',
        rows: [
          { name: 'bb', value: '0.48 or later', note: 'On macOS, Linux or Windows.' },
          { name: 'Plan limits', value: 'Claude Code signed in to a Claude subscription', note: 'On the same machine. On macOS, the first read may ask to allow access to Claude Code’s Keychain item.' },
          { name: 'Other agents', value: 'Their CLI’s local logs', note: 'On the machine that runs bb.' },
        ],
      },
      {
        type: 'notes',
        label: 'Good to know',
        items: [
          { title: 'Your usage stays on your machine', body: 'It is read offline, from local logs.' },
          { title: 'Costs are estimates', body: 'They are priced at API list prices, including the higher price of one-hour cache writes.', warn: true },
          { title: 'One download on first use', body: 'The plugin downloads the ccusage binary once from the npm registry and checks it against a pinned checksum before running it.' },
          { title: 'Your sign-in stays on the server', body: 'The token is never sent to the page, logged, refreshed or written.' },
        ],
      },
      {
        type: 'get',
        label: 'Install',
        note: 'Installs from its GitHub repository.',
        via: { kind: 'command', command: 'bb plugin install git:https://github.com/ahsan7162/bb-plugin-claude-usage.git@^0.1.0' },
      },
    ],
  },
  {
    slug: 'openui-live-replies',
    brand: '#5FE08A',
    name: 'OpenUI Live Replies',
    lines: ['OpenUI', 'Live Replies'],
    kind: 'plugin',
    year: 2026,
    facts: ['for bb', 'any agent', 'v0.1', 'MIT'],
    line: 'Any agent in bb answers in live UI: plans you approve, decisions you tune, quizzes and forms, and your click goes back as your next message.',
    hook: 'Replies you can click.',
    hint: 'Tune the weights, then answer with a click. Or pick Code on a reply to see the program behind it.',
    stack: ['TypeScript', 'React', 'OpenUI Lang', 'Zod'],
    featured: true,
    stage: 'openui-demo',
    icon: 'AppWindow',
    seo: {
      title: 'OpenUI Live Replies: Generative UI for bb Agents',
      description: 'Any agent in bb answers in live UI: dashboards, plans, decisions, quizzes and forms you click, and your click goes back as your next message. MIT.',
      keywords: ['generative UI', 'agent replies', 'OpenUI Lang', 'bb plugin', 'live UI', 'AI agents'],
    },
    thumb: `${openui}/thumb.jpg`,
    links: [
      { label: 'GitHub', href: 'https://github.com/ahsan7162/bb-plugin-openui' },
      { label: 'bb', href: 'https://getbb.app' },
      { label: 'OpenUI', href: 'https://www.openui.com' },
    ],
    blocks: [
      {
        type: 'morph',
        label: 'Text or live',
        head: 'The same CI reply. One you read, one you use.',
        from: { name: 'Text', lines: CI_TEXT },
        to: { name: 'Live', media: { live: 'oui:ci', alt: 'The CI reply as live UI: a pipeline with the failing e2e job open, then the checkout tests, the failure first with its message, file and line' } },
        note: 'The text is how an agent writes the run without the plugin.',
      },
      {
        type: 'scenes',
        label: 'Demo',
        scenes: [
          { tab: 'Ask', head: 'Ask in words.', cost: '1 reply', caption: 'A question in words. The reply streams in: a sentence, then a block the render line draws as the program arrives.' },
          { tab: 'Tune', head: 'Tune the weights.', cost
: '0 model calls', caption: 'Weights from 0 to 5 re-rank the options at once, with no model call.' },
          { tab: 'Answer', head: 'Answer with a click.', cost: '0 words typed', caption: 'Go with sends your pick as your next message, weights and all.' },
          { tab: 'Approve', head: 'Approve the plan.', cost: '1 click', caption: 'Plans wait for you: Approve the plan, or Change something. Three words go back, and the agent starts.' },
        ],
      },
      {
        type: 'statement',
        label: 'Why',
        head: 'An agent’s reply should be something you use {0}, and your answer should be *one click* {1}.',
        chips: 'oui:head',
        body: 'OpenUI Live Replies is a bb plugin that brings generative UI to agent replies. AI agents put OpenUI Lang programs in what they write, bb draws them inline as live UI, and a button, a pick or a form sends your answer back into the thread as your next message. No gateway, no API key.',
        points: ['Dashboards and reports', 'Plans you approve', 'Decisions you tune', 'Quizzes and flashcards', 'Forms', 'Maps and small apps'],
      },
      {
        type: 'wall',
        label: 'What a reply can be',
        head: 'Plans, quizzes, diffs and charts. A reply can be any of them.',
        note: 'Each card is one of the plugin’s components.',
        cards: OUI_WALL.map((name) => ({ title: name, media: { live: `oui:spec-${name}` as LiveName, alt: `${name}, drawn from the plugin’s own example` } })),
      },
      {
        type: 'prompts',
        label: 'Prompts',
        head: 'Eight asks. Eight replies you can use.',
        prompts: ASK_COPY.map((a) => ({ chip: a.chip, ask: a.ask, reply: a.prose, media: { live: `oui:${a.id}` as LiveName, alt: `The reply to “${a.ask}”, drawn live` } })),
        note: 'The tip splitter runs in a sandboxed frame, and the ripples on your graphics card.',
      },
      {
        type: 'specimens',
        label: 'Every component',
        head: 'Point at a name. Pick one to keep it.',
        note: 'Every component the plugin adds, in its eight groups, with its real signature and example. Most are drawn here from that example; brighter names are drawn.',
        groups: OUI_GROUPS.map((g) => ({
          name: g.name,
          items: g.items.map((it) => ({
            ...it,
            media: OUI_UNDRAWN.includes(it.name) ? undefined : { live: `oui:spec-${it.name}` as LiveName, alt: `${it.name}, drawn from the plugin’s own example` },
          })),
        })),
        also: { note: 'On top of OpenUI’s own library', names: OUI_OPENUI },
      },
      {
        type: 'tour',
        label: 'Screenshots',
        steps: [
          {
            title: 'Tune a decision',
            body: 'Change the weights and the options re-rank. Go with names the leader, and sends it with your weights.',
            media: { src: `${openui}/decision.jpg`, alt: 'A Decision in bb after re-weighting: Throughput at 5 and Ops cost at 1, Redis queue leading at 85 percent, and Go with Redis queue', width: 1920, height: 1200 },
            focus: { x: 0.3, y: 0.3, zoom: 1.3 },
          },
          {
            title: 'Approve a plan',
            body: 'Numbered steps with the files they touch, their risk and estimate, then Approve the plan or Change something.',
            media: { src: `${openui}/plan.jpg`, alt: 'A Plan in bb: four steps with files, risk and estimates, and the Approve the plan button', width: 1920, height: 1200 },
            focus: { x: 0.35, y: 0.5, zoom: 1.25 },
          },
          {
            title: 'Failures first',
            body: 'A CI run with its failing job open, then the tests that failed, with message, file and line.',
            media: { src: `${openui}/tests.jpg`, alt: 'A Pipeline and a Tests report in bb: the e2e job failed, and the failing checkout test leads with its message and file', width: 1920, height: 1200 },
            focus: { x: 0.3, y: 0.55, zoom: 1.3 },
          },
          {
            title: 'A map with a route',
            body: 'Numbered stops on OpenStreetMap, a route for each day, and the list of places. Web lookups can be turned off.',
            media: { src: `${openui}/map.jpg`, alt: 'A Map in bb: six numbered stops across Lisbon on OpenStreetMap tiles, with a route for each of two days', width: 1920, height: 1200 },
            focus: { x: 0.5, y: 0.4, zoom: 1.2 },
          },
        ],
      },
      {
        type: 'compare',
        label: 'Light and dark',
        before: { src: `${openui}/reply-light.jpg`, alt: 'A release check-in reply in bb’s light mode: workstream status rows over a roadmap', width: 1920, height: 2006 },
        after: { src: `${openui}/reply-dark.jpg`, alt: 'The same release check-in reply in bb’s dark mode', width: 1920, height: 2006 },
        beforeLabel: 'Light',
        afterLabel: 'Dark',
        caption: 'Blocks wear bb’s own theme, its fonts and colours, in light and dark mode.',
      },
      {
        type: 'film',
        label: 'Launch film',
        src: `${openui}/launch.mp4`,
        poster: `${openui}/launch-poster.jpg`,
        duration: '0:20',
        title: 'The launch film, cut from the plugin’s renders',
      },
      {
        type: 'specs',
        label: 'Before you install',
        rows: [
          { name: 'bb', value: '0.49 or later', note: 'It uses the experimental code-fence renderer slot. Plugin SDK 0.6.132 or later.' },
          { name: 'Agent', value: 'Any agent provider in bb' },
          { name: 'Prompt', value: 'About 3,000 tokens', note: 'In each session a person reads. Worker threads get none.' },
          { name: 'Keys', value: 'None', note: 'No OpenUI Gateway and no API key.' },
          { name: 'Licence', value: 'MIT' },
        ],
      },
      {
        // no label: the questions sit under the requirements, the first four shown
        type: 'faq',
        show: 4,
        items: [
          { q: 'Does anything leave my machine?', a: 'Web lookups are on by default: Map asks Photon and OpenStreetMap, and Map and ImageSearch ask Wikipedia and Wikimedia Commons, which see your IP address and the request. Turn off the plugin’s Web lookups setting and nothing is fetched. Blocks also load the image URLs the agent writes, and source lists load site icons from Google’s favicon service.' },
          { q: 'Can a block run code?', a: 'Only two. App runs a small page in a sandboxed frame with no network, and it can send a message only right after your click. Shader runs a GLSL fragment shader on your graphics card.' },
          { q: 'Can I run it with genui?', a: 'Turn one off. Together they give agents two UI languages and both prompts.' },
          { q: 'What does my click send?', a: 'Words the agent reads, as your next message. Go with sends “Go with Redis queue (weights: Throughput 5, Ops cost 1, Delivery 4, Local dev 2)”; a plan sends “Approve the plan”; a quiz sends your score and what you missed; a form sends one line per field.' },
          { q: 'What does it cost in tokens?', a: 'About 3,000 tokens of instructions in each session a person reads; worker threads get none. Signatures for most components load only when the agent asks for them.' },
          { q: 'Do I need an OpenUI account or an API key?', a: 'No. There is no OpenUI Gateway and no key. Gateway’s automatic error correction is not used, so a block with no renderable root shows as its code.' },
          { q: 'Which agents can use it?', a: 'Any agent provider in bb. The plugin gives each one the same instructions and tools, and nothing in it depends on one model.' },
          { q: 'Is what I type in a form kept?', a: 'No. It resets when the reply scrolls out of view or the thread reloads, and it is sent only when you click.' },
        ],
      },
      {
        type: 'get',
        label: 'Install',
        note: 'Requires bb 0.49 or later. Or add the repository as a marketplace and install openui@ahsan7162.',
        via: { kind: 'command', command: 'bb plugin install git:github.com/ahsan7162/bb-plugin-openui@main' },
      },
    ],
  },
];

// A page saved from the playground (src/products/pages/, written by its Save) replaces the blocks listed above.
for (const p of products) if (Object.hasOwn(pages, p.slug)) p.blocks = pages[p.slug]!;
