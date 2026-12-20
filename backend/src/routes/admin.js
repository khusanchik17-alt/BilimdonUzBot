import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAdmin, signToken } from '../middleware/auth.js';
import { config } from '../config.js';
import { broadcast } from '../services/telegram.js';

const router = Router();

/** POST /api/admin/login { password } */
router.post('/login', async (req, res) => {
  const { password } = req.body || {};
  const a = Buffer.from(String(password || ''));
  const b = Buffer.from(config.adminPassword);
  const ok = a.length === b.length && (await import('node:crypto')).timingSafeEqual(a, b);
  if (!ok) return res.status(401).json({ error: "Parol noto'g'ri" });
  const token = signToken({ sub: 0, role: 'admin' });
  res.json({ token, role: 'admin' });
});

router.use(requireAdmin);

/** GET /api/admin/stats — umumiy statistika */
router.get('/stats', async (req, res) => {
  const [users, registered, attempts, finished, questions, units, subjects, works, appeals, newAppeals] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { registered: true } }),
      prisma.attempt.count(),
      prisma.attempt.count({ where: { status: { in: ['FINISHED', 'EXPIRED'] } } }),
      prisma.question.count(),
      prisma.testUnit.count(),
      prisma.subject.count(),
      prisma.work.count(),
      prisma.appeal.count(),
      prisma.appeal.count({ where: { status: 'new' } }),
    ]);

  const scoreAgg = await prisma.attempt.aggregate({
    where: { status: { in: ['FINISHED', 'EXPIRED'] } },
    _sum: { score: true, correct: true, wrong: true, timeSpentSec: true },
  });

  // Oxirgi 7 kun faolligi
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const recentAttempts = await prisma.attempt.findMany({
    where: { startedAt: { gte: since } },
    select: { startedAt: true },
  });
  const days = {};
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 24 * 3600 * 1000);
    days[d.toISOString().slice(0, 10)] = 0;
  }
  for (const a of recentAttempts) {
    const k = a.startedAt.toISOString().slice(0, 10);
    if (days[k] !== undefined) days[k] += 1;
  }

  res.json({
    users, registered, attempts, finished, questions, units, subjects, works, appeals, newAppeals,
    totalScore: scoreAgg._sum.score || 0,
    totalCorrect: scoreAgg._sum.correct || 0,
    totalWrong: scoreAgg._sum.wrong || 0,
    totalTimeSec: scoreAgg._sum.timeSpentSec || 0,
    activity: Object.entries(days).map(([date, count]) => ({ date, count })),
  });
});

/** ================= FOYDALANUVCHILAR ================= */

/** GET /api/admin/users?q=&page=&pageSize= */
router.get('/users', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const pageSize = Math.min(parseInt(req.query.pageSize, 10) || 20, 100);
  const where = q
    ? {
        OR: [
          { firstName: { contains: q, mode: 'insensitive' } },
          { lastName: { contains: q, mode: 'insensitive' } },
          { phone: { contains: q } },
          { telegramId: { contains: q } },
          { username: { contains: q, mode: 'insensitive' } },
        ],
      }
    : {};
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { _count: { select: { attempts: true } } },
    }),
  ]);
  res.json({
    total,
    page,
    pageSize,
    users: users.map((u) => ({
      id: u.id,
      telegramId: u.telegramId,
      firstName: u.firstName,
      lastName: u.lastName,
      phone: u.phone,
      schoolNo: u.schoolNo,
      grade: u.grade,
      username: u.username,
      registered: u.registered,
      isBlocked: u.isBlocked,
      attempts: u._count.attempts,
      createdAt: u.createdAt.toISOString(),
    })),
  });
});

/** GET /api/admin/users/:id — to'liq ma'lumot + natijalar */
router.get('/users/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      attempts: {
        where: { status: { in: ['FINISHED', 'EXPIRED'] } },
        orderBy: { finishedAt: 'desc' },
        take: 50,
        include: { unit: { select: { title: true, kind: true } } },
      },
      appeals: { orderBy: { createdAt: 'desc' }, take: 20 },
    },
  });
  if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
  const attempts = user.attempts;
  res.json({
    user: {
      id: user.id, telegramId: user.telegramId, firstName: user.firstName, lastName: user.lastName,
      phone: user.phone, schoolNo: user.schoolNo, grade: user.grade, username: user.username,
      registered: user.registered, isBlocked: user.isBlocked, createdAt: user.createdAt.toISOString(),
    },
    stats: {
      tests: attempts.length,
      score: attempts.reduce((s, a) => s + a.score, 0),
      correct: attempts.reduce((s, a) => s + a.correct, 0),
      wrong: attempts.reduce((s, a) => s + a.wrong, 0),
      timeSpentSec: attempts.reduce((s, a) => s + a.timeSpentSec, 0),
    },
    attempts: attempts.map((a) => ({
      id: a.id, unitTitle: a.unit.title, stage: a.stage, score: a.score,
      correct: a.correct, wrong: a.wrong, status: a.status,
      finishedAt: a.finishedAt?.toISOString(),
    })),
    appeals: user.appeals.map((a) => ({ id: a.id, message: a.message, status: a.status, createdAt: a.createdAt.toISOString() })),
  });
});

