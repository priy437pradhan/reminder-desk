import { PropertyTabs } from '@/components/property-tabs';
import { RecordList } from '@/components/record-list';

export default function ListingListPage() {
  return <RecordList name="listings"><PropertyTabs /></RecordList>;
}
