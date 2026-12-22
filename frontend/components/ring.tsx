import Link from 'next/link';
import type { Reminder, ReminderKind } from '@/lib/types';

/** The four arcs of the logo, clockwise from the top right. Each one stands for a kind of reminder. */
const arcs: [kind: ReminderKind, label: string, href: string, d: string][] = [
  ['meetings', 'Meetings', '/meetings', 'M282.3 90.1A168 168 0 0 1 421.9 229.7'],
  ['follow-ups', 'Property', '/property/follow-ups', 'M421.9 282.3A168 168 0 0 1 282.3 421.9'],
  ['bills', 'Bills', '/bills', 'M229.7 421.9A168 168 0 0 1 90.1 282.3'],
  ['payments', 'Payments', '/payments', 'M90.1 229.7A168 168 0 0 1 229.7 90.1'],
];

/** The logo as a picture of the day: an arc is coloured when something of its kind is due today or overdue. */
export function DayRing({ items }: { items: Reminder[] }) {
  const due = items.filter((r) => r.days <= 0);
  return (
    <svg className="ring" viewBox="56 56 400 400" role="img" aria-label={due.length ? `${due.length} waiting now` : 'Nothing is waiting now'}>
      {arcs.map(([kind, , , d]) => <path key={kind} data-c={kind} className={due.some((r) => r.kind === kind) ? 'on' : ''} d={d} />)}
      {due.length ? <text x="256" y="256" textAnchor="middle" dominantBaseline="central">{due.length}</text> : <path className="tick" d="M184 258L238 312L330 204" />}
    </svg>
  );
}

export function DayLegend({ items }: { items: Reminder[] }) {
  return (
    <nav className="legend" aria-label="Waiting now">
      {arcs.map(([kind, label, href]) => <Link key={kind} data-c={kind} href={href}><i />{label}<b>{items.filter((r) => r.kind === kind && r.days <= 0).length}</b></Link>)}
    </nav>
  );
}

/** The bare ring, used large as a picture on the login page. */
export function RingArt() {
  return <svg className="ring-art" viewBox="56 56 400 400" aria-hidden="true">{arcs.map(([kind, , , d]) => <path key={kind} data-c={kind} className="on" d={d} />)}</svg>;
}
