import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put } from '@nestjs/common';
import { DoneDto } from '../../common/done.dto.js';
import { FollowUpDto } from './follow-ups.dto.js';
import { FollowUpsService } from './follow-ups.service.js';

@Controller('property/follow-ups')
export class FollowUpsController {
  constructor(private readonly service: FollowUpsService) {}

  @Get()
  list() {
    return this.service.list();
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.service.get(id);
  }

  @Post()
  create(@Body() dto: FollowUpDto) {
    return this.service.create(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: FollowUpDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/done')
  done(@Param('id', ParseIntPipe) id: number, @Body() dto: DoneDto) {
    return this.service.setDone(id, dto.done);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
