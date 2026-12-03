// The product drawings a chapters block plays, by name. Each is loaded only by a page that shows it, and draws the
// product's own interface at chapter `at`: the frame stays, what is in it moves on.
import type { ComponentType } from 'react';
import type { Product } from '../../types';
import type { ChapterSceneName } from '../names';

export interface ChapterScene {
  /** The product's interface as it is at chapter `at`. */
  Draw: ComponentType<{ at: number; product: Product }>;
  /** A big number beside the verb, and the two short lines that say what it counts. */
  count?: (at: number) => { n: string; words: [string, string] };
  /** What chapter `at` is about, in the product's own words: a name and a sentence. */
  caption?: (at: number, product: Product) => { name: string; body: string } | null;
}

export const CHAPTER_SCENES: Record<ChapterSceneName, () => Promise<{ default: ChapterScene }>> = {
  'pr:chapters': () => import('./prChapters'),
  'jira:chapters': () => import('./jiraChapters'),
};
