# 🔑 Environment variables (.env)

`.env.example` nusxasini oling: `cp .env.example .env`

## Backend

| O'zgaruvchi | Majburiy | Default | Tavsif |
|---|---|---|---|
| `DATABASE_URL` | ✅ | — | `postgresql://user:pass@host:5432/dbname` |
| `PORT` | ❌ | `3000` | HTTP port |
| `NODE_ENV` | ❌ | `development` | `production` — statik kesh, demo o'chirish tavsiya |
| `JWT_SECRET` | ✅ | dev | Foydalanuvchi tokenlari imzo kaliti. **Kamida 32 belgi!** |
| `ADMIN_PASSWORD` | ✅ | — | Admin panel paroli |
| `TELEGRAM_BOT_TOKEN` | ✅* | — | BotFather tokeni (*initData tekshiruvi uchun kerak) |
| `SERVICE_API_KEY` | ❌ | — | Bot ↔ backend kaliti (`x-service-key`) |
| `WEB_APP_URL` | ✅* | — | Mini App manzili. **https://** — Telegram talabi |
| `CORS_ORIGIN` | ❌ | `*` | Vergul bilan ro'yxat (masalan `https://a.com,https://b.com`) |
| `ALLOW_DEMO_LOGIN` | ❌ | `true` | Telegram'siz kirish (production'da `false` qiling!) |
| `DB_POOL_MAX` | ❌ | `5` | PostgreSQL connection pool hajmi |

## Bot

| O'zgaruvchi | Tavsif |
|---|---|
| `BOT_TOKEN` | `TELEGRAM_BOT_TOKEN` bilan bir xil (bot alohida o'qiydi) |
| `API_BASE_URL` | Backend manzili (default `http://localhost:3000`) |
| `SERVICE_API_KEY` | Backend `SERVICE_API_KEY` bilan mos bo'lishi shart |
| `WEB_APP_URL` | Tugmalardagi Mini App havolasi |
| `ADMIN_CHAT_ID` | Murojaat kelganda admin chatga nusxa (ixtiyoriy) |

## Xavfsizlik qoidalari

1. `.env` **hech qachon** commit qilinmaydi (`.gitignore` da).
2. GitHub'ga faqat `.env.example` (namuna qiymatlar bilan) yuklanadi.
3. Token va parollarni chatda, kodda yoki README'da yozmang.
4. Production'da har bir kalitni alohida, kuchli qiling.
5. `SERVICE_API_KEY` — bot va backend orasidagi vositachilik kaliti; u ham maxfiy.

## Namunaviy .env

```env
DATABASE_URL=postgresql://bilimdon:bilimdon@localhost:5432/bilimdon
PORT=3000
NODE_ENV=production
JWT_SECRET=3f6c1c2e8a...  # node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
ADMIN_PASSWORD=KuchliParol_2026!
TELEGRAM_BOT_TOKEN=123456789:AA...
SERVICE_API_KEY=9d4f...  # random
WEB_APP_URL=https://bilimdon.example.com
CORS_ORIGIN=https://bilimdon.example.com
ALLOW_DEMO_LOGIN=false
BOT_TOKEN=123456789:AA...
ADMIN_CHAT_ID=123456789
API_BASE_URL=http://backend:3000
```
