import { PropertyTabs } from '@/components/property-tabs';
import { RecordList } from '@/components/record-list';

export default function FollowUpListPage() {
  return <RecordList name="followUps"><PropertyTabs /></RecordList>;
}
