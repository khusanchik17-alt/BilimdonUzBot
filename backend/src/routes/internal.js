import { Router } from 'express';
import { prisma } from '../db.js';
import { requireServiceKey } from '../middleware/auth.js';

const router = Router();
router.use(requireServiceKey);

/**
 * POST /internal/sync-user — bot orqali foydalanuvchini tanish/saqlash
 * (bot /start bosganida chaqiriladi; ro'yxatdan o'tish Mini App'da bo'ladi)
 */
router.post('/sync-user', async (req, res) => {
  const { telegramId, firstName, lastName, username, photoUrl } = req.body || {};
  if (!telegramId) return res.status(400).json({ error: 'telegramId talab qilinadi' });
  const tgId = String(telegramId);
  try {
    const user = await prisma.user.upsert({
      where: { telegramId: tgId },
      update: {
        firstName: firstName || undefined,
        lastName: lastName || undefined,
        username: username || undefined,
        photoUrl: photoUrl || undefined,
      },
      create: {
        telegramId: tgId,
        firstName: firstName || 'Foydalanuvchi',
        lastName: lastName || '',
        username: username || null,
        photoUrl: photoUrl || null,
        registered: false,
      },
    });
    res.json({ ok: true, registered: user.registered, id: user.id });
  } catch (err) {
    console.error('[internal/sync-user]', err);
    res.status(500).json({ error: 'Server xatosi' });
  }
});

/**
 * POST /internal/appeals — bot orqali "✍️ Murojaat"
 */
router.post('/appeals', async (req, res) => {
  const { telegramId, message, name } = req.body || {};
  const text = String(message || '').trim();
  if (text.length < 2) return res.status(400).json({ error: 'Murojaat juda qisqa' });
  let userId = null;
  let userName = String(name || '').trim();
  if (telegramId) {
    const user = await prisma.user.findUnique({ where: { telegramId: String(telegramId) } });
    if (user) {
      userId = user.id;
      if (!userName) userName = `${user.firstName} ${user.lastName}`.trim();
    }
  }
  const appeal = await prisma.appeal.create({
    data: { userId, name: userName, message: text, source: 'bot', contact: userName },
  });
  res.json({ ok: true, id: appeal.id });
});

/**
 * GET /internal/user-by-telegram/:id — bot uchun foydalanuvchi ma'lumoti
 */
router.get('/user-by-telegram/:id', async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { telegramId: String(req.params.id) },
    select: { id: true, registered: true, firstName: true, lastName: true, isBlocked: true },
  });
  res.json({ user: user || null });
});

export default router;
