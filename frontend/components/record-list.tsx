'use client';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { api, useLoad } from '@/lib/api';
import { formatDate, rupees } from '@/lib/format';
import { type Resource, type ResourceName, resources, STAGES } from '@/lib/resources';
import type { Reminders, Row } from '@/lib/types';
import { BillList } from './bill-list';
import { DeleteButton } from './delete-button';
import { Icon, sectionIcon } from './icons';
import { usePages } from './pager';
import { ReminderGroups } from './reminder-groups';
import { useToast } from './toast';

/** Each stage of the media CRM takes the colour of one part of the logo. */
const STAGE_COLOURS: Record<string, string> = { lead: 'bills', meeting: 'meetings', proposal: 'property', client: 'payments' };
export const matches = (q: string, ...values: unknown[]) => values.join(' ').toLowerCase().includes(q.trim().toLowerCase());

/** The list page of any record. Dated records use the reminder view; the rest are plain lists. */
export function RecordList({ name, children }: { name: ResourceName; children?: ReactNode }) {
  const r: Resource = resources[name];
  const [q, setQ] = useState('');
  return (
    <>
      <header className="head">
        <span className="tile big"><Icon name={sectionIcon(r.path)} size={26} /></span>
        <div className="titles"><h1>{r.title}</h1><p className="soft">{r.sub}</p></div>
        <input id="search" className="search" type="search" aria-label="Search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <Link className="btn main-btn" href={`${r.path}/new`}>Add {r.one}</Link>
      </header>
      {children}
      {name === 'bills' ? <BillList q={q} /> : r.kind ? <Dated r={r} q={q} /> : <Plain r={r} q={q} stages={name === 'clients'} />}
    </>
  );
}

export function Empty({ r, searching }: { r: Resource; searching: boolean }) {
  if (searching) return <p className="soft">Nothing matches your search.</p>;
  return <div className="empty"><b>{r.empty}</b><Link className="btn" href={`${r.path}/new`}>Add {r.one}</Link></div>;
}

function Dated({ r, q }: { r: Resource; q: string }) {
  const open = useLoad<Reminders>('/reminders');
  const all = useLoad<Row[]>(r.api);
  const toast = useToast();
  const reload = async () => { await Promise.all([open.reload(), all.reload()]); };
  const undo = async (row: Row) => {
    try { await api(`${r.api}/${row.id}/done`, 'PATCH', { done: false }); await reload(); } catch (e) { toast((e as Error).message); }
  };
  const done = (all.data ?? []).filter((row) => row.done && matches(q, row.title)).reverse();
  const [doneShown, donePager] = usePages(done, q);
  const error = open.error || all.error;
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!open.data || !all.data) return <p className="soft">Loading</p>;
  const items = open.data.items.filter((i) => i.kind === r.kind && matches(q, i.title, i.who, i.detail));
  return (
    <>
      {items.length ? <ReminderGroups items={items} reload={reload} start={q} /> : <Empty r={r} searching={!!q.trim()} />}
      {done.length > 0 && (
        <details>
          <summary>{r.done} ({done.length})</summary>
          <div className="cards">{doneShown.map((row) => (
            <div className="row" key={row.id}>
              <Link className="body" href={`${r.path}/${row.id}`}><b>{row.title}</b></Link>
              <span className="when">{row.amount != null && <b>{rupees(Number(row.amount))}</b>}<Link href={`/day/${row.date}`}>{formatDate(String(row.date), { day: 'numeric', month: 'short', year: 'numeric' })}</Link></span>
              <span className="acts"><button className="link" onClick={() => void undo(row)}>Undo</button><DeleteButton path={`${r.api}/${row.id}`} name={String(row.title)} onDeleted={reload} /></span>
            </div>
          ))}</div>
          {donePager}
        </details>
      )}
    </>
  );
}

function Plain({ r, q, stages }: { r: Resource; q: string; stages: boolean }) {
  const { data, error, reload } = useLoad<Row[]>(r.api);
  const label = (row: Row) => String(row.name ?? row.title);
  const rows = (data ?? []).filter((row) => matches(q, label(row), r.line?.(row)));
  const [shown, pager] = usePages(rows, q);
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p className="soft">Loading</p>;
  const bin = (row: Row) => <DeleteButton path={`${r.api}/${row.id}`} name={label(row)} note="This cannot be undone. Meetings, payments and follow-ups linked to it stay, without the link." onDeleted={reload} />;
  if (!rows.length) return <Empty r={r} searching={!!q.trim()} />;
  if (stages) {
    return (
      <div className="stages">
        {STAGES.map(([key, title]) => (
          <Stage key={key} title={title} colour={STAGE_COLOURS[key]} q={q} rows={rows.filter((row) => row.stage === key)}>
            {(row) => <div className="card" key={row.id}><Link href={`${r.path}/${row.id}`}><b>{label(row)}</b><span className="soft small">{r.line?.(row)}</span></Link>{bin(row)}</div>}
          </Stage>
        ))}
      </div>
    );
  }
  return (
    <>
      <div className="cards">{shown.map((row) => <div className="row" key={row.id}><Link className="body" href={`${r.path}/${row.id}`}><b>{label(row)}</b><span className="soft small">{r.line?.(row)}</span></Link><span className="acts">{bin(row)}</span></div>)}</div>
      {pager}
    </>
  );
}

function Stage({ title, colour, q, rows, children }: { title: string; colour: string; q: string; rows: Row[]; children: (row: Row) => ReactNode }) {
  const [shown, pager] = usePages(rows, q, 5);
  return <section className="stage" data-c={colour}><h2>{title}<span className="count">{rows.length}</span></h2>{shown.map(children)}{pager}</section>;
}
