import React, { useEffect, useState, useRef } from 'react';
import { api } from '../api.js';

const EMPTY = { text: '', optA: '', optB: '', optC: '', optD: '', correct: 'A', explanation: '' };

export default function Questions() {
  const [units, setUnits] = useState([]);
  const [unitId, setUnitId] = useState(0);
  const [stage, setStage] = useState(0); // 0 = barchasi
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [edit, setEdit] = useState(null); // {id? , ...form}
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [importing, setImporting] = useState(false);
  const fileRef = useRef(null);

  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(''), 3000); };

  const loadUnits = async () => {
    try {
      const r = await api('/api/admin/units');
      setUnits(r.units);
      return r.units;
    } catch (e) { setErr(e.message); return []; }
  };

  const loadQuestions = async (uid = unitId, st = stage) => {
    if (!uid) return;
    setLoading(true);
    try {
      setErr('');
      const q = st ? `?stage=${st}` : '';
      const r = await api(`/api/admin/units/${uid}/questions${q}`);
      setQuestions(r.questions);
    } catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    (async () => {
      const us = await loadUnits();
      const saved = Number(localStorage.getItem('bilimdon_admin_unit') || 0);
      const uid = us.find((u) => u.id === saved)?.id || us[0]?.id || 0;
      if (uid) { setUnitId(uid); await loadQuestions(uid, 0); }
    })();
    // eslint-disable-next-line
  }, []);

  // Content sahifasidan "Savollar" tugmasi
  useEffect(() => {
    const handler = async (e) => {
      const uid = e.detail;
      setUnitId(uid);
      setStage(0);
      localStorage.setItem('bilimdon_admin_unit', String(uid));
      await loadQuestions(uid, 0);
      const el = document.getElementById('q-top');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };
    window.addEventListener('bilimdon:open-unit', handler);
    return () => window.removeEventListener('bilimdon:open-unit', handler);
    // eslint-disable-next-line
  }, []);

  async function saveQuestion() {
    try {
      if (edit.id) {
        await api(`/api/admin/questions/${edit.id}`, { method: 'PUT', body: edit });
        toast("Savol yangilandi");
      } else {
        await api(`/api/admin/units/${unitId}/questions`, { method: 'POST', body: edit });
        toast("Savol qo'shildi");
      }
      setEdit(null);
      await loadQuestions();
      await loadUnits();
    } catch (e) { setErr(e.message); }
  }

  async function removeQuestion(q) {
    if (!confirm('Savol o\'chirilsinmi?')) return;
    try {
      await api(`/api/admin/questions/${q.id}`, { method: 'DELETE' });
      toast("Savol o'chirildi");
      await loadQuestions();
      await loadUnits();
    } catch (e) { setErr(e.message); }
  }

  async function regenerate() {
    if (!confirm('Savollar 25 tadan 10 bosqichga qayta ajratilsinmi? (position bo\'yicha)')) return;
    try {
      const r = await api(`/api/admin/units/${unitId}/regenerate-stages`, { method: 'POST', body: {} });
      toast(r.message);
      await loadQuestions();
    } catch (e) { setErr(e.message); }
  }

  async function onImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await api(`/api/admin/units/${unitId}/import`, { method: 'POST', body: fd, formData: true });
      let m = `✅ ${r.imported} ta savol yuklandi`;
      if (r.totalErrors) m += ` · ${r.totalErrors} ta xato`;
      toast(m);
      if (r.errors?.length) setErr('Xatolar: ' + r.errors.slice(0, 3).join(' | '));
      await loadQuestions();
      await loadUnits();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const unit = units.find((u) => u.id === unitId);
  const stageQs = stage ? questions : questions;
  const byStage = {};
  for (const q of stageQs) {
    (byStage[q.stage] = byStage[q.stage] || []).push(q);
  }
  const stageList = Object.keys(byStage).map(Number).sort((a, b) => a - b);

  return (
    <div id="q-top">
      <h1 className="page-title">📝 Savollar boshqaruvi</h1>
      <p className="page-sub">Har bir blok uchun 250 ta savolni qo'shish, tahrirlash va import qilish</p>

      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}

      <div className="toolbar">
        <select
          className="input"
          style={{ maxWidth: 320 }}
          value={unitId}
          onChange={async (e) => {
            const uid = Number(e.target.value);
            setUnitId(uid);
            setStage(0);
            localStorage.setItem('bilimdon_admin_unit', String(uid));
            await loadQuestions(uid, 0);
          }}
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.title} ({u.questions})
            </option>
          ))}
        </select>

        <select className="input" style={{ maxWidth: 170 }} value={stage} onChange={(e) => { setStage(Number(e.target.value)); }}>
          <option value={0}>Barcha bosqichlar</option>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
            <option key={s} value={s}>{s}-bosqich ({byStage[s]?.length ?? '—'})</option>
          ))}
        </select>

        <div className="grow" />

        <button className="btn btn-primary" onClick={() => setEdit({ ...EMPTY })}>+ Savol qo'shish</button>
        <button className="btn btn-outline" onClick={regenerate}>⚙️ Bosqichlarga ajratish</button>
        <button className="btn btn-ghost" onClick={() => window.open(`/api/admin/units/${unitId}/export.csv`, '_blank')}>
          ⬇️ CSV
        </button>
        <button className="btn btn-dark" onClick={() => fileRef.current?.click()} disabled={importing || !unitId}>
          {importing ? 'Yuklanmoqda...' : '⬆️ Excel/CSV import'}
        </button>
        <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={onImport} />
      </div>

      {unit && (
        <div className="alert info">
          🗂 <b>{unit.title}</b> · {unit.questions} ta savol · {Math.floor(unit.questions / 25)} ta to'liq bosqich ·{' '}
          <a href="/api/admin/import-template.csv" target="_blank" rel="noreferrer">namuna faylni yuklab olish</a>
        </div>
      )}

      {loading ? <div className="spinner" /> : questions.length === 0 ? (
        <div className="card empty">Bu blokda savollar yo'q. "Savol qo'shish" yoki "Import" orqali to'ldiring.</div>
      ) : (
        stageList.map((s) => (
          <div className="card table-wrap" key={s}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <b>{s}-bosqich · {(s - 1) * 25 + 1}–{s * 25}-savollar</b>
              <span className="badge green">{byStage[s].length} ta</span>
            </div>
            <table>
              <thead>
                <tr><th style={{ width: 40 }}>#</th><th>Savol</th><th style={{ width: 210 }}>Javoblar</th><th style={{ width: 70 }}>To'g'ri</th><th style={{ width: 90 }}></th></tr>
              </thead>
              <tbody>
                {byStage[s].map((q) => (
                  <tr key={q.id}>
                    <td>{q.position}</td>
                    <td style={{ maxWidth: 380 }}>
                      <div style={{ fontWeight: 600 }}>{q.text}</div>
                      {q.explanation && <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>ℹ️ {q.explanation}</div>}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      <div><b>A:</b> {q.optA}</div>
                      <div><b>B:</b> {q.optB}</div>
                      <div><b>C:</b> {q.optC}</div>
                      <div><b>D:</b> {q.optD}</div>
                    </td>
                    <td><span className="badge green">{q.correct}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-sm btn-outline" onClick={() => setEdit({ ...q })}>✏️</button>{' '}
                      <button className="btn btn-sm btn-danger" onClick={() => removeQuestion(q)}>🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}

      {edit && (
        <div className="modal-bg" onClick={() => setEdit(null)}>
          <div className="modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
            <h3>{edit.id ? '✏️ Savolni tahrirlash' : '＋ Yangi savol'}</h3>
            <label className="label">Savol matni *</label>
            <textarea className="input" rows={3} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} />
            <div className="form-row">
              <div><label className="label">A *</label><input className="input" value={edit.optA} onChange={(e) => setEdit({ ...edit, optA: e.target.value })} /></div>
              <div><label className="label">B *</label><input className="input" value={edit.optB} onChange={(e) => setEdit({ ...edit, optB: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div><label className="label">C *</label><input className="input" value={edit.optC} onChange={(e) => setEdit({ ...edit, optC: e.target.value })} /></div>
              <div><label className="label">D *</label><input className="input" value={edit.optD} onChange={(e) => setEdit({ ...edit, optD: e.target.value })} /></div>
            </div>
            <label className="label">To'g'ri javob *</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {['A', 'B', 'C', 'D'].map((L) => (
                <button
                  key={L}
                  className={`btn ${edit.correct === L ? 'btn-primary' : 'btn-outline'}`}
                  style={{ flex: 1 }}
                  onClick={() => setEdit({ ...edit, correct: L })}
                >
                  {L}
                </button>
              ))}
            </div>
            <label className="label">Izoh (ixtiyoriy)</label>
            <input className="input" value={edit.explanation || ''} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} />
            <div className="actions">
              <button className="btn btn-ghost" onClick={() => setEdit(null)}>Bekor</button>
              <button className="btn btn-primary" onClick={saveQuestion} disabled={!edit.text || !edit.optA || !edit.optB || !edit.optC || !edit.optD}>
                💾 Saqlash
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
