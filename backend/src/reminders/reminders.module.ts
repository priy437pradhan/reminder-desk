import { Module } from '@nestjs/common';
import { BillsModule } from '../bills/bills.module.js';
import { ClientsModule } from '../clients/clients.module.js';
import { MeetingsModule } from '../meetings/meetings.module.js';
import { MessagesModule } from '../messages/messages.module.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { PropertyModule } from '../property/property.module.js';
import { RemindersController } from './reminders.controller.js';
import { RemindersService } from './reminders.service.js';

@Module({
  imports: [BillsModule, ClientsModule, MeetingsModule, MessagesModule, PaymentsModule, PropertyModule],
  controllers: [RemindersController],
  providers: [RemindersService],
})
export class RemindersModule {}
