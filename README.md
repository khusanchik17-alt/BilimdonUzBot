# 🎓 BILIMDON — Telegram ta'lim platformasi

**BILIMDON** — maktab fanlari va badiiy asarlar bo'yicha test ishlaydigan, ball to'plab reytingda o'rin oladigan professional ta'lim platformasi.

Tarkibi: **Telegram bot + Telegram Mini App + Backend (REST API) + PostgreSQL + Professional admin panel.**

> Barcha interfeyslar **o'zbek tilida (lotin alifbosida)**.

---

## ✨ Imkoniyatlar

| Bo'lim | Tavsif |
|---|---|
| 📚 Maktab fanlari | 12 ta fan (Matematika, Ona tili, Adabiyot, Ingliz tili, Tarix, Geografiya, Biologiya, Fizika, Kimyo, Informatika, Huquq, Ekologiya) — 5–11 sinflar |
| 📕 Badiiy asarlar | Mehrobdan chayon, Oq kema, Alpomish, Dunyoning ishlari |
| 📝 Test tuzilmasi | Har bir blokda **250 savol → 10 bosqich × 25 savol**, har bosqichda **25 daqiqa** |
| 🧠 Savollar | 4 variantli (A/B/C/D), bosqichma-bosqich ochiladigan tarizda |
| 💾 Offline | Javoblar avtomatik saqlanadi, internet uzilib qayta ulanganda tiklanadi |
| ⭐ Ballar | Har to'g'ri javob = 4 ball; natijalar, aniqlik, sarflangan vaqt |
| 🏆 Reyting | Maktablar, sinflar va o'quvchilar reytingi |
| 👤 Profil | Ro'yxatdan o'tish, tahrirlash, statistika, test tarixi |
| ✉️ Murojaat | Mini App yoki bot orqali adminga murojaat + Telegram javobi |
| 📢 E'lonlar | Admin barcha foydalanuvchilarga Telegram xabar yuboradi |
| 🛡 Xavfsizlik | initData HMAC tekshiruvi, JWT, admin paroli, `.env` — hech qandon token repo'ga kirmaydi |

---

## 🗂 Repository tuzilishi

```
bilimdon-platform/
├── telegram-bot/       # grammY asosidagi bot (komandalar, tugmalar, murojaat)
├── frontend/           # Telegram Mini App (Vite + React)
├── admin-panel/        # Professional admin panel (Vite + React)
├── backend/            # Express + Prisma + REST API
│   ├── prisma/schema.prisma
│   ├── src/routes/     # auth, test, results, admin, internal...
│   └── src/services/   # initData, scoring, telegram
├── database/
│   ├── migrations/     # SQL migratsiyalar (run.mjs bilan qo'llanadi)
│   └── seeds/          # 19 500 ta savol generatori (fanlar + asarlar)
├── deploy/             # Docker fayllar
├── docs/               # Yo'riqnomalar (o'rnatish, API, APK)
├── docker-compose.yml
├── .env.example        # namunaviy sozlamalar
└── package.json        # yagona buyruqlar
```

---

## 🚀 Tez boshlash

### 1-usul — Docker (tavsiya etiladi)

```bash
cp .env.example .env
# .env ichida JWT_SECRET, ADMIN_PASSWORD, TELEGRAM_BOT_TOKEN ni kiriting

docker compose up -d db
npm run install:all
npm run db:generate --prefix backend   # prisma generate
npm run db:migrate
npm run db:seed
npm run build                          # Mini App + Admin build
docker compose up -d backend bot
```

### 2-usul — Docker'siz (lokal)

```bash
cp .env.example .env
npm run install:all

# PostgreSQL yo'q bo'lsa — bir zumda dev baza (PGLite):
npm run dev:db        # alohida terminalda, 5433-port

npm run db:migrate
npm run db:seed       # 19 500 ta savol yaratadi (~5 soniya)
npm run build
npm start             # http://localhost:3000
```

| Xizmat | Manzil |
|---|---|
| 🌐 Mini App | `http://localhost:3000` |
| 🛠 Admin panel | `http://localhost:3000/admin` |
| 🔌 API | `http://localhost:3000/api/health` |

Ishlab chiqish rejimida alohida ham ishlatish mumkin:

