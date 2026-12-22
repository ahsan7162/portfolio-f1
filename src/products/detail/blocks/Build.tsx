// A few lines of the product's own language lighting in turn; when the last is lit, the screen they make builds beside them.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { reducedMotion, ScrollTrigger } from '../../motion';
import { Shot } from '../../stage/Frames';
import { bare } from '../../stop';
import { Coded, Label, useBlockMotion, type BlockProps } from './shared';
import { headIn, travel } from './storyMotion';
import '../../styles/blocks-story.css';

const LINE_MS = 520;

/** A line with its strings and variables, and the names before a bracket, marked. */
const TOKEN = /"[^"]*"|\$\w+|@?\w+(?=\()/g;
export function marked(line: string) {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > at) out.push(line.slice(at, m.index));
    out.push(/^["$]/.test(m[0]) ? <i key={m.index}>{m[0]}</i> : <b key={m.index}>{m[0]}</b>);
    at = m.index + m[0].length;
  }
  out.push(line.slice(at));
  return out;
}

export function Build({ block, product }: BlockProps<'build'>) {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const lines = block.code.split('\n');
  // With reduced motion nothing plays: every line is lit and the screen is built.
  const [lit, setLit] = useState(() => (reducedMotion() ? lines.length : 0));
  const [go, setGo] = useState(false);

  useBlockMotion(root, (m) => {
    const code = m.q('.bs-build-code'), made = m.q('.bs-build-made');
    if (!code) return;
    const undo = headIn(m);
    // scrolling in: the code comes from the left, the screen comes up from below
    travel(code, code, { x: -70, autoAlpha: 0 });
    if (made) travel(made, made, { y: 90, autoAlpha: 0 });
    const st = ScrollTrigger.create({ trigger: code, start: 'top 75%', once: true, onEnter: () => setGo(true) });
    return () => { st.kill(); undo(); };
  });
  useEffect(() => {
    if (!go) return;
    const t = window.setInterval(() => setLit(n => { if (n >= lines.length - 1) clearInterval(t); return n + 1; }), LINE_MS);
    return () => clearInterval(t);
  }, [go, lines.length]);

  return (
    <section className="dt-block dt-sec pp-wrap bs-build" ref={root} aria-labelledby={id}>
      <Label id={id}>{block.label}</Label>
      <div className="bs-build-grid">
        <div className="bs-build-words">
          <p className="bs-head pp-lede">{bare(block.head)}</p>
          {block.body && <p className="bs-body">{block.body}</p>}
          <figure className="bs-build-code">
            <figcaption className="pp-meta pp-dim">{block.title}</figcaption>
            <pre><code>{[...lines.entries()].map(([i, l]) => <span key={i} className="bs-build-ln" data-on={i < lit || undefined} data-now={(i === lit - 1 && lit < lines.length) || undefined}>{marked(l)}{'\n'}</span>)}</code></pre>
          </figure>
        </div>
        <div className="bs-build-made" data-lit={lit}>
          <div className="bs-build-screen"><Shot media={block.media} kind={product.kind} active={lit >= lines.length} /></div>
          {block.caption && <p className="bs-build-cap pp-cap"><Coded text={block.caption} /></p>}
        </div>
      </div>
    </section>
  );
}
