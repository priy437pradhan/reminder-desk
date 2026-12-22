import { DateText, OptionalLink, OptionalText, RequiredText, TimeText } from '../common/validators.js';

export class MeetingDto {
  @RequiredText('what the meeting is about') title: string;
  @OptionalLink() clientId?: number | null;
  @OptionalLink() contactId?: number | null;
  @DateText() date: string;
  @TimeText() time: string;
  @OptionalText() place?: string | null;
  @OptionalText(2000) notes?: string | null;
}
