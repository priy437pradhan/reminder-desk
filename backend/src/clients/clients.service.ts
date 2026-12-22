import { Inject, Injectable } from '@nestjs/common';
import { CrudService } from '../common/crud.service.js';
import { DB, type Db } from '../database/database.module.js';
import { clients } from '../database/schema.js';

@Injectable()
export class ClientsService extends CrudService<typeof clients> {
  constructor(@Inject(DB) db: Db) {
    super(db, clients, [clients.name]);
  }
}
