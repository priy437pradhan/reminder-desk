import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from '@nestjs/common';
import { DoneDto } from '../common/done.dto.js';
import { BillDto } from './bills.dto.js';
import { BillsService } from './bills.service.js';

@Controller('bills')
export class BillsController {
  constructor(private readonly service: BillsService) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.get(id);
  }

  @Post()
  create(@Body() dto: BillDto) {
    return this.service.create(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: BillDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/done')
  done(@Param('id', ParseIntPipe) id: number, @Body() dto: DoneDto) {
    return this.service.setDone(id, dto.done);
  }

  @Patch(':id/started')
  started(@Param('id', ParseIntPipe) id: number, @Body() dto: DoneDto) {
    return this.service.setStarted(id, dto.done);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
