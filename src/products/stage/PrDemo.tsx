// PR Dashboard, playable: see why the stuck pull request is stuck, pick what blocks it with Fix with agent,
// send it to the agent on its branch, watch its ring close, and merge it. The agent and the reviewer are played by the
// demo; the prompt is the plugin's own (prData.gen.ts) and the blockers come from its own rule (pr.ts).
// Given a `scene`, it plays that scene by itself (prScenes.ts) until the visitor takes over.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { Toggle } from '@ui-sdk/react/toggle';
import { Tabs, TabsList, TabsTab } from '@ui-sdk/react/tabs';
import { Slide } from '../detail/blocks/shared';
import { gsap, reducedMotion, useGSAP } from '../motion';
import type { DemoProps } from '../types';
import { AGENT_STEPS, blockersOf, canMerge, CHECKS, facts, nextMoves, openCount, pick, push, refocus, rows, START, tally, THREADS, totals, type Move, type StopKey, type World } from './pr';
import { PR, THREAD, type FindingKey } from './prSample';
import { APPROVAL, FRESH, landUi, mergeUi, openUi, PR_SCENES, rest, sendUi, type PrUi } from './prScenes';
import { AlertList, AlertToast, Av, Banner, CheckCard, G, Head, ListHead, Moves, jobName, Row, ThreadCard, ThreadPanel, Tiles, Toast, Win, type AlertLine } from './PrView';

/** Already waiting in "New since you last looked" when the demo opens. */
const EARLIER: AlertLine = { kind: 'ci', headline: `CI failing · ${PR.repo}#${PR.number}`, detail: `${CHECKS.map(jobName).join(', ')} — ${PR.title}` };

/** One Send's beats in the visitor's hands: the agent works, pushes, CI reports, and the reviewer answers. */
const BEATS = { step: 600, push: 2300, land: 3700, close: 5600 };

/**
 * Rows and moves marked `data-glide` slide to a new place instead of jumping there, as the plugin's do. Measured on every
 * commit, from layout, so the camera and a slide still under way never count as a move.
 */
function useGlide(root: RefObject<HTMLElement | null>, on: boolean) {
  const places = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const now = new Map<string, number>();
    for (const el of root.current?.querySelectorAll<HTMLElement>('[data-glide]') ?? []) {
      let y = 0;
      for (let n: HTMLElement | null = el; n && !n.classList.contains('prd-page'); n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      now.set(el.dataset.glide!, y);
      const from = places.current.get(el.dataset.glide!);
      if (!on || reducedMotion() || from === y) continue;
      if (from === undefined) { if (places.current.size) gsap.fromTo(el, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.38, ease: 'power3.out', clearProps: 'all' }); }
      else gsap.fromTo(el, { y: from - y }, { y: 0, duration: 0.42, ease: 'back.out(1.3)', clearProps: 'transform' });
    }
    places.current = now;
  });
}

