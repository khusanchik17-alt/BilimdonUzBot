import React, { useEffect, useState } from 'react';
import { api, fmtDate, fmtTime } from '../api.js';

export default function Results() {
  const [tab, setTab] = useState('attempts');
  const [data, setData] = useState(null);
  const [bySchool, setBySchool] = useState(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ unitId: '', schoolNo: '', grade: '' });
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      setErr('');
      const p = new URLSearchParams({ page: String(page) });
      if (filters.unitId) p.set('unitId', filters.unitId);
      if (filters.schoolNo) p.set('schoolNo', filters.schoolNo);
      if (filters.grade) p.set('grade', filters.grade);
      const r = await api(`/api/admin/attempts?${p}`);
      setData(r);
    } catch (e) { setErr(e.message); }
  };

  useEffect(() => { load(); }, [page, filters]); // eslint-disable-line

  useEffect(() => {
    if (tab === 'schools' && !bySchool) {
      api('/api/admin/results/by-school').then(setBySchool).catch((e) => setErr(e.message));
    }
  }, [tab, bySchool]);

  return (
    <>
      <h1 className="page-title">🏆 Natijalar va statistika</h1>
      <p className="page-sub">Barcha o'quvchilarning test natijalari, maktab va sinflar statistikasi</p>

      {err && <div className="alert error">{err}</div>}

      <div className="tabs">
        <button className={tab === 'attempts' ? 'active' : ''} onClick={() => setTab('attempts')}>📝 Test natijalari</button>
        <button className={tab === 'schools' ? 'active' : ''} onClick={() => setTab('schools')}>🏫 Maktablar va sinflar</button>
      </div>

      {tab === 'attempts' && (
        <>
          <div className="toolbar">
            <select className="input" style={{ maxWidth: 200 }} value={filters.schoolNo}
              onChange={(e) => { setPage(1); setFilters({ ...filters, schoolNo: e.target.value }); }}>
              <option value="">Barcha maktablar</option>
              {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}-maktab</option>)}
            </select>
            <select className="input" style={{ maxWidth: 160 }} value={filters.grade}
              onChange={(e) => { setPage(1); setFilters({ ...filters, grade: e.target.value }); }}>
              <option value="">Barcha sinflar</option>
              {[5, 6, 7, 8, 9, 10, 11].map((g) => <option key={g} value={g}>{g}-sinf</option>)}
            </select>
            <div className="grow" />
            {data && <span style={{ fontWeight: 700, color: 'var(--text-2)', fontSize: 13 }}>Jami: {data.total}</span>}
          </div>

          <div className="card table-wrap">
            {!data ? <div className="spinner" /> : data.attempts.length === 0 ? (
              <div className="empty">Natijalar topilmadi</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>O'quvchi</th><th>Maktab/Sinf</th><th>Blok</th><th>Bosqich</th>
                    <th>Ball</th><th>✅</th><th>❌</th><th>⏭</th><th>Vaqt</th><th>Holat</th><th>Sana</th>
                  </tr>
                </thead>
                <tbody>
                  {data.attempts.map((a) => (
                    <tr key={a.id}>
                      <td><b>{a.user}</b></td>
                      <td>{a.schoolNo}-maktab · {a.grade}-sinf</td>
                      <td style={{ fontSize: 12.5 }}>{a.unitTitle}</td>
                      <td>{a.stage}</td>
                      <td><b style={{ color: 'var(--green-dark)' }}>{a.score}</b></td>
                      <td style={{ color: '#17875a', fontWeight: 700 }}>{a.correct}</td>
                      <td style={{ color: '#e5484d', fontWeight: 700 }}>{a.wrong}</td>
                      <td>{a.skipped}</td>
                      <td style={{ fontSize: 12.5 }}>{fmtTime(a.timeSpentSec)}</td>
                      <td>
                        {a.status === 'EXPIRED'
                          ? <span className="badge orange">⏱ Vaqt tugadi</span>
                          : <span className="badge green">Yakunlangan</span>}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-2)' }}>{fmtDate(a.finishedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {data && data.total > 30 && (
            <div className="toolbar" style={{ justifyContent: 'center' }}>
              <button className="btn btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>←</button>
              <b>{page} / {Math.ceil(data.total / 30)}</b>
              <button className="btn btn-outline btn-sm" disabled={page >= Math.ceil(data.total / 30)} onClick={() => setPage(page + 1)}>→</button>
            </div>
          )}
        </>
      )}

      {tab === 'schools' && (
        <>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>🏫 Maktablar reytingi</h3>
            {!bySchool ? <div className="spinner" /> : (
              <table>
                <thead><tr><th>#</th><th>Maktab</th><th>Umumiy ball</th><th>Testlar</th></tr></thead>
                <tbody>
                  {bySchool.schools.map((s, i) => (
                    <tr key={s.schoolNo}>
                      <td><b>{i + 1}</b></td>
                      <td>{s.schoolNo}-maktab</td>
                      <td><b style={{ color: 'var(--green-dark)' }}>{s.score}</b></td>
                      <td>{s.tests}</td>
                    </tr>
                  ))}
                  {bySchool.schools.length === 0 && <tr><td colSpan={4} className="empty">Hozircha ma'lumot yo'q</td></tr>}
                </tbody>
              </table>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>🎓 Sinflar reytingi</h3>
            {!bySchool ? <div className="spinner" /> : (
              <table>
                <thead><tr><th>#</th><th>Sinf</th><th>Umumiy ball</th><th>Testlar</th></tr></thead>
                <tbody>
                  {bySchool.classes.map((c, i) => (
                    <tr key={`${c.schoolNo}-${c.grade}`}>
                      <td><b>{i + 1}</b></td>
                      <td>{c.schoolNo}-maktab · {c.grade}-sinf</td>
                      <td><b style={{ color: 'var(--green-dark)' }}>{c.score}</b></td>
                      <td>{c.tests}</td>
                    </tr>
                  ))}
                  {bySchool.classes.length === 0 && <tr><td colSpan={4} className="empty">Hozircha ma'lumot yo'q</td></tr>}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
