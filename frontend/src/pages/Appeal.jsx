import React, { useState } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';

export default function Appeal() {
  const { showToast } = useApp();
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (message.trim().length < 5) {
      return setError("Murojaat juda qisqa (kamida 5 ta belgi)");
    }
    setLoading(true);
    try {
      await api('/api/appeals', { method: 'POST', body: { message, contact } });
      setSent(true);
      showToast('✅ Murojaat yuborildi');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="page">
        <div className="card" style={{ textAlign: 'center', padding: '34px 20px' }}>
          <div style={{ fontSize: 56 }}>✅</div>
          <div style={{ fontSize: 19, fontWeight: 800, marginTop: 10 }}>Murojaatingiz yuborildi!</div>
          <div style={{ color: 'var(--text-2)', marginTop: 8, fontSize: 14 }}>
            Administrator tez orada javob beradi. Javob Telegram orqali yuboriladi.
          </div>
          <button className="btn btn-ghost btn-block" style={{ marginTop: 18 }} onClick={() => { setSent(false); setMessage(''); }}>
            ↩ Yana murojaat yuborish
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="card">
        <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>✍️ Administratorga murojaat</div>
        <div style={{ color: 'var(--text-2)', fontSize: 13.5, marginBottom: 6 }}>
          Savol, taklif yoki muammoingizni yozing — administrator sizga javob beradi.
        </div>

        {error && <div className="alert error">{error}</div>}

        <form onSubmit={submit}>
          <label className="label">Murojaat matni *</label>
          <textarea
            className="input"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Muammoningizni batafsil yozing..."
            maxLength={2000}
          />
          <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--muted)' }}>{message.length}/2000</div>

          <label className="label">Aloqa (ixtiyoriy)</label>
          <input
            className="input"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Telefon yoki username"
          />

          <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={loading}>
            {loading ? 'Yuborilmoqda...' : '📨 Yuborish'}
          </button>
        </form>
      </div>
    </div>
  );
}
