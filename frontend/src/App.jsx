import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';
import { api, getToken, setToken, tg, tgInitData, setInitData, getInitData } from './api.js';
import Register from './pages/Register.jsx';
import TestHome from './pages/TestHome.jsx';
import UnitPage from './pages/UnitPage.jsx';
import TestPlayer from './pages/TestPlayer.jsx';
import Profile from './pages/Profile.jsx';
import Scores from './pages/Scores.jsx';
import About from './pages/About.jsx';
import Appeal from './pages/Appeal.jsx';

const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

function readStartParam() {
  const s = new URLSearchParams(window.location.search).get('s');
  if (!s) return null;
  if (['test', 'profile', 'scores', 'rating', 'about', 'appeal'].includes(s)) {
    return s === 'rating' ? 'scores' : s;
  }
  if (s.startsWith('unit:')) return { page: 'unit', unitId: parseInt(s.slice(5), 10) };
  if (s.startsWith('stage:')) {
    const [unitId, stage] = s.slice(6).split('-').map(Number);
    return { page: 'player', unitId, stage };
  }
  return null;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('test'); // test | profile | scores
  const [overlay, setOverlay] = useState(null); // {page, ...}
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  }, []);

  const goTab = useCallback((t) => {
    setOverlay(null);
    setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set('s', t === 'scores' ? 'rating' : t);
    window.history.replaceState({}, '', url);
  }, []);

  const goOverlay = useCallback((o) => setOverlay(o), []);
  const closeOverlay = useCallback(() => setOverlay(null), []);

  const logout = useCallback(() => {
    setToken('');
    setUser(null);
    setTab('test');
    setOverlay(null);
  }, []);

  // Telegram WebApp init
  useEffect(() => {
    const t = tg();
    if (t) {
      try {
        t.ready();
        t.setHeaderColor('#EAF7EF');
        t.setBackgroundColor('#EAF7EF');
        t.disableSwipes?.();
      } catch { /* noto'g'ri versiyalar uchun */ }
    }
  }, []);

  // Kirish tekshiruvi
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const initData = tgInitData();
        if (initData) {
          setInitData(initData);
          const r = await api('/api/auth/telegram', { method: 'POST', body: { initData } });
          if (cancelled) return;
          if (r.registered && r.token) {
            setToken(r.token);
            setUser(r.user);
          } else {
            setUser(null); // ro'yxatdan o'tish kerak
          }
        } else if (getToken()) {
          const r = await api('/api/auth/me');
          if (!cancelled) setUser(r.user);
        }
      } catch (err) {
        if (err.status === 401) setToken('');
        // tarmoq xatosi — token bo'lsa davom etamiz
        if (!cancelled && !getToken()) setUser(null);
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Boshlang'ich s sahifasi (?s=...)
  useEffect(() => {
    if (booting || !user) return;
    const start = readStartParam();
    if (!start) return;
    if (typeof start === 'string') {
      if (['test', 'profile', 'scores'].includes(start)) setTab(start);
      else if (start === 'about') setOverlay({ page: 'about' });
      else if (start === 'appeal') setOverlay({ page: 'appeal' });
    } else if (start.page === 'unit') {
      setOverlay({ page: 'unit', unitId: start.unitId });
    } else if (start.page === 'player') {
      setOverlay({ page: 'player', unitId: start.unitId, stage: start.stage });
    }
  }, [booting, user]);

  // Online/offline kuzatuv
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const ctx = {
    user, setUser, tab, goTab, overlay, goOverlay, closeOverlay,
    showToast, logout, refreshMe: async () => {
      const r = await api('/api/auth/me');
      setUser(r.user);
    },
  };

  if (booting) {
    return (
      <div className="app no-nav">
        <div className="spinner" />
        <div className="center-msg" style={{ paddingTop: 0 }}>Yuklanmoqda...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <AppCtx.Provider value={ctx}>
        <div className="app no-nav">
          <Register onSuccess={(u) => setUser(u)} />
        </div>
      </AppCtx.Provider>
    );
  }

  const showNav = !overlay || ['about', 'appeal'].includes(overlay.page);
  let content;
  if (overlay?.page === 'unit') {
    content = <UnitPage unitId={overlay.unitId} />;
  } else if (overlay?.page === 'player') {
    content = (
      <TestPlayer
        key={`${overlay.unitId}-${overlay.stage}`}
        unitId={overlay.unitId}
        stage={overlay.stage}
      />
    );
  } else if (overlay?.page === 'about') {
    content = <About />;
  } else if (overlay?.page === 'appeal') {
    content = <Appeal />;
  } else if (tab === 'profile') {
    content = <Profile />;
  } else if (tab === 'scores') {
    content = <Scores />;
  } else {
    content = <TestHome />;
  }

  const overlayHasBack = Boolean(overlay);

  return (
    <AppCtx.Provider value={ctx}>
      <div className={`app ${showNav ? '' : 'no-nav'}`}>
        <Header
          overlay={overlay}
          onBack={overlayHasBack ? closeOverlay : null}
          title={
            overlay?.page === 'unit' ? 'Test bloki'
            : overlay?.page === 'player' ? 'Test ishlash'
            : overlay?.page === 'about' ? 'Loyiha haqida'
            : overlay?.page === 'appeal' ? 'Murojaat'
            : tab === 'profile' ? 'Profilim'
            : tab === 'scores' ? 'Mening ballarim'
            : 'Test ishlash'
          }
        />
        {!online && <div className="offline-banner">⚡ Internet aloqasi yo'q — javoblar saqlanmoqda</div>}
        {content}
        {showNav && (
          <nav className="bottom-nav">
            <button className={tab === 'test' && !overlay ? 'active' : ''} onClick={() => goTab('test')}>
              <span className="ico">📝</span>Test ishlash
            </button>
            <button className={tab === 'profile' && !overlay ? 'active' : ''} onClick={() => goTab('profile')}>
              <span className="ico">👤</span>Profilim
            </button>
            <button className={tab === 'scores' && !overlay ? 'active' : ''} onClick={() => goTab('scores')}>
              <span className="ico">⭐</span>Mening ballarim
            </button>
          </nav>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    </AppCtx.Provider>
  );
}

function Header({ title, onBack }) {
  return (
    <header className="header">
      {onBack ? (
        <button className="back-btn" onClick={onBack} aria-label="Orqaga">←</button>
      ) : (
        <div className="logo">🎓</div>
      )}
      <div>
        <div className="title">{title}</div>
        <div className="subtitle">BILIMDON — bilimingizni sinang</div>
      </div>
    </header>
  );
}

export { getInitData };
