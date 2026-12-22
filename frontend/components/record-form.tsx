'use client';
import { useParams, useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { type Field, type Resource, type ResourceName, resources } from '@/lib/resources';
import type { Row } from '@/lib/types';
import { Icon, sectionIcon } from './icons';
import { useToast } from './toast';

type Values = Record<string, string>;
const localToday = () => new Intl.DateTimeFormat('en-CA').format(new Date());
const HALF = ['date', 'time', 'money', 'choice'];

/** The add page and the edit page of any record. */
export function RecordForm({ name }: { name: ResourceName }) {
  const r: Resource = resources[name];
  const id = useParams<{ id?: string }>().id;
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState<Values>();
  const [links, setLinks] = useState<Record<string, Row[]>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);

  useEffect(() => {
    const load = async () => {
      // The page of a date opens this form with that date already chosen.
      const asked = new URLSearchParams(window.location.search).get('date')?.match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
      const row = id ? await api<Row>(`${r.api}/${encodeURIComponent(id)}`) : undefined;
      const sources = r.fields.filter((f) => f.from);
      const lists = await Promise.all(sources.map((f) => api<Row[]>(f.from!.api)));
      setLinks(Object.fromEntries(sources.map((f, i) => [f.name, lists[i]])));
      setValues(Object.fromEntries(r.fields.map((f) => [f.name, row ? String(row[f.name] ?? '') : f.start === 'today' ? asked ?? localToday() : f.start ?? ''])));
    };
    load().catch((e: Error) => setError(e.message));
  }, [id, r]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!values) return;
    setBusy(true);
    setError('');
    const body = Object.fromEntries(r.fields.map((f) => {
      const v = values[f.name].trim();
      return [f.name, v === '' ? null : f.type === 'money' ? Number(v.replace(/[,\s₹]/g, '')) : f.type === 'link' ? Number(v) : v];
    }));
    try {
      await api(id ? `${r.api}/${id}` : r.api, id ? 'PUT' : 'POST', body);
      toast('Saved');
      router.push(r.path);
    } catch (err) { setError((err as Error).message); setBusy(false); }
  };

  const remove = async () => {
    if (!sure) { setSure(true); return; }
    setBusy(true);
    try { await api(`${r.api}/${id}`, 'DELETE'); toast('Deleted'); router.push(r.path); } catch (err) { setError((err as Error).message); setBusy(false); }
  };

  return (
    <>
      <header className="head"><span className="tile big"><Icon name={sectionIcon(r.path)} size={26} /></span><div className="titles"><h1>{id ? `Edit ${r.one}` : `Add ${r.one}`}</h1></div></header>
      {error && <p className="error" role="alert">{error}</p>}
      {values ? (
        <form className="form" onSubmit={(e) => void save(e)}>
          {r.fields.map((f) => (
            <label key={f.name} className={f.type === 'long' ? 'wide' : HALF.includes(f.type ?? '') ? 'half' : ''}>
              {f.label}
              <Input f={f} value={values[f.name]} rows={links[f.name]} onChange={(v) => setValues({ ...values, [f.name]: v })} />
              {f.note && <span className="soft small note">{f.note}</span>}
            </label>
          ))}
          <div className="actions wide">
            <button className="btn main-btn" disabled={busy}>Save</button>
            <button type="button" className="btn" onClick={() => router.push(r.path)}>Cancel</button>
            {id && <button type="button" className="btn danger" disabled={busy} onClick={() => void remove()}>{sure ? 'Press again to delete' : 'Delete'}</button>}
          </div>
        </form>
      ) : !error && <p className="soft">Loading</p>}
    </>
  );
}

function Input({ f, value, rows, onChange }: { f: Field; value: string; rows?: Row[]; onChange: (v: string) => void }) {
  const common = { id: `field-${f.name}`, value, required: f.required, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  if (f.type === 'long') return <textarea {...common} rows={4} />;
  if (f.type === 'choice') return <select {...common}>{f.choices!.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>;
  if (f.type === 'link') return <select {...common}><option value="">None</option>{rows?.map((o) => <option key={o.id} value={o.id}>{String(o[f.from!.label])}</option>)}</select>;
  if (f.type === 'money') return <input {...common} inputMode="decimal" autoComplete="off" />;
  return <input {...common} type={f.type ?? 'text'} placeholder={f.hint} autoComplete="off" />;
}
