import { Inject, Injectable } from '@nestjs/common';
import { CrudService } from '../../common/crud.service.js';
import { DB, type Db } from '../../database/database.module.js';
import { contacts } from '../../database/schema.js';

@Injectable()
export class ContactsService extends CrudService<typeof contacts> {
  constructor(@Inject(DB) db: Db) {
    super(db, contacts, [contacts.name]);
  }
}
