import { DateText, OptionalLink, OptionalText, RequiredText, TimeText } from '../../common/validators.js';

export class FollowUpDto {
  @RequiredText('what to follow up') title: string;
  @OptionalLink() contactId?: number | null;
  @OptionalLink() listingId?: number | null;
  @OptionalText(2000) message?: string | null;
  @DateText() date: string;
  @TimeText() time: string;
}
