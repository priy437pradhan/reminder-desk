import { Inject, Injectable } from '@nestjs/common';
import { CrudService } from '../../common/crud.service.js';
import { DB, type Db } from '../../database/database.module.js';
import { listings } from '../../database/schema.js';

@Injectable()
export class ListingsService extends CrudService<typeof listings> {
  constructor(@Inject(DB) db: Db) {
    super(db, listings, [listings.title]);
  }
}
