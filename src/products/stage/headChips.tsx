// Live chips inside a statement's headline, by name (stage/names.ts): small working pieces of the product, drawn with
// the product's own kit and set in the sentence where its words name them. A statement head places them with {0},
// {1}; one looping timeline plays a sentence's chips together, so a key press and what it moves never drift apart.
// The markup is the still state, what reduced motion (and the page before any script) shows.
import type { ReactNode } from 'react';
import { gsap } from '../motion';
import { CHANNEL_NAMES, CHANNELS } from './dash';
import { BARS, LEADERS, leaderAt, SESSION, SPARK } from './headChipData';
import { catVars, Ring } from './jiraParts';
import type { HeadChipsName } from './names';
import { G } from './PrView';

export interface HeadChips {
  /** Each chip's drawing, in the order the head's {0}, {1} markers place them. */
  chips: ReactNode[];
  /** The sentence's loop, built paused; `q` and `qa` look inside the statement. */
  loop: (q: (s: string) => HTMLElement | null, qa: (s: string) => HTMLElement[]) => gsap.core.Timeline;
}

/** One of a roll's stacked states shows: the rest wait under it, out of sight. */
function roll(tl: gsap.core.Timeline, items: HTMLElement[], to: number, at: number) {
  items.forEach((el, i) => {
    if (i === to) tl.fromTo(el, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.42, ease: 'power3.out', immediateRender: false }, at + 0.1);
    else tl.to(el, { yPercent: -100, autoAlpha: 0, duration: 0.26, ease: 'power2.in' }, at);
  });
}