/** PUT /api/admin/users/:id — tahrirlash */
router.put('/users/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { firstName, lastName, phone, schoolNo, grade } = req.body || {};
  const data = {};
  if (firstName !== undefined) data.firstName = String(firstName);
  if (lastName !== undefined) data.lastName = String(lastName);
  if (phone !== undefined) data.phone = String(phone);
  if (schoolNo !== undefined) data.schoolNo = parseInt(schoolNo, 10) || 0;
  if (grade !== undefined) data.grade = parseInt(grade, 10) || 0;
  const user = await prisma.user.update({ where: { id }, data });
  res.json({ ok: true, id: user.id });
});

/** POST /api/admin/users/:id/block | /unblock */
router.post('/users/:id/block', async (req, res) => {
  await prisma.user.update({ where: { id: parseInt(req.params.id, 10) }, data: { isBlocked: true } });
  res.json({ ok: true });
});
router.post('/users/:id/unblock', async (req, res) => {
  await prisma.user.update({ where: { id: parseInt(req.params.id, 10) }, data: { isBlocked: false } });
  res.json({ ok: true });
});

/** DELETE /api/admin/users/:id */
router.delete('/users/:id', async (req, res) => {
  await prisma.user.delete({ where: { id: parseInt(req.params.id, 10) } });
  res.json({ ok: true });
});

/** ================= NATIJALAR ================= */

/** GET /api/admin/attempts?unitId=&schoolNo=&grade=&page= */
router.get('/attempts', async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const pageSize = Math.min(parseInt(req.query.pageSize, 10) || 30, 100);
  const where = { status: { in: ['FINISHED', 'EXPIRED'] } };
  if (req.query.unitId) where.unitId = parseInt(req.query.unitId, 10);
  if (req.query.schoolNo) where.user = { schoolNo: parseInt(req.query.schoolNo, 10) };
  if (req.query.grade) where.user = { ...(where.user || {}), grade: parseInt(req.query.grade, 10) };

  const [total, attempts] = await Promise.all([
    prisma.attempt.count({ where }),
    prisma.attempt.findMany({
      where,
      orderBy: { finishedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { firstName: true, lastName: true, schoolNo: true, grade: true } },
        unit: { select: { title: true, kind: true } },
      },
    }),
  ]);
  res.json({
    total,
    page,
    attempts: attempts.map((a) => ({
      id: a.id,
      user: `${a.user.firstName} ${a.user.lastName}`.trim(),
      schoolNo: a.user.schoolNo,
      grade: a.user.grade,
      unitTitle: a.unit.title,
      stage: a.stage,
      score: a.score,
      correct: a.correct,
      wrong: a.wrong,
      skipped: a.skipped,
      timeSpentSec: a.timeSpentSec,
      status: a.status,
      finishedAt: a.finishedAt?.toISOString(),
    })),
  });
});

/** GET /api/admin/results/by-school — maktab/sinf bo'yicha statistika */
router.get('/results/by-school', async (req, res) => {
  const attempts = await prisma.attempt.findMany({
    where: { status: { in: ['FINISHED', 'EXPIRED'] } },
    select: { score: true, correct: true, user: { select: { schoolNo: true, grade: true } } },
  });
  const schools = new Map();
  const classes = new Map();
  for (const a of attempts) {
    const s = a.user.schoolNo || 0;
    const g = a.user.grade || 0;
    if (!schools.has(s)) schools.set(s, { schoolNo: s, score: 0, tests: 0, students: new Set() });
    const sr = schools.get(s);
    sr.score += a.score; sr.tests += 1;
    const ck = `${s}-${g}`;
    if (!classes.has(ck)) classes.set(ck, { schoolNo: s, grade: g, score: 0, tests: 0, students: new Set() });
    const cr = classes.get(ck);
    cr.score += a.score; cr.tests += 1;
    sr.students.add(a.user.schoolNo + ':' + ck); // faqat son uchun
    cr.students.add(ck);
  }
  res.json({
    schools: [...schools.values()].map((r) => ({ schoolNo: r.schoolNo, score: r.score, tests: r.tests })).sort((a, b) => b.score - a.score),
    classes: [...classes.values()].map((r) => ({ schoolNo: r.schoolNo, grade: r.grade, score: r.score, tests: r.tests })).sort((a, b) => b.score - a.score),
  });
});

/** ================= MUROJAATLAR ================= */

