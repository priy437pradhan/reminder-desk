'use client';
import { type FormEvent, useEffect, useState } from 'react';
import { RingArt } from '@/components/ring';
import { api } from '@/lib/api';

export default function LoginPage() {
  const [first, setFirst] = useState<boolean>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<{ needsSetup: boolean }>('/auth/status').then((s) => setFirst(s.needsSetup), (e: Error) => setError(e.message)); }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      await api(first ? '/auth/setup' : '/auth/login', 'POST', form);
      window.location.replace('/');
    } catch (err) { setError((err as Error).message); setBusy(false); }
  };

  return (
    <main className="gate">
      <aside><RingArt /><h1><img src="/logo-white.svg" alt="Reminder desk" width={1183} height={256} /></h1><p>Meetings, payments, bills, clients and property follow-ups.</p></aside>
      <form onSubmit={(e) => void submit(e)}>
        {first !== undefined && (
          <>
            <h2>{first ? 'Create your account' : 'Log in'}</h2>
            {first && <p className="soft">This is the first start. Choose the email and password you will log in with.</p>}
            {first && <label>Your name<input id="name" name="name" required autoComplete="name" /></label>}
            <label>Email<input id="email" name="email" type="email" required autoComplete="email" /></label>
            <label>Password<input id="password" name="password" type="password" required minLength={first ? 8 : undefined} autoComplete={first ? 'new-password' : 'current-password'} /></label>
            {first && <p className="soft small">At least 8 characters. There is no email reset yet, so please note it down.</p>}
            <button className="btn main-btn" disabled={busy}>{first ? 'Create account' : 'Log in'}</button>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </main>
  );
}
