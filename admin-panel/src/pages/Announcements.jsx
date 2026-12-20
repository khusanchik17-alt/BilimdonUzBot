import React, { useEffect, useState } from 'react';
import { api, fmtDate } from '../api.js';

export default function Announcements() {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState({ title: '', body: '', scheduledAt: '', sendNow: true });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [sending, setSending] = useState(false);

  const load = async () => {
    try {
      const r = await api('/api/admin/announcements');
      setItems(r.announcements);
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault();
    if (!form.title || !form.body) return setErr("Savol va matnni kiriting");
    setSending(true);
    setErr('');
    try {
      const body = {
        title: form.title,
        body: form.body,
        sendNow: form.sendNow,
        scheduledAt: !form.sendNow && form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
      };
      const r = await api('/api/admin/announcements', { method: 'POST', body });
      if (r.sent) {
        setMsg(`✅ E'lon yuborildi: ${r.announcement?.delivered ?? '?'} ta foydalanuvchiga yetkazildi`);
      } else {
        setMsg("✅ E'lon saqlandi (rejalanlashtirilgan)");
      }
      setForm({ title: '', body: '', scheduledAt: '', sendNow: true });
      setTimeout(() => setMsg(''), 4000);
      await load();
    } catch (e2) { setErr(e2.message); }
    finally { setSending(false); }
  }

  async function sendNow(a) {
    setSending(true);
    try {
      const r = await api(`/api/admin/announcements/${a.id}/send`, { method: 'POST', body: {} });
      setMsg(`✅ Yuborildi: ${r.delivered} ta yetkazildi, ${r.failed} ta xato`);
      setTimeout(() => setMsg(''), 4000);
      await load();
    } catch (e) { setErr(e.message); }
    finally { setSending(false); }
  }

  const statusBadge = (s) =>
    s === 'sent' ? <span className="badge green">Yuborilgan</span>
    : s === 'scheduled' ? <span className="badge blue">Rejalashtirilgan</span>
    : s === 'sending' ? <span className="badge orange">Yuborilmoqda...</span>
    : s === 'failed' ? <span className="badge red">Xato</span>
    : <span className="badge gray">Qoralama</span>;

  return (
    <>
      <h1 className="page-title">📢 Yangiliklar va e'lonlar</h1>
      <p className="page-sub">Barcha foydalanuvchilarga Telegram xabar yuborish</p>

      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Yangi e'lon</h3>
        <form onSubmit={create}>
          <label className="label">Savol *</label>
          <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Masalan: Haftalik musobaqa boshlandi!" maxLength={120} />
          <label className="label">Matn *</label>
          <textarea className="input" rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })}
            placeholder="E'lon matni..." maxLength={3000} />
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontWeight: 700, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.sendNow} onChange={(e) => setForm({ ...form, sendNow: e.target.checked })} />
              Hozir yuborish
            </label>
            {!form.sendNow && (
              <input className="input" style={{ maxWidth: 230 }} type="datetime-local" value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
            )}
            <div className="grow" style={{ flex: 1 }} />
            <button className="btn btn-primary" disabled={sending}>
              {sending ? 'Yuborilmoqda...' : form.sendNow ? '📨 Hozir yuborish' : '🗓 Rejalashtirish'}
            </button>
          </div>
        </form>
      </div>

      <div className="card table-wrap">
        <h3 style={{ marginTop: 0 }}>E'lonlar tarixi</h3>
        {!items ? <div className="spinner" /> : items.length === 0 ? (
          <div className="empty">Hozircha e'lonlar yo'q</div>
        ) : (
          <table>
            <thead>
              <tr><th>Savol</th><th>Holat</th><th>Yuborilgan</th><th>Yetkazildi</th><th>Sana</th><th></th></tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td>
                    <b>{a.title}</b>
                    <div style={{ fontSize: 12, color: 'var(--text-2)', maxWidth: 340, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.body}
                    </div>
                  </td>
                  <td>{statusBadge(a.status)}</td>
                  <td>{a.sentAt ? fmtDate(a.scheduledAt || a.sentAt) : a.scheduledAt ? fmtDate(a.scheduledAt) : '—'}</td>
                  <td>{a.delivered}{a.total ? ` / ${a.total}` : ''}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-2)' }}>{fmtDate(a.createdAt)}</td>
                  <td>
                    {(a.status === 'draft' || a.status === 'scheduled' || a.status === 'failed') && (
                      <button className="btn btn-sm btn-primary" onClick={() => sendNow(a)} disabled={sending}>
                        📨 Yuborish
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
