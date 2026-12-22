// What was asked for, typing itself into a prompt bar; once it is all there the send button presses itself. It starts
// once the bar is on screen. Give it the ask as its `key`, so each new one types from the start. With reduced motion it is
// whole at once, and nothing moves.
import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../motion';
import { useOnScreen } from './diagramDraw';

const TYPE_MS = 26, TICKS = 34; // a long ask types more letters a tick, so none takes over a second

export function AskBar({ text, lead, className }: { text: string; lead?: string; className: string }) {
  const bar = useRef<HTMLParagraphElement>(null), run = useOnScreen(bar, 0.9);
  const [n, setN] = useState(() => (reducedMotion() ? text.length : 0));
  const sent = n >= text.length;
  useEffect(() => {
    if (sent || !run) return;
    const t = setInterval(() => setN(x => x + Math.ceil(text.length / TICKS)), TYPE_MS);
    return () => clearInterval(t);
  }, [sent, run, text.length]);
  return (
    <p className={className} ref={bar} data-sent={sent || undefined}>
      {lead && <small className="pp-meta">{lead}</small>}
      <span className="pp-sr">{text}</span>
      {/* what is still to come keeps its room, so the bar never grows as it types */}
      <b aria-hidden="true">{text.slice(0, n)}<i /><s>{text.slice(n)}</s></b>
      <span className="dt-send" aria-hidden="true"><i>↑</i></span>
    </p>
  );
}
