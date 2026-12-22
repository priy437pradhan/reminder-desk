import { IsInt, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { OneOf } from '../common/validators.js';

export class MessageDto {
  @OneOf(['meetings', 'payments', 'bills', 'follow-ups']) kind: string;
  @IsInt() refId: number;
  @IsString() @MaxLength(200) recipient: string;
  @IsString() @IsNotEmpty({ message: 'The message is empty.' }) @MaxLength(4000) body: string;
}
