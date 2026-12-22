import { PropertyTabs } from '@/components/property-tabs';
import { RecordList } from '@/components/record-list';

export default function ContactListPage() {
  return <RecordList name="contacts"><PropertyTabs /></RecordList>;
}
