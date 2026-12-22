'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Alerts } from '@/components/alerts';
import { Icon } from '@/components/icons';
import { ReminderGroups } from '@/components/reminder-groups';
import { DayLegend, DayRing } from '@/components/ring';
import { logout } from '@/components/shell';
import { useToast } from '@/components/toast';
import { api, useLoad } from '@/lib/api';
import { addDays, formatDate, rupees } from '@/lib/format';
import type { Reminders } from '@/lib/types';

const areas = [['all', 'All'], ['company', 'Company'], ['media', 'Media'], ['property', 'Property']] as const;

export default function TodayPage() {
  const { data, error, reload } = useLoad<Reminders>('/reminders');
  const sample = useLoad<{ loaded: boolean }>('/sample');
  const [area, setArea] = useState<string>('all');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!data) return <p className="soft">Loading</p>;

  const { today, items } = data;
  const setSample = async (method: 'POST' | 'DELETE') => {
    setBusy(true);
    try { await api('/sample', method); await Promise.all([reload(), sample.reload()]); } catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  const money = (kind: 'payments' | 'bills') => {
    const rows = items.filter((r) => r.kind === kind && !r.step);
    const late = rows.filter((r) => r.days < 0).reduce((n, r) => n + (r.amount ?? 0), 0);
    return <><b>{rupees(rows.reduce((n, r) => n + (r.amount ?? 0), 0))}</b>{late ? `${rupees(late)} overdue` : `${rows.length} pending`}</>;
  };
  const shown = items.filter((r) => (area === 'all' || r.area === area));
  const late = items.filter((r) => r.days < 0).length;

  return (
    <>
      <div className="phone-bar only-phone">
        <img src="/logo.svg" alt="Reminder desk" width={1183} height={256} />
        <button className="link" onClick={() => void logout()}>Log out</button>
      </div>
      <header className="hero">
        <DayRing items={items} />
        <div className="titles">
          <h1>{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
          <p className="soft">{items.filter((r) => r.days === 0).length} for today, {late} overdue</p>
        </div>
        <Link className="btn main-btn" href="/meetings/new">Add meeting</Link>
        <DayLegend items={items} />
      </header>
      <Alerts />
      {sample.data?.loaded && (
        <div className="notice"><span>You are looking at sample records.</span><button className="link" disabled={busy} onClick={() => void setSample('DELETE')}>Remove sample records</button></div>
      )}
      <section className="days" aria-label="Next seven days">
        {[0, 1, 2, 3, 4, 5, 6].map((n) => {
          const date = addDays(today, n), due = items.filter((r) => r.days === n), count = due.length;
          return (
            <Link key={n} className={count ? 'has' : ''} href={`/day/${date}`} aria-label={`${formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${count} due`}>
              <span>{formatDate(date, { weekday: 'short' })}</span><b>{Number(date.slice(8))}</b><i>{count ? `${count} due` : 'Free'}</i>
              <span className="dots">{[...new Set(due.map((r) => r.kind))].map((kind) => <span key={kind} data-c={kind} />)}</span>
            </Link>
          );
        })}
      </section>
      <section className="money" aria-label="Money">
        <Link href="/payments" data-c="payments"><span className="tile"><Icon name="payments" /></span><span>To receive</span>{money('payments')}</Link>
        <Link href="/bills" data-c="bills"><span className="tile"><Icon name="bills" /></span><span>To pay</span>{money('bills')}</Link>
      </section>
      {items.length === 0 ? (
        <div className="empty">
          <b>Nothing is waiting.</b>
          <p className="soft">Add your first record, or try the app with sample records. You can remove those with one press.</p>
          <div className="actions">
            <Link className="btn" href="/meetings/new">Add meeting</Link><Link className="btn" href="/payments/new">Add payment</Link><Link className="btn" href="/bills/new">Add service or bill</Link>
            {sample.data && !sample.data.loaded && <button className="btn main-btn" disabled={busy} style={{ display: 'inline-flex' }} onClick={() => void setSample('POST')}>Try with sample records</button>}
          </div>
        </div>
      ) : (
        <>
          <div className="chips">{areas.map(([key, label]) => <button key={key} aria-pressed={area === key} onClick={() => setArea(key)}>{label}</button>)}</div>
          {shown.length ? <ReminderGroups items={shown} reload={reload} start={area} /> : <p className="soft">Nothing here. Choose another part.</p>}
        </>
      )}
    </>
  );
}
