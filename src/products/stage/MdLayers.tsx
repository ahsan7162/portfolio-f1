// Markwright's editor taken apart (the layers block, Layers.tsx): the four layers it is really made of, drawn with the
// demo's own parts over the top of the demo's own document (MW_DEMO, the plugin's launch-plan.md). The toolbar is the
// plugin's (editor/Toolbar.tsx); the page is drawn by the demo's renderer (mdRender's BlockView); the tree uses Tiptap's
// own node names (StarterKit, TaskList, TaskItem; a GitHub callout stays a plain blockquote, as the plugin's
// callouts.ts keeps it); the Markdown is each block's own lines. The checklist is picked out in all four, so one block
// can be followed down through them.
import { parse, type MdBlock } from './md';
import { BlockView, SourceLine } from './mdRender';
import { MW_DEMO } from './mwData.gen';
import '../styles/md-demo.css';

/** The top of the document, as far as one layer holds it. */
const PARTS = parse(MW_DEMO.committed).parts.slice(0, 5);
/** The block followed through every layer: the checklist. */
const HOT = PARTS.findIndex(p => p.b.t === 'list');
/** A block's words without their Markdown marks, for the tree. */
const plain = (s: string) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

interface TreeNode { name: string; attr?: string; text?: string; depth: number }
/** A block as ProseMirror holds it, by Tiptap's node names. */
function nodesOf(b: MdBlock): TreeNode[] {
  switch (b.t) {
    case 'h': return [{ name: 'heading', attr: `level ${b.level}`, text: plain(b.text), depth: 0 }];
    case 'p': return [{ name: 'paragraph', text: plain(b.text), depth: 0 }];
    // a GitHub callout is a plain blockquote whose first line is the marker
    case 'quote': return [{ name: 'blockquote', depth: 0 }, { name: 'paragraph', text: plain(`${b.callout ? `[!${b.callout}] ` : ''}${b.text}`), depth: 1 }];
    case 'list': {
      const tasks = b.items.some(it => it.done !== undefined);
      return [
        { name: tasks ? 'taskList' : b.ordered ? 'orderedList' : 'bulletList', depth: 0 },
        ...b.items.map(it => ({ name: tasks ? 'taskItem' : 'listItem', attr: tasks ? `checked ${Boolean(it.done)}` : undefined, text: plain(it.text), depth: 1 })),
      ];
    }
    case 'table': return [{ name: 'table', attr: `${b.rows.length + 1} rows`, depth: 0 }];
    case 'code': return [{ name: 'codeBlock', attr: b.lang ? `language ${b.lang}` : undefined, depth: 0 }];
    case 'hr': return [{ name: 'horizontalRule', depth: 0 }];
  }
}

/** The file's lines, each with the block it belongs to (a blank line between blocks belongs to none). */
const LINES = PARTS.flatMap((p, i) => [...(i ? [{ text: '', of: -1 }] : []), ...p.src.split('\n').map(text => ({ text, of: i }))]);

export type LayerId = 'bar' | 'page' | 'tree' | 'md';

export default function MdLayer({ layer }: { layer: LayerId }) {
  if (layer === 'bar') return (
    <div className="mwd mwl mwl-bar" aria-hidden="true">
      <div className="mwd-bar">
        <p className="mwd-name">launch-plan.md</p>
        <p className="mwd-state" data-state="saved">Saved</p>
        <p className="mwl-seg"><b>Rich</b><span>Source</span></p>
      </div>
      <div className="mwd-tools">
        <span className="mwd-tools-deco"><i className="mwd-sel">Text</i><b>B</b><i>I</i><s>S</s><span>‹›</span><span>⛓</span><span className="mwd-sep" /><span>•</span><span>1.</span><span>☑</span><span>❝</span><span className="mwd-sep" /></span>
        <span className="mwl-tool">⊞ Table</span>
        <span className="mwl-tool">+ Insert</span>
        <span className="mwd-tools-end"><span className="mwl-tool">↶</span><span className="mwl-tool">↷</span></span>
      </div>
    </div>
  );
  if (layer === 'page') return (
    <div className="mwd mwl mwl-page" aria-hidden="true">
      <div className="mwd-rich">
        {PARTS.map((p, i) => <div key={p.id} className="mwd-blk" data-kind={p.b.t} data-hot={i === HOT || undefined}><BlockView part={p} /></div>)}
      </div>
    </div>
  );
  if (layer === 'tree') return (
    <div className="mwd mwl mwl-tree" aria-hidden="true">
      <p className="mwl-node" data-depth="-1"><b>doc</b></p>
      {PARTS.flatMap((p, i) => nodesOf(p.b).map((n, k) => (
        // oxlint-disable-next-line react/no-array-index-key -- a block's nodes, by their place in it
        <p key={`${p.id}.${k}`} className="mwl-node" data-depth={n.depth} data-hot={i === HOT || undefined}>
          <b>{n.name}</b>{n.attr && <i>{n.attr}</i>}{n.text && <span>{n.text}</span>}
        </p>
      )))}
    </div>
  );
  return (
    <div className="mwd mwl mwl-md" aria-hidden="true">
      <div className="mwd-lines">
        {LINES.map((l, i) => (
          // oxlint-disable-next-line react/no-array-index-key -- lines of the file, by position
          <p key={i} className="mwd-ln" data-mark={l.of === HOT ? 'mod' : undefined}>
            <span className="mwd-ln-n">{i + 1}</span>
            <span className="mwd-ln-t"><SourceLine text={l.text} /></span>
          </p>
        ))}
      </div>
    </div>
  );
}
