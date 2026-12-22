import { DateText, Money, OptionalLink, OptionalText, RequiredText } from '../common/validators.js';

export class PaymentDto {
  @RequiredText('what the payment is for') title: string;
  @OptionalLink() clientId?: number | null;
  @OptionalLink() contactId?: number | null;
  @Money() amount: number;
  @DateText() date: string;
  @OptionalText(2000) notes?: string | null;
}
