export type ReminderKind = 'meetings' | 'payments' | 'bills' | 'follow-ups';

export interface Reminder {
  kind: ReminderKind;
  /** Which date of a service this is, such as its renewal. Empty for the record's main date. */
  step: string | null;
  done: boolean;
  id: number;
  title: string;
  who: string;
  phone: string | null;
  area: 'company' | 'media' | 'property';
  clientId: number | null;
  date: string;
  days: number;
  time: string | null;
  amount: number | null;
  detail: string | null;
  lastMessageAt: string | null;
  texts: { reminder: string; followUp: string; thanks: string };
}

export interface Reminders { today: string; items: Reminder[] }

export interface Bill {
  id: number; title: string; category: string; vendor: string | null; amount: number; paidWith: string | null; repeat: string; done: boolean;
  startedOn: string | null; renewsOn: string | null; cardBillOn: string | null; autoPayOn: string | null; date: string; initiatedOn: string | null; deductOn: string | null;
}

export type Row = { id: number } & Record<string, string | number | boolean | null>;
