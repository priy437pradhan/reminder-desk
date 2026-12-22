import { OneOf, OptionalText, PhoneText, RequiredText } from '../common/validators.js';

export class ClientDto {
  @RequiredText('channel name') name: string;
  @OptionalText() contactPerson?: string | null;
  @PhoneText() phone?: string | null;
  @OptionalText() email?: string | null;
  @OneOf(['lead', 'meeting', 'proposal', 'client']) stage: string;
  @OptionalText(2000) notes?: string | null;
}
