import React, { useState } from 'react';
import { api, setToken } from '../api.js';

export default function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const r = await api('/api/admin/login', { method: 'POST', body: { password } });
      setToken(r.token);
      onLogin();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="logo">🎓</div>
        <h1>BILIMDON</h1>
        <p>Professional admin panel — faqat administrator uchun</p>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={submit}>
          <label className="label">Admin paroli</label>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoFocus
          />
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 16, padding: 12 }} disabled={loading}>
            {loading ? 'Tekshirilmoqda...' : '🔒 Kirish'}
          </button>
        </form>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', textAlign: 'center', marginTop: 14 }}>
          Parol .env fayldagi ADMIN_PASSWORD
        </div>
      </div>
    </div>
  );
}
