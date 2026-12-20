import crypto from 'node:crypto';

/**
 * Telegram Mini App initData tekshiruvi (HMAC-SHA256).
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function validateInitData(initData, botToken, maxAgeSec = 86400) {
  if (!initData || typeof initData !== 'string') {
    return { ok: false, error: 'initData topilmadi' };
  }
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return { ok: false, error: "hash parametri yo'q" };

  params.delete('hash');
  params.delete('signature');
  const entries = [...params.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const calculated = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(calculated, 'utf8');
  const b = Buffer.from(hash, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: "initData imosi noto'g'ri" };
  }

  const authDate = parseInt(params.get('auth_date') || '0', 10);
  if (!authDate) return { ok: false, error: 'auth_date yo\'q' };
  const age = Math.floor(Date.now() / 1000) - authDate;
  if (age > maxAgeSec) return { ok: false, error: 'initari eskirgan (kirish muddati tugagan)' };

  const userRaw = params.get('user');
  let user = null;
  if (userRaw) {
    try {
      user = JSON.parse(userRaw);
    } catch {
      user = null;
    }
  }
  return { ok: true, user, authDate, age };
}

/** Testdan o'tish uchun imzo yaratish (yozuvchi testlar uchun) */
export function signInitData(payload, botToken) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(payload)) params.set(k, String(v));
  params.set('auth_date', String(Math.floor(Date.now() / 1000)));
  const entries = [...params.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  params.set('hash', hash);
  return params.toString();
}
