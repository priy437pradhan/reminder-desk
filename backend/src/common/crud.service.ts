import { NotFoundException } from '@nestjs/common';
import { asc, eq, type InferInsertModel, type InferSelectModel } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Db } from '../database/database.module.js';

type RecordTable = PgTable & { id: PgColumn };

/** List, read, create, update and delete, shared by every module's service. */
export abstract class CrudService<T extends RecordTable> {
  protected constructor(
    protected readonly db: Db,
    protected readonly table: T,
    private readonly order: PgColumn[],
  ) {}

  list() {
    return this.db.select().from(this.table as PgTable).orderBy(...this.order.map((c) => asc(c))) as unknown as Promise<InferSelectModel<T>[]>;
  }

  async get(id: number) {
    const [row] = await this.db.select().from(this.table as PgTable).where(eq(this.table.id, id));
    return this.found(row as InferSelectModel<T> | undefined);
  }

  async create(data: InferInsertModel<T>) {
    const rows = (await this.db.insert(this.table).values(data as any).returning()) as InferSelectModel<T>[];
    return rows[0];
  }

  async update(id: number, data: Partial<InferInsertModel<T>>) {
    const rows = (await this.db.update(this.table).set(data as any).where(eq(this.table.id, id)).returning()) as InferSelectModel<T>[];
    return this.found(rows[0]);
  }

  async remove(id: number) {
    await this.get(id);
    await this.db.delete(this.table).where(eq(this.table.id, id));
    return { ok: true };
  }

  private found(row: InferSelectModel<T> | undefined) {
    if (!row) throw new NotFoundException('This record was not found. It may have been deleted.');
    return row;
  }
}
