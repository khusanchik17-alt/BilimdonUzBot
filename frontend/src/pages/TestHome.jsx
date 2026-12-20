import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useApp } from '../App.jsx';

const SUBJECT_EMOJI = {
  Matematika: '🔢', 'Ona tili': '✍️', Adabiyot: '📖', 'Ingliz tili': '🌍',
  Tarix: '🏛️', Geografiya: '🗺️', Biologiya: '🌿', Fizika: '⚛️',
  Kimyo: '🧪', Informatika: '💻', Huquq: '⚖️', Ekologiya: '♻️',
};

export default function TestHome() {
  const { goOverlay, user } = useApp();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cat, setCat] = useState('subjects'); // subjects | works
  const [grade, setGrade] = useState(user?.grade || 5);
  const [catalog, setCatalog] = useState({ grades: [], subjects: [], works: [] });

  useEffect(() => {
    (async () => {
      try {
        const r = await api('/api/catalog');
        setCatalog(r);
        if (!r.grades.includes(grade) && r.grades.length) setGrade(r.grades[0]);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subjects = catalog.subjects.filter((s) => s.grades.includes(grade));

  return (
    <div className="page">
      <div className="tabs">
        <button className={cat === 'subjects' ? 'active' : ''} onClick={() => setCat('subjects')}>
          📚 Maktab fanlari
        </button>
        <button className={cat === 'works' ? 'active' : ''} onClick={() => setCat('works')}>
          📕 Badiiy asarlar
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}
      {loading && (
        <>
          <div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
        </>
      )}

      {cat === 'subjects' && !loading && (
        <>
          <div className="section-title">Sinfingizni tanlang</div>
          <div className="chips">
            {catalog.grades.map((g) => (
              <button key={g} className={`chip ${grade === g ? 'active' : ''}`} onClick={() => setGrade(g)}>
                {g}-sinf
              </button>
            ))}
          </div>

          <div className="section-title">{grade}-sinf fanlari</div>
          <div style={{ display: 'grid', gap: 10 }}>
            {subjects.map((s) => (
              <div
                key={s.id}
                className="subject-card"
                onClick={() => goOverlay({ page: 'unit', unitId: (s.units.find((u) => u.grade === grade) || {}).id })}
              >
                <div className="emoji">{SUBJECT_EMOJI[s.name] || '📘'}</div>
                <div>
                  <div className="name">{s.name}</div>
                  <div className="meta">{grade}-sinf · 250 ta savol · 10 bosqich</div>
                </div>
                <div className="arrow">›</div>
              </div>
            ))}
            {subjects.length === 0 && (
              <div className="center-msg">Bu sinf uchun fanlar topilmadi</div>
            )}
          </div>
        </>
      )}

      {cat === 'works' && !loading && (
        <>
          <div className="section-title">Badiiy asarlar bo'yicha testlar</div>
          <div style={{ display: 'grid', gap: 10 }}>
            {catalog.works.map((w) => (
              <div
                key={w.id}
                className="subject-card"
                onClick={() => w.unitId && goOverlay({ page: 'unit', unitId: w.unitId })}
              >
                <div className="emoji">📕</div>
                <div>
                  <div className="name">{w.title}</div>
                  <div className="meta">{w.author} · 250 ta savol</div>
                </div>
                <div className="arrow">›</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
