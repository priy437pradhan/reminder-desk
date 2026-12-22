import { Controller, Delete, Get, Module, Post } from '@nestjs/common';
import { SampleService } from './sample.service.js';

@Controller('sample')
class SampleController {
  constructor(private readonly service: SampleService) {}
  @Get() status() { return this.service.status(); }
  @Post() load() { return this.service.load(); }
  @Delete() clear() { return this.service.clear(); }
}

@Module({ controllers: [SampleController], providers: [SampleService] })
export class SampleModule {}
