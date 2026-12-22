const paths = {
  today: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  meetings: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-4 2.5-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .8 3 3 3 6',
  payments: 'M7 4h10M7 9h10M7 4c8 0 8 9 0 9l8 7M7 13h2',
  bills: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  clients: 'M3 8h18v12H3zM8 3l4 5 4-5M16 12v4',
  property: 'M3 11l9-7 9 7M6 9v11h12V9M10 20v-6h4v6',
  whatsapp: 'M4 20l1.3-4A8 8 0 1 1 8.4 19zM9 10h6M9 13.5h4',
  plus: 'M12 5v14M5 12h14',
  bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  close: 'M5 5l14 14M19 5L5 19',
  circle: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  ticked: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM7.5 12.5l3 3 6-6.5',
};
export type IconName = keyof typeof paths;
/** '/property/contacts' uses the property icon, and so on. */
export const sectionIcon = (path: string) => path.split('/')[1] as IconName;

export function Icon({ name, size = 21 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
