// The four scenes the PR Dashboard demo plays by itself: Spot it, Pick it, Hand it off, Merge it. Each is a start
// state, an end state (what reduced motion shows), and a beat sheet in seconds that moves the camera and the
// pointer and makes the same changes the controls make. They follow on from each other, and every one ends
// inside the block's hold (HOLD_SCENE, 8.5 s). rest() puts the film layer back when the visitor takes over.
import { gsap } from '../motion';
import { camera, pointer, type FilmApi } from './film';
import { CHECKS, KEYS, land, merge, pick, promptKey, push, refocus, send, START, THREADS, type World } from './pr';
import { PR_PROMPTS } from './prData.gen';
import { PR, type FindingKey } from './prSample';
import type { AlertLine } from './PrView';

/** The demo's screen: the world, and what bb shows around it. */
export interface PrUi {
  w: World;
  /** The row j and k have reached in the list. */
  focus: number;
  /** The bb thread on the branch, slid in after a hand-off, with the prompt it got and what the agent did. */
  thread: boolean; prompt: string; agent: FindingKey[]; steps: number;
  toasts: { id: number; sent?: boolean; alert?: AlertLine }[];
  /** The approval's desktop notification and its count on My PRs. */
  banner: boolean;
  menu: boolean;
  /** Merge was pressed, and waits for its confirm. */
  confirm: boolean;
  /** The stuck PR has been opened once: its hint ring stops. */
  seen: boolean;
  /** The clock a scene skips to the next alert check. */
  clock: string | null;
}
export const FRESH: PrUi = { w: START, focus: 0, thread: false, prompt: '', agent: [], steps: 0, toasts: [], banner: false, menu: false, confirm: false, seen: false, clock: null };

/** The alert the reviewer's approval makes, as the plugin words it (diffWatch). */
export const APPROVAL: AlertLine = { kind: 'comment', headline: `mina-k commented · ${PR.repo}#${PR.number}`, detail: PR.title };
const toast = (x: PrUi, t: Omit<PrUi['toasts'][number], 'id'>) => [...x.toasts, { id: (x.toasts.at(-1)?.id ?? 0) + 1, ...t }];

/** Open #482: it lands on Checks while jobs fail or run, else on Comments while any are open, else on Overview (the plugin's firstTab). */
export const openUi = (x: PrUi): PrUi => ({ ...x, seen: true, menu: false, w: { ...x.w, view: 'pr', tab: !CHECKS.every(k => x.w.fixed.includes(k)) ? 'checks' : !THREADS.every(k => x.w.fixed.includes(k)) ? 'comments' : 'overview' } });
/** Confirmed: #482 is merged, and its page says so. */
export const mergeUi = (x: PrUi): PrUi => ({ ...x, confirm: false, banner: false, toasts: [], w: { ...merge(x.w), tab: 'overview' } });
/** Send to agent (or, from the ⋯ menu, every finding left): the prompt goes to the thread on the branch. */
export function sendUi(x: PrUi, all = false): PrUi {
  const before = x.w;
  const w = send(all ? KEYS.reduce((a, k) => (a.picked.includes(k) ? a : pick(a, k)), before) : before);
  if (w === before) return x;
  return { ...x, w, menu: false, thread: true, prompt: PR_PROMPTS[promptKey(w.sent)] ?? '', agent: w.sent.filter(k => !before.sent.includes(k)), steps: 0, toasts: toast(x, { sent: true }) };
}
/** CI reports on the agent's push; an approval arrives as an alert, a desktop banner and a count on My PRs. */
export function landUi(x: PrUi): PrUi {
  const w = land(x.w);
  const approved = w.approved && !x.w.approved;
  return { ...x, w, steps: x.agent.length + 1, toasts: approved ? toast(x, { alert: APPROVAL }) : x.toasts, banner: approved || x.banner };
}

export interface PrSceneApi extends FilmApi {
  act: (f: (s: PrUi) => PrUi) => void;
  /** Runs `make` and keeps the animation it returns, so a take-over lands it on its end. */
  fx: (make: () => gsap.core.Animation) => void;
  /** The scene's cost has landed: the block ticks its cost tag. */
  cost: () => void;
}
export interface PrScene { start: PrUi; end: PrUi; play: (api: PrSceneApi) => gsap.core.Timeline }

const q = (api: PrSceneApi, sel: string) => [...api.win.querySelectorAll(sel)];
const ALL: FindingKey[] = ['jitter', 'gone', 'unit', 'lint'];
const picked = (w: World) => ALL.reduce(pick, w);

