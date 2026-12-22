import { Module } from '@nestjs/common';
import { ContactsController } from './contacts/contacts.controller.js';
import { ContactsService } from './contacts/contacts.service.js';
import { FollowUpsController } from './follow-ups/follow-ups.controller.js';
import { FollowUpsService } from './follow-ups/follow-ups.service.js';
import { ListingsController } from './listings/listings.controller.js';
import { ListingsService } from './listings/listings.service.js';

@Module({
  controllers: [ContactsController, ListingsController, FollowUpsController],
  providers: [ContactsService, ListingsService, FollowUpsService],
  exports: [ContactsService, ListingsService, FollowUpsService],
})
export class PropertyModule {}
