import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';

export default function Scores() {
  const { user } = useApp();
  const [data, setData] = useState(null);
  const [rankData, setRankData] = useState(null);
  const [rankType, setRankType] = useState('student');
  const [subTab, setSubTab] = useState('overview'); // overview | ranking
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const r = await api('/api/me/scores');
        setData(r);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  useEffect(() => {
    if (subTab !== 'ranking') return;
    (async () => {
      try {
        const r = await api(`/api/rankings?type=${rankType}&limit=50`);
        setRankData(r);
      } catch (e) {
        setError(e.message);
      }
    })();
  }, [rankType, subTab]);

  if (error) return <div className="page"><div className="alert error">{error}</div></div>;
  if (!data) return <div className="page"><div className="spinner" /></div>;

  const maxSubject = Math.max(1, ...data.bySubject.map((r) => r.score));

  return (
    <div className="page">
      <div className="tabs">
        <button className={subTab === 'overview' ? 'active' : ''} onClick={() => setSubTab('overview')}>
          📊 Natijalarim
        </button>
        <button className={subTab === 'ranking' ? 'active' : ''} onClick={() => setSubTab('ranking')}>
          🏆 Reyting
        </button>
      </div>

      {subTab === 'overview' && (
        <>
          <div className="score-hero">
            <div className="num">{data.totalScore}</div>
            <div className="cap">UMUMIY BALL</div>
            <div style={{ marginTop: 10, fontSize: 14, fontWeight: 700 }}>
              🏅 Reytingda {data.rank ? `${data.rank}-o'rin` : '—'} / {data.totalStudents} o'quvchi
            </div>
          </div>

          <div className="grid-3" style={{ marginTop: 14 }}>
            <div className="stat-tile"><div className="num">{data.stats.finishedTests}</div><div className="cap">Tugatilgan test</div></div>
            <div className="stat-tile"><div className="num">{data.stats.accuracy}%</div><div className="cap">Aniqlik</div></div>
            <div className="stat-tile">
              <div className="num" style={{ fontSize: 16 }}>{data.best ? data.best.score : '—'}</div>
              <div className="cap">Eng yuqori natija</div>
            </div>
          </div>

          <div className="section-title">Fanlar bo'yicha ballar</div>
          <div className="card">
            {data.bySubject.length === 0 && (
              <div style={{ color: 'var(--text-2)', fontSize: 14 }}>Hali test ishlanmagan. 📝 Test ishlash bo'limidan boshlang!</div>
            )}
            {data.bySubject.map((r) => (
              <div className="bar-row" key={r.unitId}>
                <div className="bar-label">{r.name}</div>
                <div className="bar-track"><div className="bar-fill" style={{ width: `${(r.score / maxSubject) * 100}%` }} /></div>
                <div className="bar-val">{r.score}</div>
              </div>
            ))}
          </div>

          {data.byWork.length > 0 && (
            <>
              <div className="section-title">Asarlar bo'yicha ballar</div>
              <div className="card">
                {data.byWork.map((r) => (
                  <div className="bar-row" key={r.unitId}>
                    <div className="bar-label">{r.name}</div>
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${(r.score / Math.max(1, ...data.byWork.map((x) => x.score))) * 100}%` }} /></div>
                    <div className="bar-val">{r.score}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="section-title">Oxirgi testlar</div>
          <div className="card tight">
            {data.recent.length === 0 && <div style={{ color: 'var(--text-2)', fontSize: 14 }}>Hozircha natijalar yo'q</div>}
            {data.recent.map((a) => (
              <div className="kv" key={a.id}>
                <span className="k">Test #{a.id.slice(0, 6)} · {a.stage}-bosqich</span>
                <span className="v" style={{ color: a.status === 'EXPIRED' ? '#f2a93b' : '#17875a' }}>
                  {a.score} ball {a.status === 'EXPIRED' ? '⏱' : '✅'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {subTab === 'ranking' && (
        <>
          <div className="tabs" style={{ background: '#fff', boxShadow: 'var(--shadow)' }}>
            <button className={rankType === 'school' ? 'active' : ''} onClick={() => setRankType('school')}>🏫 Maktablar</button>
            <button className={rankType === 'class' ? 'active' : ''} onClick={() => setRankType('class')}>🎓 Sinflar</button>
            <button className={rankType === 'student' ? 'active' : ''} onClick={() => setRankType('student')}>👤 O'quvchilar</button>
          </div>

          {!rankData && <div className="spinner" />}

          {rankData && (
            <div className="card tight">
              <div style={{ padding: '4px 6px 10px', fontSize: 13, color: 'var(--text-2)', fontWeight: 700 }}>
                Sizning o'rningiz: <b style={{ color: 'var(--green-dark)' }}>
                  {rankData.myRank ? `${rankData.myRank}-o'rin` : 'hali yo\'q'}
                </b>
              </div>
              {rankData.rows.map((r) => {
                const me = rankType === 'student'
                  ? r.userId === user.id
                  : rankType === 'school'
                    ? r.schoolNo === rankData.mySchool
                    : r.schoolNo === rankData.mySchool && r.grade === rankData.myGrade;
                return (
                  <div className={`rank-row ${me ? 'me' : ''}`} key={r.key ?? r.userId ?? r.rank}>
                    <div className={`rank-pos ${r.rank === 1 ? 'top1' : r.rank === 2 ? 'top2' : r.rank === 3 ? 'top3' : ''}`}>
                      {r.rank}
                    </div>
                    <div>
                      <div className="rank-name">{r.name} {me ? '⭐' : ''}</div>
                      <div className="rank-meta">
                        {rankType === 'student'
                          ? `${r.schoolNo}-maktab · ${r.grade}-sinf · ${r.tests} ta test`
                          : `${r.students} o'quvchi · ${r.tests} ta test`}
                      </div>
                    </div>
                    <div className="rank-score">{r.score}</div>
                  </div>
                );
              })}
              {rankData.rows.length === 0 && (
                <div className="center-msg" style={{ padding: 20 }}>Reyting hozircha bo'sh</div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
