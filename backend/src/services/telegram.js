import { config } from '../config.js';

const API = 'https://api.telegram.org';

export function hasBot() {
  return Boolean(config.botToken);
}

/**
 * Telegram Bot API'ga xabar yuborish.
 * @returns {Promise<object>} Telegram javobi
 */
export async function sendMessage(chatId, text, extra = {}) {
  if (!hasBot()) {
    console.warn('[telegram] BOT_TOKEN yo\'q — xabar yuborilmadi');
    return { ok: false, description: 'no bot token' };
  }
  try {
    const res = await fetch(`${API}/bot${config.botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', ...extra }),
    });
    return await res.json();
  } catch (err) {
    console.error('[telegram] sendMessage xatosi:', err.message);
    return { ok: false, description: err.message };
  }
}

/** Foydalanuvchiga natija haqida xabar yuborish (ixtiyoriy) */
export async function notifyUserResult(user, unitTitle, stage, score, accuracy) {
  if (!user.telegramId) return null;
  const text =
    `✅ <b>Test yakunlandi!</b>\n\n` +
    `📚 ${unitTitle}\n` +
    `🏁 ${stage}-bosqich\n` +
    `🏆 Ball: <b>${score}</b>\n` +
    `🎯 Aniqlik: <b>${accuracy}%</b>\n\n` +
    `Natijalaringiz bilan tanishing: /start → 👤 Profilim`;
  return sendMessage(user.telegramId, text);
}

/** Barcha ro'yxatdan o'tgan foydalanuvchilarga xabar yuborish */
export async function broadcast(users, text, extra = {}) {
  let delivered = 0;
  let failed = 0;
  for (const u of users) {
    if (!u.telegramId || u.isBlocked) continue;
    const r = await sendMessage(u.telegramId, text, extra);
    if (r.ok) delivered += 1;
    else failed += 1;
    // Telegram cheklovlariga moslash (≈30 msg/sec)
    await new Promise((r2) => setTimeout(r2, 40));
  }
  return { delivered, failed };
}
