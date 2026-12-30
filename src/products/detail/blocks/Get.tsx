// How to get the product, as the last frame of a trailer: its name as a poster in its colour, the hook, the install as one
// wide ticket, and a credits line, on the black page.
import { useId, useRef, type ReactNode } from 'react';
import { ME } from '../../home/hero/shared';
import { gsap, ScrollTrigger } from '../../motion';
import type { Product } from '../../types';
import { bounds, lettersOf, pen, PieceSvg } from '../../pieces/draw';
import { inTurn, PIECES, rect } from '../../pieces/pieces';
import { useFit } from '../fit';
import { NameLines } from '../letters';
import { useSpringName } from '../nextName';
import { GameEnd } from '../Game';
import { Sparks } from '../../stage/PrView';
import { IconCopy } from './icons';
import { CopyStatus, Label, Out, StoreButtons, SwapLabel, useBlockMotion, useCopy, type BlockProps } from './shared';
import { Stop } from '../../stop';

/** The line wraps before the last word (the URL), never inside it; on a phone the URL may also break after a slash. */
function Command({ text }: { text: string }) {
  const cut = text.lastIndexOf(' ') + 1;
  // Parts end after each slash that starts one ("github.com/", not between the two slashes of "https://"); each keyed by its offset.
  // They are inline blocks, not <wbr>s, because Chrome breaks at a <wbr> even inside white-space: nowrap.
  const parts = text.slice(cut).split(/(?<=\/)(?=[^/])/).map((part, i, all) => ({ part, from: all.slice(0, i).join('').length }));
  return (
    <code className="dt-cmd-text">
      {text.slice(0, cut)}
      <span className="dt-cmd-arg">{parts.map(({ part, from }) => <span key={from}>{part}</span>)}</span>
    </code>
  );
}

/** The credits under the ticket, from the product's own facts: its licence, the bb it needs, and who built it. */
function credits(product: Product) {
  const rows = product.blocks.flatMap(b => (b.type === 'specs' ? b.rows : []));
  const licence = rows.find(r => r.name === 'Licence')?.value ?? product.facts.find(f => /^(MIT|Apache|BSD|ISC|MPL|GPL)/.test(f));
  const bb = rows.find(r => r.name === 'bb')?.value;
  return [licence && 'Free and open source', licence, bb && `for bb ${bb}`, `built by ${ME.name}`].filter(Boolean);
}

/** The poster of a product with `pieces`: a chart as it comes up the screen, whose columns close into the name with the scroll. */
function posterChart(fit: HTMLElement, svg: SVGSVGElement) {
  const draw = pen(svg);
  const st = ScrollTrigger.create({
    trigger: fit, start: 'top 98%', end: 'top 46%', scrub: true, onRefresh: s => at(s.progress), onUpdate: s => at(s.progress),
  });
  function at(t: number) {
    const to = t < 1 ? lettersOf(fit, 0) : null, foot = fit.offsetHeight;
    fit.style.color = to ? 'transparent' : '';
    for (let i = 0; i < PIECES; i++) {
      if (!to) { draw(i, null); continue; }
      const b = bounds(to[i]), h = foot * (0.18 + 0.82 * Math.abs(Math.sin(i * 1.9 + 0.6))) * inTurn(Math.min(1, t * 2.2), i, 0.5);
      draw(i, rect({ x: b.x, y: b.y + b.h - Math.max(2, h), w: b.w, h: Math.max(2, h) }, -0.5 * (i % 3) / 2, 0), to[i], inTurn(Math.max(0, (t - 0.42) / 0.58), i, 0.5));
    }
  }
  return () => { st.kill(); fit.style.color = ''; for (let i = 0; i < PIECES; i++) draw(i, null); };
}

