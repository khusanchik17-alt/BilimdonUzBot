import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config();

export const config = {
  botToken: process.env.BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN || '',
  apiBaseUrl: (process.env.API_BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  serviceApiKey: process.env.SERVICE_API_KEY || 'change-me-service-key',
  webAppUrl: (process.env.WEB_APP_URL || 'http://localhost:3000').replace(/\/$/, ''),
  adminChatId: process.env.ADMIN_CHAT_ID || '',
};

/** Telegram web_app tugmalari faqat https manzilda ishlaydi */
export const webAppEnabled = config.webAppUrl.startsWith('https://');

export default config;
