import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { CrudService } from '../common/crud.service.js';
import { addMonths, today } from '../common/dates.js';
import { DB, type Db } from '../database/database.module.js';
import { bills } from '../database/schema.js';
import type { BillDto } from './bills.dto.js';

const dayOf = (date: string) => Number(date.slice(8));
const MONTHS: Record<string, number> = { monthly: 1, quarterly: 3, yearly: 12 };
/** These dates move on with each repeat. The start date stays, and the payment dates begin empty again. */
const MOVING = ['renewsOn', 'cardBillOn', 'autoPayOn'] as const;
type Bill = typeof bills.$inferSelect;

@Injectable()
export class BillsService extends CrudService<typeof bills> {
  constructor(@Inject(DB) db: Db) {
    super(db, bills, [bills.date, bills.id]);
  }

  override async create(dto: BillDto) {
    this.check(dto);
    const bill = await super.create({ ...dto, ...this.wantedDays(dto) });
    return this.settle(bill, dto);
  }

  override async update(id: number, dto: BillDto) {
    this.check(dto);
    const old = await this.get(id);
    const bill = await super.update(id, { ...dto, ...this.wantedDays(dto, old) });
    return this.settle(bill, dto, old);
  }

  /** Notes that the payment was started today. No money is moved from here. */
  async setStarted(id: number, started: boolean) {
    return super.update(id, { initiatedOn: started ? today() : null });
  }

  /** Paying a repeating bill adds the next one. Undoing the payment removes it again. */
  async setDone(id: number, done: boolean) {
    await this.get(id);
    return this.db.transaction(async (tx) => {
      const [bill] = await tx.select().from(bills).where(eq(bills.id, id)).for('update');
      if (!bill || bill.done === done) return bill;
      const now = today();
      const deducted = bill.deductOn && bill.deductOn <= now ? bill.deductOn : null;
      let nextId: number | null = null;
      if (done && bill.repeat !== 'none') [{ id: nextId }] = await tx.insert(bills).values(this.next(bill)).returning({ id: bills.id });
      if (!done && bill.nextId) await tx.delete(bills).where(and(eq(bills.id, bill.nextId), eq(bills.done, false)));
      const deductOn = done ? deducted ?? now : deducted ? null : bill.deductOn;
      const [saved] = await tx.update(bills).set({ done, nextId, deductOn }).where(eq(bills.id, id)).returning();
      return saved;
    });
  }

  private next(bill: Bill): typeof bills.$inferInsert {
    const { id: _id, createdAt: _createdAt, nextId: _nextId, initiatedOn: _initiatedOn, deductOn: _deductOn, ...copy } = bill;
    const months = MONTHS[bill.repeat];
    const date = addMonths(bill.date, months, bill.repeatDay ?? dayOf(bill.date));
    for (const field of MOVING) {
      const old = bill[field];
      // A date after the next payment, such as a yearly renewal of a monthly service, is still to come and stays.
      if (old && old < date) copy[field] = addMonths(old, months, bill.repeatDays?.[field] ?? dayOf(old));
    }
    return { ...copy, date };
  }

  private wantedDays(dto: BillDto, old?: Bill) {
    const repeatDays: Record<string, number> = {};
    for (const field of MOVING) {
      const value = dto[field] === undefined ? old?.[field] : dto[field];
      if (value) repeatDays[field] = old?.[field] === value ? old.repeatDays?.[field] ?? dayOf(value) : dayOf(value);
    }
    return { repeatDays, repeatDay: old?.date === dto.date ? old.repeatDay : dayOf(dto.date) };
  }

  private check(dto: BillDto) {
    if (dto.initiatedOn && dto.deductOn && dto.deductOn < dto.initiatedOn) {
      throw new BadRequestException('The money cannot leave the account before the payment is started. Please check those two dates.');
    }
  }

  /** Writing a deduction date that has come marks the bill as paid. Removing it, or moving it ahead, opens the bill again. */
  private settle(bill: Bill, dto: BillDto, old?: Bill) {
    if (dto.deductOn === undefined || (dto.deductOn ?? null) === (old?.deductOn ?? null)) return bill;
    const paid = !!dto.deductOn && dto.deductOn <= today();
    return paid === bill.done ? bill : this.setDone(bill.id, paid);
  }
}
