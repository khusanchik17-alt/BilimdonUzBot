import React from 'react';
import { useApp } from '../App.jsx';

export default function About() {
  const { goOverlay, user } = useApp();
  return (
    <div className="page">
      <div className="card" style={{ textAlign: 'center', padding: '26px 16px' }}>
        <div style={{ fontSize: 52 }}>🎓</div>
        <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--green-dark)', letterSpacing: 1 }}>BILIMDON</div>
        <div style={{ color: 'var(--text-2)', marginTop: 6, fontSize: 14 }}>
          Zamonaviy ta'lim platformasi
        </div>
      </div>

      <div className="card">
        <div style={{ fontWeight: 800, marginBottom: 8 }}>👋 Assalomu alaykum, {user.firstName}!</div>
        <div style={{ fontSize: 14.5, color: 'var(--text-2)', lineHeight: 1.6 }}>
          Bu yerda maktab fanlari va badiiy asarlar bo'yicha test ishlab,
          bilimlaringizni sinab ko'rishingiz, ball to'plashingiz va reytingda
          o'z o'rningizni ko'rishingiz mumkin.
        </div>
      </div>

      <div className="section-title">Imkoniyatlar</div>
      <div className="card tight">
        <div className="list-row"><span className="ico">📚</span> 12 ta maktab fani — 5–11 sinflar</div>
        <div className="list-row"><span className="ico">📕</span> 4 ta badiiy asar bo'yicha testlar</div>
        <div className="list-row"><span className="ico">📝</span> Har bir blokda 250 savol, 10 bosqich</div>
        <div className="list-row"><span className="ico">⏱</span> Har bosqichda 25 daqiqa</div>
        <div className="list-row"><span className="ico">💾</span> Javoblar avtomatik saqlanadi</div>
        <div className="list-row"><span className="ico">🏆</span> Maktab, sinf va o'quvchilar reytingi</div>
        <div className="list-row"><span className="ico">⭐</span> Har to'g'ri javob = 4 ball</div>
      </div>

      <div className="section-title">Qoidalar</div>
      <div className="card" style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.7 }}>
        1️⃣ Har bir blokning 1-bosqichi ochiq.<br />
        2️⃣ Oldingi bosqich tugagach, keyingisi ochiladi.<br />
        3️⃣ Vaqt tugasa test avomatik yakunlanadi.<br />
        4️⃣ Internet uzilsa javoblar tiklanadi.<br />
        5️⃣ Har bir bosqichni qayta ishlash mumkin — natijalar tarixda saqlanadi.
      </div>

      <button className="btn btn-primary btn-block" style={{ marginTop: 8 }} onClick={() => goOverlay({ page: 'appeal' })}>
        ✍️ Savolingiz bormi? Murojaat yuboring
      </button>

      <div style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 12, marginTop: 18 }}>
        BILIMDON © {new Date().getFullYear()} · v1.0.0
      </div>
    </div>
  );
}
