import { OneOf, OptionalText, PhoneText, RequiredText } from '../../common/validators.js';

export class ContactDto {
  @RequiredText('name') name: string;
  @OneOf(['owner', 'tenant', 'buyer']) role: string;
  @PhoneText() phone?: string | null;
  @OptionalText(2000) notes?: string | null;
}
