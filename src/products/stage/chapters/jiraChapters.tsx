// Jira Board's chapters, in the demo's own window and through its own state changes (stage/jira.ts), on Jane's
// ticket ACME-128: the ring finds it in My Tickets, it opens beside the list, Move to offers only what its workflow
// allows, it moves to In Progress (and its row flies to that group, as the demo's rows do), and the assignee search
// tells two Alex Kims apart. The words under the verb are the product's own, from its tour.
import { useMemo } from 'react';
import * as J from '../jira';
import { JiraDemo } from '../JiraDemo';
import { findBlock, type Product } from '../../types';
import type { ChapterScene } from './index';

const KEY = 'ACME-128';
/** Find it, Open it, Move it, Start it, Assign it. */
export const STATES: J.JState[] = (() => {
  const found = { ...J.fresh(), cursor: KEY };
  const opened = J.openTicket(found, KEY);
  const moves = J.showMoves(opened, KEY);
  const started = J.transition(moves, KEY, 'In Progress');
  const assigning = { ...J.showAssign(started), who: 'alex' };
  return [found, opened, moves, started, assigning];
})();
/** Which tour step each chapter is: its title. */
const TOUR = ['Your tickets, one list', 'A ticket beside the list', 'Only the moves allowed', 'Only the moves allowed', 'Assign the right person'];

function Draw({ at }: { at: number }) {
  const still = useMemo(() => STATES[Math.min(at, STATES.length - 1)], [at]);
  return <div className="bv-ch-jira"><JiraDemo active={false} still={still} /></div>;
}

const scene: ChapterScene = {
  Draw,
  caption: (at: number, product: Product) => {
    const step = findBlock(product, 'tour')?.steps.find(t => t.title === TOUR[Math.min(at, TOUR.length - 1)]);
    return step ? { name: step.title, body: step.body } : null;
  },
};
export default scene;
