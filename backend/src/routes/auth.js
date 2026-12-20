import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db.js';
import { config } from '../config.js';
import { signToken, requireAuth } from '../middleware/auth.js';
import { validateInitData } from '../services/initData.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

function publicUser(u) {
  return {
    id: u.id,
    telegramId: u.telegramId,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    schoolNo: u.schoolNo,
    grade: u.grade,
    username: u.username,
    photoUrl: u.photoUrl,
    registered: u.registered,
    createdAt: u.createdAt.toISOString(),
  };
}

/**
 * POST /api/auth/telegram
 * initData tekshiradi — ro'yxatdan o'tgan bo'lsa token qaytaradi.
 */
router.post('/telegram', authLimiter, async (req, res) => {
  try {
    const { initData } = req.body || {};
    if (!config.botToken) {
      return res.status(500).json({ error: 'TELEGRAM_BOT_TOKEN sozlanmagan' });
    }
    const v = validateInitData(initData, config.botToken);
    if (!v.ok) return res.status(401).json({ error: v.error });
    if (!v.user || !v.user.id) return res.status(400).json({ error: "initData'da foydalanuvchi yo'q" });

    const tgId = String(v.user.id);
    let user = await prisma.user.findUnique({ where: { telegramId: tgId } });

    if (user && user.isBlocked) return res.status(403).json({ error: 'Siz bloklangansiz' });

    if (user) {
      // Profil maydonlarini yangilash (ism o'zgargan bo'lsa)
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          firstName: v.user.first_name || user.firstName,
          lastName: v.user.last_name || user.lastName,
          username: v.user.username || user.username,
          photoUrl: v.user.photo_url || user.photoUrl,
        },
      });
      const token = signToken({ sub: user.id, role: 'user' });
      return res.json({ registered: user.registered, token, user: publicUser(user) });
    }

    // Yangi foydalanuvchi — hali ro'yxatdan o'tmagan
    user = await prisma.user.create({
      data: {
        telegramId: tgId,
        firstName: v.user.first_name || 'Foydalanuvchi',
        lastName: v.user.last_name || '',
        username: v.user.username || null,
        photoUrl: v.user.photo_url || null,
        registered: false,
      },
    });
    return res.json({ registered: false, token: null, user: publicUser(user), pendingInitData: initData });
  } catch (err) {
    console.error('[auth/telegram]', err);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

/**
 * POST /api/auth/register — birinchi kirishda ro'yxatdan o'tish.
 */
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { initData, firstName, lastName, phone, schoolNo, grade } = req.body || {};
    if (!config.botToken) return res.status(500).json({ error: 'TELEGRAM_BOT_TOKEN sozlanmagan' });
    const v = validateInitData(initData, config.botToken);
    if (!v.ok) return res.status(401).json({ error: v.error });
    if (!v.user?.id) return res.status(400).json({ error: "initData'da foydalanuvchi yo'q" });

    const tgId = String(v.user.id);
    const g = parseInt(grade, 10);
    const sNo = parseInt(schoolNo, 10);
    if (!firstName || !lastName) return res.status(400).json({ error: 'Ism va familiya talab qilinadi' });
    if (!phone || String(phone).replace(/\D/g, '').length < 7) {
      return res.status(400).json({ error: "Telefon raqami noto'g'ri" });
    }
    if (!Number.isInteger(sNo) || sNo < 1) return res.status(400).json({ error: "Maktab raqami noto'g'ri" });
    if (!Number.isInteger(g) || g < 5 || g > 11) {
      return res.status(400).json({ error: 'Sinf 5 dan 11 gacha bo\'lishi kerak' });
    }

    const existing = await prisma.user.findUnique({ where: { telegramId: tgId } });
    let user;
    if (existing) {
      if (existing.isBlocked) return res.status(403).json({ error: 'Siz bloklangansiz' });
      user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          firstName,
          lastName,
          phone: String(phone),
          schoolNo: sNo,
          grade: g,
          registered: true,
          username: v.user.username || existing.username,
          photoUrl: v.user.photo_url || existing.photoUrl,
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          telegramId: tgId,
          firstName,
          lastName,
          phone: String(phone),
          schoolNo: sNo,
          grade: g,
          registered: true,
          username: v.user.username || null,
          photoUrl: v.user.photo_url || null,
        },
      });
    }
    const token = signToken({ sub: user.id, role: 'user' });
    return res.json({ registered: true, token, user: publicUser(user) });
  } catch (err) {
    console.error('[auth/register]', err);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

/**
 * POST /api/auth/demo — Telegram'siz kirish (faqat ALLOW_DEMO_LOGIN=true).
 */
router.post('/demo', authLimiter, async (req, res) => {
  if (!config.allowDemoLogin) return res.status(403).json({ error: 'Demo rejim o\'chirilgan' });
  try {
    const { firstName, lastName, phone, schoolNo, grade } = req.body || {};
    const g = parseInt(grade, 10);
    const sNo = parseInt(schoolNo, 10);
    const name = String(firstName || 'Demo').slice(0, 50);
    const fam = String(lastName || 'O\'quvchi').slice(0, 50);
    if (!Number.isInteger(g) || g < 5 || g > 11) {
      return res.status(400).json({ error: 'Sinf 5 dan 11 gacha bo\'lishi kerak' });
    }
    const user = await prisma.user.upsert({
      where: { telegramId: `demo-${name.toLowerCase()}-${g}` },
      update: {},
      create: {
        telegramId: `demo-${name.toLowerCase()}-${g}`,
        firstName: name,
        lastName: fam,
        phone: String(phone || '+998900000000'),
        schoolNo: Number.isInteger(sNo) && sNo > 0 ? sNo : 1,
        grade: g,
        registered: true,
      },
    });
    const token = signToken({ sub: user.id, role: 'user' });
    return res.json({ registered: true, token, user: publicUser(user), demo: true });
  } catch (err) {
    console.error('[auth/demo]', err);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

/** GET /api/auth/me */
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user), admin: Boolean(req.admin) });
});

export { publicUser };
export default router;
