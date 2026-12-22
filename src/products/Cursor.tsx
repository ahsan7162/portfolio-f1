// A dot that follows the pointer, grows into a labelled disc over anything with data-cursor="…", and shrinks away over a
// control or a chart that says its values: there the thing itself answers, and the dot would sit on it.
import { useEffect, useRef } from 'react';
import { gsap } from './motion';

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = dot.current;
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    // Close behind the real pointer: a dot that trails reads as the page being slow.
    const x = gsap.quickTo(el, 'x', { duration: 0.16, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.16, ease: 'power3' });
    let shown = '';
    const move = (e: PointerEvent) => {
      x(e.clientX); y(e.clientY);
      el.dataset.on = '';
      const over = e.target as Element | null, text = over?.closest?.('[data-cursor]')?.getAttribute('data-cursor') ?? '';
      el.toggleAttribute('data-over', !text && !!over?.closest?.('a, button, summary, input, select, textarea, label, .dsd-plot'));
      if (text === shown) return;
      shown = text;
      if (text && label.current) label.current.textContent = text;
      el.toggleAttribute('data-label', !!text);
    };
    const out = () => { delete el.dataset.on; };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', out);
    return () => { window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); };
  }, []);

  return <div className="pp-cursor" ref={dot} aria-hidden="true"><span className="pp-mono" ref={label} /></div>;
}
