// PR Dashboard's chapters: #482 walks through the reasons a pull request stays open, from a stacked draft with
// failing CI to approved, in the plugin's own list. Each chapter's row is redrawn by the plugin's blocker rule
// (stage/pr.ts), so the chips, the spine's colour and the failing jobs are what the plugin would show.
import { blockersOf, rows, rowTone, START, type PrFacts } from '../pr';
import { PR } from '../prSample';
import { G, ListHead, Row, Win, type RowData } from '../PrView';
import type { ChapterScene } from './index';

const facts = (f: Partial<PrFacts>): PrFacts => ({
  isDraft: false, stackedOn: null, conflicts: false, ci: 'passing', failingChecks: 0, reviewDecision: 'REVIEW_REQUIRED', unresolvedThreads: 0, ...f,
});

/** Open it, Ready it, Fix it, Answer it, Merge it: what is true of #482 at each. */
export const STEPS: { facts: PrFacts; updated: string }[] = [
  // a draft, stacked on #478, with two jobs failing
  { facts: facts({ isDraft: true, stackedOn: 478, ci: 'failing', failingChecks: 2 }), updated: '26m ago' },
  // marked ready; #478 merged, so main moved under it and it conflicts
  { facts: facts({ conflicts: true, ci: 'failing', failingChecks: 2 }), updated: '18m ago' },
  // the agent's fix is running; the reviewer asked for changes on two lines
  { facts: facts({ ci: 'pending', reviewDecision: 'CHANGES_REQUESTED', unresolvedThreads: 2 }), updated: '9m ago' },
  // CI green, both comments answered, the review asked for again
  { facts: facts({}), updated: '3m ago' },
  { facts: facts({ reviewDecision: 'APPROVED' }), updated: 'just now' },
];

function story(at: number): RowData {
  const { facts: f, updated } = STEPS[Math.min(at, STEPS.length - 1)];
  const blockers = blockersOf(f);
  return {
    number: PR.number, title: PR.title, additions: 186, deletions: 42, updated, facts: f, blockers, tone: rowTone(f, blockers), draft: f.isDraft,
    jobs: f.ci === 'failing' ? ['test › unit', 'ci › lint'] : undefined,
  };
}

function Draw({ at }: { at: number }) {
  // oxlint-disable-next-line oxc/no-map-spread -- a few groups, redrawn once a chapter
  const groups = rows(START).map(g => ({ ...g, prs: g.prs.map(p => (p.number === PR.number ? story(at) : p)) }));
  return (
    <div className="prd">
      <Win>
        <ListHead />
        <div>
          {groups.map(g => (
            <section className="prd-grp" key={g.repo}>
              <h3 className="prd-grp-h"><G n="chev" />{g.repo.split('/')[0]}/<b>{g.repo.split('/')[1]}</b><i>{g.prs.length}</i></h3>
              <div className="prd-rows">
                {/* the story row is drawn afresh each chapter, so its chips pop in as the plugin's do */}
                {g.prs.map(p => <Row key={p.number === PR.number ? `${p.number}-${at}` : p.number} pr={p} focused={p.number === PR.number} />)}
              </div>
            </section>
          ))}
        </div>
      </Win>
    </div>
  );
}

const scene: ChapterScene = {
  Draw,
  count: at => {
    const n = blockersOf(STEPS[Math.min(at, STEPS.length - 1)].facts).length;
    return { n: String(n), words: n ? [n === 1 ? 'reason' : 'reasons', 'it’s stuck'] : ['nothing', 'blocks it'] };
  },
};
export default scene;
