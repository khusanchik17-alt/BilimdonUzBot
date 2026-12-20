import { Context } from 'grammy';
import {
  WELCOME_TEXT, ABOUT_TEXT, APPEAL_PROMPT, APPEAL_OK,
  mainKeyboard, deepLinkMarkup,
} from './keyboards.js';
import { syncUser, sendAppeal } from './api.js';
import { config, webAppEnabled } from './config.js';

/** Chat holati: murojaat kutishda yoki yo'q */
const appealState = new Map(); // chatId -> boolean

const DEEP_LINKS = {
  test: 'Test ishlash bo\'limi',
  rating: 'Reyting sahifasi',
  profile: 'Profil sahifasi',
  about: 'Loyiha haqida',
};

export function resetAppealState(chatId) {
  appealState.delete(chatId);
}

export function isAwaitingAppeal(chatId) {
  return Boolean(appealState.get(chatId));
}

export function setAppealState(chatId, v) {
  if (v) appealState.set(chatId, true);
  else appealState.delete(chatId);
}

/** /start — xush kelish + ro'yxatdan o'tishni sinxronlash */
export async function handleStart(ctx) {
  const chatId = ctx.chat?.id;
  resetAppealState(chatId);

  const tgUser = ctx.from;
  try {
    await syncUser({
      telegramId: String(tgUser.id),
      firstName: tgUser.first_name || '',
      lastName: tgUser.last_name || '',
      username: tgUser.username || null,
      photoUrl: null,
    });
  } catch (err) {
    console.error('[bot] syncUser:', err.message);
  }

  const param = ctx.match; // /start <param>
  if (param && DEEP_LINKS[param]) {
    await ctx.reply(
      `📚 *${DEEP_LINKS[param]}*\n\nPlatformani ochish uchun quyidagi tugmani bosing:`,
      { parse_mode: 'Markdown', reply_markup: deepLinkMarkup(param, '🌐 Platformani ochish') },
    );
    return;
  }

  await ctx.reply(WELCOME_TEXT, { reply_markup: mainKeyboard() });
}

/** Loyiha haqida */
export async function handleAbout(ctx) {
  await ctx.reply(ABOUT_TEXT, { parse_mode: 'Markdown', reply_markup: mainKeyboard() });
}

/** Murojaat boshlash */
export async function handleAppealStart(ctx) {
  setAppealState(ctx.chat.id, true);
  await ctx.reply(APPEAL_PROMPT, { parse_mode: 'Markdown' });
}

/** Murojaat matnini qabul qilish */
export async function handleAppealMessage(ctx) {
  const text = (ctx.message?.text || '').trim();
  if (text.length < 2) {
    await ctx.reply("Murojaat juda qisqa. Batafsil yozing yoki /start bosing.");
    return;
  }
  try {
    await sendAppeal({
      telegramId: String(ctx.from.id),
      message: text.slice(0, 2000),
      name: `${ctx.from.first_name || ''} ${ctx.from.last_name || ''}`.trim(),
    });
    setAppealState(ctx.chat.id, false);
    await ctx.reply(APPEAL_OK, { reply_markup: mainKeyboard() });

    // Admin chatga ham xabar (ixtiyoriy)
    if (config.adminChatId) {
      await ctx.api.sendMessage(
        config.adminChatId,
        `✉️ Yangi murojaat\nKim: ${ctx.from.first_name} (ID: ${ctx.from.id})\n\n${text.slice(0, 500)}`,
      ).catch(() => {});
    }
  } catch (err) {
    console.error('[bot] appeal:', err.message);
    await ctx.reply("❌ Yuborib bo'lmadi. Keyinroq urinib ko'ring yoki /start bosing.");
  }
}

/** Reply keyboard tugmalari */
export async function handleTextButton(ctx) {
  const text = ctx.message?.text;
  switch (text) {
    case '📖 Loyiha haqida':
      return handleAbout(ctx);
    case '🌐 Saytda ishlash': {
      if (webAppEnabled) {
        // web_app tugmasi avtomatik ochadi — bu holatda havola yuboramiz
        return ctx.reply('🌐 Platformani ochish uchun tugmani bosing:', {
          reply_markup: deepLinkMarkup(null, '🌐 BILIMDON ochish'),
        });
      }
      return ctx.reply(
        `🌐 Mini App manzili:\n${config.webAppUrl}\n\n(Eslatma: WEB_APP_URL https bo'lishi kerak)`,
      );
    }
    case '📝 Test ishlash':
      return ctx.reply('📝 Test bo\'limini ochish uchun tugmani bosing:', {
        reply_markup: deepLinkMarkup('test', '📝 Test ishlash'),
      });
    case '🏆 Reyting':
      return ctx.reply('🏆 Reyting sahifasini ochish uchun:', {
        reply_markup: deepLinkMarkup('rating', '🏆 Reytingni ko\'rish'),
      });
    case '👤 Profilim':
      return ctx.reply('👤 Profilingizni ochish uchun:', {
        reply_markup: deepLinkMarkup('profile', '👤 Profilim'),
      });
    case '✍️ Murojaat':
      return handleAppealStart(ctx);
    default:
      return null;
  }
}

export { Context };
