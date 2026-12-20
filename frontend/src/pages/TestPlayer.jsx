import React, { useEffect, useRef, useState, useCallback } from 'react';
import { api, fmtTime, fmtDuration } from '../api.js';
import { useApp } from '../App.jsx';

const LETTERS = ['A', 'B', 'C', 'D'];

/** Offline javob zaxirasi localStorage'da */
function backupKey(attemptId) { return `bilimdon_answers_${attemptId}`; }

export default function TestPlayer({ unitId, stage }) {
  const { showToast, goOverlay } = useApp();
  const [attempt, setAttempt] = useState(null); // {id, expiresAt, ...}
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // {questionId: 'A'}
  const [idx, setIdx] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [finished, setFinished] = useState(null); // natija
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const saveTimer = useRef(null);
  const tickRef = useRef(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const attemptRef = useRef(attempt);
  attemptRef.current = attempt;
  const finishingRef = useRef(false);

  // ---------- Yuklash / tiklash ----------
  useEffect(() => {
    let cancelled = false;
    finishingRef.current = false;
    setFinished(null);
    setAnswers({});
    setIdx(0);
    setError('');
    (async () => {
      try {
        const r = await api(`/api/test/unit/${unitId}/start`, { method: 'POST', body: { stage } });
        if (cancelled) return;
        setAttempt(r.attempt);
        setQuestions(r.questions);
        const map = {};
        for (const a of r.answers) map[a.questionId] = a.choice;
        // Offline zaxirani qo'shish (serverda yo'q bo'lsa)
        try {
          const raw = localStorage.getItem(backupKey(r.attempt.id));
          if (raw) {
            const local = JSON.parse(raw);
            for (const [qid, ch] of Object.entries(local)) {
              if (!map[qid]) map[qid] = ch;
            }
          }
        } catch { /* zaxira buzilgan bo'lsa e'tiborsiz */ }
        setAnswers(map);
        // Birinchi javobsiz savolga o'tish
        const firstUnanswered = r.questions.findIndex((q) => !map[q.id]);
        setIdx(firstUnanswered >= 0 ? firstUnanswered : 0);
        setRemaining(r.attempt.remainingSec);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [unitId, stage, reloadNonce]);

  // ---------- Taymer ----------
  useEffect(() => {
    if (!attempt || finished) return;
    tickRef.current = setInterval(() => {
      setRemaining((prev) => {
        const next = prev - 1;
        if (next <= 0) {
          clearInterval(tickRef.current);
          doFinish(true);
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(tickRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt?.id, finished]);

  // ---------- Avtomatik saqlash (debounce) ----------
  const flushSave = useCallback(async () => {
    const a = attemptRef.current;
    if (!a || finishingRef.current) return;
    const payload = Object.entries(answersRef.current).map(([qid, choice]) => ({
      questionId: Number(qid), choice,
    }));
    if (!payload.length) return;
    setSaving(true);
    try {
      await api(`/api/test/attempts/${a.id}/answers`, { method: 'POST', body: { answers: payload } });
      localStorage.removeItem(backupKey(a.id));
    } catch {
      // Offline — zaxirada saqlaymiz
      localStorage.setItem(backupKey(a.id), JSON.stringify(answersRef.current));
    } finally {
      setSaving(false);
    }
  }, []);

  const selectAnswer = (questionId, choice) => {
    setAnswers((prev) => {
      const next = { ...prev, [questionId]: choice };
      // Zaxira darhol
      try { localStorage.setItem(backupKey(attemptRef.current?.id || 'x'), JSON.stringify(next)); } catch { /* */ }
      return next;
    });
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flushSave, 1200);
    // Keyingi savolga o'tish (ixtiyoriy — foydalanuvchi o'zi boshqaradi)
  };

  // Internet qayta ulanganda — zaxirani yuborish
  useEffect(() => {
    const on = () => flushSave();
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [flushSave]);

  // Oynadan chiqishda saqlash
  useEffect(() => {
    const onUnload = () => {
      clearTimeout(saveTimer.current);
      const a = attemptRef.current;
      if (a && !finishingRef.current) {
        try { localStorage.setItem(backupKey(a.id), JSON.stringify(answersRef.current)); } catch { /* */ }
      }
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  // ---------- Yakunlash ----------
  const doFinish = useCallback(async (timeUp = false) => {
    const a = attemptRef.current;
    if (!a || finishingRef.current) return;
    finishingRef.current = true;
    clearInterval(tickRef.current);
    clearTimeout(saveTimer.current);
    try {
      // Oxirgi javoblarni yuborish
      const payload = Object.entries(answersRef.current).map(([qid, choice]) => ({
        questionId: Number(qid), choice,
      }));
      if (payload.length) {
        await api(`/api/test/attempts/${a.id}/answers`, { method: 'POST', body: { answers: payload } });
      }
      const r = await api(`/api/test/attempts/${a.id}/finish`, { method: 'POST', body: {} });
      localStorage.removeItem(backupKey(a.id));
      setFinished(r);
      showToast(timeUp ? "⏳ Vaqt tugadi — test avtomatik yakunlandi" : '✅ Test yakunlandi!');
    } catch (e) {
      finishingRef.current = false;
      setError(e.message);
    }
  }, [showToast]);

  // ---------- Natija ekrani ----------
  if (finished) {
    const r = finished.result;
    return (
      <div className="page">
        <div className="result-hero">
          <div className="big">{r.score}</div>
          <div className="cap">umumiy ball</div>
        </div>
        <div className="result-grid">
          <div className="stat-tile"><div className="num" style={{ color: '#17875a' }}>{r.correct}</div><div className="cap">✅ To'g'ri</div></div>
          <div className="stat-tile"><div className="num" style={{ color: '#e5484d' }}>{r.wrong}</div><div className="cap">❌ Noto'g'ri</div></div>
          <div className="stat-tile"><div className="num" style={{ color: '#f2a93b' }}>{r.skipped}</div><div className="cap">⏭ Javobsiz</div></div>
          <div className="stat-tile"><div className="num">{r.accuracy}%</div><div className="cap">🎯 Aniqlik</div></div>
          <div className="stat-tile"><div className="num" style={{ fontSize: 17 }}>{fmtDuration(r.timeSpentSec)}</div><div className="cap">⏱ Sarflangan vaqt</div></div>
          <div className="stat-tile"><div className="num" style={{ fontSize: 17 }}>{r.total}</div><div className="cap">📝 Savollar</div></div>
        </div>

        {r.timeUp && (
          <div className="alert error" style={{ marginTop: 14 }}>⏳ Vaqt tugadi — javoblar vaqtida yuborilmagan bo'lishi mumkin.</div>
        )}

        <div style={{ display: 'grid', gap: 10, marginTop: 18 }}>
          {finished.nextStage && (
            <button
              className="btn btn-primary btn-block"
              onClick={() => goOverlay({ page: 'player', unitId, stage: finished.nextStage })}
            >
              ➡️ {finished.nextStage}-bosqichga o'tish
            </button>
          )}
          <button
            className="btn btn-outline btn-block"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            🔄 Qayta ishlash
          </button>
        </div>

        <div className="section-title">Bosqichlar holati</div>
        <div className="card tight">
          {(finished.stages || []).filter((s) => s.stage <= Math.max(finished.stage + 1, 3)).map((s) => (
            <div className="kv" key={s.stage}>
              <span className="k">{s.stage}-test {s.unlocked ? '' : '🔒'}</span>
              <span className="v">
                {s.finished ? `🏆 ${s.bestScore} ball` : s.unlocked ? 'Ochiq' : 'Yopiq'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="alert error">{error}</div>
        <button className="btn btn-outline btn-block" onClick={() => setReloadNonce((n) => n + 1)}>🔄 Qayta urinish</button>
      </div>
    );
  }
  if (loading || !attempt) return <div className="page"><div className="spinner" /></div>;

  const q = questions[idx];
  const answeredCount = Object.keys(answers).length;
  const timerClass = remaining <= 60 ? 'timer danger' : remaining <= 300 ? 'timer warn' : 'timer';

  return (
    <div className="player">
      <div className="player-top">
        <div className={timerClass}>⏱ {fmtTime(remaining)}</div>
        <div className="progress-pill">{answeredCount}/{questions.length}</div>
        <div className="progress-pill" style={{ color: saving ? '#f2a93b' : '#8fa79c' }}>
          {saving ? '💾 saqlanmoqda...' : '💾 saqlangan'}
        </div>
      </div>
      <div className="progress-bar">
        <div style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
      </div>

      {q && (
        <div className="q-card" key={q.id}>
          <div className="q-num">{idx + 1}-SAVOL · {q.stage}-bosqich</div>
          <div className="q-text">{q.text}</div>
          {LETTERS.map((L) => (
            <button
              key={L}
              className={`option ${answers[q.id] === L ? 'selected' : ''}`}
              onClick={() => selectAnswer(q.id, L)}
            >
              <span className="letter">{L}</span>
              <span>{q[`opt${L}`]}</span>
            </button>
          ))}
        </div>
      )}

      <div className="player-nav">
        <button className="btn btn-outline" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>
          ← Oldingi
        </button>
        <button
          className="btn btn-primary"
          disabled={idx === questions.length - 1}
          onClick={() => setIdx((i) => i + 1)}
        >
          Keyingi →
        </button>
      </div>

      <div className="dots">
        {questions.map((qq, i) => (
          <button
            key={qq.id}
            className={`dot ${answers[qq.id] ? 'answered' : ''} ${i === idx ? 'current' : ''}`}
            onClick={() => setIdx(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div style={{ marginTop: 18 }}>
        <button className="btn btn-primary btn-block" onClick={() => doFinish(false)}>
          🏁 Testni yakunlash
        </button>
        <div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', marginTop: 8 }}>
          Javoblar avtomatik saqlanadi · internet uzilsa tiklanadi
        </div>
      </div>
    </div>
  );
}
