import React, { useEffect, useState } from 'react';
import { api, fmtTime } from '../api.js';

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/api/admin/stats').then(setS).catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="alert error">{err}</div>;
  if (!s) return <div className="spinner" />;

  const maxAct = Math.max(1, ...s.activity.map((a) => a.count));

  return (
    <>
      <h1 className="page-title">📊 Boshqaruv paneli</h1>
      <p className="page-sub">BILIMDON platformasining umumiy ko'rsatkichlari</p>

      <div className="stat-grid">
        <div className="stat"><div className="ico">👥</div><div className="v">{s.users}</div><div className="l">Jami foydalanuvchi</div></div>
        <div className="stat"><div className="ico">✅</div><div className="v">{s.registered}</div><div className="l">Ro'yxatdan o'tgan</div></div>
        <div className="stat"><div className="ico">📝</div><div className="v">{s.finished}</div><div className="l">Tugatilgan test</div></div>
        <div className="stat"><div className="ico">🏆</div><div className="v">{s.totalScore}</div><div className="l">Berilgan ballar</div></div>
        <div className="stat"><div className="ico">❓</div><div className="v">{s.questions}</div><div className="l">Savollar soni</div></div>
        <div className="stat"><div className="ico">🗂</div><div className="v">{s.units}</div><div className="l">Test bloklari</div></div>
        <div className="stat"><div className="ico">📚</div><div className="v">{s.subjects}</div><div className="l">Fanlar</div></div>
        <div className="stat"><div className="ico">📕</div><div className="v">{s.works}</div><div className="l">Asarlar</div></div>
        <div className="stat"><div className="ico">✉️</div><div className="v">{s.newAppeals}</div><div className="l">Yangi murojaatlar</div></div>
        <div className="stat"><div className="ico">⏱</div><div className="v">{fmtTime(s.totalTimeSec)}</div><div className="l">Jami sarflangan vaqt</div></div>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 4px', fontSize: 15 }}>📈 Oxirgi 7 kun faolligi</h3>
        <div style={{ fontSize: 12.5, color: 'var(--text-2)', marginBottom: 6 }}>Boshlanagan testlar soni</div>
        <div className="chart">
          {s.activity.map((a) => (
            <div className="col" key={a.date}>
              <div className="num">{a.count}</div>
              <div className="bar" style={{ height: `${(a.count / maxAct) * 100}%` }} />
              <div className="cap">{a.date.slice(5)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat"><div className="v" style={{ color: '#17875a' }}>{s.totalCorrect}</div><div className="l">Jami to'g'ri javoblar</div></div>
        <div className="stat"><div className="v" style={{ color: '#e5484d' }}>{s.totalWrong}</div><div className="l">Jami noto'g'ri javoblar</div></div>
        <div className="stat"><div className="v">{s.attempts}</div><div className="l">Jami urinishlar</div></div>
        <div className="stat"><div className="v">{s.appeals}</div><div className="l">Murojaatlar</div></div>
      </div>
    </>
  );
}
