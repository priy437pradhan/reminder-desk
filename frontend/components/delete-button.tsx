'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { Icon } from './icons';
import { useToast } from './toast';

/** The bin icon on every record. It asks once before deleting. */
export function DeleteButton({ path, name, note, onDeleted }: { path: string; name: string; note?: string; onDeleted: () => unknown }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const toast = useToast();
  useEffect(() => { if (asking) ref.current?.showModal(); }, [asking]);
  const remove = async () => {
    setBusy(true);
    try { await api(path, 'DELETE'); setAsking(false); toast(`Deleted: ${name}`); await onDeleted(); } catch (e) { toast((e as Error).message); }
    setBusy(false);
  };
  return (
    <>
      <button className="round bin" aria-label={`Delete: ${name}`} title="Delete" onClick={() => setAsking(true)}><Icon name="bin" size={19} /></button>
      {asking && (
        <dialog ref={ref} className="ask" aria-label={`Delete ${name}?`} onClose={() => setAsking(false)} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
          <div>
            <h2>Delete {name}?</h2>
            <p className="soft">{note ?? 'This cannot be undone.'}</p>
            <div className="actions">
              <button className="btn danger-btn" disabled={busy} onClick={() => void remove()}>Delete</button>
              <button className="btn" onClick={() => ref.current?.close()}>Keep it</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
