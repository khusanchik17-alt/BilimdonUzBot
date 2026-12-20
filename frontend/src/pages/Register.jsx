import React, { useState } from 'react';
import { api, setToken, tgInitData, getInitData } from '../api.js';

const GRADES = [5, 6, 7, 8, 9, 10, 11];

export default function Register({ onSuccess }) {
  const initDataInit = tgInitData() || getInitData();
  // Telegram'siz brauzerda avtomatik demo rejim
  const [mode, setMode] = useState(initDataInit ? 'form' : 'demo'); // form | demo
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [schoolNo, setSchoolNo] = useState('');
  const [grade, setGrade] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const initData = initDataInit;

  async function submit(e) {
    e?.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim()) return setError('Ism va familiyani kiriting');
    if (phone.replace(/\D/g, '').length < 9) return setError("Telefon raqamni to'g'ri kiriting");
    if (!schoolNo || parseInt(schoolNo, 10) < 1) return setError("Maktab raqamini kiriting");
    if (!grade) return setError('Sinfingizni tanlang');

    setLoading(true);
    try {
      const r = mode === 'demo'
        ? await api('/api/auth/demo', {
            method: 'POST',
            body: { firstName, lastName, phone, schoolNo, grade },
          })
        : await api('/api/auth/register', {
            method: 'POST',
            body: { initData, firstName, lastName, phone, schoolNo, grade },
          });
      setToken(r.token);
      onSuccess(r.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-logo">🎓</div>
      <div className="auth-title">BILIMDON</div>
      <div className="auth-sub">
        Bilimdon ta'lim platformasiga xush kelibsiz!<br />
        Ro'yxatdan o'ting va testlarni boshlang
      </div>

      {error && <div className="alert error">{error}</div>}

      <form onSubmit={submit}>
        <label className="label">Ism *</label>
        <input className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Masalan: Aziz" maxLength={50} />

        <label className="label">Familiya *</label>
        <input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Masalan: Karimov" maxLength={50} />

        <label className="label">Telefon raqam *</label>
        <input
          className="input"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+998 90 123 45 67"
        />

        <label className="label">Maktab raqami *</label>
        <input
          className="input"
          type="number"
          value={schoolNo}
          onChange={(e) => setSchoolNo(e.target.value)}
          placeholder="Masalan: 12"
          min={1}
        />

        <label className="label">Sinf * (5–11)</label>
        <div className="select-grade">
          {GRADES.map((g) => (
            <button
              key={g}
              type="button"
              className={grade === g ? 'active' : ''}
              onClick={() => setGrade(g)}
            >
              {g}
            </button>
          ))}
        </div>

        <div style={{ height: 18 }} />
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? 'Yuklanmoqda...' : mode === 'demo' ? '🖥 Demo rejimda kirish →' : "Ro'yxatdan o'tish →"}
        </button>
      </form>

      {initData && (
        <div style={{ marginTop: 14, textAlign: 'center' }}>
          <button
            className="btn btn-ghost btn-block"
            type="button"
            onClick={() => setMode(mode === 'demo' ? 'form' : 'demo')}
          >
            {mode === 'demo' ? '↩ Telegram orqali kirish' : '🖥 Demo rejimda davom etish'}
          </button>
        </div>
      )}
      {!initData && (
        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12, textAlign: 'center' }}>
          Telegram tashqarisida ochilgan — demo rejimida kirish
        </div>
      )}
    </div>
  );
}
