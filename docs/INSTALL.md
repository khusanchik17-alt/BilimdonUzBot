# 🛠 BILIMDON — o'rnatish va ishga tushirish yo'riqnomasi

## Talablar

- **Node.js 20+** (tekshirish: `node -v`)
- **PostgreSQL 14+** (yoki Docker) — Docker bo'lmasa, ichki dev baza (PGLite) ishlatiladi
- Telegram bot tokeni ([@BotFather](https://t.me/BotFather))

---

## 1-qadam. Kodni olish va bog'liqliklarni o'rnatish

```bash
git clone <repository-url> bilimdon-platform
cd bilimdon-platform

npm run install:all
# Teng: backend, frontend, admin-panel, telegram-bot uchun npm install
```

## 2-qadam. .env faylini yaratish

```bash
cp .env.example .env
```

`.env` ni tahrirlang (batafsil [ENV.md](ENV.md)):

```env
DATABASE_URL=postgresql://bilimdon:bilimdon@localhost:5432/bilimdon
JWT_SECRET=<uzun-tasodifiy-satr>
ADMIN_PASSWORD=<parolingiz>
TELEGRAM_BOT_TOKEN=123456789:AA...
WEB_APP_URL=https://your-domain.com
```

JWT generatsiya:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 3-qadam. Ma'lumotlar bazasi

### Variant A — Docker PostgreSQL

```bash
docker compose up -d db
```

### Variant B — Docker'siz (bir zumda dev baza)

```bash
npm run dev:db     # alohida terminalda, 5433-port ochiq qoladi
```

`.env` da:
```env
DATABASE_URL=postgresql://postgres@127.0.0.1:5433/postgres
```

### Migratsiya + seed

```bash
npm run db:migrate    # SQL sxemani qo'llaydi
npm run db:seed       # 12 fan + 4 asar + 78 blok + 19 500 savol (~5 soniya)
```

Seed qayta ishga tushsa — mavjud savollar saqlanadi. To'liq qayta yaratish:

```bash
REGENERATE=1 npm run db:seed
```

## 4-qadam. Frontend va admin build

```bash
npm run build
# frontend/dist va admin-panel/dist yaratiladi —
# backend ularni avtomatik xizmat qiladi (/, /admin)
```

## 5-qadam. Ishga tushirish

```bash
npm start          # backend + Mini App + Admin → http://localhost:3000
npm run dev:bot    # Telegram bot (alohida terminalda)
```

Tekshirish:

```bash
curl http://localhost:3000/api/health
# {"ok":true,"name":"BILIMDON API",...}
```

| Xizmat | Manzil |
|---|---|
| Mini App | http://localhost:3000 |
| Admin panel | http://localhost:3000/admin |
| API | http://localhost:3000/api |

## 6-qadam. Telegram'ni ulash

1. **Mini App manzilini** HTTPS'ga ko'ring (masalan, Cloudflare/nginx orqali) va `.env` da `WEB_APP_URL` ga yozing.
2. BotFather → `/newapp` (yoki Bot Settings → Menu Button) → `WEB_APP_URL` ni kiriting.
3. Bot ishga tushganda komandalar avtomatik ro'yxatdan o'tadi (`/start`, `/help`).
4. Botni sinang: `/start` → 6 ta tugma → "🌐 Saytda ishlash" Mini App'ni ochadi.

## 7-qadam. Testlar

```bash
npm test           # birlik testlari (imzo, keyboard)
npm run test:e2e   # 35 ta API tekshiruvi (server ishgan bo'lishi shart)
```

## 8-qadam. Ishlab chiqish (dev) rejimi

```bash
npm run dev:backend    # --watch
npm run dev:frontend   # http://localhost:5173 (proxy → :3000)
npm run dev:admin      # http://localhost:5174 (proxy → :3000)
npm run dev:bot
```

## Production uchun

```bash
docker compose up -d --build
# db + backend (+statik) + bot — uchta konteyner
```

Production'ga qo'shimcha tavsiyalar:

- `NODE_ENV=production`
- `ALLOW_DEMO_LOGIN=false`
- `JWT_SECRET` va `ADMIN_PASSWORD` kuchli qiling
- HTTPS (Cloudflare / nginx) — Telegram Mini App **faqat HTTPS** qabul qiladi
- PostgreSQL uchun zaxira nusxa (`pg_dump`)
- Log monitoringi (pm2 / docker logs)

## Muammolar

| Muammo | Yechim |
|---|---|
| `prisma generate` tashqi yuklab olishda xato | Internet HTTPS'ga cheklangan muhitda: `PRISMA_SCHEMA_ENGINE_BINARY=/tmp/fake-engine npx prisma generate` — client allaqachon generatsiya qilingan bo'lsa kerak emas |
| Bot: "Forbidden: web_app url is invalid" | `WEB_APP_URL` **https://** bo'lishi kerak |
| Mini App ochilmaydi | `WEB_APP_URL` noto'g'ri yoki domen TLS'siz |
| Port band | `PORT` ni o'zgartiring |
| Seed "pool juda kichik" | `database/seeds/content/` da kamida 50 juftlik borligini tekshiring |
