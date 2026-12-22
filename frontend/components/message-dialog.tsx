'use client';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, formatTime, rupees, whatsappLink } from '@/lib/format';
import type { Reminder } from '@/lib/types';
import { Icon } from './icons';
import { useToast } from './toast';

const tones = [['reminder', 'Reminder'], ['followUp', 'Follow-up'], ['thanks', 'Thank you']] as const;

/** Edit the ready-made message, then open it in WhatsApp. Pressing Send there is the last step. */
export function MessageDialog({ item, onClose }: { item: Reminder; onClose: (changed: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const changed = useRef(false);
  const [tone, setTone] = useState<(typeof tones)[number][0]>('reminder');
  const [text, setText] = useState(item.texts.reminder);
  const toast = useToast();
  useEffect(() => { ref.current?.showModal(); }, []);
  const close = () => ref.current?.close();
  const toSelf = item.kind === 'bills';

  const opened = () => {
    changed.current = true;
    api('/messages', 'POST', { kind: item.kind, refId: item.id, recipient: toSelf ? 'You' : item.who || 'Not named', body: text })
      .then(close, (e: Error) => toast(e.message));
  };

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="message-title" onClose={() => onClose(changed.current)} onClick={(e) => { if (e.target === ref.current) close(); }}>
      <div>
        <div className="top">
          <h2 id="message-title">{item.title}</h2>
          <button className="round" aria-label="Close" onClick={close}><Icon name="close" size={18} /></button>
        </div>
        <p className="soft">{[item.who, formatDate(item.date), item.time && formatTime(item.time), item.amount && rupees(item.amount)].filter(Boolean).join(' · ')}</p>
        {!toSelf && (
          <div className="chips">
            {tones.map(([key, label]) => <button key={key} aria-pressed={tone === key} onClick={() => { setTone(key); setText(item.texts[key]); }}>{label}</button>)}
          </div>
        )}
        <label>WhatsApp message<textarea id="message-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} /></label>
        {text.trim() && <a className="btn wa" href={whatsappLink(toSelf ? null : item.phone, text)} target="_blank" rel="noreferrer" onClick={opened}>Open in WhatsApp</a>}
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(text).then(() => toast('Message copied'), () => toast('Could not copy. Please select the text.')); }}>Copy message</button>
        <p className="soft small">{toSelf ? 'WhatsApp asks which chat to use. Choose your own number.' : item.phone ? 'WhatsApp opens with this message. You press Send there.' : 'No number is saved for this person, so WhatsApp asks which chat to use.'}</p>
      </div>
    </dialog>
  );
}
