import { IsOptional } from 'class-validator';
import { DateText, Money, OneOf, OptionalDate, OptionalText, RequiredText } from '../common/validators.js';

export class BillDto {
  @RequiredText('the service or bill') title: string;
  @IsOptional() @OneOf(['cloud', 'domain', 'ai', 'software', 'internet', 'office', 'other']) category?: string;
  @OptionalText() vendor?: string | null;
  @Money() amount: number;
  @OptionalText() paidWith?: string | null;
  @OneOf(['none', 'monthly', 'quarterly', 'yearly']) repeat: string;
  @OptionalDate() startedOn?: string | null;
  @OptionalDate() renewsOn?: string | null;
  @OptionalDate() cardBillOn?: string | null;
  @OptionalDate() autoPayOn?: string | null;
  @DateText() date: string;
  @OptionalDate() initiatedOn?: string | null;
  @OptionalDate() deductOn?: string | null;
  @OptionalText(2000) notes?: string | null;
}
