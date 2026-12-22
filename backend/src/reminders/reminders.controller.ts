import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import { isDate } from '../common/dates.js';
import { RemindersService } from './reminders.service.js';

@Controller('reminders')
export class RemindersController {
  constructor(private readonly service: RemindersService) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Get('day/:date')
  day(@Param('date') date: string) {
    if (!isDate(date)) throw new BadRequestException('That date does not exist. Please check it.');
    return this.service.day(date);
  }
}
