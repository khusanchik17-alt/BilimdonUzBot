import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

const ALL_GRADES = [5, 6, 7, 8, 9, 10, 11];

export default function Content() {
  const [tab, setTab] = useState('subjects');
  const [subjects, setSubjects] = useState([]);
  const [works, setWorks] = useState([]);
  const [units, setUnits] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [modal, setModal] = useState(null); // {type:'subject'|'work'|'unit', ...}
  const [form, setForm] = useState({});

  const toast = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2600); };

  const load = async () => {
    try {
      setErr('');
      const [s, w, u] = await Promise.all([
        api('/api/admin/subjects'), api('/api/admin/works'), api('/api/admin/units'),
      ]);
      setSubjects(s.subjects); setWorks(w.works); setUnits(u.units);
    } catch (e) { setErr(e.message); }
  };
  useEffect(() => { load(); }, []);

  async function saveModal() {
    try {
      if (modal.type === 'subject') {
        await api('/api/admin/subjects', { method: 'POST', body: { name: form.name, grades: form.grades } });
        toast("Fan qo'shildi");
      } else if (modal.type === 'work') {
        await api('/api/admin/works', { method: 'POST', body: form });
        toast("Asar qo'shildi va test bloki yaratildi");
      } else if (modal.type === 'unit') {
        await api('/api/admin/units', { method: 'POST', body: form });
        toast("Test bloki yaratildi");
      }
      setModal(null);
      await load();
    } catch (e) { setErr(e.message); }
  }

  async function del(kind, id, label) {
    if (!confirm(`${label} o'chirilsinmi? Savollar bilan birga o'chiriladi!`)) return;
    try {
      await api(`/api/admin/${kind}/${id}`, { method: 'DELETE' });
      toast("O'chirildi");
      await load();
    } catch (e) { setErr(e.message); }
  }

  const subjectsWithoutUnit = subjects.filter(
    (s) => ALL_GRADES.some((g) => s.grades.includes(g) && !units.some((u) => u.subjectId === s.id && u.grade === g)),
  );

  return (
    <>
      <h1 className="page-title">📚 Fanlar, asarlar va test bloklari</h1>
      <p className="page-sub">Kontent boshqaruvi — yangi fan, asar va bloklar yaratish</p>

      {msg && <div className="alert success">{msg}</div>}
      {err && <div className="alert error">{err}</div>}

      <div className="tabs">
        <button className={tab === 'subjects' ? 'active' : ''} onClick={() => setTab('subjects')}>📚 Fanlar ({subjects.length})</button>
        <button className={tab === 'works' ? 'active' : ''} onClick={() => setTab('works')}>📕 Asarlar ({works.length})</button>
        <button className={tab === 'units' ? 'active' : ''} onClick={() => setTab('units')}>🗂 Test bloklari ({units.length})</button>
      </div>

      {tab === 'subjects' && (
        <>
          <div className="toolbar">
            <button className="btn btn-primary" onClick={() => { setForm({ name: '', grades: [5, 6, 7, 8, 9, 10, 11] }); setModal({ type: 'subject' }); }}>
              + Yangi fan
            </button>
          </div>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>#</th><th>Fan nomi</th><th>Sinflar</th><th>Bloklar</th><th>Savollar</th><th></th></tr></thead>
              <tbody>
                {subjects.map((s) => {
                  const us = units.filter((u) => u.subjectId === s.id);
                  return (
                    <tr key={s.id}>
                      <td>{s.id}</td>
                      <td><b>{s.name}</b></td>
                      <td>{s.grades.join(', ')}</td>
                      <td><span className="badge blue">{us.length}</span></td>
                      <td>{us.reduce((a, u) => a + u.questions, 0)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button className="btn btn-sm btn-danger" onClick={() => del('subjects', s.id, s.name)}>🗑</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'works' && (
        <>
          <div className="toolbar">
            <button className="btn btn-primary" onClick={() => { setForm({ title: '', author: '', description: '' }); setModal({ type: 'work' }); }}>
              + Yangi asar
            </button>
          </div>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>#</th><th>Asar nomi</th><th>Muallif</th><th>Savollar</th><th></th></tr></thead>
              <tbody>
                {works.map((w) => {
                  const u = units.find((x) => x.workId === w.id);
                  return (
                    <tr key={w.id}>
                      <td>{w.id}</td>
                      <td><b>{w.title}</b><div style={{ fontSize: 12, color: 'var(--text-2)' }}>{w.description}</div></td>
                      <td>{w.author}</td>
                      <td>{u ? <span className="badge blue">{u.questions}</span> : <span className="badge orange">blok yo'q</span>}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button className="btn btn-sm btn-danger" onClick={() => del('works', w.id, w.title)}>🗑</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'units' && (
        <>
          <div className="toolbar">
            <button className="btn btn-primary" onClick={() => { setForm({ kind: 'SUBJECT', subjectId: subjects[0]?.id, grade: 5 }); setModal({ type: 'unit' }); }}>
              + Yangi blok
            </button>
            {subjectsWithoutUnit.length > 0 && (
              <span className="badge orange">{subjectsWithoutUnit.length} ta fan-sinf bloki yetishmayapti</span>
            )}
          </div>
          <div className="card table-wrap">
            <table>
              <thead><tr><th>#</th><th>Blok</th><th>Turi</th><th>Savollar</th><th>Urinishlar</th><th></th></tr></thead>
              <tbody>
                {units.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td><b>{u.title}</b></td>
                    <td>{u.kind === 'SUBJECT' ? <span className="badge green">Fan</span> : <span className="badge blue">Asar</span>}</td>
                    <td>
                      {u.questions >= 250
                        ? <span className="badge green">{u.questions} ✅</span>
                        : <span className="badge orange">{u.questions} / 250</span>}
                    </td>
                    <td>{u.attempts}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn btn-sm btn-ghost" onClick={() => {
                        const ev = new CustomEvent('bilimdon:open-unit', { detail: u.id });
                        window.dispatchEvent(ev);
                      }}>📝 Savollar</button>{' '}
                      <button className="btn btn-sm btn-danger" onClick={() => del('units', u.id, u.title)}>🗑</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modallar */}
      {modal && (
        <div className="modal-bg" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{modal.type === 'subject' ? '📚 Yangi fan' : modal.type === 'work' ? '📕 Yangi asar' : '🗂 Yangi test bloki'}</h3>

            {modal.type === 'subject' && (
              <>
                <label className="label">Fan nomi *</label>
                <input className="input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Masalan: Falsafa" />
                <label className="label">Sinflar</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {ALL_GRADES.map((g) => {
                    const on = (form.grades || []).includes(g);
                    return (
                      <button
                        key={g}
                        className={`btn btn-sm ${on ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setForm({
                          ...form,
                          grades: on ? form.grades.filter((x) => x !== g) : [...(form.grades || []), g].sort(),
                        })}
                      >
                        {g}-sinf
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
                  Fan qo'shilgach, avtomatik ravishda test bloklari yaratilmasin — "Yangi blok" orqali qo'shing.
                </div>
              </>
            )}

            {modal.type === 'work' && (
              <>
                <label className="label">Asar nomi *</label>
                <input className="input" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Masalan: Sariq devni minib" />
                <label className="label">Muallif</label>
                <input className="input" value={form.author || ''} onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="Xalq ijodi / muallif nomi" />
                <label className="label">Tavsif</label>
                <input className="input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </>
            )}

            {modal.type === 'unit' && (
              <>
                <label className="label">Turi</label>
                <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  <option value="SUBJECT">Fan (sinf bilan)</option>
                  <option value="WORK">Badiiy asar</option>
                </select>
                {form.kind === 'SUBJECT' ? (
                  <>
                    <label className="label">Fan</label>
                    <select className="input" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: Number(e.target.value) })}>
                      {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                    <label className="label">Sinf</label>
                    <select className="input" value={form.grade} onChange={(e) => setForm({ ...form, grade: Number(e.target.value) })}>
                      {ALL_GRADES.map((g) => <option key={g} value={g}>{g}-sinf</option>)}
                    </select>
                  </>
                ) : (
                  <>
                    <label className="label">Asar</label>
                    <select className="input" value={form.workId} onChange={(e) => setForm({ ...form, workId: Number(e.target.value) })}>
                      {works.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}
                    </select>
                  </>
                )}
              </>
            )}

            <div className="actions">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Bekor</button>
              <button className="btn btn-primary" onClick={saveModal}>✅ Yaratish</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
