// The Markwright demo's state and every change it can make, pure: what the editor shows, what is on disk,
// and the save that is waiting. The demo (MdDemo.tsx) and its scenes (mdScenes.ts) both
// change it only through these functions, so what plays and what the visitor can do are the same thing.
import { linesChanged } from '../lineDiff';
import { CATALOG } from './mdCatalog';
import { MW_DEMO } from './mwData.gen';
import { fileOf, find, insert, parse, read, toggleTask, type Doc, type MdBlock } from './md';

export interface MdState {
  /** What the editor shows. */
  doc: Doc;
  /** What is on disk: the editor's last save. */
  disk: Doc;
  /** The committed file, which the gutter and the tally count from. */
  base: string;
  view: 'rich' | 'source';
  /** The empty line ("Type / for blocks") sits after this block; null puts it at the end. */
  slot: number | null;
  /** The `/` menu's filter while it is open, and the entry it has picked. */
  query: string | null;
  pick: number;
  /** An edit is waiting for autosave (800 ms after the last one). */
  saving: boolean;
  undo: Doc[];
  redo: Doc[];
  /** The Mermaid block whose source is open (Edit diagram). */
  editing: number | null;
}

/** Autosave runs this long after the last edit, as the plugin's does. */
export const SAVE_MS = 800;

export const BASE = MW_DEMO.committed;

/** The committed file, open and saved. The empty line waits under the opening paragraph, in view from the start. */
export function fresh(): MdState {
  const doc = parse(BASE);
  return { doc, disk: doc, base: BASE, view: 'rich', slot: paragraphOf(doc), query: null, pick: 0, saving: false, undo: [], redo: [], editing: null };
}

export const tasksOf = (d: Doc) => find(d, (b) => b.t === 'list' && b.items.some((i) => i.done !== undefined))?.id ?? -1;
export const paragraphOf = (d: Doc) => find(d, (b) => b.t === 'p')?.id ?? -1;

/** Any edit by the visitor: it can be undone, and autosave starts waiting. */
const edit = (s: MdState, doc: Doc): MdState => (doc === s.doc ? s : { ...s, doc, undo: [...s.undo, s.doc].slice(-40), redo: [], saving: true });

export const tick = (s: MdState, id: number, i: number) => edit(s, toggleTask(s.doc, id, i));

/** New blocks at the empty line; the empty line then follows the last of them. */
export function add(s: MdState, bs: MdBlock[]): MdState {
  if (!bs.length) return s;
  const after = s.slot ?? s.doc.parts.at(-1)?.id ?? null;
  const doc = insert(s.doc, after, bs);
  return { ...edit(s, doc), slot: doc.next - 1, query: null, pick: 0 };
}

/** A line typed on the empty line and Enter: Markdown shortcuts (`## `, `- [ ] `, `> `) make their block, as they do in the editor. */
export const typed = (s: MdState, text: string) => (text.trim() ? add(s, [read(text.trim())]) : s);

/** The pending edit lands on disk. */
export const save = (s: MdState): MdState => (s.saving ? { ...s, disk: s.doc, saving: false } : s);

export function undo(s: MdState): MdState {
  const prev = s.undo.at(-1);
  return prev ? { ...s, doc: prev, undo: s.undo.slice(0, -1), redo: [...s.redo, s.doc], saving: true, slot: null } : s;
}
export function redo(s: MdState): MdState {
  const next = s.redo.at(-1);
  return next ? { ...s, doc: next, redo: s.redo.slice(0, -1), undo: [...s.undo, s.doc], saving: true, slot: null } : s;
}

/** Lines changed on disk since the commit: the demo's tally. */
export const tally = (s: MdState) => linesChanged(s.base, fileOf(s.disk));

export const WARNING = 'Do not enable sync for enterprise workspaces until the audit log ships.';
/** What the `/` menu's Flowchart entry inserts. */
export const FLOWCHART = CATALOG.find((e) => e.id === 'mermaid-flowchart')?.make?.() ?? [];

/** Where the three scenes start and end, in order: each scene starts where the one before ended. Insert it, Draw it, Tick it. */
export const STORY: MdState[] = (() => {
  const s0 = fresh();
  const s1 = save(add(s0, [{ t: 'quote', callout: 'WARNING', text: WARNING }]));
  const s2 = save({ ...add({ ...s1, slot: null }, FLOWCHART), slot: null });
  const s3 = save(tick(s2, tasksOf(s2.doc), 2));
  return [s0, s1, s2, s3];
})();
