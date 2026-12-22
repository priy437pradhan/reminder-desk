import { IsOptional } from 'class-validator';
import { Money, OneOf, OptionalLink, OptionalText, RequiredText } from '../../common/validators.js';

export class ListingDto {
  @RequiredText('property name') title: string;
  @OptionalText() location?: string | null;
  @OneOf(['rent', 'sale']) purpose: string;
  @IsOptional() @Money() price?: number | null;
  @OneOf(['available', 'on hold', 'closed']) status: string;
  @OptionalLink() ownerId?: number | null;
  @OptionalText(2000) notes?: string | null;
}
