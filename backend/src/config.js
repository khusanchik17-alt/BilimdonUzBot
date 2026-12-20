import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// .env faylini repo ildizidan yuklash (qaysi papkadan ishga tushirilmasin)
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config();

function required(name, fallback) {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === null || v === '') {
    if (fallback !== undefined) return fallback;
    console.warn(`[config] ${name} .env faylida ko'rsatilmagan. O'rnatilgan qiymat ishlatiladi.`);
    return '';
  }
  return v;
}

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://bilimdon:bilimdon@localhost:5432/bilimdon',
  jwtSecret: required('JWT_SECRET', 'dev-only-secret-change-me-0123456789abcdef'),
  adminPassword: required('ADMIN_PASSWORD', 'ChangeMe_Admin_2026'),
  botToken: process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || '',
  serviceApiKey: required('SERVICE_API_KEY', 'change-me-service-key'),
  webAppUrl: (process.env.WEB_APP_URL || 'http://localhost:3000').replace(/\/$/, ''),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  allowDemoLogin: (process.env.ALLOW_DEMO_LOGIN || 'true') === 'true',
  jwtExpiresIn: '30d',
};

export default config;
