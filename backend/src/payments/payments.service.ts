import { Inject, Injectable } from '@nestjs/common';
import { CrudService } from '../common/crud.service.js';
import { DB, type Db } from '../database/database.module.js';
import { payments } from '../database/schema.js';

@Injectable()
export class PaymentsService extends CrudService<typeof payments> {
  constructor(@Inject(DB) db: Db) {
    super(db, payments, [payments.date, payments.id]);
  }

  setDone(id: number, done: boolean) {
    return this.update(id, { done });
  }
}
