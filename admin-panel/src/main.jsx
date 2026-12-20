import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { getToken, setToken, api } from './api.js';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Users from './pages/Users.jsx';
import Content from './pages/Content.jsx';
import Questions from './pages/Questions.jsx';
import Results from './pages/Results.jsx';
import Appeals from './pages/Appeals.jsx';
import Announcements from './pages/Announcements.jsx';
import './styles.css';

const NAV = [
  { id: 'dashboard', ico: '📊', label: 'Boshqaruv' },
  { id: 'users', ico: '👥', label: 'Foydalanuvchilar' },
  { id: 'content', ico: '📚', label: 'Fan va asarlar' },
  { id: 'questions', ico: '📝', label: 'Savollar' },
  { id: 'results', ico: '🏆', label: 'Natijalar' },
  { id: 'appeals', ico: '✉️', label: 'Murojaatlar' },
  { id: 'announcements', ico: '📢', label: "E'lonlar" },
];

function App() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [page, setPage] = useState('dashboard');
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      if (!getToken()) { setBooting(false); return; }
      try {
        await api('/api/admin/stats');
        setAuthed(true);
      } catch {
        setToken('');
        setAuthed(false);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  if (booting) return <div className="spinner" />;

  if (!authed) {
    return <Login onLogin={() => setAuthed(true)} />;
  }

  const pages = {
    dashboard: <Dashboard />,
    users: <Users />,
    content: <Content />,
    questions: <Questions />,
    results: <Results />,
    appeals: <Appeals />,
    announcements: <Announcements />,
  };

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="badge-logo">🎓</div>
          <span className="txt">BILIMDON</span>
        </div>
        <nav>
          {NAV.map((n) => (
            <button
              key={n.id}
              className={page === n.id ? 'active' : ''}
              onClick={() => setPage(n.id)}
              title={n.label}
            >
              <span>{n.ico}</span><span className="txt">{n.label}</span>
            </button>
          ))}
        </nav>
        <button className="out" onClick={() => { setToken(''); setAuthed(false); }}>
          🚪 <span className="txt">Chiqish</span>
        </button>
      </aside>
      <main className="main">{pages[page]}</main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
