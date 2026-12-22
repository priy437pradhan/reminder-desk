'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api, useLoad } from '@/lib/api';
import { formatDate, rupees } from '@/lib/format';
import { CATEGORIES, REPEATS, resources } from '@/lib/resources';
import type { Bill, Reminder, Reminders } from '@/lib/types';
import { DeleteButton } from './delete-button';
import { Icon } from './icons';
import { MessageDialog } from './message-dialog';
import { usePages } from './pager';
import { Empty, matches } from './record-list';
import { deleteNote } from './reminder-groups';
import { useToast } from './toast';

const DATES: [label: string, field: 'startedOn' | 'cardBillOn' | 'autoPayOn' | 'date' | 'initiatedOn' | 'deductOn' | 'renewsOn'][] = [
  ['Service taken', 'startedOn'], ['Card bill comes', 'cardBillOn'], ['Auto-pay', 'autoPayOn'], ['Last day to pay', 'date'],
  ['Payment started', 'initiatedOn'], ['Money deducted', 'deductOn'], ['Renewal', 'renewsOn'],
];
const names = Object.fromEntries([...CATEGORIES, ...REPEATS]);

/** Services and bills. Each card shows every date from taking the service to its renewal. */
export function BillList({ q }: { q: string }) {
  const all = useLoad<Bill[]>('/bills');
  const open = useLoad<Reminders>('/reminders');
  const [paid, setPaid] = useState(false);
  const [category, setCategory] = useState('');
  const [messaging, setMessaging] = useState<Reminder>();
  const toast = useToast();
  const reload = async () => { await Promise.all([all.reload(), open.reload()]); };

  const some = (all.data ?? []).filter((b) => b.done === paid);
  const present = CATEGORIES.filter(([key]) => some.some((b) => b.category === key));
  const chosen = present.some(([key]) => key === category) ? category : '';
  const rows = some.filter((b) => (!chosen || b.category === chosen) && matches(q, b.title, b.vendor, b.paidWith, names[b.category]));
  if (paid) rows.reverse();
  const [shown, pager] = usePages(rows, `${q}|${paid}|${chosen}`);

  const error = all.error || open.error;
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!all.data || !open.data) return <p className="soft">Loading</p>;
  const { today, items } = open.data;

  const mark = async (b: Bill, what: 'started' | 'done', value: boolean) => {
    try {
      await api(`/bills/${b.id}/${what}`, 'PATCH', { done: value });
      await reload();
      if (value) toast(`${b.title}: ${what === 'done' ? 'paid' : 'payment started'}`, () => void mark(b, what, false));
    } catch (e) { toast((e as Error).message); }
  };
  const status = (b: Bill) => {
    if (b.done) return ['Paid', 'payments'];
    if (b.initiatedOn && b.initiatedOn <= today) return ['Payment started', 'meetings'];
    return b.date < today ? ['Overdue', 'late'] : b.date === today ? ['Pay today', 'bills'] : ['To pay', 'bills'];
  };

  return (
    <>
      <div className="seg" role="group" aria-label="Show">
        {[false, true].map((v) => <button key={String(v)} aria-pressed={paid === v} onClick={() => setPaid(v)}>{v ? 'Paid' : 'To pay'} ({all.data!.filter((b) => b.done === v).length})</button>)}
      </div>
      {present.length > 1 && (
        <div className="chips">
          {[['', 'All'], ...present].map(([key, label]) => <button key={key} aria-pressed={chosen === key} onClick={() => setCategory(key)}>{label}</button>)}
        </div>
      )}
      {rows.length === 0 && (paid ? <p className="soft">{q.trim() ? 'Nothing matches your search.' : 'Nothing is paid yet.'}</p> : <Empty r={resources.bills} searching={!!q.trim()} />)}
      {shown.map((b) => {
        const [label, colour] = status(b);
        const reminder = items.find((i) => i.kind === 'bills' && i.id === b.id && !i.step);
        return (
          <article className="service" key={b.id}>
            <div className="service-top">
              <span className="tile"><Icon name="bills" /></span>
              <Link className="body" href={`/bills/${b.id}`}>
                <b>{b.title}</b>
                <span className="soft small">{[b.vendor, names[b.category], names[b.repeat], b.paidWith].filter(Boolean).join(' · ')}</span>
              </Link>
              <b className="cost">{rupees(b.amount)}</b>
              <span className="status" data-c={colour}>{label}</span>
            </div>
            <dl>
              {DATES.map(([name, field]) => {
                const date = b[field];
                return (
                  <div key={field} className={date ? (date <= today ? 'past' : '') : 'unset'}>
                    <dt>{field === 'deductOn' && date && date > today ? 'Money goes on' : name}</dt>
                    <dd>{date ? <Link href={`/day/${date}`}>{formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' })}</Link> : <Link href={`/bills/${b.id}`} aria-label={`Add date: ${name}, ${b.title}`}>Add date</Link>}</dd>
                  </div>
                );
              })}
            </dl>
            <div className="service-acts">
              {b.done && <button className="btn" onClick={() => void mark(b, 'done', false)}>Undo paid</button>}
              {!b.done && !(b.initiatedOn && b.initiatedOn <= today) && <button className="btn" onClick={() => void mark(b, 'started', true)}>I started the payment</button>}
              {!b.done && <button className="btn" onClick={() => void mark(b, 'done', true)}>Money was deducted</button>}
              <span className="acts">
                {reminder && <button className="round wa" aria-label={`WhatsApp message: ${b.title}`} title="WhatsApp message" onClick={() => setMessaging(reminder)}><Icon name="whatsapp" /></button>}
                <DeleteButton path={`/bills/${b.id}`} name={b.title} note={b.done ? undefined : deleteNote('bills')} onDeleted={reload} />
              </span>
            </div>
          </article>
        );
      })}
      {pager}
      {messaging && <MessageDialog item={messaging} onClose={(changed) => { setMessaging(undefined); if (changed) void reload(); }} />}
    </>
  );
}
