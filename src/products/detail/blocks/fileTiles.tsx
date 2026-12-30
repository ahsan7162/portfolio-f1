// The small coloured tile Markwright gives each kind of file, drawn as in its header.
import type { FileKind } from '../../types';
import '../../styles/file-tiles.css';

const PATHS: { [K in FileKind]: string } = {
  markdown: 'M6 3h8l4 4v14H6zM14 3v4h4',
  sheet: 'M4 5h16v14H4zM4 10h16M10 5v14',
  word: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12l1.2 5 1.8-4 1.8 4 1.2-5',
  slides: 'M4 5h16v11H4zM12 16v4M8.5 20h7',
  json: 'M9 4c-3 0-1.5 6-4 8 2.5 2 1 8 4 8M15 4c3 0 1.5 6 4 8-2.5 2-1 8-4 8',
  database: 'M5 6c0-3.5 14-3.5 14 0v12c0 3.5-14 3.5-14 0zM5 6c0 3.5 14 3.5 14 0M5 12c0 3.5 14 3.5 14 0',
  log: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
};

export const FileTile = ({ kind }: { kind: FileKind }) => (
  <span className="fl-tile" data-kind={kind} aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path pathLength={1} d={PATHS[kind]} /></svg>
  </span>
);
