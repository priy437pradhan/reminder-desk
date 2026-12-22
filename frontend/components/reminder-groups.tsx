'use client';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, formatMoment, formatTime, rupees } from '@/lib/format';
import { byKind } from '@/lib/resources';
import type { Reminder } from '@/lib/types';
import { DeleteButton } from './delete-button';
import { Icon, sectionIcon } from './icons';
import { MessageDialog } from './message-dialog';
import { usePages } from './pager';
import { useToast } from './toast';

const groups: [string, (days: number) => boolean][] = [
  ['Overdue', (d) => d < 0], ['Today', (d) => d === 0], ['Tomorrow', (d) => d === 1], ['Next 7 days', (d) => d > 1 && d < 8], ['Later', (d) => d > 7],
];

export const deleteNote = (kind: string) => (kind === 'bills' ? 'This cannot be undone. A repeating service will not add its next payment.' : undefined);

/** Reminder cards with their buttons. The caller decides how to group them. */
export function useReminderRows(reload: () => Promise<void>, showDate = true): [row: (r: Reminder) => ReactNode, dialog: ReactNode] {
  const [messaging, setMessaging] = useState<Reminder>();
  const toast = useToast();

  const setDone = async (r: Reminder, done: boolean) => {
    try {
      await api(`${byKind[r.kind].api}/${r.id}/done`, 'PATCH', { done });
      await reload();
      if (done) toast(`${r.title}: ${byKind[r.kind].done?.toLowerCase()}`, () => void setDone(r, false));
    } catch (e) { toast((e as Error).message); }
  };

  const row = (r: Reminder) => {
    const mark = r.done ? 'not finished' : byKind[r.kind].done?.toLowerCase();
    return (
      <div className={r.done ? 'row finished' : 'row'} data-c={r.kind} key={`${r.kind}:${r.id}:${r.step ?? ''}`}>
        {r.step
          ? <span className="round tickbox" aria-hidden="true"><i className="dot" /></span>
          : <button className="round tickbox" aria-label={`Mark as ${mark}: ${r.title}`} title={`Mark as ${mark}`} onClick={() => void setDone(r, !r.done)}><Icon name={r.done ? 'ticked' : 'circle'} size={24} /></button>}
        <span className="tile"><Icon name={sectionIcon(byKind[r.kind].path)} /></span>
        <Link className="body" href={`${byKind[r.kind].path}/${r.id}`}>
          <b>{r.title}</b>
          <span className="soft small">{(r.step ? [r.detail, r.who] : [r.who, r.detail]).filter(Boolean).join(' · ')}</span>
          {r.lastMessageAt && !r.step && <span className="sent">WhatsApp opened {formatMoment(r.lastMessageAt)}</span>}
        </Link>
        <span className="when">
          {r.amount !== null && <b>{rupees(r.amount)}</b>}
          {showDate && <Link href={`/day/${r.date}`}>{r.days < 0 ? 'Due ' : ''}{formatDate(r.date)}</Link>}
          {r.time && <span>{formatTime(r.time)}</span>}
        </span>
        <span className="acts">
          <button className="round wa" aria-label={`WhatsApp message: ${r.title}`} title="WhatsApp message" onClick={() => setMessaging(r)}><Icon name="whatsapp" /></button>
          {!r.step && <DeleteButton path={`${byKind[r.kind].api}/${r.id}`} name={r.title} note={deleteNote(r.kind)} onDeleted={reload} />}
        </span>
      </div>
    );
  };
  const dialog = messaging && <MessageDialog item={messaging} onClose={(changed) => { setMessaging(undefined); if (changed) void reload(); }} />;
  return [row, dialog];
}

/** Open reminders under Overdue, Today, Tomorrow and so on. */
export function ReminderGroups({ items, reload, start }: { items: Reminder[]; reload: () => Promise<void>; start?: string }) {
  const [row, dialog] = useReminderRows(reload);
  const [shown, pager] = usePages(items, start);
  return (
    <>
      {groups.map(([name, test]) => {
        const rows = shown.filter((r) => test(r.days));
        return rows.length > 0 && <section key={name} className={name === 'Overdue' ? 'group late' : 'group'}><h2>{name}</h2>{rows.map(row)}</section>;
      })}
      {pager}
      {dialog}
    </>
  );
}
