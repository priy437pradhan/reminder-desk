'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { rupees } from '@/lib/format';
import type { Reminders } from '@/lib/types';

const HOUR = 3_600_000;
const SEEN = 'rd-alerted';
const REFRESH = 15 * 60_000;

/** Shows a computer notification when something is due. Meetings alert one hour before. */
function check({ today, items }: Reminders) {
  let seen: { day?: string; keys: string[] } = { keys: [] };
  try { seen = JSON.parse(localStorage.getItem(SEEN) ?? '') as typeof seen; } catch { /* first time */ }
  if (seen.day !== today) seen = { day: today, keys: [] };
  for (const r of items) {
    if (r.days > 0) break;
    const at = r.time && r.days === 0 ? new Date(`${r.date}T${r.time}`).getTime() - (r.kind === 'meetings' ? HOUR : 0) : 0;
    const key = `${r.kind}:${r.id}:${r.date}:${r.time}${r.step ?? ''}`;
    if (Date.now() < at || seen.keys.includes(key)) continue;
    seen.keys.push(key);
    new Notification(r.days < 0 ? `Overdue: ${r.title}` : r.title, { body: [r.step && r.detail, r.who, r.amount && rupees(r.amount), r.time].filter(Boolean).join(', '), tag: key });
  }
  localStorage.setItem(SEEN, JSON.stringify(seen));
}

export function Alerts() {
  const [state, setState] = useState<NotificationPermission | 'none'>('none');
  useEffect(() => { if ('Notification' in window && window.isSecureContext) setState(Notification.permission); }, []);
  useEffect(() => {
    if (state !== 'granted') return;
    // Looks at the clock every minute, but asks the database rarely, so a free online database can rest.
    let list: Reminders | undefined, loadedAt = 0;
    const run = async () => {
      if (Date.now() - loadedAt > REFRESH) {
        list = await api<Reminders>('/reminders');
        loadedAt = Date.now();
      }
      if (list) check(list);
    };
    const safely = () => { run().catch(() => {}); };
    const again = () => { loadedAt = 0; safely(); };
    safely();
    const timer = setInterval(safely, 60_000);
    window.addEventListener('focus', again);
    return () => { clearInterval(timer); window.removeEventListener('focus', again); };
  }, [state]);
  if (state !== 'default') return null;
  return (
    <div className="notice">
      <span>Get an alert on this computer when something is due. Keep this page open.</span>
      <button className="link" onClick={() => { void Notification.requestPermission().then(setState); }}>Turn on alerts</button>
    </div>
  );
}
