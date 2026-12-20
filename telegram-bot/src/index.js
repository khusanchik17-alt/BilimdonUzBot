import { Bot } from 'grammy';
import { config } from './config.js';
import {
  handleStart, handleTextButton, handleAppealMessage, isAwaitingAppeal,
} from './handlers.js';

if (!config.botToken) {
  console.error(
    '❌ BOT_TOKEN topilmadi.\n' +
    '   .env faylida TELEGRAM_BOT_TOKEN (yoki BOT_TOKEN) qiymatini kiriting.\n' +
    '   Tokenni @BotFather dan olish mumkin.',
  );
  process.exit(1);
}

const bot = new Bot(config.botToken);

bot.command('start', handleStart);
bot.command('help', (ctx) =>
  ctx.reply(
    'BILIMDON bot — komandalar:\n' +
    '/start — bosh menyu\n' +
    'Tugmalar orqali: Loyiha haqida, Saytda ishlash, Test ishlash, Reyting, Profilim, Murojaat',
  ),
);

// Avval matn tugmalari va murojaat oqimini tekshiramiz
bot.on('message:text', async (ctx) => {
  if (isAwaitingAppeal(ctx.chat.id)) {
    await handleAppealMessage(ctx);
    return;
  }
  const handled = await handleTextButton(ctx);
  if (!handled) {
    await ctx.reply('Marhamat, quyidagi tugmalardan foydalaning:', {
      reply_markup: (await import('./keyboards.js')).mainKeyboard(),
    });
  }
});

bot.catch((err) => {
  console.error('[bot] Xato:', err.error?.description || err.message);
});

async function main() {
  // Bot ishga tushganda komandalarni ro'yxatdan o'tkazish
  await bot.api.setMyCommands([
    { command: 'start', description: 'Bosh menyu / platformani ochish' },
    { command: 'help', description: 'Yordam' },
  ]);

  console.log('🤖 BILIMDON bot ishga tushdi (long polling)...');
  console.log(`   Mini App: ${config.webAppUrl}`);
  console.log(`   Backend:  ${config.apiBaseUrl}`);

  // Webhook'siz — polling rejimi
  bot.start({
    onStart: (info) => console.log(`   Bot: @${info.username}`),
    dropPendingUpdates: true,
  });
}

main().catch((err) => {
  console.error('❌ Botni ishga tushirib bo\'lmadi:', err.message);
  process.exit(1);
});
