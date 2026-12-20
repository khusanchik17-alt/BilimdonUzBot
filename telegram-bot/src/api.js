import { config } from './config.js';

/** Backend bilan xizmatli API orqali muloqot */
async function call(pathname, body) {
  const res = await fetch(`${config.apiBaseUrl}${pathname}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-service-key': config.serviceApiKey,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Backend ${res.status}: ${text.slice(0, 200)}`);
  }
  return res.json();
}

export function syncUser({ telegramId, firstName, lastName, username, photoUrl }) {
  return call('/internal/sync-user', { telegramId, firstName, lastName, username, photoUrl });
}

export function sendAppeal({ telegramId, message, name }) {
  return call('/internal/appeals', { telegramId, message, name });
}

export async function health() {
  try {
    const res = await fetch(`${config.apiBaseUrl}/api/health`);
    return res.ok;
  } catch {
    return false;
  }
}
