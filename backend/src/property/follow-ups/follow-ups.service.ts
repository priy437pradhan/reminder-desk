import { Inject, Injectable } from '@nestjs/common';
import { CrudService } from '../../common/crud.service.js';
import { DB, type Db } from '../../database/database.module.js';
import { followUps } from '../../database/schema.js';

@Injectable()
export class FollowUpsService extends CrudService<typeof followUps> {
  constructor(@Inject(DB) db: Db) {
    super(db, followUps, [followUps.date, followUps.time]);
  }

  setDone(id: number, done: boolean) {
    return this.update(id, { done });
  }
}
