import { config, webAppEnabled } from './config.js';

export const WELCOME_TEXT =
  'Assalomu alaykum! 👋\n\n' +
  "Bilimdon ta'lim platformasiga xush kelibsiz!\n\n" +
  'Bu yerda maktab fanlari va badiiy asarlar bo\u2019yicha test ishlab, ' +
  'bilimlaringizni sinab ko\u2019rishingiz, ball to\u2019plashingiz va ' +
  'reytingda o\u2019z o\u2019rningizni ko\u2019rishingiz mumkin.\n\n' +
  'Quyidagi tugmalardan foydalaning:';

export const ABOUT_TEXT =
  '📖 *BILIMDON — haqida*\n\n' +
  "Bilimdon — maktab fanlari va badiiy asarlar bo'yicha test platformasi.\n\n" +
  '📚 12 ta fan (5–11 sinflar)\n' +
  '📕 4 ta badiiy asar\n' +
  '📝 Har blokda 250 savol · 10 bosqich\n' +
  '⏱ Har bosqichda 25 daqiqa\n' +
  '🏆 Maktab, sinf va o\u2019quvchilar reytingi\n' +
  '⭐ Har to\u2019g\u2019ri javob = 4 ball\n\n' +
  'Test ishlash uchun: 📝 Test ishlash tugmasini bosing.';

export const APPEAL_PROMPT =
  '✍️ *Murojaat*\n\n' +
  'Savol, taklif yoki muammoingizni yozing. ' +
  'Administrator tez orada javob beradi.\n\n' +
  'Bekor qilish uchun /start bosing.';

export const APPEAL_OK = '✅ Murojaatingiz administratorga yuborildi. Ertaroq javob beramiz!';

/** Asosiy reply keyboard */
export function mainKeyboard() {
  const rows = [
    [{ text: '📖 Loyiha haqida' }, { text: '🌐 Saytda ishlash' }],
    [{ text: '📝 Test ishlash' }, { text: '🏆 Reyting' }],
    [{ text: '👤 Profilim' }, { text: '✍️ Murojaat' }],
  ];
  return {
    resize_keyboard: true,
    one_time_keyboard: false,
    keyboard: rows.map((row) =>
      row.map((btn) => {
        // Mini App tugmalari faqat https da ochiladi
        if (!webAppEnabled) return btn;
        if (btn.text === '🌐 Saytda ishlash') {
          return { text: btn.text, web_app: { url: config.webAppUrl } };
        }
        // Asosiy tugma: 📝 Test ishlash — Mini App'ni to'g'ridan-to'g'ri Test bo'limida ochadi
        if (btn.text === '📝 Test ishlash') {
          return { text: btn.text, web_app: { url: `${config.webAppUrl}?s=test` } };
        }
        return btn;
      }),
    ),
  };
}

/** Mini App'ga chuqur havolali inline tugma */
export function webAppInlineButton(label, startParam) {
  const url = startParam
    ? `${config.webAppUrl}?s=${encodeURIComponent(startParam)}`
    : config.webAppUrl;
  if (webAppEnabled) {
    return { text: label, web_app: { url } };
  }
  return { text: label, url };
}

export function deepLinkMarkup(startParam, label = '🌐 Ochish') {
  return { inline_keyboard: [[webAppInlineButton(label, startParam)]] };
}
