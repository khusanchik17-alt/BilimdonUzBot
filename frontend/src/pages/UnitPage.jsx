import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';

export default function UnitPage({ unitId }) {
  const { goOverlay } = useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const r = await api(`/api/test/unit/${unitId}`);
      setData(r);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [unitId]);

  if (error) return <div className="page"><div className="alert error">{error}</div></div>;
  if (!data) return <div className="page"><div className="spinner" /></div>;

  const { unit, stages, stageMinutes } = data;

  return (
    <div className="page">
      <div className="card" style={{ background: 'linear-gradient(135deg, #22a06b, #35c98a)', color: '#fff' }}>
        <div style={{ fontSize: 13, opacity: 0.9, fontWeight: 700 }}>
          {unit.kind === 'SUBJECT' ? `📚 ${unit.subjectName} · ${unit.grade}-sinf` : '📕 Badiiy asar'}
        </div>
        <div style={{ fontSize: 21, fontWeight: 900, marginTop: 4 }}>{unit.title}</div>
        <div style={{ fontSize: 13, opacity: 0.92, marginTop: 6 }}>
          250 ta savol · 10 bosqich · har bosqichda {stageMinutes} daqiqa
        </div>
      </div>

      <div className="section-title">Bosqichlar</div>
      <div className="stage-grid">
        {stages.map((s) => {
          const locked = !s.unlocked;
          const activeNow = Boolean(s.activeAttempt);
          return (
            <div
              key={s.stage}
              className={`stage-card ${locked ? 'locked' : ''} ${s.finished ? 'done' : ''} ${activeNow ? 'active-now' : ''}`}
              onClick={() => {
                if (locked) return;
                goOverlay({ page: 'player', unitId, stage: s.stage });
              }}
            >
              <div className="st-ico">
                {locked ? '🔒' : activeNow ? '⏳' : s.finished ? '✅' : '▶️'}
              </div>
              <div className="st-num">{s.stage}-test</div>
              <div className="st-range">{s.from}–{s.to}-savollar</div>
              <div className="st-score">
                {activeNow ? 'Davom ettirish' : s.finished ? `🏆 ${s.bestScore} ball` : locked ? 'Yopiq' : 'Boshlash'}
              </div>
            </div>
          );
        })}
      </div>

      <div className="alert info" style={{ marginTop: 14 }}>
        💡 Har bir bosqichni tugatgandan keyin keyingisi ochiladi. Javoblar avtomatik saqlanadi.
      </div>
    </div>
  );
}
