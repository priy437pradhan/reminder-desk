'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [['/property/follow-ups', 'Follow-ups'], ['/property/contacts', 'Contacts'], ['/property/listings', 'Properties']];

export function PropertyTabs() {
  const path = usePathname();
  return <nav className="seg" aria-label="Property">{tabs.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>{label}</Link>)}</nav>;
}
