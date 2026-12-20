import React, { useEffect, useState } from 'react';
import { api, fmtDate } from '../api.js';

export default function Users() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [detail, setDetail] = useState(null);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      setErr('');
      const r = await api(`/api/admin/users?q=${encodeURIComponent(q)}&page=${page}`);
      setData(r);
    } catch (e) { setErr(e.message); }
  };

  useEffect(() => { load(); }, [page]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(() => { setPage(1); load(); }, 350); return () => clearTimeout(t); }, [q]); // eslint-disable-line

  async function act(fn, okMsg) {
    try {
      await fn();
      setMsg(okMsg);
      setTimeout(() => setMsg(''), 2200);
      await load();
      if (detail) {
        const d = await api(`/api/admin/users/${detail.user.id}`);
        setDetail(d);
      }
    } catch (e) { setErr(e.message); }
  }

  async function saveEdit() {
    await act(() => api(`/api/admin/users/${edit.id}`, { method: 'PUT', body: edit }), "Ma'lumotlar yangilandi");
    setEdit(null);
  }

  async function remove(u) {
    if (!confirm(`Haqiqatan o'chirilsinmi: ${u.firstName} ${u.lastName}?`)) return;
    await act(() => api(`/api/admin/users/${u.id}`, { method: 'DELETE' }), "Foydalanuvchi o'chirildi");
    setDetail(null);
  }

  return (
    <>
      <h1 className="page-title">👥 Foydalanuvchilar</h1>
      <p className="page-sub">Barcha ro'yxatdan o'tgan o'quvchilarni boshqarish</p>

      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}

      <div className="toolbar">
        <input
          className="input"
          style={{ maxWidth: 340 }}
          placeholder="🔍 Ism, telefon, telegram ID bo'yicha qidirish..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="grow" />
        {data && <span style={{ color: 'var(--text-2)', fontWeight: 700, fontSize: 13 }}>Jami: {data.total}</span>}
      </div>

      <div className="card table-wrap">
        {!data ? <div className="spinner" /> : data.users.length === 0 ? (
          <div className="empty">Foydalanuvchi topilmadi</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th><th>F.I.Sh.</th><th>Telefon</th><th>Maktab/Sinf</th>
                <th>Test</th><th>Holat</th><th>Sana</th><th></th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((u) => (
                <tr key={u.id}>
                  <td><b>#{u.id}</b></td>
                  <td>
                    <b>{u.firstName} {u.lastName}</b>
                    {u.username && <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>@{u.username}</div>}
                  </td>
                  <td>{u.phone || '—'}</td>
                  <td>{u.schoolNo}-maktab · {u.grade}-sinf</td>
                  <td>{u.attempts}</td>
                  <td>
                    {u.isBlocked
                      ? <span className="badge red">Bloklangan</span>
                      : u.registered ? <span className="badge green">Faol</span> : <span className="badge orange">Ro'yxatsiz</span>}
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--text-2)' }}>{fmtDate(u.createdAt)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button className="btn btn-sm btn-ghost" onClick={() => api(`/api/admin/users/${u.id}`).then(setDetail).catch((e) => setErr(e.message))}>Ko'rish</button>{' '}
                    <button className="btn btn-sm btn-outline" onClick={() => setEdit({ ...u })}>✏️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && data.total > data.pageSize && (
        <div className="toolbar" style={{ justifyContent: 'center' }}>
          <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>← Oldingi</button>
          <b>{page} / {Math.ceil(data.total / data.pageSize)}</b>
          <button className="btn btn-outline btn-sm" disabled={page >= Math.ceil(data.total / data.pageSize)} onClick={() => setPage(page + 1)}>Keyingi →</button>
        </div>
      )}

      {/* Tahrirlash */}
      {edit && (
        <div className="modal-bg" onClick={() => setEdit(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>✏️ Foydalanuvchini tahrirlash</h3>
            <div className="form-row">
              <div><label className="label">Ism</label><input className="input" value={edit.firstName} onChange={(e) => setEdit({ ...edit, firstName: e.target.value })} /></div>
              <div><label className="label">Familiya</label><input className="input" value={edit.lastName} onChange={(e) => setEdit({ ...edit, lastName: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div><label className="label">Telefon</label><input className="input" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></div>
              <div><label className="label">Maktab</label><input className="input" type="number" value={edit.schoolNo} onChange={(e) => setEdit({ ...edit, schoolNo: Number(e.target.value) })} /></div>
              <div><label className="label">Sinf</label>
                <select className="input" value={edit.grade} onChange={(e) => setEdit({ ...edit, grade: Number(e.target.value) })}>
                  {[5, 6, 7, 8, 9, 10, 11].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>
            <div className="actions">
              <button className="btn btn-ghost" onClick={() => setEdit(null)}>Bekor</button>
              <button className="btn btn-primary" onClick={saveEdit}>💾 Saqlash</button>
            </div>
          </div>
        </div>
      )}

      {/* Batafsil */}
      {detail && (
        <div className="modal-bg" onClick={() => setDetail(null)}>
          <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <h3>👤 {detail.user.firstName} {detail.user.lastName}</h3>
            <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 10 }}>
              #{detail.user.id} · {detail.user.phone || 'telefon yo\'q'} · {detail.user.schoolNo}-maktab · {detail.user.grade}-sinf ·
              Telegram: {detail.user.telegramId || 'yo\'q'} · {fmtDate(detail.user.createdAt)}
            </div>
            <div className="stat-grid">
              <div className="stat"><div className="v">{detail.stats.tests}</div><div className="l">Test</div></div>
              <div className="stat"><div className="v">{detail.stats.score}</div><div className="l">Ball</div></div>
              <div className="stat"><div className="v" style={{ color: '#17875a' }}>{detail.stats.correct}</div><div className="l">To'g'ri</div></div>
              <div className="stat"><div className="v" style={{ color: '#e5484d' }}>{detail.stats.wrong}</div><div className="l">Noto'g'ri</div></div>
            </div>

            <div className="toolbar" style={{ marginTop: 4 }}>
              {detail.user.isBlocked ? (
                <button className="btn btn-sm btn-ghost" onClick={() => act(() => api(`/api/admin/users/${detail.user.id}/unblock`, { method: 'POST' }), "Blokdan chiqarildi")}>✅ Blokdan chiqarish</button>
              ) : (
                <button className="btn btn-sm btn-danger" onClick={() => act(() => api(`/api/admin/users/${detail.user.id}/block`, { method: 'POST' }), "Bloklandi")}>🚫 Bloklash</button>
              )}
              <button className="btn btn-sm btn-danger" onClick={() => remove(detail.user)}>🗑 O'chirish</button>
            </div>

            <label className="label">Oxirgi testlar</label>
            <div className="table-wrap" style={{ maxHeight: 240, overflowY: 'auto' }}>
              <table>
                <thead><tr><th>Blok</th><th>Bosqich</th><th>Ball</th><th>To'g'ri</th><th>Sana</th></tr></thead>
                <tbody>
                  {detail.attempts.map((a) => (
                    <tr key={a.id}>
                      <td>{a.unitTitle}</td>
                      <td>{a.stage}</td>
                      <td><b>{a.score}</b></td>
                      <td>{a.correct}</td>
                      <td style={{ fontSize: 12 }}>{fmtDate(a.finishedAt)}</td>
                    </tr>
                  ))}
                  {detail.attempts.length === 0 && <tr><td colSpan={5} className="empty">Test ishlanmagan</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="actions">
              <button className="btn btn-dark" onClick={() => setDetail(null)}>Yopish</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
