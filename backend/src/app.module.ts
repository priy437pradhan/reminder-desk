import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { BillsModule } from './bills/bills.module.js';
import { ClientsModule } from './clients/clients.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health.controller.js';
import { MeetingsModule } from './meetings/meetings.module.js';
import { MessagesModule } from './messages/messages.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { PropertyModule } from './property/property.module.js';
import { RemindersModule } from './reminders/reminders.module.js';
import { SampleModule } from './sample/sample.module.js';

@Module({
  imports: [
    DatabaseModule, AuthModule, ClientsModule, MeetingsModule, PaymentsModule, BillsModule,
    PropertyModule, MessagesModule, RemindersModule, SampleModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