```bash
npm run dev:frontend   # Vite dev server (5173) — /api backendga proxylanadi
npm run dev:admin      # Vite dev server (5174)
npm run dev:backend    # backend (--watch)
npm run dev:bot        # Telegram bot
```

---

## 🤖 Telegram botni sozlash

1. [@BotFather](https://t.me/BotFather) → `/newbot` → **token** oling.
2. `.env` faylida:
   ```env
   TELEGRAM_BOT_TOKEN=123456789:AA...
   WEB_APP_URL=https://your-domain.com   # Mini App manzili (https majburiy!)
   ```
3. Botni ishga tushiring: `npm run dev:bot`

**Bot tugmalari (haqiqiy ishlaydi):**

| Tugma | Natija |
|---|---|
| 📖 Loyiha haqida | Platforma tavsifi |
| 🌐 Saytda ishlash | Mini App ochadi |
| 🝠 Test ishlash | Mini App → test bo'limi (`?s=test`) |
| 🏆 Reyting | Mini App → reyting (`?s=rating`) |
| 👤 Profilim | Mini App → profil (`?s=profile`) |
| ✍️ Murojaat | Matn yig'adi → admin panelga tushadi |

Mini App'ni BotFather'ga ro'yxatdan o'tkazish:
`/mybot` → **Bot Settings** → **Menu Button** → yoki **/newapp** orqali `WEB_APP_URL` manzilini ko'rsating.

---

## 🔑 Environment variables (.env)

| O'zgaruvchi | Tavsif |
|---|---|
| `DATABASE_URL` | PostgreSQL manzili |
| `PORT` | Backend porti (default 3000) |
| `JWT_SECRET` | Token imzo kaliti (uzun tasodifiy!) |
| `ADMIN_PASSWORD` | Admin panel paroli |
| `TELEGRAM_BOT_TOKEN` / `BOT_TOKEN` | BotFather tokeni |
| `SERVICE_API_KEY` | Bot ↔ backend xizmatli kaliti |
| `WEB_APP_URL` | Mini App https manzili |
| `CORS_ORIGIN` | Ruxsat etilgan manzillar |
| `ALLOW_DEMO_LOGIN` | Telegram'siz kirish (faqat dev) |
| `ADMIN_CHAT_ID` | Murojaatlar keladigan chat (ixtiyoriy) |
| `API_BASE_URL` | Backend manzili (bot uchun) |

To'liq ro'yxat: [.env.example](.env.example) · [docs/ENV.md](docs/ENV.md)

---

## ✅ Testlar

```bash
npm test              # backend (initData imzo tekshiruvi) + bot testlari
npm run test:e2e      # to'liq API E2E (35 ta tekshiruv — server ishga tushirilgan bo'lishi kerak)
```

E2E qamrovi: auth → katalog → test boshlash → javob saqlash → offline tiklash →
yakunlash → bosqich ochilishi → ballar → reyting → murojaat → admin CRUD →
savol import/export → statik sahifalar → blok/chiqarish.

---

## 📱 Android APK

Mini App'ni APK'ga aylantirish yo'li batafsil: [docs/APK.md](docs/APK.md)
(Capacitor yoki TWA usuli — 2 usul, qadamma-qadam).

---

## 🔒 Xavfsizlik

- Bot tokeni, parollar, kalitlar **faqat `.env`** da — `.gitignore` ichida.
- Telegram `initData` serverda **HMAC-SHA256** bilan tekshiriladi.
- API JWT (30 kun), admin alohida parol bilan kiradi.
- Savollar variantlari test davomida **serverdan to'g'ri javob bilan yuborilmaydi** — hisob yakunda server tomonida.
- Rate-limit (auth, murojaat), helmet, CORS.

---

## 📖 Qo'shimcha hujjatlar

- [docs/INSTALL.md](docs/INSTALL.md) — to'liq o'rnatish va ishga tushirish yo'riqnomasi
- [docs/API.md](docs/API.md) — REST API hujjatlari
- [docs/ENV.md](docs/ENV.md) — environment variables
- [docs/APK.md](docs/APK.md) — Android APK yaratish

---

## 🧩 Texnologiyalar

Telegram Bot API · Telegram Mini Apps SDK · React (Vite) · Node.js · Express ·
PostgreSQL · Prisma ORM · REST API · Responsive CSS · Docker · GitHub