/** A key goes down and comes back, lit for the moment it is held. */
function press(tl: gsap.core.Timeline, key: HTMLElement | undefined, at: number) {
  if (!key) return;
  tl.to(key, { y: '0.07em', duration: 0.07, ease: 'power2.in' }, at)
    .to(key, { y: 0, duration: 0.22, ease: 'power2.out' }, at + 0.12)
    .fromTo(key.querySelector('i'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, at);
}

export const HEAD_CHIPS: Record<HeadChipsName, HeadChips> = {
  // #482 is failing; two findings are picked with Fix with agent, Send to agent hands them off, its CI runs again
  // (the row's spine turns amber) and passes (green). The batch bar's count and the row's tone, as the plugin has them.
  'pr:head': {
    chips: [
      <span className="dt-chip dt-chip--pr prd" key="pr">
        <span className="dt-chip-dot"><i data-tone="bad" data-still="" /><i data-tone="warn" /><i data-tone="good" /></span>#482
      </span>,
      <span className="dt-chip dt-chip--send prd" key="send">
        <span className="dt-chip-badge dt-chip-roll"><b>1</b><b data-still="">2</b></span>
        <span className="dt-chip-btn"><span className="dt-chip-roll"><b data-still=""><G n="fix" />Send to agent</b><b data-tone="good"><G n="check" />Sent to agent</b></span></span>
      </span>,
    ],
    loop: (q, qa) => {
      const dots = qa('.dt-chip-dot i'), badge = q('.dt-chip-badge'), picks = qa('.dt-chip-badge b'), say = qa('.dt-chip-btn .dt-chip-roll b'), btn = q('.dt-chip-btn');
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.5 });
      tl.set([...dots, ...picks, ...say], { autoAlpha: 0, yPercent: 0 }, 0).set([dots[0], picks[0], say[0]], { autoAlpha: 1 }, 0).set(badge, { autoAlpha: 0, scale: 0.3 }, 0);
      // picked, one finding then the other: the count shows only once something is picked, as the batch bar does
      tl.to(badge, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2.6)' }, 0.5);
      roll(tl, picks, 1, 1.1);
      // Send to agent: the button goes down, and the batch is sent
      tl.to(btn, { scale: 0.9, duration: 0.08, ease: 'power2.in' }, 1.9).to(btn, { scale: 1, duration: 0.4, ease: 'back.out(2.4)' }, 1.98);
      roll(tl, say, 1, 2.0);
      tl.to(badge, { autoAlpha: 0, scale: 0.3, duration: 0.3, ease: 'power2.in' }, 2.3);
      // the agent pushes: CI runs again, the spine turns amber and beats while it runs, then green
      tl.to(dots[0], { autoAlpha: 0, duration: 0.25 }, 2.7).to(dots[1], { autoAlpha: 1, duration: 0.25 }, 2.7)
        .fromTo(dots[1], { scale: 1 }, { scale: 1.45, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 3, immediateRender: false }, 2.8)
        .to(dots[1], { autoAlpha: 0, duration: 0.2 }, 4.1).fromTo(dots[2], { autoAlpha: 0, scale: 2 }, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(2)', immediateRender: false }, 4.1);
      roll(tl, say, 0, 5.4);
      tl.to(dots[2], { autoAlpha: 0, duration: 0.3 }, 6.0).to(dots[0], { autoAlpha: 1, duration: 0.3 }, 6.0);
      return tl;
    },
  },
  // J and K walk the list, S changes the status: each S carries the ticket on, To Do to In Progress to Done, its
  // ring filling by category as the plugin draws it. The board's columns are Jira's own status colours.
  'jira:head': {
    chips: [
      <span className="dt-chip dt-chip--board jbd" key="board">
        <i style={catVars('new')} /><i style={catVars('indeterminate')} /><i style={catVars('done')} />
        <span className="dt-chip-card dt-chip-roll" data-at="1"><span style={catVars('new')}><Ring cat="new" /></span><span style={catVars('indeterminate')} data-still=""><Ring cat="indeterminate" /></span><span style={catVars('done')}><Ring cat="done" /></span></span>
      </span>,
      <span className="dt-chip dt-chip--keys" key="keys">{['J', 'K', 'S'].map(k => <kbd key={k}>{k}<i /></kbd>)}</span>,
    ],
    loop: (q, qa) => {
      const card = q('.dt-chip-card'), rings = qa('.dt-chip-card > span'), keys = qa('.dt-chip--keys kbd'), cols = qa('.dt-chip--board > i');
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.4 });
      // the card's own place (data-at) is the still state; the loop starts it in To Do
      tl.set(card, { xPercent: 0, x: 0, autoAlpha: 1, attr: { 'data-at': 0 } }, 0).set(rings, { autoAlpha: 0, scale: 1 }, 0).set(rings[0], { autoAlpha: 1 }, 0);
      const step = (k: number, at: number) => {
        press(tl, keys[2], at);
        tl.to(card, { xPercent: 100 * k, x: `${0.12 * k}em`, duration: 0.55, ease: 'power3.inOut' }, at + 0.1)
          .to(rings[k - 1], { autoAlpha: 0, duration: 0.2 }, at + 0.32)
          .fromTo(rings[k], { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2.2)', immediateRender: false }, at + 0.32)
          // the column it lands in lights for a beat
          .fromTo(cols[k], { '--lit': 0.75 }, { '--lit': 0, duration: 0.7, ease: 'power2.out', immediateRender: false }, at + 0.55);
      };
      press(tl, keys[0], 0.4);
      press(tl, keys[1], 0.85);
      step(1, 1.4);
      press(tl, keys[0], 2.7);
      step(2, 3.2);
      // done: the ticket leaves the board and the next one is in To Do
      tl.to(card, { autoAlpha: 0, duration: 0.3 }, 4.9);
      return tl;
    },
  },
  // A chart in a reply: Harbor Coffee's revenue line draws in, then the thread moves on and it scrolls up and away.
  // The dashboard beside it stays and answers each channel filter at once, its model-call count never moving off 0.
  'dash:head': {
    chips: [
      <span className="dt-chip dt-chip--reply" key="reply">
        <span className="dt-chip-feed">
          <span><svg viewBox="0 0 40 12" aria-hidden="true"><path d={SPARK} pathLength={1} /></svg></span>
          <span><i /><i /></span>
          <span><i /><i /></span>
        </span>
      </span>,
      <span className="dt-chip dt-chip--dash" key="dash">
        <span className="dt-chip-filter dt-chip-roll">{CHANNELS.map((ch, i) => <b key={ch} data-still={i === 1 ? '' : undefined}>{CHANNEL_NAMES[ch]}</b>)}</span>
        {/* oxlint-disable-next-line react/no-array-index-key -- the bars, by their place */}
        <span className="dt-chip-bars">{BARS[1].map((h, i) => <i key={i} style={{ transform: `scaleY(${h})` }} />)}</span>
        <span className="dt-chip-calls"><b>0</b> model calls</span>
      </span>,
    ],
    loop: (q, qa) => {
      const feed = q('.dt-chip-feed'), line = q('.dt-chip-feed path'), names = qa('.dt-chip-filter b'), bars = qa('.dt-chip-bars i'), zero = q('.dt-chip-calls b');
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.3 });
      tl.set(feed, { y: 0, autoAlpha: 1 }, 0).set(names, { autoAlpha: 0, yPercent: 0 }, 0).set(names[0], { autoAlpha: 1 }, 0)
        .set(bars, { scaleY: i => BARS[0][i] }, 0)
        .fromTo(line, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', immediateRender: false }, 0.1)
        // the thread moves on: new messages push the chart up and out of sight
        .to(feed, { y: '-1.2em', duration: 0.6, ease: 'power3.inOut' }, 1.6)
        .to(feed, { y: '-2.4em', duration: 0.6, ease: 'power3.inOut' }, 2.8)
        .to(feed, { autoAlpha: 0, duration: 0.3 }, 5.0);
      // the dashboard answers each filter, with no model call
      [1, 2, 3, 0].forEach((c, k) => {
        const at = 1.0 + k * 1.15;
        roll(tl, names, c, at);
        tl.to(bars, { scaleY: i => BARS[c][i], duration: 0.5, ease: 'power3.out', stagger: 0.04 }, at + 0.12)
          .fromTo(zero, { scale: 1.5 }, { scale: 1, duration: 0.4, ease: 'back.out(2)', immediateRender: false }, at + 0.2);
      });
      return tl;
    },
  },
  // Tick a box as you would in a document; the file on disk changes on that one line, and the diff says so.
  'md:head': {
    chips: [
      <span className="dt-chip dt-chip--task" key="task">
        <span className="dt-chip-box"><i data-still="" /><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.6 6.3l2.3 2.3 4.6-5" pathLength={1} /></svg></span><span className="dt-chip-text"><i /><i /></span>
      </span>,
      <span className="dt-chip dt-chip--diff" key="diff">
        {/* oxlint-disable-next-line react/no-array-index-key -- the file's lines, by their place */}
        <span className="dt-chip-file">{[0.9, 0.62, 0.78, 0.5, 0.7].map((w, i) => <i key={i} style={{ width: `${w * 100}%` }} data-touched={i === 2 ? '' : undefined} data-still={i === 2 ? '' : undefined} />)}</span>
        <span className="dt-chip-count" data-still=""><b>+1</b> <s>−1</s></span>
      </span>,
    ],
    loop: (q) => {
      const fill = q('.dt-chip-box i'), tick = q('.dt-chip-box path'), row = q('.dt-chip-file [data-touched]'), count = q('.dt-chip-count');
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.4 });
      const edit = (on: boolean, at: number) => {
        tl.to(fill, { autoAlpha: on ? 1 : 0, scale: on ? 1 : 0.6, duration: 0.25, ease: on ? 'back.out(2.4)' : 'power2.in' }, at)
          .to(tick, { strokeDashoffset: on ? 0 : 1, duration: on ? 0.35 : 0.2, ease: 'power2.out' }, at + (on ? 0.1 : 0))
          // the one line it wrote lights; the rest of the file is the bytes it was
          .to(row, { '--mark': on ? 1 : 0, duration: 0.4, ease: 'power2.out' }, at + 0.3)
          .to(count, { autoAlpha: on ? 1 : 0, y: on ? 0 : '0.3em', duration: 0.35, ease: 'power3.out' }, at + 0.35);
      };
      tl.set(fill, { autoAlpha: 0, scale: 0.6 }, 0).set(tick, { strokeDashoffset: 1 }, 0).set(row, { '--mark': 0 }, 0).set(count, { autoAlpha: 0, y: '0.3em' }, 0);
      edit(true, 0.6);
      edit(false, 3.4);
      return tl;
    },
  },
  // A session spent down to its limit: the % left and its wash as the plugin reads the window (room, tight, out),
  // the reset counting down beside it, and the reset giving the window back.
  'usage:head': {
    chips: [
      <span className="dt-chip dt-chip--tile" key="tile">
        <i data-wash="tight" /><i data-wash="out" />
        <span className="dt-chip-meter"><i style={{ transform: `scaleX(${SESSION[1].frac})` }} /></span>
        {/* oxlint-disable-next-line react/no-array-index-key -- the moments of the week, by their place */}
        <span className="dt-chip-roll">{SESSION.map((s, i) => <b key={i} data-still={i === 1 ? '' : undefined}>{s.left}</b>)}</span>left
      </span>,
      <span className="dt-chip dt-chip--reset" key="reset">
        {/* oxlint-disable-next-line react/no-array-index-key -- the moments of the week, by their place */}
        <span>Resets in</span><span className="dt-chip-roll">{SESSION.map((s, i) => <b key={i} data-still={i === 1 ? '' : undefined}>{s.resets}</b>)}</span>
      </span>,
    ],
    loop: (q, qa) => {
      const left = qa('.dt-chip--tile .dt-chip-roll b'), resets = qa('.dt-chip--reset .dt-chip-roll b'), meter = q('.dt-chip-meter i');
      const wash = { tight: q('[data-wash="tight"]'), out: q('[data-wash="out"]') };
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.2 });
      tl.set([...left, ...resets], { autoAlpha: 0, yPercent: 0 }, 0).set([left[0], resets[0]], { autoAlpha: 1 }, 0)
        .set(meter, { scaleX: 1 }, 0).set([wash.tight, wash.out], { autoAlpha: 0 }, 0);
      SESSION.forEach((s, k) => {
        if (!k) return;
        const at = 0.5 + (k - 1) * 1.1;
        roll(tl, left, k, at);
        roll(tl, resets, k, at);
        tl.to(meter, { scaleX: s.frac, duration: k === SESSION.length - 1 ? 0.7 : 0.5, ease: 'power3.inOut' }, at + 0.05)
          .to(wash.tight, { autoAlpha: s.state === 'tight' ? 1 : 0, duration: 0.3 }, at + 0.1)
          .to(wash.out, { autoAlpha: s.state === 'out' ? 1 : 0, duration: 0.3 }, at + 0.1);
      });
      tl.to({}, { duration: 0.9 });
      return tl;
    },
  },
  // The reply is a decision to tune: five presses of − on Ops cost, and the plugin's own ranking puts Redis first,
  // so the button names it. One click on it, and the pick goes back to the agent as your next message.
  'oui:head': {
    chips: [
      <span className="dt-chip dt-chip--weigh" key="weigh">
        Ops cost<kbd>−<i /></kbd><span className="dt-chip-roll">{[5, 4, 3, 2, 1, 0].map(n => <b key={n} data-still={n === 5 ? '' : undefined}>{n}</b>)}</span><kbd>+<i /></kbd>
      </span>,
      <span className="dt-chip dt-chip--answer" key="answer">
        <span className="dt-chip-roll">
          {LEADERS.map((name, i) => <b key={name} data-still={i ? undefined : ''}>Go with {name}</b>)}
          <b data-sent=""><G n="check" />Sent</b>
        </span>
      </span>,
    ],
    loop: (q, qa) => {
      const minus = q('.dt-chip--weigh kbd'), digits = qa('.dt-chip--weigh .dt-chip-roll b'), says = qa('.dt-chip--answer .dt-chip-roll b'), btn = q('.dt-chip--answer');
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.4 });
      tl.set([...digits, ...says], { autoAlpha: 0, yPercent: 0 }, 0).set([digits[0], says[0]], { autoAlpha: 1 }, 0);
      // five presses of −, Ops cost 5 to 0; the ranking is the plugin's, so the leader changes only when it says
      for (let k = 1; k <= 5; k++) {
        const at = 0.5 + (k - 1) * 0.32;
        press(tl, minus ?? undefined, at);
        roll(tl, digits, k, at);
        if (leaderAt(5 - k) !== leaderAt(5 - k + 1)) roll(tl, says, LEADERS.indexOf(leaderAt(5 - k)), at + 0.25);
      }
      // one click: Go with Redis queue goes back into the thread as your message
      tl.to(btn, { scale: 0.92, duration: 0.08, ease: 'power2.in' }, 2.9).to(btn, { scale: 1, duration: 0.4, ease: 'back.out(2.4)' }, 2.98);
      roll(tl, says, says.length - 1, 3.0);
      // tuned back for the next go
      roll(tl, says, 0, 4.9);
      roll(tl, digits, 0, 4.9);
      return tl;
    },
  },
};