export function Get({ block, product }: BlockProps<'get'>) {
  const root = useRef<HTMLElement>(null);
  const name = useRef<HTMLParagraphElement>(null);
  const id = useId();
  const [copied, copy] = useCopy();
  const { via } = block;
  useFit(name, 34);
  useSpringName(name, !!product.plain, false);

  useBlockMotion(root, ({ q, qa, enter }) => {
    const fit = q('.dt-fit'), svg = fit?.querySelector('svg'), chart = fit && svg && product.pieces && lettersOf(fit, 0);
    const parts = qa(product.game ? '.dt-credits' : `${chart ? '' : '.dt-poster, '}.dt-poster-hook, ${block.steps ? '.dt-step' : '.dt-get-main'}, .dt-credits`);
    if (parts.length) gsap.from(parts, { y: 28, opacity: 0, duration: 0.55, stagger: 0.06, scrollTrigger: enter(parts[0], 'top 90%') });
    // the command types itself, once
    const cmd = q('.dt-steps .dt-cmd-text');
    if (cmd) gsap.from(cmd, { clipPath: 'inset(0 100% 0 0)', duration: 1.3, delay: 0.4, ease: `steps(${cmd.textContent.length})`, clearProps: 'clipPath', scrollTrigger: enter(cmd, 'top 92%') });
    if (chart) return posterChart(fit, svg);
  });

  const label = <Label id={id}>{block.label}</Label>;
  const ticket = (
    <div className="dt-get-main">
      {via.kind === 'command' && (
        <div className={`dt-cmd${product.game ? ' prd-ink' : ''}`} data-copied={(product.game && copied) || undefined}>
          <Command text={via.command} />
          <button type="button" className="dt-get-btn" onClick={() => copy(via.command)}><IconCopy done={copied} /><SwapLabel on={copied} off="Copy" onText="Copied" />{product.game && copied && <Sparks n={18} />}</button>
        </div>
      )}
      {via.kind === 'stores' && <div className="dt-get-row"><StoreButtons className="dt-get-btn dt-get-btn--lg" /></div>}
      {via.kind === 'link' && <a className="dt-get-btn dt-get-btn--lg" href={via.href} target="_blank" rel="noopener noreferrer">{via.label} <Out /></a>}
    </div>
  );

  return (
    <section className="dt-block dt-get" ref={root} aria-labelledby={id}>
      <div className="pp-wrap">
        {product.game ? <div className="gm-hold"><GameEnd label={label} ticket={ticket} copied={copied} /></div> : (
          <>
            {label}
            {/* the name again, as a poster: the label above already names the section */}
            <p className="dt-poster pp-display" ref={name} aria-hidden="true"><span className="dt-fit">{product.plain ? <NameLines lines={[product.name]} /> : product.name}{product.pieces && <PieceSvg />}</span></p>
            {product.hook && <p className="dt-poster-hook pp-lede"><Stop text={product.hook} /></p>}
            {block.steps ? <Steps steps={block.steps} done={copied}>{ticket}</Steps> : ticket}
          </>
        )}
        {!product.plain && <p className="dt-credits pp-meta pp-dots">{credits(product).map(c => <span className="pp-dot" key={c}>{c}</span>)}</p>}
        {block.note && <p className="dt-get-note">{block.note}</p>}
        {block.host && (
          <p className="dt-get-host"><b>{block.host.ask}</b> <span>{block.host.say}</span> <a className="pp-btn pp-btn--ghost" href={block.host.href} target="_blank" rel="noopener noreferrer">{block.host.label} <Out /></a></p>
        )}
        <CopyStatus copied={copied} />
      </div>
    </section>
  );
}

/** How to get it as three numbered steps: the first holds the command, and its number becomes a tick once that is copied. */
const Steps = ({ steps, done, children }: { steps: [string, string, string]; done: boolean; children: ReactNode }) => (
  <ol className="dt-steps">
    {steps.map((say, i) => (
      <li className="dt-step" key={say} data-done={(i === 0 && done) || undefined}>
        <b className="pp-display" aria-hidden="true"><span>{i + 1}</span>{i === 0 && <svg viewBox="0 0 24 24"><path pathLength={1} d="M4 12.5l5.5 5.5L20 6.5" /></svg>}</b>
        <p>{say}</p>
        {i === 0 && children}
      </li>
    ))}
  </ol>
);
