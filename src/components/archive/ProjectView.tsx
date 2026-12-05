import { ProjectPage } from '@/components/project/ProjectPage';
import { archive } from '@/content/data';
import { teardownOf } from '@/content/teardown';
import { DUR } from '@/motion/tokens';
import { MORPH, N, type View, type ViewEls } from './useProjectView';

const at = (i: number) => teardownOf(archive[(i + N) % N].id);

/** One archive project, full size over the grid: its page, which the card's scene Flips into. */
export function ProjectView({ view, els, onClose, onStep }: { view: View; els: ViewEls; onClose: () => void; onStep: (d: 1 | -1) => void }) {
  const t = at(view.sel);
  return (
    <ProjectPage t={t} next={at(view.sel + 1)} prev={at(view.sel - 1)} pos={view.sel + 1} total={N} onClose={onClose} onStep={onStep}
      autoplay={view.sel === view.origin ? MORPH.duration : DUR.split} closeLabel="Back to all projects" flipId={`arch-${view.sel}`}
      els={{ pane: els.pane, bg: els.bg, bar: els.bar, big: els.big, info: els.info, close: els.back }}
      className="z-20" pane={{ role: 'group', 'aria-label': t.name }} />
  );
}
