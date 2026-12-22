import { Inject, Injectable } from '@nestjs/common';
import { desc, eq, max } from 'drizzle-orm';
import { DB, type Db } from '../database/database.module.js';
import { messages } from '../database/schema.js';
import type { MessageDto } from './messages.dto.js';

/** A history of WhatsApp messages opened from the app. The paid WhatsApp API can send from here later. */
@Injectable()
export class MessagesService {
  constructor(@Inject(DB) private readonly db: Db) {}

  list() {
    return this.db.select().from(messages).orderBy(desc(messages.id)).limit(2000);
  }

  async create(dto: MessageDto) {
    const [row] = await this.db.insert(messages).values(dto).returning();
    return row;
  }

  async remove(id: number) {
    await this.db.delete(messages).where(eq(messages.id, id));
    return { ok: true };
  }

  /** When each reminder was last messaged, keyed like "payments:4". */
  async lastOpened() {
    const rows = await this.db.select({ kind: messages.kind, refId: messages.refId, at: max(messages.createdAt) }).from(messages).groupBy(messages.kind, messages.refId);
    return new Map(rows.map((r) => [`${r.kind}:${r.refId}`, r.at]));
  }
}