const S0 = FRESH;
const S1: PrUi = { ...FRESH, seen: true };
const S2: PrUi = { ...S1, w: { ...picked(START), view: 'pr', tab: 'comments' } };
const S3 = sendUi(S2);
const S3done: PrUi = { ...S3, steps: S3.agent.length + 1, w: push(S3.w) };
const S4: PrUi = mergeUi({ ...landUi(S3done), thread: false });

export const PR_SCENES: PrScene[] = [
  {
    // Spot it. The list lands: rows rise, the rings turn in, the tiles pop. The pointer presses CI failing, the list
    // glides down to the one that is, and the camera leans in on why. The tab's request is the cost.
    start: S0, end: { ...S0, focus: 0 },
    play: api => {
      const tl = gsap.timeline();
      const cam = camera(tl, api), hand = pointer(tl, api);
      cam.set({ s: 1.1, rx: 7, ry: -5 }, 0);
      cam.to({ s: 1 }, 0, 1.3, 'power3.out');
      api.fx(() => gsap.timeline()
        .from(q(api, '.prd-row'), { y: 16, autoAlpha: 0, duration: 0.55, stagger: 0.07, ease: 'power3.out', clearProps: 'all' }, 0.1)
        .from(q(api, '.prd-row .prd-orb'), { rotation: -150, scale: 0.4, duration: 0.9, stagger: 0.07, ease: 'back.out(1.7)', clearProps: 'all' }, 0.2)
        .from(q(api, '.prd-tile, .prd-new'), { y: 14, scale: 0.9, autoAlpha: 0, duration: 0.5, stagger: 0.07, ease: 'back.out(1.7)', clearProps: 'all' }, 0.4));
      tl.call(api.cost, [], 0.9);
      hand.enter('[data-tile="failing"]', 1.3);
      hand.press('[data-tile="failing"]', 2.1, () => api.act(x => ({ ...x, focus: 0, w: refocus(x.w, 'failing') })), 0.6);
      hand.move('.prd-row[data-pr="482"] .prd-lead', 2.6, 0.7);
      cam.to({ s: 1.6, on: '.prd-row[data-pr="482"] .prd-why' }, 3.0, 1.3);
      hand.leave(4.6);
      cam.to({ s: 1 }, 5.6, 1.0);
      hand.enter('[data-tile="failing"]', 5.7);
      hand.press('[data-tile="failing"]', 6.7, () => api.act(x => ({ ...x, w: refocus(x.w, 'failing') })), 0.4);
      hand.leave(7.3);
      return tl;
    },
  },
  {
    // Pick it. Open #482: it lands on Checks. Overview says whose move it is in plain words, and a press on Fix unit goes
    // to that check. Fix with agent ticks both failed jobs, the Comments stop opens the threads, and the bar says 4 to fix.
    start: S1, end: S2,
    play: api => {
      const tl = gsap.timeline();
      const cam = camera(tl, api), hand = pointer(tl, api);
      hand.enter('.prd-row[data-pr="482"] .prd-row-t', 0.1);
      hand.press('.prd-row[data-pr="482"] .prd-row-t', 0.7, () => {
        api.act(openUi);
        api.fx(() => gsap.timeline()
          .from(q(api, '.prd-pr > :not(.prd-lit), .prd-tabs'), { y: 8, autoAlpha: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out', clearProps: 'all' })
          .from(q(api, '.prd-pr .prd-orb'), { rotation: -120, scale: 0.4, duration: 0.8, ease: 'back.out(1.7)', clearProps: 'all' }, 0)
          .from(q(api, '.prd-route li'), { x: -14, autoAlpha: 0, duration: 0.45, stagger: 0.09, ease: 'power3.out', clearProps: 'all' }, 0.2));
      });
      tl.call(api.cost, [], 0.9);
      hand.press('[data-tab="overview"]', 1.9, () => {
        api.act(x => ({ ...x, w: { ...x.w, tab: 'overview' } }));
        api.fx(() => gsap.from(q(api, '.prd-move'), { x: 14, autoAlpha: 0, duration: 0.4, stagger: 0.07, ease: 'power3.out', clearProps: 'all' }));
      }, 0.6);
      cam.to({ s: 1.4, on: '.prd-moves' }, 2.1, 0.9);
      hand.press('[data-move="check:test/unit"]', 3.7, () => api.act(x => ({ ...x, w: { ...x.w, tab: 'checks' } })), 0.7);
      cam.to({ s: 1 }, 3.8, 0.7);
      hand.press('[data-fix="unit"]', 4.8, () => api.act(x => ({ ...x, w: pick(x.w, 'unit') })));
      hand.press('[data-fix="lint"]', 5.4, () => api.act(x => ({ ...x, w: pick(x.w, 'lint') })), 0.4);
      hand.press('[data-stop="comments"]', 6.1, () => api.act(x => ({ ...x, w: { ...x.w, tab: 'comments' } })));
      hand.press('[data-fix="jitter"]', 6.8, () => api.act(x => ({ ...x, w: pick(x.w, 'jitter') })));
      hand.press('[data-fix="gone"]', 7.4, () => api.act(x => ({ ...x, w: pick(x.w, 'gone') })), 0.4);
      hand.leave(7.9);
      return tl;
    },
  },
  {
    // Hand it off. Send to agent: the plugin's prompt arrives in the thread on the branch, a section at a time;
    // the agent works through it and pushes. Nothing is written to GitHub.
    start: S2, end: S3done,
    play: api => {
      const tl = gsap.timeline();
      const cam = camera(tl, api), hand = pointer(tl, api);
      hand.enter('.prd-batch', 0.2);
      hand.press('[data-send]', 1.0, () => {
        api.act(x => sendUi(x));
        api.fx(() => gsap.timeline()
          .from(q(api, '.prd-thread'), { xPercent: 100, duration: 0.7, ease: 'expo.out', clearProps: 'all' })
          .from(q(api, '.prd-msg-sec'), { y: 10, autoAlpha: 0, duration: 0.45, stagger: 0.32, ease: 'power3.out', clearProps: 'all' }, 0.4)
          .from(q(api, '.prd-toast'), { y: 20, autoAlpha: 0, duration: 0.45, ease: 'back.out(1.8)', clearProps: 'all' }, 0.2));
      });
      tl.call(api.cost, [], 1.2);
      hand.leave(1.6);
      cam.to({ s: 1.3, on: '.prd-msg' }, 1.7, 1.2);
      const n = ALL.length;
      for (let i = 1; i <= n; i++) tl.call(() => api.act(x => ({ ...x, steps: i })), [], 3.2 + i * 0.55);
      cam.to({ s: 1.3, on: '.prd-step:last-of-type' }, 4.0, 1.4);
      tl.call(() => api.act(x => ({ ...x, steps: n + 1, w: push(x.w) })), [], 6.1);
      cam.to({ s: 1 }, 6.6, 1.3);
      return tl;
    },
  },
  {
    // Merge it. The clock skips to the next check: CI is green, the threads resolve, and the reviewer's approval arrives
    // as one alert. The four stops go green, the ring closes, and Merge, then its confirm, turns it violet with sparks.
    start: S3done, end: S4,
    play: api => {
      const tl = gsap.timeline();
      const cam = camera(tl, api), hand = pointer(tl, api);
      tl.call(() => api.act(x => ({ ...x, clock: '10:00' })), [], 0.2);
      tl.call(() => api.act(x => ({ ...x, clock: '10:05 · the 5-minute check' })), [], 1.0);
      tl.call(() => {
        api.act(landUi);
        api.fx(() => gsap.timeline()
          .from(q(api, '.prd-banner'), { y: -24, autoAlpha: 0, duration: 0.55, ease: 'back.out(1.6)', clearProps: 'all' })
          .from(q(api, '.prd-toast:last-child'), { y: 20, autoAlpha: 0, duration: 0.45, ease: 'back.out(1.8)', clearProps: 'all' }, 0.15));
      }, [], 1.6);
      tl.call(() => api.act(x => ({ ...x, thread: false, clock: null, w: { ...x.w, tab: 'overview' } })), [], 2.6);
      cam.to({ s: 1.4, on: '.prd-blk' }, 2.7, 1.0);
      tl.call(() => api.act(x => ({ ...x, banner: false, toasts: [] })), [], 3.7);
      cam.to({ s: 1 }, 4.0, 0.7);
      hand.enter('[data-merge]', 4.1);
      hand.press('[data-merge]', 4.9, () => api.act(x => ({ ...x, confirm: true })));
      hand.press('[data-confirm]', 5.7, () => api.act(mergeUi), 0.4);
      tl.call(api.cost, [], 5.8);
      hand.leave(5.9);
      cam.to({ s: 1.45, on: '.prd-pr .prd-orb' }, 5.8, 0.8);
      cam.to({ s: 1 }, 7.2, 1.0);
      return tl;
    },
  },
];

/** Every film layer at its CSS rest, the camera flat: the demo is whole the moment the visitor takes over. */
export function rest(root: Element) {
  gsap.set(root.querySelectorAll('.prd-cam, .prd-hand, [data-glow], [data-click], .prd-row, .prd-orb, .prd-tile, .prd-new, .prd-pr > *, .prd-tabs, .prd-route li, .prd-move, .prd-thread, .prd-msg-sec, .prd-toast, .prd-banner'), { clearProps: 'all' });
}
