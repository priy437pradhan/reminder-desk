import { Inject, Injectable } from '@nestjs/common';
import { CrudService } from '../common/crud.service.js';
import { DB, type Db } from '../database/database.module.js';
import { meetings } from '../database/schema.js';

@Injectable()
export class MeetingsService extends CrudService<typeof meetings> {
  constructor(@Inject(DB) db: Db) {
    super(db, meetings, [meetings.date, meetings.time]);
  }

  setDone(id: number, done: boolean) {
    return this.update(id, { done });
  }
}
