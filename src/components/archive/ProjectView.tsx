import { ProjectPage } from '@/components/project/ProjectPage';
import { RUN } from '@/content/run';
import { DUR } from '@/motion/tokens';
import { MORPH, N, type View, type ViewEls } from './useProjectView';

const at = (i: number) => RUN[(i + N) % N].t;

/** A project in the run, full size over it: its page, which its case Flips into. */
export function ProjectView({ view, els, onClose, onStep }: { view: View; els: ViewEls; onClose: () => void; onStep: (d: 1 | -1) => void }) {
  const t = at(view.sel);
  return (
    <ProjectPage t={t} next={at(view.sel + 1)} prev={at(view.sel - 1)} pos={view.sel + 1} total={N} onClose={onClose} onStep={onStep}
      autoplay={view.sel === view.origin ? MORPH.duration : DUR.split} closeLabel="Back to all projects" flipId={`arch-${view.sel}`}
      els={{ pane: els.pane, bg: els.bg, bar: els.bar, big: els.big, info: els.info, close: els.back }}
      className="z-20" pane={{ role: 'group', 'aria-label': t.name }} />
  );
}
