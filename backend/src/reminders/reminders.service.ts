import { Injectable } from '@nestjs/common';
import { BillsService } from '../bills/bills.service.js';
import { ClientsService } from '../clients/clients.service.js';
import { daysBetween, niceDate, today } from '../common/dates.js';
import { MeetingsService } from '../meetings/meetings.service.js';
import { MessagesService } from '../messages/messages.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { ContactsService } from '../property/contacts/contacts.service.js';
import { FollowUpsService } from '../property/follow-ups/follow-ups.service.js';
import { ListingsService } from '../property/listings/listings.service.js';
import { type BillStep, messageTexts, type MessageInput } from './message-text.js';

const EVERY: Record<string, string> = { monthly: 'Every month', quarterly: 'Every 3 months', yearly: 'Every year' };
const STEPS: [BillStep, 'startedOn' | 'cardBillOn' | 'autoPayOn' | 'initiatedOn' | 'deductOn' | 'renewsOn', string][] = [
  ['taken', 'startedOn', 'Service taken'], ['card-bill', 'cardBillOn', 'Credit card bill comes'], ['auto-pay', 'autoPayOn', 'Auto-pay'],
  ['started', 'initiatedOn', 'Payment started'], ['deduct', 'deductOn', 'Money deducted'], ['renewal', 'renewsOn', 'Renewal'],
];

const UPCOMING: Partial<Record<BillStep, string>> = { started: 'Start the payment', deduct: 'Money will be deducted' };

/** Collects everything still open, from all parts, into one dated list. */
@Injectable()
export class RemindersService {
  constructor(
    private readonly meetings: MeetingsService,
    private readonly payments: PaymentsService,
    private readonly bills: BillsService,
    private readonly followUps: FollowUpsService,
    private readonly clients: ClientsService,
    private readonly contacts: ContactsService,
    private readonly listings: ListingsService,
    private readonly messages: MessagesService,
  ) {}

  /** Everything still open. */
  async list() {
    const { now, items } = await this.collect();
    // The other dates of a service are only useful until they pass; the last day to pay stays until it is paid.
    const shown = items.filter((r) => {
      if (!r.step) return !r.done;
      if (r.days < 0 || r.step === 'taken') return false;
      if (r.step === 'started') return !r.done && r.days > 0;
      if (r.step === 'renewal') return !r.done || !r.repeats;
      return !r.done && (r.step === 'deduct' || !r.started);
    });
    return { today: now, items: shown };
  }

  /** Everything on one date, finished or not. */
  async day(date: string) {
    const { now, items } = await this.collect();
    return { today: now, date, items: items.filter((r) => r.date === date) };
  }

  private async collect() {
    const [meetings, payments, bills, followUps, clients, contacts, listings, opened] = await Promise.all([
      this.meetings.list(), this.payments.list(), this.bills.list(), this.followUps.list(),
      this.clients.list(), this.contacts.list(), this.listings.list(), this.messages.lastOpened(),
    ]);
    const now = today();
    const byId = <T extends { id: number }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));
    const clientMap = byId(clients), contactMap = byId(contacts), listingMap = byId(listings);

    const person = (row: { clientId?: number | null; contactId?: number | null }) => {
      const client = row.clientId ? clientMap.get(row.clientId) : undefined;
      const contact = row.contactId ? contactMap.get(row.contactId) : undefined;
      if (client) return { who: client.contactPerson ? `${client.contactPerson}, ${client.name}` : client.name, greeting: client.contactPerson || client.name, phone: client.phone, area: 'media', clientId: client.id };
      if (contact) return { who: `${contact.name} (${contact.role})`, greeting: contact.name, phone: contact.phone, area: 'property', clientId: null };
      return { who: '', greeting: null, phone: null, area: 'company', clientId: null };
    };

    const item = (
      kind: MessageInput['kind'], row: { id: number; title: string; date: string; done: boolean },
      p: ReturnType<typeof person>, more: { time?: string; amount?: number; detail?: string | null; custom?: string | null; step?: BillStep; started?: boolean; repeats?: boolean },
    ) => {
      const days = daysBetween(now, row.date);
      const { greeting, ...shown } = p;
      const time = more.time ?? null, amount = more.amount ?? null;
      return {
        kind, step: more.step ?? null, done: row.done, started: more.started ?? false, repeats: more.repeats ?? false, id: row.id, title: row.title, date: row.date, days, time, amount, detail: more.detail ?? null, ...shown,
        lastMessageAt: opened.get(`${kind}:${row.id}`) ?? null,
        texts: messageTexts({ kind, title: row.title, greeting, date: row.date, time, amount, late: days < 0, custom: more.custom, step: more.step }),
      };
    };

    const billDates = (r: (typeof bills)[number]) => {
      const p = { ...person({}), who: r.vendor ?? '' };
      const same = { amount: r.amount, started: !!r.initiatedOn && r.initiatedOn <= now, repeats: r.repeat !== 'none' };
      const sameDay = STEPS.filter(([, field]) => r[field] === r.date).map(([, , label]) => label);
      const status = r.done ? 'Paid' : r.initiatedOn && r.initiatedOn <= now ? `Payment started ${niceDate(r.initiatedOn)}` : null;
      const main = item('bills', r, p, { ...same, detail: [EVERY[r.repeat], ...sameDay, status].filter(Boolean).join(' · ') || null });
      return [main, ...STEPS.flatMap(([step, field, label]) => {
        const date = r[field];
        if (!date || date === r.date) return [];
        return [item('bills', { ...r, date }, p, { ...same, step, detail: [(date > now && UPCOMING[step]) || label, r.paidWith].filter(Boolean).join(' · ') })];
      })];
    };

    const items = [
      ...meetings.map((r) => item('meetings', r, person(r), { time: r.time, detail: r.place })),
      ...payments.map((r) => item('payments', r, person(r), { amount: r.amount })),
      ...bills.flatMap((r) => billDates(r)),
      ...followUps.map((r) => item('follow-ups', r, { ...person(r), area: 'property' }, { time: r.time, custom: r.message, detail: r.listingId ? listingMap.get(r.listingId)?.title : null })),
    ];
    items.sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '') || a.id - b.id);
    return { now, items };
  }
}
