// The plugins' own icons in bb (stage/names.ts PLUGIN_ICON_NAMES), drawn as bb draws them: lucide's 24 grid, a stroke
// of 2, round ends, in the text's colour. Usage Explorer's is its own gauge (bb-plugin-claude-usage assets/icon.svg).
import type { ReactNode } from 'react';
import type { PluginIconName } from './names';

const PATHS: Record<PluginIconName, ReactNode> = {
  LayoutDashboard: <><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></>,
  FileText: <><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></>,
  GitPullRequest: <><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M13 6h3a2 2 0 0 1 2 2v7" /><path d="M6 9v12" /></>,
  Columns2: <><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M12 3v18" /></>,
  Gauge: <><path d="m12 14 4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" /></>,
  AppWindow: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="M10 4v4" /><path d="M2 8h20" /><path d="M6 4v4" /></>,
};

export const PluginIcon = ({ name }: { name: PluginIconName }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{PATHS[name]}</svg>
);