export function PrDemo({ active, onTally, scene, fresh }: DemoProps) {
  const root = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const startOf = (n: number | undefined) => {
    const sc = n === undefined ? undefined : PR_SCENES[n];
    return sc && (reducedMotion() ? sc.end : sc.start);
  };
  const [ui, setUi] = useState<PrUi>(() => startOf(scene) ?? FRESH);
  const [playing, setPlaying] = useState(scene);
  if (scene !== playing) {
    setPlaying(scene);
    const st = startOf(scene);
    if (st) setUi(st);
  }
  const now = useRef(ui);
  useLayoutEffect(() => { now.current = ui; });
  const fx = useRef(new Set<gsap.core.Animation>());
  const tl = useRef<gsap.core.Timeline | null>(null);
  const timers = useRef<number[]>([]);
  const { contextSafe } = useGSAP({ scope: root });
  const film = scene !== undefined && !reducedMotion();

  const act = (f: (x: PrUi) => PrUi) => { const n = f(now.current); if (n !== now.current) { now.current = n; setUi(n); } };
  const world = (f: (w: World) => World) => act(x => ({ ...x, w: f(x.w) }));
  const clearTimers = () => { for (const t of timers.current) clearTimeout(t); timers.current = []; };
  const finish = () => { for (const a of fx.current) a.progress(1).kill(); fx.current.clear(); };
  const stop = () => { tl.current?.kill(); tl.current = null; finish(); if (root.current) rest(root.current); };
  // Timers die with the demo. clearTimers only reads a ref, so the first one is the one.
  // oxlint-disable-next-line react/exhaustive-effect-dependencies
  useEffect(() => clearTimers, []);

  const count = tally(ui.w);
  useEffect(() => { onTally?.(count); }, [count, onTally]);
  useGlide(root, ui.w.view === 'list');
  // what the visitor has done, for the scenes block's Your turn
  const goal = ui.w.merged ? 'merge' : ui.w.sent.length ? 'send' : ui.w.picked.length ? 'pick' : null;
  useEffect(() => { if (goal && !film) root.current?.dispatchEvent(new CustomEvent('scene-goal', { detail: goal, bubbles: true })); }, [goal, film]);

  // A scene change stops what was playing: the visitor took over, or another scene was picked.
  // A scene that ends with no other after it (the visitor took over, or the block left the screen) lands on its end
  // first, so the demo is handed over whole, never half built.
  // The landing runs just after this commit: its changes flushSync, which React cannot do mid-commit.
  useGSAP(() => {
    clearTimers();
    const t = scene === undefined ? tl.current : null;
    if (t) { tl.current = null; t.pause(); queueMicrotask(() => { t.progress(1).kill(); stop(); }); return; }
    stop();
  }, { dependencies: [scene], scope: root });
  useGSAP(() => {
    const sc = scene === undefined ? undefined : PR_SCENES[scene];
    const [w, c, el] = [win.current, cam.current, root.current];
    const hand = w?.querySelector('.prd-hand');
    if (!sc || tl.current || !w || !c || !el || !hand || reducedMotion()) return;
    rest(el);
    const at = (sel: string) => {
      const box = w.getBoundingClientRect();
      const k = box.width / w.offsetWidth || 1;
      const r = w.querySelector(sel)?.getBoundingClientRect();
      return r ? { x: (r.left + r.width / 2 - box.left) / k, y: (r.top + r.height / 2 - box.top) / k } : { x: 0, y: 0 };
    };
    tl.current = sc.play({
      hand, at, win: w, cam: c,
      act: f => flushSync(() => act(f)),
      fx: make => contextSafe(() => { const a = make(); fx.current.add(a); void a.then(() => fx.current.delete(a)); })(),
      amp: Math.min(1, Math.max(0.4, (w.offsetWidth - 300) / 700)),
      cost: () => el.dispatchEvent(new CustomEvent('scene-cost', { bubbles: true })),
    });
  }, { dependencies: [scene], scope: root });

  // ---- what the visitor can do ----
  const open = () => act(openUi);
  const back = () => act(x => ({ ...x, w: { ...x.w, view: 'list' }, menu: false, confirm: false }));
  const toStop = (k: StopKey) => world(x => ({ ...x, tab: k === 'checks' ? 'checks' : k === 'comments' ? 'comments' : 'overview' }));
  const follow = (m: Move) => world(x => ({ ...x, tab: m.go ?? x.tab }));
  const toggle = (k: FindingKey) => world(w => pick(w, k));
  /** Send the picks (or, from the menu, every finding left) to the thread on the branch, then let the world answer. */
  const handOff = (all = false) => {
    const before = now.current;
    act(x => sendUi(x, all));
    if (film || now.current === before) return;
    clearTimers();
    const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, reducedMotion() ? 0 : ms));
    now.current.agent.forEach((_, i) => later(BEATS.step * (i + 1), () => act(x => ({ ...x, steps: i + 1 }))));
    later(BEATS.push, () => world(push));
    later(BEATS.land, () => act(landUi));
    later(BEATS.close, () => act(x => ({ ...x, thread: false, toasts: x.toasts.slice(-1) })));
  };
  const again = () => { clearTimers(); act(() => ({ ...FRESH, seen: true })); };

  // Your turn starts from the stuck list. Queued, so it comes after the last scene has landed.
  useEffect(() => { if (fresh) queueMicrotask(() => setUi(() => FRESH)); }, [fresh]);

  // j and k move through the list, Enter opens: only while this demo is on screen, never while typing.
  useEffect(() => {
    if (!active || film) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest('input, textarea, [contenteditable]')) return;
      const x = now.current;
      if (x.w.view !== 'list') return;
      if (e.key === 'j' || e.key === 'k' || e.key === 'Enter') root.current?.dispatchEvent(new CustomEvent('scene-input', { bubbles: true }));
      const n = Math.max(1, rows(x.w).flatMap(g => g.prs).length);
      if (e.key === 'j' || e.key === 'k') act(y => ({ ...y, focus: (y.focus + (e.key === 'j' ? 1 : n - 1)) % n }));
      // Enter on a control elsewhere on the page is that control's, not the list's.
      else if (e.key === 'Enter' && rows(x.w).flatMap(g => g.prs)[x.focus]?.number === PR.number && !(e.target as Element).closest('button, a, summary, [role=button], [role=tab]')) open();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const takeOver = () => { if (scene !== undefined) { stop(); } };
  const w = ui.w;
  const f = facts(w);
  const list = rows(w), at = list.flatMap(g => g.prs)[ui.focus]?.number;
  const changed = w !== START || ui.thread || ui.toasts.length > 0;
  const alerts = ui.banner ? [APPROVAL, EARLIER] : [EARLIER];

  const fixBtn = (k: FindingKey) => {
    const picked = w.picked.includes(k);
    return (
      <Toggle className="prd-btn" data-fix={k} pressed={picked} disabled={w.sent.includes(k)} onPressedChange={() => toggle(k)}>
        <G n={picked ? 'check' : 'fix'} />Fix with agent
      </Toggle>
    );
  };

  let page: ReactNode;
  if (w.view === 'list') {
    page = (
      <>
        <ListHead open={openCount(w)} merged={w.merged} />
        <div className="prd-cols">
          <div>
            {list.map(g => (
              <section className="prd-grp" key={g.repo}>
                <h3 className="prd-grp-h" data-glide={g.repo}><G n="chev" /><span>{g.repo.split('/')[0]}/<b>{g.repo.split('/')[1]}</b></span><i>{g.prs.length}</i></h3>
                <div className="prd-rows">
                  {g.prs.map(p => {
                    const mine = p.number === PR.number;
                    return <Row key={p.number} pr={{ ...p, jobs: mine && f.ci === 'failing' ? CHECKS.filter(k => !w.fixed.includes(k)).map(k => jobName(k).split(' › ')[1]) : undefined }}
                      onOpen={mine ? open : undefined} onDone={() => world(x => ({ ...x, aside: [...x.aside, p.number] }))} focused={at === p.number} hint={mine && !ui.seen} />;
                  })}
                </div>
              </section>
            ))}
            {list.length === 0 && <p className="prd-none">{w.focus ? 'None of your open pull requests.' : 'Nothing open that you haven’t set aside.'}</p>}
            {w.aside.length > 0 && <p className="prd-aside">{w.aside.length} done or snoozed · <button type="button" onClick={() => world(x => ({ ...x, aside: [] }))}>Bring back</button></p>}
          </div>
          <div className="prd-side">
            {!w.merged && <AlertList alerts={alerts} />}
            <Tiles totals={totals(w)} focus={w.focus} onFocus={t => act(x => ({ ...x, focus: 0, w: refocus(x.w, t) }))} />
          </div>
        </div>
      </>
    );
  } else {
    const blockers = blockersOf(f);
    const failing = CHECKS.filter(k => !w.fixed.includes(k));
    const running = w.running ? failing.filter(k => w.sent.includes(k)) : [];
    const stuck = failing.filter(k => !running.includes(k));
    const unresolved = THREADS.filter(k => !w.fixed.includes(k));
    const { yours, others } = nextMoves(w);
    page = (
      <>
        <div className="prd-back">
          <button type="button" onClick={back}><G n="back" />All PRs</button>
          <span className="prd-back-end">
            {w.merged ? <span className="prd-gone"><G n="tick" />Merged</span>
              : !canMerge(w) ? <span className="prd-btn prd-btn--ghost prd-wide" aria-hidden="true"><G n="draft" />Convert to draft</span>
                : ui.confirm ? <>
                  <button type="button" className="prd-btn prd-btn--ghost" onClick={() => act(x => ({ ...x, confirm: false }))}>Cancel</button>
                  <button type="button" className="prd-btn prd-btn--solid" data-confirm="" onClick={() => act(mergeUi)}>Confirm squash and merge</button>
                </> : <button type="button" className="prd-btn prd-btn--solid prd-merge" data-merge="" onClick={() => act(x => ({ ...x, confirm: true }))}><G n="merge" />Squash and merge</button>}
            <span className="prd-btn prd-wide" aria-hidden="true"><G n="ext" />Open on GitHub</span>
            <button type="button" className="prd-btn prd-btn--ghost" aria-label="Pull request actions" aria-expanded={ui.menu} data-menu="" onClick={() => act(x => ({ ...x, menu: !x.menu }))}><G n="more" /></button>
            {ui.menu && (
              <span className="prd-menu" role="menu">
                <span>Link to thread</span><span>Ask a question</span><span>Explain this PR</span>
                <button type="button" role="menuitem" data-fixall="" disabled={!failing.length && !unresolved.length} onClick={() => handOff(true)}>Fix findings in a thread</button>
                <hr /><span>Open on GitHub</span><span>Copy link</span><span>Copy PR number</span>{!w.merged && <span>Close pull request</span>}
              </span>
            )}
          </span>
        </div>
        <Head facts={f} blockers={blockers} ready={canMerge(w)} merged={w.merged} title={PR.title} tag={`${PR.repo}#${PR.number}`} onStop={toStop}
          checks={[{ id: 'stuck', n: stuck.length, tone: 'bad' }, { id: 'run', n: running.length, tone: 'warn', live: true }, { id: 'ok', n: 6 - failing.length, tone: 'good' }]}
          meta={<>
            <p className="prd-by"><span className="prd-who"><Av who={PR.author} />{PR.author}</span>{w.merged ? 'merged' : 'wants to merge'}<code>{PR.headRefName}</code><G n="go" /><code>{PR.baseRefName}</code><span className="prd-add">+186</span><span className="prd-del">−42</span><span className="prd-share" aria-hidden="true"><i data-tone="good" style={{ flexGrow: 186 }} /><i data-tone="bad" style={{ flexGrow: 42 }} /></span>in 4 files</p>
            <p className="prd-revs">Reviewers
              <span className="prd-who" data-tone={w.approved ? 'good' : 'bad'}><Av who="mi" />mina-k<G n={w.approved ? 'check' : 'x'} /></span>
              <span className="prd-who" data-tone="good"><Av who="pr" />priya-n<G n="check" /></span>
            </p>
          </>} />
        <TabsList className="prd-tabs">
          <Slide />
          <TabsTab value="overview" data-tab="overview" onClick={() => world(x => ({ ...x, tab: 'overview' }))}><G n="file" />Overview <b>3</b></TabsTab>
          <TabsTab value="checks" data-tab="checks" onClick={() => world(x => ({ ...x, tab: 'checks' }))}><G n="check" />Checks <b data-tone={stuck.length ? 'bad' : undefined}>6</b></TabsTab>
          <span aria-disabled="true"><G n="diff" />Files <b>4</b></span>
          <span aria-disabled="true"><G n="commit" />Commits <b>{w.fixed.length ? 6 : 5}</b></span>
          <TabsTab value="comments" data-tab="comments" onClick={() => world(x => ({ ...x, tab: 'comments' }))}><G n="msg" />Comments <b data-tone={unresolved.length ? 'bad' : undefined}>{unresolved.length}</b></TabsTab>
        </TabsList>
        <div className="prd-body" role="tabpanel">
          {w.tab === 'overview' ? (
            <div className="prd-over">
              <div className="prd-desc">
                <p className="prd-who"><Av who={PR.author} /><span>{PR.author} <small>opened this 2d ago</small></span></p>
                <p>Retries failed webhook deliveries with exponential backoff instead of dropping them.</p>
                <ul><li>Up to 6 attempts, doubling from 30 s</li><li>A 10% jitter keeps a burst of failures apart</li><li>After the last attempt the delivery is marked dead</li></ul>
              </div>
              {!w.merged && <div className="prd-side2">
                <Moves title="Your move" moves={yours} onGo={follow} tint />
                {others.length > 0 && <Moves title="Waiting on others" moves={others} onGo={follow} />}
              </div>}
            </div>
          ) : w.tab === 'checks' ? (
            <>
              <div className="prd-prog">
                <div className="prd-prog-bar">{([['bad', stuck.length], ['warn', running.length], ['good', 6 - failing.length]] as const).filter(([, n]) => n > 0).map(([t, n]) => <i key={t} data-tone={t} style={{ flexGrow: n }} />)}</div>
                <p>{stuck.length > 0 && <span><G n="x" /><b>{stuck.length}</b> failing</span>}{running.length > 0 && <span><G n="clock" /><b>{running.length}</b> running</span>}<span><G n="check" /><b>{6 - failing.length}</b> passed</span></p>
              </div>
              {CHECKS.map(k => <CheckCard key={k} k={k} done={w.fixed.includes(k)} running={running.includes(k)} action={fixBtn(k)} />)}
            </>
          ) : (
            [...THREADS].sort((a, b) => Number(w.fixed.includes(a)) - Number(w.fixed.includes(b))).map(k => <ThreadCard key={k} k={k} done={w.fixed.includes(k)} action={fixBtn(k)} />)
          )}
        </div>
      </>
    );
  }

  const steps = [...ui.agent.map(k => AGENT_STEPS[k]), `Pushed to ${PR.headRefName}`].map((text, i) => ({ text, done: i < ui.steps }));

  return (
    // The Tabs root sits here because the tab list lives in the page view, which swaps out with the list view.
    // Each tab keeps its onClick: a press on the selected one still counts as a change (Start over shows).
    <Tabs value={w.tab} onValueChange={(v) => world(x => ({ ...x, tab: v as World['tab'] }))} render={<div ref={root} />}
      className="prd prd-demo" data-film={film ? '' : undefined} onClickCapture={takeOver} onKeyDownCapture={takeOver}>
      <div className="prd-cam" ref={cam}>
          <Win winRef={win} badge={ui.banner ? 1 : 0} top={changed && !film ? <button type="button" className="prd-again" onClick={again}>Start over</button> : null} over={<>
            {ui.thread && <ThreadPanel prompt={ui.prompt} steps={steps.slice(0, Math.max(1, Math.min(steps.length, ui.steps + 1)))}><button type="button" className="prd-x" aria-label="Close the thread" onClick={() => act(x => ({ ...x, thread: false }))}>✕</button></ThreadPanel>}
            {w.picked.length > 0 && (
              <div className="prd-batch">
                <span>{w.picked.length} to fix</span>
                <button type="button" className="prd-btn prd-btn--solid" data-send="" onClick={() => handOff()}><G n="fix" />Send to agent</button>
                <button type="button" className="prd-btn prd-btn--ghost" onClick={() => world(x => ({ ...x, picked: [] }))}>Clear</button>
              </div>
            )}
            <div className="prd-toasts" aria-live="polite">
              {ui.toasts.slice(-2).map(t => (t.sent ? <Toast key={t.id} title={`Sent to ${THREAD.title}`} action="Open" /> : t.alert ? <AlertToast key={t.id} a={t.alert} /> : null))}
            </div>
            {ui.banner && <Banner title={APPROVAL.headline} body={APPROVAL.detail} />}
            {ui.clock && <span className="prd-clock">{ui.clock}</span>}
            <i className="prd-glow" data-glow="" aria-hidden="true" />
            <i className="prd-click" data-click="" aria-hidden="true" />
            <svg className="prd-hand" viewBox="0 0 14 19" aria-hidden="true"><path d="M1 1v14.5l3.6-3.3 2.7 6 2.4-1.1-2.6-5.8H12z" /></svg>
          </>}>{page}</Win>
      </div>
    </Tabs>
  );
}

