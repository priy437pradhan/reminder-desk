'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Icon } from '@/components/icons';
import { usePages } from '@/components/pager';
import { useReminderRows } from '@/components/reminder-groups';
import { useLoad } from '@/lib/api';
import { addDays, formatDate, rupees } from '@/lib/format';
import type { Reminder } from '@/lib/types';

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
const adds = [['/meetings', 'Meeting'], ['/payments', 'Payment'], ['/bills', 'Service or bill'], ['/property/follow-ups', 'Property follow-up']];

/** Everything on one date: meetings, payments, follow-ups and every date of a service, finished or not. */
export default function DayPage() {
  const { date } = useParams<{ date: string }>();
  return isDate(date) ? <Day key={date} date={date} /> : <p className="error" role="alert">That date does not exist. <Link href="/">Go to Today</Link></p>;
}

function Day({ date }: { date: string }) {
  const router = useRouter();
  const { data, error, reload } = useLoad<{ today: string; items: Reminder[] }>(`/reminders/day/${date}`);
  const [row, dialog] = useReminderRows(reload, false);
  const [shown, pager] = usePages(data?.items ?? []);
  const main = (data?.items ?? []).filter((r) => !r.step && !r.done);
  const total = (kind: string) => main.filter((r) => r.kind === kind).reduce((n, r) => n + (r.amount ?? 0), 0);
  const [receive, pay] = [total('payments'), total('bills')];
  const count = data?.items.length ?? 0;
  return (
    <>
      <header className="head">
        <div className="titles">
          <h1>{formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h1>
          <p className="soft">{[data?.today === date && 'Today', data && `${count} ${count === 1 ? 'thing' : 'things'}`, receive > 0 && `${rupees(receive)} to receive`, pay > 0 && `${rupees(pay)} to pay`].filter(Boolean).join(', ')}</p>
        </div>
        <div className="day-nav">
          <Link className="btn" href={`/day/${addDays(date, -1)}`} aria-label="Day before"><Icon name="left" /></Link>
          <input id="day" className="search" type="date" aria-label="Choose a date" value={date} onChange={(e) => { if (isDate(e.target.value)) router.push(`/day/${e.target.value}`); }} />
          <Link className="btn" href={`/day/${addDays(date, 1)}`} aria-label="Day after"><Icon name="right" /></Link>
        </div>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <p className="soft">Loading</p>}
      {data && count === 0 && <div className="empty"><b>Nothing on this date.</b></div>}
      <div className="cards">{shown.map(row)}</div>
      {pager}
      {data && <section className="group"><h2>Add to this date</h2><div className="actions">{adds.map(([href, label]) => <Link key={href} className="btn" href={`${href}/new?date=${date}`}>{label}</Link>)}</div></section>}
      {dialog}
    </>
  );
}
