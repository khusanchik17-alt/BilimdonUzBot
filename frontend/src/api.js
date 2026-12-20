/** BILIMDON API bilan ishlash */
const TOKEN_KEY = 'bilimdon_token';
const INITDATA_KEY = 'bilimdon_initdata';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}
export function setToken(t) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}
export function getInitData() {
  return localStorage.getItem(INITDATA_KEY) || '';
}
export function setInitData(v) {
  if (v) localStorage.setItem(INITDATA_KEY, v);
  else localStorage.removeItem(INITDATA_KEY);
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const h = { ...headers };
  const token = getToken();
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(path, {
      method,
      headers: h,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Internet aloqasi yo\'q', 0);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new ApiError(data?.error || `Xatolik (${res.status})`, res.status);
  }
  return data;
}

/** Telegram WebApp obyekti (brauzerda bo'lmasa null) */
export function tg() {
  return window.Telegram?.WebApp || null;
}

export function tgInitData() {
  const t = tg();
  return t?.initData || '';
}

/** Server vaqti bilan sinxronlashgan qolgan soniya */
export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function fmtDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} soat ${m} daq`;
  if (m > 0) return `${m} daq ${s % 60} son`;
  return `${s} son`;
}

export function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('uz-UZ', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  } catch {
    return '—';
  }
}
