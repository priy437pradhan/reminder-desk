/** Describes each kind of record once: its pages, its form and how one line looks in a list. */
import { rupees } from './format';
import type { ReminderKind, Row } from './types';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'tel' | 'email' | 'date' | 'time' | 'money' | 'long' | 'choice' | 'link';
  required?: boolean;
  choices?: [value: string, label: string][];
  /** For "link": where the choices come from, and which column is the name. */
  from?: { api: string; label: string };
  start?: string;
  hint?: string;
  /** A line of help under the field. */
  note?: string;
}

export interface Resource {
  path: string;
  api: string;
  kind?: ReminderKind;
  title: string;
  sub: string;
  one: string;
  done?: string;
  empty: string;
  fields: Field[];
  line?: (r: Row) => string;
}

const client: Field = { name: 'clientId', label: 'News channel', type: 'link', from: { api: '/clients', label: 'name' } };
const contact: Field = { name: 'contactId', label: 'Property contact', type: 'link', from: { api: '/property/contacts', label: 'name' } };
const notes: Field = { name: 'notes', label: 'Notes', type: 'long' };
const phone: Field = { name: 'phone', label: 'WhatsApp number', type: 'tel', hint: '98765 43210' };
const amount: Field = { name: 'amount', label: 'Amount in ₹', type: 'money', required: true };
const join = (...parts: unknown[]) => parts.filter(Boolean).join(' · ');
const capital = (s: unknown) => String(s ?? '').replace(/^./, (c) => c.toUpperCase());

export const CATEGORIES: [string, string][] = [
  ['cloud', 'AWS, server or hosting'], ['domain', 'Domain'], ['ai', 'ChatGPT or AI tool'], ['software', 'Software or app'], ['internet', 'Internet or phone'], ['office', 'Rent or office'], ['other', 'Other'],
];
export const REPEATS: [string, string][] = [['none', 'Only once'], ['monthly', 'Every month'], ['quarterly', 'Every 3 months'], ['yearly', 'Every year']];
export const STAGES: [string, string][] = [['lead', 'Lead'], ['meeting', 'Meeting'], ['proposal', 'Proposal'], ['client', 'Client']];

export const resources = {
  meetings: {
    path: '/meetings', api: '/meetings', kind: 'meetings', title: 'Meetings', one: 'meeting', done: 'Finished',
    sub: 'With news channels and property contacts', empty: 'No meeting is planned.',
    fields: [
      { name: 'title', label: 'What is it about?', required: true, hint: 'Product demo' }, client, contact,
      { name: 'date', label: 'Date', type: 'date', required: true, start: 'today' }, { name: 'time', label: 'Time', type: 'time', required: true, start: '11:00' },
      { name: 'place', label: 'Place or video link' }, notes,
    ],
  },
  payments: {
    path: '/payments', api: '/payments', kind: 'payments', title: 'Payments to receive', one: 'payment', done: 'Received',
    sub: 'Money that clients and tenants owe you', empty: 'No payment is pending.',
    fields: [
      { name: 'title', label: 'What is it for?', required: true, hint: 'December invoice' }, client, contact, amount,
      { name: 'date', label: 'Due date', type: 'date', required: true, start: 'today' }, notes,
    ],
  },
  bills: {
    path: '/bills', api: '/bills', kind: 'bills', title: 'Services and bills', one: 'service', done: 'Paid',
    sub: 'AWS, domains, ChatGPT and other services, with every date tracked', empty: 'No service or bill is waiting.',
    fields: [
      { name: 'title', label: 'Service or bill', required: true, hint: 'AWS server' }, { name: 'vendor', label: 'Company', hint: 'Amazon Web Services' },
      { name: 'category', label: 'Type', type: 'choice', start: 'cloud', choices: CATEGORIES }, { name: 'repeat', label: 'Repeat', type: 'choice', start: 'monthly', choices: REPEATS },
      amount, { name: 'paidWith', label: 'Card or account used', hint: 'Company credit card' },
      { name: 'startedOn', label: 'Service taken on', type: 'date' }, { name: 'renewsOn', label: 'Renewal date', type: 'date' },
      { name: 'cardBillOn', label: 'Card bill comes on', type: 'date' }, { name: 'autoPayOn', label: 'Auto-pay date', type: 'date' },
      { name: 'date', label: 'Last day to pay', type: 'date', required: true, start: 'today' }, { name: 'initiatedOn', label: 'Payment started on', type: 'date' },
      { name: 'deductOn', label: 'Money deducted on', type: 'date', note: 'A future date is a reminder. Today or a past date marks it as paid.' }, notes,
    ],
  },
  clients: {
    path: '/clients', api: '/clients', title: 'Media CMS', one: 'news channel',
    sub: 'News channels, from first contact to client', empty: 'No news channel is saved yet.',
    fields: [
      { name: 'name', label: 'Channel name', required: true }, { name: 'contactPerson', label: 'Contact person' }, phone, { name: 'email', label: 'Email', type: 'email' },
      { name: 'stage', label: 'Stage', type: 'choice', start: 'lead', choices: STAGES }, notes,
    ],
    line: (r) => join(r.contactPerson, r.phone),
  },
  followUps: {
    path: '/property/follow-ups', api: '/property/follow-ups', kind: 'follow-ups', title: 'Property', one: 'follow-up', done: 'Finished',
    sub: 'Who to message, what to say and when', empty: 'No follow-up is waiting.',
    fields: [
      { name: 'title', label: 'What to follow up', required: true, hint: 'Site visit feedback' }, contact,
      { name: 'listingId', label: 'Property', type: 'link', from: { api: '/property/listings', label: 'title' } },
      { name: 'date', label: 'Date', type: 'date', required: true, start: 'today' }, { name: 'time', label: 'Time', type: 'time', required: true, start: '11:00' },
      { name: 'message', label: 'WhatsApp message (leave empty for a ready-made one)', type: 'long' },
    ],
  },
  contacts: {
    path: '/property/contacts', api: '/property/contacts', title: 'Property', one: 'contact',
    sub: 'Owners, tenants and buyers', empty: 'No contact is saved yet.',
    fields: [
      { name: 'name', label: 'Name', required: true }, { name: 'role', label: 'Role', type: 'choice', start: 'tenant', choices: [['owner', 'Owner'], ['tenant', 'Tenant'], ['buyer', 'Buyer']] }, phone, notes,
    ],
    line: (r) => join(capital(r.role), r.phone),
  },
  listings: {
    path: '/property/listings', api: '/property/listings', title: 'Property', one: 'property',
    sub: 'Flats, shops and plots', empty: 'No property is saved yet.',
    fields: [
      { name: 'title', label: 'Property name', required: true, hint: '2 BHK flat' }, { name: 'location', label: 'Location' },
      { name: 'purpose', label: 'For', type: 'choice', start: 'rent', choices: [['rent', 'Rent'], ['sale', 'Sale']] }, { name: 'price', label: 'Price in ₹', type: 'money' },
      { name: 'status', label: 'Status', type: 'choice', start: 'available', choices: [['available', 'Available'], ['on hold', 'On hold'], ['closed', 'Closed']] },
      { name: 'ownerId', label: 'Owner', type: 'link', from: { api: '/property/contacts', label: 'name' } }, notes,
    ],
    line: (r) => join(r.location, `For ${r.purpose}`, r.price ? rupees(Number(r.price)) : '', capital(r.status)),
  },
} satisfies Record<string, Resource>;

export type ResourceName = keyof typeof resources;
export const byKind: Record<ReminderKind, Resource> = { meetings: resources.meetings, payments: resources.payments, bills: resources.bills, 'follow-ups': resources.followUps };
