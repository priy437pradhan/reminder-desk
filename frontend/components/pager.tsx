'use client';
import { type ReactNode, useEffect, useState } from 'react';

const SIZE = 10;

/** Splits a list into pages. Pass a "start" text that changes with the search or filter, to go back to page 1. */
export function usePages<T>(rows: T[], start = '', size = SIZE): [shown: T[], pager: ReactNode] {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [start]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const now = Math.min(page, pages);
  const from = (now - 1) * size;
  const near = [...new Set([1, now - 1, now, now + 1, pages])].filter((n) => n >= 1 && n <= pages);
  const go = (n: number) => () => setPage(n);
  const pager = pages > 1 && (
    <nav className="pager" aria-label="Pages">
      <button disabled={now === 1} onClick={go(now - 1)}>Previous</button>
      {near.map((n, i) => (
        <span key={n}>
          {i > 0 && n - near[i - 1] > 1 && <i>…</i>}
          <button aria-label={`Page ${n}`} aria-current={n === now ? 'page' : undefined} onClick={go(n)}>{n}</button>
        </span>
      ))}
      <button disabled={now === pages} onClick={go(now + 1)}>Next</button>
      <small>{from + 1} to {Math.min(from + size, rows.length)} of {rows.length}</small>
    </nav>
  );
  return [rows.slice(from, from + size), pager];
}
