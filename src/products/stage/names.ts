// Names the data refers to. No browser code and no styles here, so tests and build scripts can import it.

/** Every live screen (a screen drawn in code). stage/live.tsx must draw each one. */
export const LIVE_NAMES = [
  'dash:sales', 'dash:branch', 'dash:bench', 'dash:orders', 'dash:pricing',
  // Markwright's document templates, each drawn as the page it starts
  'md:tpl-readme', 'md:tpl-meeting-notes', 'md:tpl-adr', 'md:tpl-prd', 'md:tpl-rfc', 'md:tpl-changelog',
  'md:tpl-bug-report', 'md:tpl-runbook', 'md:tpl-pr-description', 'md:tpl-postmortem', 'md:tpl-weekly-status',
  'md:tpl-agents', 'md:tpl-skill', 'md:tpl-cursor-rule', 'md:tpl-spec-requirements', 'md:tpl-spec-design', 'md:tpl-spec-tasks',
  // Jira Board: one ticket row, drawn large, for the anatomy block
  'jira:row',
  // OpenUI Live Replies: the CI reply, and the replies the prompts block streams in
  // bb Dashboards: four court tiles built from Box and Text, whose pick drives a chart (the build block)
  'dash-box:courts',
  'oui:ci', 'oui:waterfall', 'oui:release', 'oui:quiz', 'oui:trip', 'oui:estimate', 'oui:pr', 'oui:app', 'oui:shader',
] as const;
/**
 * Acme Notes, the made-up product the system page and the playground show, drawn in code (stage/AcmeScreen.tsx) so
 * every screen takes the colour picked for it. Desktop views are 16:10; the phone and site-phone views are 300:620.
 */
export const ACME_VIEWS = ['panel', 'search', 'links', 'branches', 'history', 'panel-light', 'site', 'phone-list', 'phone-note', 'site-phone'] as const;
export type AcmeView = (typeof ACME_VIEWS)[number];
export type AcmeName = `acme:${AcmeView}`;
export const ACME_NAMES = ACME_VIEWS.map((v): AcmeName => `acme:${v}`);
/**
 * A live screen by name; `oui:spec-<Component>` draws that OpenUI Live Replies component's own example program, and
 * `dash-part:<dash>.<part id>` one part of a bb Dashboards dashboard on its own (PART_SOURCES in stage/dash.ts).
 */
export type LiveName = (typeof LIVE_NAMES)[number] | `oui:spec-${string}` | `dash-part:${string}` | AcmeName;
export type DashPartName = Extract<LiveName, `dash-part:${string}`>;
export type OuiName = Extract<LiveName, `oui:${string}`>;
/** The live screens that are bb Dashboards dashboards. */
export type DashName = Extract<(typeof LIVE_NAMES)[number], `dash:${string}`>;
export const DASH_NAMES = LIVE_NAMES.filter((n): n is DashName => n.startsWith('dash:'));

/** How many scenes a live demo can play by itself, by stage. A `scenes` block must have exactly this many. */
export const SCENES: Partial<Record<string, number>> = { 'dash-demo': 4, 'md-demo': 3, 'jira-demo': 4, 'openui-demo': 4, 'pr-demo': 4 };

/** OpenUI Live Replies components the page does not draw (they need a file, an image or Mermaid): signature only. */
export const OUI_UNDRAWN = ['Diagram', 'Snippet', 'FileImage', 'Transcript', 'ImageSearch'];

/** The parts of the run block's marble run. stage/PrRun.tsx draws them. */
export const RUN_PARTS = ['pr:ready', 'pr:find', 'pr:keys', 'pr:fold', 'pr:snooze', 'pr:new', 'pr:jira', 'pr:ask', 'pr:link', 'pr:home'] as const;
export type RunPart = (typeof RUN_PARTS)[number];
export const SURFACES_NAMES = ['pr:alerts'] as const;
export type SurfacesName = (typeof SURFACES_NAMES)[number];

/**
 * The product drawings a chapters block plays, by name (stage/chapters/), and how many chapters each tells: a
 * chapters block must have exactly that many.
 */
export const CHAPTER_STEPS = { 'jira:chapters': 5 } as const;
export type ChapterSceneName = keyof typeof CHAPTER_STEPS;

/**
 * The live chips a statement's head can carry, by name (stage/headChips.tsx), and how many: the head must place
 * exactly that many, as {0}, {1}, in order.
 */
export const HEAD_CHIP_COUNT = { 'jira:head': 2, 'dash:head': 2, 'md:head': 2, 'usage:head': 2, 'oui:head': 2 } as const;
export type HeadChipsName = keyof typeof HEAD_CHIP_COUNT;

/**
 * Each plugin's own icon in bb, by the name its manifest (package.json, bb.icon) gives: a lucide icon, or for Usage
 * Explorer the gauge in its assets/icon.svg. stage/pluginIcons.tsx draws each one.
 */
export const PLUGIN_ICON_NAMES = ['LayoutDashboard', 'FileText', 'GitPullRequest', 'Columns2', 'Gauge', 'AppWindow'] as const;
export type PluginIconName = (typeof PLUGIN_ICON_NAMES)[number];
