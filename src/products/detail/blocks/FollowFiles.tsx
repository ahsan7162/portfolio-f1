// The files as a list beside the big window: where you are, which ones you have looked at, and a way to any of them.
// Pointing at one shows it, and a press stays there (followPeek.ts moves everything).
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import type { BlockOf } from '../../types';
import { FileTile } from './fileTiles';
import '../../styles/follow-files.css';

interface Props {
  label: string; files: BlockOf<'follow'>['files'];
  /** The file the page stands at (from 1), and the ones it has stood at. */
  at: number; seen: number[];
  /** -1 when it is let go of. */
  onShow: (i: number) => void; onPick: (i: number) => void;
}

export function FollowFiles({ label, files, at, seen, onShow, onPick }: Props) {
  const over = useRef({ i: -1, x: 0, y: 0 });
  const show = (i: number) => { if (over.current.i !== i) { over.current.i = i; onShow(i); } };
  const row = (el: EventTarget) => (el instanceof Element ? el.closest<HTMLElement>('.fl-row') : null);
  const move = (e: PointerEvent) => {
    // a scroll brings the list to a pointer that lies still: that is not pointing at it
    const { x, y } = over.current, still = x === e.clientX && y === e.clientY, r = row(e.target);
    over.current.x = e.clientX; over.current.y = e.clientY;
    if (r && !still) show(Number(r.dataset.i));
  };
  const keys = (e: KeyboardEvent) => {
    const r = row(e.target), to = e.key === 'ArrowDown' ? r?.nextElementSibling : e.key === 'ArrowUp' ? r?.previousElementSibling : null;
    if (to instanceof HTMLButtonElement) { e.preventDefault(); to.focus(); }
  };
  return (
    // the handlers only watch what the buttons in it are told
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <nav className="fl-nav" aria-label={label} onPointerMove={move} onPointerLeave={() => show(-1)} onKeyDown={keys}
      onFocus={e => { if (e.target.matches(':focus-visible')) show(Number(row(e.target)?.dataset.i ?? -1)); }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) show(-1); }}>
      <span className="fl-mark" aria-hidden="true" />
      {files.map((f, i) => (
        <button key={f.file} type="button" className="fl-row" data-i={i} data-kind={f.kind} data-seen={seen.includes(i + 1) || undefined} aria-current={at === i + 1 || undefined} onClick={() => { over.current.i = i; onPick(i); }}>
          <FileTile kind={f.kind} />
          <span className="fl-name">{f.file}</span>
          <svg className="fl-seen" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path pathLength={1} d="M4 10.5l4 4 8-9" /></svg>
        </button>
      ))}
    </nav>
  );
}
