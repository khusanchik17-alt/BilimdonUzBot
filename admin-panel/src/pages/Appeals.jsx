import React, { useEffect, useState } from 'react';
import { api, fmtDate } from '../api.js';

export default function Appeals() {
  const [items, setItems] = useState(null);
  const [reply, setReply] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const r = await api('/api/admin/appeals');
      setItems(r.appeals);
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(); }, []);

  async function sendReply(a) {
    const text = (reply[a.id] || '').trim();
    if (!text) return setErr('Javob matnini kiriting');
    try {
      const r = await api(`/api/admin/appeals/${a.id}/reply`, { method: 'POST', body: { reply: text } });
      setMsg(r.notified ? '✅ Javob yuborildi va Telegramga yetkazildi' : "✅ Javob saqlandi (Telegram yuborilmadi)");
      setReply({ ...reply, [a.id]: '' });
      setErr('');
      setTimeout(() => setMsg(''), 3000);
      await load();
    } catch (e) { setErr(e.message); }
  }

  async function mark(a, status) {
    try {
      await api(`/api/admin/appeals/${a.id}/status`, { method: 'POST', body: { status } });
      await load();
    } catch (e) { setErr(e.message); }
  }

  const badge = (s) =>
    s === 'new' ? <span className="badge orange">Yangi</span>
    : s === 'read' ? <span className="badge blue">Ko'rilgan</span>
    : <span className="badge green">Javob berilgan</span>;

  return (
    <>
      <h1 className="page-title">✉️ Murojaatlar</h1>
      <p className="page-sub">Foydalanuvchi va bot orqali kelgan murojaatlarga javob berish</p>

      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}

      {!items ? <div className="spinner" /> : items.length === 0 ? (
        <div className="card empty">📭 Murojaatlar yo'q</div>
      ) : (
        items.map((a) => (
          <div className="card" key={a.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
              <div>
                <b>{a.name || 'Nomsiz'}</b>
                <span className="badge gray" style={{ marginLeft: 8 }}>{a.source === 'bot' ? '🤖 Bot' : '🌐 Mini App'}</span>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                  {a.contact && <>{a.contact} · </>}
                  {fmtDate(a.createdAt)}
                  {a.telegramId && <> · TG: {a.telegramId}</>}
                </div>
              </div>
              <div>{badge(a.status)}</div>
            </div>
            <div style={{ background: 'var(--green-light)', borderRadius: 10, padding: '10px 13px', margin: '10px 0', fontSize: 14 }}>
              {a.message}
            </div>
            {a.reply && (
              <div style={{ background: '#e8f1fe', borderRadius: 10, padding: '10px 13px', marginBottom: 10, fontSize: 13.5 }}>
                <b>Sizning javobingiz:</b> {a.reply}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                style={{ flex: 1 }}
                placeholder="Javob yozing..."
                value={reply[a.id] || ''}
                onChange={(e) => setReply({ ...reply, [a.id]: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && sendReply(a)}
              />
              <button className="btn btn-primary" onClick={() => sendReply(a)}>📨 Yuborish</button>
              {a.status === 'new' && (
                <button className="btn btn-ghost" onClick={() => mark(a, 'read')}>Ko'ildi</button>
              )}
            </div>
          </div>
        ))
      )}
    </>
  );
}
