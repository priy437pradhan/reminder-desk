import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { addDays, today } from '../common/dates.js';
import { DB, type Db } from '../database/database.module.js';
import { bills, clients, contacts, followUps, listings, meetings, payments } from '../database/schema.js';

const tables = [followUps, meetings, payments, bills, listings, contacts, clients] as const;

/** Example records to try the app with. They are marked, so they can be removed without touching real ones. */
@Injectable()
export class SampleService {
  constructor(@Inject(DB) private readonly db: Db) {}

  async status() {
    const rows = await Promise.all(tables.map((t) => this.db.select({ id: t.id }).from(t).where(eq(t.sample, true)).limit(1)));
    return { loaded: rows.some((r) => r.length > 0) };
  }

  async load() {
    if ((await this.status()).loaded) return { loaded: true };
    const on = (days: number) => addDays(today(), days);
    const sample = true;
    await this.db.transaction(async (tx) => {
      const [metro, one, daily, capital] = await tx.insert(clients).values([
        { sample, name: 'Metro Live TV', contactPerson: null, stage: 'client' },
        { sample, name: 'Channel One Hindi', contactPerson: 'Anita', stage: 'meeting' },
        { sample, name: 'Business Daily TV', contactPerson: 'Farhan', stage: 'proposal' },
        { sample, name: 'Capital 24 News', contactPerson: null, stage: 'lead' },
      ]).returning();
      const [rakesh, imran, lata] = await tx.insert(contacts).values([
        { sample, name: 'Rakesh', role: 'buyer' }, { sample, name: 'Imran', role: 'tenant' }, { sample, name: 'Lata', role: 'owner' },
      ]).returning();
      const [flat, shop] = await tx.insert(listings).values([
        { sample, title: '2 BHK flat', location: 'Sample Nagar', purpose: 'sale', price: 4500000, ownerId: lata.id },
        { sample, title: 'Shop 4', location: 'Main market', purpose: 'rent', price: 18000, status: 'closed', ownerId: lata.id },
      ]).returning();
      await tx.insert(meetings).values([
        { sample, title: 'Product demo', clientId: one.id, date: on(0), time: '16:00', place: 'Video call' },
        { sample, title: 'Contract discussion', clientId: daily.id, date: on(1), time: '12:30' },
        { sample, title: 'First call', clientId: capital.id, date: on(4), time: '11:30' },
      ]);
      await tx.insert(payments).values([
        { sample, title: 'Coverage invoice', clientId: metro.id, amount: 45000, date: on(-4) },
        { sample, title: 'Shop 4 rent', contactId: imran.id, amount: 18000, date: on(3) },
      ]);
      const bill = (title: string, category: string, vendor: string, amount: number, repeat: string, days: number, dates: Partial<typeof bills.$inferInsert> = {}) =>
        ({ sample, title, category, vendor, amount, repeat, date: on(days), repeatDay: Number(on(days).slice(8)), ...dates });
      await tx.insert(bills).values([
        bill('AWS server', 'cloud', 'Amazon Web Services', 4200, 'monthly', 0, { paidWith: 'Company credit card', startedOn: on(-200), cardBillOn: on(-3), autoPayOn: on(0), renewsOn: on(9) }),
        bill('ChatGPT subscription', 'ai', 'OpenAI', 2000, 'monthly', 1, { paidWith: 'Company credit card', startedOn: on(-90), initiatedOn: on(0), deductOn: on(2) }),
        bill('Domain renewal', 'domain', 'Domain registrar', 1100, 'yearly', 6, { startedOn: on(-359), renewsOn: on(8) }),
      ]);
      await tx.insert(followUps).values([
        { sample, title: 'Site visit feedback', contactId: rakesh.id, listingId: flat.id, date: on(-1), time: '17:00' },
        { sample, title: 'Shop agreement papers', contactId: imran.id, listingId: shop.id, date: on(0), time: '18:30' },
      ]);
    });
    return { loaded: true };
  }

  async clear() {
    await this.db.transaction(async (tx) => {
      for (const t of tables) await tx.delete(t).where(eq(t.sample, true));
    });
    return { loaded: false };
  }
}
