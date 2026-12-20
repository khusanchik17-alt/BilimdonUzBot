# 🔌 BILIMDON — REST API hujjatlari

Baza manzili: `/api` · Javoblar JSON · Autentifikatsiya: `Authorization: Bearer <JWT>`

## Autentifikatsiya

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST | `/api/auth/telegram` | `{initData}` → Telegram WebApp imzosini tekshiradi; `{registered, token?, user}` |
| POST | `/api/auth/register` | `{initData, firstName, lastName, phone, schoolNo, grade}` → ro'yxatdan o'tish + token |
| POST | `/api/auth/demo` | Demo kirish (faqat `ALLOW_DEMO_LOGIN=true`) |
| GET | `/api/auth/me` | Joriy foydalanuvchi |

## Foydalanuvchi

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/api/me` | Profil + statistika (ishlangan/tugatilgan testlar, ball, aniqlik, vaqt) |
| PUT | `/api/me` | Profilni tahrirlash |
| GET | `/api/me/scores` | Mening ballarim: jami, fan/asar bo'yicha, reyting o'rni, oxirgi testlar |
| GET | `/api/me/attempts` | Test tarixi |

## Katalog

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/api/catalog` | Sinflar, fanlar (sinf bilan), asarlar va test bloklari |
| GET | `/api/catalog/unit/:id` | Blok meta ma'lumotlari |

## Test ishlash

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/api/test/unit/:id` | 10 bosqich holati (ochiq/yopiq, eng yuqori ball, faol attempt) |
| POST | `/api/test/unit/:id/start` | `{stage}` → attempt + 25 savol (**to'g'ri javobsiz**) + qolgan vaqt |
| GET | `/api/test/active` | Faol attemptlar ro'yxati (offline tiklash) |
| GET | `/api/test/attempts/:id` | Attemptni to'liq tiklash (savollar + javoblar) |
| POST | `/api/test/attempts/:id/answers` | `{answers:[{questionId,choice}]}` — avtomatik saqlash |
| POST | `/api/test/attempts/:id/finish` | Natija: correct/wrong/skipped/score/accuracy/time + keyingi bosqich |

Qoidalar:
- 1-bosqich doim ochiq; N-bosqich **N−1 tugagach** ochiladi
- Vaqt (25 daqiqa) tugasa server avtomatik yakunlaydi (`status: EXPIRED`)
- Savollar variantlari **to'g'ri javob bilan yuborilmaydi**

## Reyting

```
GET /api/rankings?type=student|school|class&limit=50&offset=0
```

Javob: `{rows:[{rank,name,score,...}], total, myRank}`

## Murojaat

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST | `/api/appeals` | `{message, contact?}` — adminga murojaat (rate-limit: 10/soat) |
| GET | `/api/appeals` | O'z murojaatlarim |

## Admin (`role: admin` JWT)

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST | `/api/admin/login` | `{password}` → admin token |
| GET | `/api/admin/stats` | Umumiy statistika + 7 kunlik faollik |
| GET/PUT/DELETE | `/api/admin/users[/:id]` | Ro'yxat, qidiruv, tahrir, o'chirish |
| POST | `/api/admin/users/:id/block` `/unblock` | Bloklash |
| GET | `/api/admin/attempts` | Filtrlangan natijalar |
| GET | `/api/admin/results/by-school` | Maktab/sinf statistikasi |
| GET/POST | `/api/admin/subjects` `/works` `/units` | Kontent boshqaruvi |
| GET | `/api/admin/units/:id/questions?stage=` | Savollar ro'yxati |
| POST | `/api/admin/units/:id/questions` | Savol qo'shish |
| PUT/DELETE | `/api/admin/questions/:id` | Tahrirlash / o'chirish |
| POST | `/api/admin/units/:id/import` | **Excel/CSV** import (`multipart/form-data`, ustunlar: `Savol,A,B,C,D,Javob,Izoh`) |
| GET | `/api/admin/units/:id/export.csv` | CSV eksport |
| GET | `/api/admin/import-template.csv` | Namuna fayl |
| POST | `/api/admin/units/:id/regenerate-stages` | 25 tadan 10 bosqichga ajratish |
| GET/POST | `/api/admin/appeals` + `/:id/reply` | Murojaatlar va javob (Telegramga yuboriladi) |
| GET/POST | `/api/admin/announcements` + `/:id/send` | E'lonlar (hozir yoki rejada) |
| GET/PUT | `/api/admin/settings` | Sozlamalar (test boshlanish/tugash vaqti) |

## Ichki (bot uchun, `x-service-key` bilan)

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST | `/internal/sync-user` | Bot foydalanuvchisini sinxronlash |
| POST | `/internal/appeals` | Bot orqali murojaat |
| GET | `/internal/user-by-telegram/:id` | Telegram ID bo'yicha foydalanuvchi |

## Xatolar

```json
{ "error": "Xabar" }
```

Status kodlar: `400` validatsiya · `401` token · `403` huquq/blok · `404` topilmadi · `410` test yakunlangan · `429` limit
