// The detail page's blocks: every block type and the component that draws it. Adding one is in DESIGN.md.
import { memo, type ComponentType } from 'react';
import type { Block, BlockOf, Product } from '../../types';
import { Features } from './Features';
import { Split } from './Split';
import { Showcase } from './Showcase';
import { Compare } from './Compare';
import { Anatomy } from './Anatomy';
import { Bento } from './Bento';
import { Cases } from './Cases';
import { Chips } from './Chips';
import { Checks } from './Checks';
import { Custom } from './Custom';
import { Code } from './Code';
import { Deck } from './Deck';
import { Diff } from './Diff';
import { Notes } from './Notes';
import { Orbit } from './Orbit';
import { Specs } from './Specs';
import { Marquee } from './Marquee';
import { Morph } from './Morph';
import { Prompts } from './Prompts';
import { Specimens } from './Specimens';
import { Scores } from './Scores';
import { Timeline } from './Timeline';
import { Faq } from './Faq';
import { Quote } from './Quote';
import { Palette } from './Palette';
import { Film } from './Film';
import { Get } from './Get';
import { Keys } from './Keys';
import { Route } from './Route';
import { Replay } from './Replay';
import { Chapters } from './Chapters';
import { Layers } from './Layers';
import { Lift } from './Lift';
import { Week } from './Week';
import { Strike } from './Strike';
import { Journey } from './Journey';
import { Run } from './Run';
import { Stickers } from './Stickers';
import { Scenes } from './Scenes';
import { Screens } from './Screens';
import type { BlockProps } from './shared';
import { StageBlock } from './StageBlock';
import { Ask } from './Ask';
import { Duet } from './Duet';
import { Follow } from './Follow';
import { Saves } from './Saves';
import { Tasks } from './Tasks';
import { Statement } from './Statement';
import { Stats } from './Stats';
import { Steps } from './Steps';
import { Text } from './Text';
import { Tour } from './Tour';
import { Wall } from './Wall';
import { Turntable } from './Turntable';
import { Build } from './Build';
import { Looks } from './Looks';
import { Fit } from './Fit';
import { Changes } from './Changes';
import { Feeds } from './Feeds';
import { Player } from './Player';
import { Diagrams } from './Diagrams';

const registry: { [K in Block['type']]: ComponentType<BlockProps<K>> } = {
  stage: StageBlock,
  follow: Follow,
  duet: Duet,
  ask: Ask,
  tasks: Tasks,
  saves: Saves,
  statement: Statement,
  text: Text,
  features: Features,
  steps: Steps,
  stats: Stats,
  keys: Keys,
  screens: Screens,
  film: Film,
  get: Get,
  split: Split,
  showcase: Showcase,
  compare: Compare,
  bento: Bento,
  marquee: Marquee,
  scores: Scores,
  timeline: Timeline,
  faq: Faq,
  quote: Quote,
  palette: Palette,
  code: Code,
  specs: Specs,
  notes: Notes,
  stickers: Stickers,
  replay: Replay,
  chapters: Chapters,
  week: Week,
  layers: Layers,
  lift: Lift,
  strike: Strike,
  chips: Chips,
  cases: Cases,
  tour: Tour,
  diff: Diff,
  checks: Checks,
  deck: Deck,
  scenes: Scenes,
  anatomy: Anatomy,
  route: Route,
  morph: Morph,
  prompts: Prompts,
  specimens: Specimens,
  wall: Wall,
  orbit: Orbit,
  turntable: Turntable,
  build: Build,
  looks: Looks,
  fit: Fit,
  changes: Changes,
  feeds: Feeds,
  player: Player,
  diagrams: Diagrams,
  journey: Journey,
  run: Run,
  custom: Custom,
};

/** One block, drawn by the component its type names. */
export function One<K extends Block['type']>({ block, product }: { block: BlockOf<K>; product: Product }) {
  const C: ComponentType<BlockProps<K>> = registry[block.type];
  return <C block={block} product={product} />;
}

/** A page's blocks in order, each with a key and its label if it has one. */
export function listed(blocks: Block[]) {
  return blocks.map((block, i) => ({ block, key: `${i}-${block.type}`, label: 'label' in block && block.label ? block.label : undefined }));
}

/** `upTo`: only the first so many, while the page mounts behind the curtain. What follows them is kept far down: near the screen it would shift as the rest arrive, and its lazy picture would load. */
export const Blocks = memo(function Blocks({ product, upTo }: { product: Product; upTo?: number }) {
  return (
    <div className="dt-blocks" style={upTo === undefined ? undefined : { minHeight: 5000 }}>
      {listed(product.blocks).slice(0, upTo).map(it => <One key={it.key} block={it.block} product={product} />)}
    </div>
  );
});
