import { boolean, date, integer, jsonb, numeric, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

const money = (name: string) => numeric(name, { precision: 14, scale: 2, mode: 'number' });
const base = () => ({
  id: serial('id').primaryKey(),
  sample: boolean('sample').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
});

export const sessions = pgTable('sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

/** News channels, who are the company's clients. */
export const clients = pgTable('clients', {
  ...base(),
  name: text('name').notNull(),
  contactPerson: text('contact_person'),
  phone: text('phone'),
  email: text('email'),
  stage: text('stage').notNull().default('lead'),
  notes: text('notes'),
});

/** Property owners, tenants and buyers. */
export const contacts = pgTable('contacts', {
  ...base(),
  name: text('name').notNull(),
  role: text('role').notNull().default('tenant'),
  phone: text('phone'),
  notes: text('notes'),
});

export const listings = pgTable('listings', {
  ...base(),
  title: text('title').notNull(),
  location: text('location'),
  purpose: text('purpose').notNull().default('rent'),
  price: money('price'),
  status: text('status').notNull().default('available'),
  ownerId: integer('owner_id').references(() => contacts.id, { onDelete: 'set null' }),
  notes: text('notes'),
});

export const meetings = pgTable('meetings', {
  ...base(),
  title: text('title').notNull(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
  contactId: integer('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  date: date('date').notNull(),
  time: text('time').notNull(),
  place: text('place'),
  notes: text('notes'),
  done: boolean('done').notNull().default(false),
});

/** Money other people owe us. */
export const payments = pgTable('payments', {
  ...base(),
  title: text('title').notNull(),
  clientId: integer('client_id').references(() => clients.id, { onDelete: 'set null' }),
  contactId: integer('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  amount: money('amount').notNull(),
  date: date('date').notNull(),
  notes: text('notes'),
  done: boolean('done').notNull().default(false),
});

/** Money we owe for a service: AWS, domain, ChatGPT, internet. A repeating service gets a new row for each payment. */
export const bills = pgTable('bills', {
  ...base(),
  title: text('title').notNull(),
  category: text('category').notNull().default('other'),
  vendor: text('vendor'),
  amount: money('amount').notNull(),
  /** The card or account the money comes from. */
  paidWith: text('paid_with'),
  /** When the service was taken. */
  startedOn: date('started_on'),
  renewsOn: date('renews_on'),
  /** When the credit card bill comes. */
  cardBillOn: date('card_bill_on'),
  autoPayOn: date('auto_pay_on'),
  /** The last day to pay. */
  date: date('date').notNull(),
  /** When we started the payment. */
  initiatedOn: date('initiated_on'),
  /** When the money left the account, or is expected to. */
  deductOn: date('deduct_on'),
  repeat: text('repeat').notNull().default('none'),
  repeatDay: integer('repeat_day'),
  /** The wanted day of the month for the other dates, so 31 comes back after a short month. */
  repeatDays: jsonb('repeat_days').$type<Record<string, number>>(),
  nextId: integer('next_id'),
  notes: text('notes'),
  done: boolean('done').notNull().default(false),
});

/** Whom to message about a property, what to say and when. */
export const followUps = pgTable('follow_ups', {
  ...base(),
  title: text('title').notNull(),
  contactId: integer('contact_id').references(() => contacts.id, { onDelete: 'set null' }),
  listingId: integer('listing_id').references(() => listings.id, { onDelete: 'set null' }),
  message: text('message'),
  date: date('date').notNull(),
  time: text('time').notNull(),
  done: boolean('done').notNull().default(false),
});

/** A note of each WhatsApp message that was opened from the app. */
export const messages = pgTable('messages', {
  ...base(),
  kind: text('kind').notNull(),
  refId: integer('ref_id').notNull(),
  recipient: text('recipient').notNull(),
  body: text('body').notNull(),
});
