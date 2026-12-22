import { niceDate, niceTime } from '../common/dates.js';

/** The dates of a service besides the last day to pay. */
export type BillStep = 'taken' | 'card-bill' | 'auto-pay' | 'started' | 'deduct' | 'renewal';

export interface MessageInput {
  kind: 'meetings' | 'payments' | 'bills' | 'follow-ups';
  title: string;
  greeting: string | null;
  date: string;
  time: string | null;
  amount: number | null;
  late: boolean;
  custom?: string | null;
  step?: BillStep | null;
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** The three ready-made WhatsApp messages for one reminder. Change the wording here. */
export function messageTexts(m: MessageInput) {
  const hello = m.greeting ? `Hello ${m.greeting}, ` : 'Hello, ';
  const due = `${m.late ? 'was due on' : 'is due on'} ${niceDate(m.date)}`;
  const followUp = m.custom?.trim() || `${hello}following up on ${m.title}. Is there an update from your side?`;
  const cost = rupees(m.amount ?? 0), on = niceDate(m.date);
  const step = m.step && {
    taken: `${m.title} was taken on ${on} (${cost}).`,
    'card-bill': `Card bill reminder: the credit card bill with ${m.title} (${cost}) comes on ${on}.`,
    'auto-pay': `Auto-pay reminder: ${cost} for ${m.title} is taken by auto-pay on ${on}. Please keep enough balance.`,
    started: `Payment of ${cost} for ${m.title}: start it on ${on}.`,
    deduct: `Deduction reminder: ${cost} for ${m.title} leaves the account on ${on}.`,
    renewal: `Renewal reminder: ${m.title} (${cost}) renews on ${on}.`,
  }[m.step];
  const reminder = step || {
    meetings: `${hello}a reminder of our meeting (${m.title}) on ${niceDate(m.date)} at ${niceTime(m.time ?? '00:00')}. Please reply YES to confirm.`,
    payments: `${hello}payment of ${rupees(m.amount ?? 0)} for ${m.title} ${due}. If you have already paid, please ignore this message.`,
    bills: `Bill reminder: ${rupees(m.amount ?? 0)} for ${m.title} ${due}.`,
    'follow-ups': followUp,
  }[m.kind];
  return { reminder, followUp, thanks: `${hello}thank you. We have noted this for ${m.title}.` };
}
