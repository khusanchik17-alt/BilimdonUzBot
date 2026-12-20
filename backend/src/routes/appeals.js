import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const limiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Juda ko'p murojaat yubordingiz. Keyinroq urinib ko'ring." },
});

/**
 * POST /api/appeals — Mini App orqali administratorga murojaat
 */
router.post('/', requireAuth, limiter, async (req, res) => {
  const { message, contact } = req.body || {};
  const text = String(message || '').trim();
  if (text.length < 5) return res.status(400).json({ error: "Murojaat juda qisqa (kamida 5 ta belgi)" });
  if (text.length > 2000) return res.status(400).json({ error: 'Murojaat juda uzun (2000 belgidan oshmasin)' });

  const appeal = await prisma.appeal.create({
    data: {
      userId: req.user.id,
      name: `${req.user.firstName} ${req.user.lastName}`.trim(),
      contact: String(contact || req.user.phone || ''),
      message: text,
      source: 'app',
    },
  });
  res.json({ ok: true, id: appeal.id, message: "Murojaatingiz administratorga yuborildi. Ertaroq javob beramiz!" });
});

/** GET /api/appeals — o'z murojaatlarim */
router.get('/', requireAuth, async (req, res) => {
  const appeals = await prisma.appeal.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json({
    appeals: appeals.map((a) => ({
      id: a.id,
      message: a.message,
      status: a.status,
      reply: a.reply,
      createdAt: a.createdAt.toISOString(),
    })),
  });
});

export default router;
