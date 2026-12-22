import { IsBoolean } from 'class-validator';

export class DoneDto {
  @IsBoolean() done: boolean;
}