router.get('/appeals', async (req, res) => {
  const appeals = await prisma.appeal.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { user: { select: { firstName: true, lastName: true, phone: true, telegramId: true } } },
  });
  res.json({
    appeals: appeals.map((a) => ({
      id: a.id,
      name: a.name || (a.user ? `${a.user.firstName} ${a.user.lastName}` : ''),
      contact: a.contact || a.user?.phone || '',
      telegramId: a.user?.telegramId || null,
      message: a.message,
      reply: a.reply,
      status: a.status,
      source: a.source,
      createdAt: a.createdAt.toISOString(),
    })),
  });
});

/** POST /api/admin/appeals/:id/reply { reply } — javob yuborish */
router.post('/appeals/:id/reply', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const text = String(req.body?.reply || '').trim();
  if (!text) return res.status(400).json({ error: 'Javob matni bo\'sh' });
  const appeal = await prisma.appeal.update({
    where: { id },
    data: { reply: text, status: 'replied' },
    include: { user: { select: { telegramId: true } } },
  });
  let notified = false;
  if (appeal.user?.telegramId) {
    const { sendMessage } = await import('../services/telegram.js');
    const r = await sendMessage(
      appeal.user.telegramId,
      `✉️ <b>Murojaatingizga javob</b>\n\nSizning murojaatingiz:\n_${appeal.message.slice(0, 300)}_\n\nJavob:\n${text}`,
    );
    notified = Boolean(r.ok);
  }
  res.json({ ok: true, notified });
});

router.post('/appeals/:id/status', async (req, res) => {
  const status = String(req.body?.status || 'read');
  if (!['new', 'read', 'replied'].includes(status)) return res.status(400).json({ error: "Holat noto'g'ri" });
  await prisma.appeal.update({ where: { id: parseInt(req.params.id, 10) }, data: { status } });
  res.json({ ok: true });
});

/** ================= E'LONLAR ================= */

router.get('/announcements', async (req, res) => {
  const rows = await prisma.announcement.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
  res.json({
    announcements: rows.map((a) => ({
      id: a.id, title: a.title, body: a.body, status: a.status,
      scheduledAt: a.scheduledAt?.toISOString() || null,
      sentAt: a.sentAt?.toISOString() || null,
      total: a.total, delivered: a.delivered, createdAt: a.createdAt.toISOString(),
    })),
  });
});

/** POST /api/admin/announcements { title, body, scheduledAt?, sendNow? } */
router.post('/announcements', async (req, res) => {
  const { title, body, scheduledAt, sendNow } = req.body || {};
  if (!title || !body) return res.status(400).json({ error: 'Savol va matn talab qilinadi' });
  const sched = scheduledAt ? new Date(scheduledAt) : null;
  const ann = await prisma.announcement.create({
    data: {
      title: String(title),
      body: String(body),
      scheduledAt: sched,
      status: sched && !sendNow ? 'scheduled' : 'draft',
    },
  });

  if (sendNow) {
    await sendAnnouncement(ann.id);
    const updated = await prisma.announcement.findUnique({ where: { id: ann.id } });
    return res.json({ ok: true, announcement: updated, sent: true });
  }
  res.json({ ok: true, announcement: ann, sent: false });
});

/** POST /api/admin/announcements/:id/send — hozir yuborish */
router.post('/announcements/:id/send', async (req, res) => {
  const result = await sendAnnouncement(parseInt(req.params.id, 10));
  res.json(result);
});

async function sendAnnouncement(id) {
  const ann = await prisma.announcement.findUnique({ where: { id } });
  if (!ann) return { ok: false, error: 'E\'lon topilmadi' };
  await prisma.announcement.update({ where: { id }, data: { status: 'sending' } });
  try {
    const users = await prisma.user.findMany({
      where: { registered: true, isBlocked: false, telegramId: { not: null } },
      select: { telegramId: true, isBlocked: true },
    });
    const text = `📢 <b>${ann.title}</b>\n\n${ann.body}`;
    const { delivered, failed } = await broadcast(users, text);
    const updated = await prisma.announcement.update({
      where: { id },
      data: { status: failed && !delivered ? 'failed' : 'sent', sentAt: new Date(), total: users.length, delivered },
    });
    return { ok: true, delivered, failed, announcement: updated };
  } catch (err) {
    await prisma.announcement.update({ where: { id }, data: { status: 'failed' } });
    return { ok: false, error: err.message };
  }
}

/** ================= SOZLAMALAR ================= */

router.get('/settings', async (req, res) => {
  const rows = await prisma.setting.findMany();
  const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json({ settings });
});

router.put('/settings', async (req, res) => {
  const settings = req.body?.settings || {};
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    });
  }
  res.json({ ok: true });
});

/** Rejalanlashtirilgan e'lonlarni vaqtida yuborish (cron-like, har daqiqada) */
export async function processScheduledAnnouncements() {
  const due = await prisma.announcement.findMany({
    where: { status: 'scheduled', scheduledAt: { lte: new Date() } },
  });
  for (const a of due) {
    await sendAnnouncement(a.id);
  }
}

export default router;
