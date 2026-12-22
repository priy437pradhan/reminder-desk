'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Icon, type IconName } from './icons';
import { ToastProvider } from './toast';

const pages: [string, string, IconName][] = [
  ['/', 'Today', 'today'], ['/meetings', 'Meetings', 'meetings'], ['/payments', 'Payments', 'payments'], ['/bills', 'Services and bills', 'bills'],
  ['/clients', 'Media CMS', 'clients'], ['/property/follow-ups', 'Property', 'property'], ['/messages', 'WhatsApp', 'whatsapp'],
];
const tabs: [string, string, IconName, string[]][] = [
  ['/', 'Today', 'today', []], ['/meetings', 'Meetings', 'meetings', ['/meetings']], ['/payments', 'Money', 'payments', ['/payments', '/bills']],
  ['/clients', 'Clients', 'clients', ['/clients', '/property']], ['/messages', 'WhatsApp', 'whatsapp', ['/messages']],
];
const twins = [[['/payments', 'To receive'], ['/bills', 'Services and bills']], [['/clients', 'Media CMS'], ['/property/follow-ups', 'Property']]];
const section = (path: string) => `/${path.split('/')[1]}`;

export async function logout() {
  await api('/auth/logout', 'POST').catch(() => {});
  window.location.replace('/login');
}

/** Side menu on a computer; bottom tabs and an add button on a phone. */
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [ready, setReady] = useState(false);
  useEffect(() => { api('/auth/me').then(() => setReady(true), () => {}); }, []);
  if (!ready) return null;
  const here = section(path);
  const isForm = /\/(new|\d+)$/.test(path);
  const twin = twins.find((t) => t.some(([href]) => section(href) === here));
  const property = path.match(/^\/property\/[^/]+/)?.[0];
  const add = property ?? (['/meetings', '/payments', '/bills', '/clients'].includes(here) ? here : '/meetings');
  return (
    <ToastProvider>
      <div className="shell">
        <nav className="side" aria-label="Main">
          <div className="brand"><img src="/logo-white.svg" alt="Reminder desk" width={1183} height={256} /></div>
          {pages.map(([href, label, icon]) => <Link key={href} href={href} data-c={section(href).slice(1)} aria-current={section(href) === here || (href === '/' && here === '/day') ? 'page' : undefined}><Icon name={icon} />{label}</Link>)}
          <button className="push" onClick={() => void logout()}>Log out</button>
        </nav>
        <main className="main" data-c={here.slice(1)}>
          <div className="wrap">
            {!isForm && twin && <div className="only-phone"><div className="seg" style={{ flex: 1 }}>{twin.map(([href, label]) => <Link key={href} href={href} aria-current={section(href) === here ? 'page' : undefined}>{label}</Link>)}</div></div>}
            {children}
          </div>
        </main>
      </div>
      {!isForm && <Link className="fab" href={`${add}/new`} aria-label="Add"><Icon name="plus" size={26} /></Link>}
      <nav className="tabs" aria-label="Main">
        {tabs.map(([href, label, icon, match]) => <Link key={href} href={href} data-c={section(href).slice(1)} aria-current={path === href || match.includes(here) || (href === '/' && here === '/day') ? 'page' : undefined}><span><Icon name={icon} /></span>{label}</Link>)}
      </nav>
    </ToastProvider>
  );
}
