'use client';
import { useCallback, useEffect, useState } from 'react';

/** Calls the backend. Sends the person to the login page when the login has ended. */
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Could not reach the app. Is the terminal window still running?');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth/login')) window.location.replace('/login');
  if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message[0] : data.message || 'Something went wrong. Please try again.');
  return data as T;
}

/** Loads data for a page, and again after changes or when the person comes back to the tab. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    try { setData(await api<T>(path)); setError(''); } catch (e) { setError((e as Error).message); }
  }, [path]);
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') void reload(); };
    void reload();
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [reload]);
  return { data, error, reload };
}
