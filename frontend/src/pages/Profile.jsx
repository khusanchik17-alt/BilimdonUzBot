import React, { useEffect, useState } from 'react';
import { api, fmtDuration, fmtDate } from '../api.js';
import { useApp } from '../App.jsx';

export default function Profile() {
  const { user, setUser, goOverlay, logout, showToast } = useApp();
  const [stats, setStats] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const r = await api('/api/me');
        setStats(r.stats);
        setForm({
          firstName: r.user.firstName,
          lastName: r.user.lastName,
          phone: r.user.phone,
          schoolNo: r.user.schoolNo,
          grade: r.user.grade,
        });
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  async function save() {
    setSaving(true);
    setError('');
    try {
      const r = await api('/api/me', { method: 'PUT', body: form });
      setUser((u) => ({ ...u, ...r.user }));
      setEditing(false);
      showToast('✅ Profil yangilandi');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const initials = `${(user.firstName || '')[0] || ''}${(user.lastName || '')[0] || ''}`.toUpperCase();

  return (
    <div className="page">
      <div className="card">
        <div className="profile-head">
          <div className="avatar">{user.photoUrl ? (
            <img src={user.photoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
          ) : initials}</div>
          <div className="profile-name">{user.firstName} {user.lastName}</div>
          <div className="profile-sub">
            🏫 {user.schoolNo}-maktab · {user.grade}-sinf
          </div>
        </div>

        {error && <div className="alert error">{error}</div>}

        {!editing ? (
          <>
            <div className="kv"><span className="k">📞 Telefon</span><span className="v">{user.phone || '—'}</span></div>
            <div className="kv"><span className="k">🆔 Telegram ID</span><span className="v">{user.telegramId || 'demo'}</span></div>
            <div className="kv"><span className="k">📅 Ro'yxatdan o'tgan</span><span className="v">{fmtDate(user.createdAt)}</span></div>
            <div className="kv"><span className="k">🆔 BILIMDON ID</span><span className="v">#{user.id}</span></div>
            <button className="btn btn-outline btn-block" style={{ marginTop: 12 }} onClick={() => setEditing(true)}>
              ✏️ Ma'lumotlarni tahrirlash
            </button>
          </>
        ) : (
          <>
            <label className="label">Ism</label>
            <input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <label className="label">Familiya</label>
            <input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            <label className="label">Telefon</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <label className="label">Maktab raqami</label>
            <input className="input" type="number" value={form.schoolNo} onChange={(e) => setForm({ ...form, schoolNo: e.target.value })} />
            <label className="label">Sinf</label>
            <select className="input" value={form.grade} onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}>
              {[5, 6, 7, 8, 9, 10, 11].map((g) => (
                <option key={g} value={g}>{g}-sinf</option>
              ))}
            </select>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setEditing(false)}>Bekor qilish</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={save} disabled={saving}>
                {saving ? '...' : '💾 Saqlash'}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="section-title">Natijalar statistikasi</div>
      {stats ? (
        <>
          <div className="grid-3">
            <div className="stat-tile"><div className="num">{stats.startedTests}</div><div className="cap">Ishlangan</div></div>
            <div className="stat-tile"><div className="num">{stats.finishedTests}</div><div className="cap">Tugatilgan</div></div>
            <div className="stat-tile"><div className="num">{stats.totalScore}</div><div className="cap">Umumiy ball</div></div>
            <div className="stat-tile"><div className="num" style={{ color: '#17875a' }}>{stats.correct}</div><div className="cap">To'g'ri</div></div>
            <div className="stat-tile"><div className="num" style={{ color: '#e5484d' }}>{stats.wrong}</div><div className="cap">Noto'g'ri</div></div>
            <div className="stat-tile"><div className="num">{stats.accuracy}%</div><div className="cap">Aniqlik</div></div>
          </div>
          <div className="card tight" style={{ marginTop: 10 }}>
            <div className="kv"><span className="k">⏱ Sarflangan vaqt</span><span className="v">{fmtDuration(stats.timeSpentSec)}</span></div>
            <div className="kv"><span className="k">📝 Javobsiz savollar</span><span className="v">{stats.skipped}</span></div>
          </div>
        </>
      ) : <div className="skeleton" />}

      <div className="section-title">Bo'limlar</div>
      <div className="card tight">
        <div className="list-row" onClick={() => goOverlay({ page: 'about' })}>
          <span className="ico">📖</span> Loyiha haqida <span className="arrow">›</span>
        </div>
        <div className="list-row" onClick={() => goOverlay({ page: 'appeal' })}>
          <span className="ico">✍️</span> Murojaat yuborish <span className="arrow">›</span>
        </div>
        <div className="list-row" onClick={() => showToast('⭐ Ballar bo\'limi — pastki menyuda')}>
          <span className="ico">⭐</span> Mening ballarim <span className="arrow">›</span>
        </div>
        <div className="list-row" onClick={logout} style={{ color: 'var(--danger)' }}>
          <span className="ico">🚪</span> Chiqish
        </div>
      </div>
    </div>
  );
}
