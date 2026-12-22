'use client';
import { DeleteButton } from '@/components/delete-button';
import { Icon } from '@/components/icons';
import { usePages } from '@/components/pager';
import { useLoad } from '@/lib/api';
import { formatMoment } from '@/lib/format';

interface Message { id: number; recipient: string; body: string; createdAt: string }

export default function MessagesPage() {
  const { data, error, reload } = useLoad<Message[]>('/messages');
  const [shown, pager] = usePages(data ?? []);
  return (
    <>
      <header className="head"><span className="tile big"><Icon name={'whatsapp'} size={26} /></span><div className="titles"><h1>WhatsApp</h1><p className="soft">Messages you opened from this app, newest first</p></div></header>
      {error && <p className="error" role="alert">{error}</p>}
      {data?.length === 0 && <div className="empty"><b>No message yet.</b><p className="soft">Press the green message button beside any reminder. WhatsApp opens with the text ready, and you press Send.</p></div>}
      <div className="cards">
        {shown.map((m) => (
          <div className="row" key={m.id}><div className="body"><b>{m.recipient}</b><span className="soft">{m.body}</span></div><span className="when">{formatMoment(m.createdAt)}</span><span className="acts"><DeleteButton path={`/messages/${m.id}`} name={`message to ${m.recipient}`} note="This removes it from this list only, not from WhatsApp." onDeleted={reload} /></span></div>
        ))}
      </div>
      {pager}
    </>
  );
}
