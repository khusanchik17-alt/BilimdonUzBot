import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { SCORE_PER_CORRECT } from '../services/scoring.js';

const router = Router();
// Eslatma: requireAuth faqat shu marshrutlarga qo'llaniladi
// (app.use('/api', ...) bo'lgani uchun global use barcha /api so'rovlarini bloklab qo'yadi)

async function getStats(userId) {
  const attempts = await prisma.attempt.findMany({
    where: { userId, status: { in: ['FINISHED', 'EXPIRED'] } },
    select: {
      correct: true, wrong: true, skipped: true, score: true,
      timeSpentSec: true, unitId: true, stage: true, finishedAt: true, id: true, status: true,
    },
    orderBy: { finishedAt: 'desc' },
  });
  const started = await prisma.attempt.count({ where: { userId } });
  const stats = {
    startedTests: started,
    finishedTests: attempts.length,
    correct: attempts.reduce((s, a) => s + a.correct, 0),
    wrong: attempts.reduce((s, a) => s + a.wrong, 0),
    skipped: attempts.reduce((s, a) => s + a.skipped, 0),
    totalScore: attempts.reduce((s, a) => s + a.score, 0),
    timeSpentSec: attempts.reduce((s, a) => s + a.timeSpentSec, 0),
    accuracy: 0,
  };
  const answered = stats.correct + stats.wrong;
  stats.accuracy = answered ? Math.round((stats.correct / answered) * 100) : 0;
  return { stats, attempts };
}

/** GET /api/me — profil + statistika */
router.get('/me', requireAuth, async (req, res) => {
  const { stats } = await getStats(req.user.id);
  res.json({
    user: {
      id: req.user.id,
      telegramId: req.user.telegramId,
      firstName: req.user.firstName,
      lastName: req.user.lastName,
      phone: req.user.phone,
      schoolNo: req.user.schoolNo,
      grade: req.user.grade,
      username: req.user.username,
      photoUrl: req.user.photoUrl,
      createdAt: req.user.createdAt.toISOString(),
    },
    stats,
  });
});

/** PUT /api/me — profilni tahrirlash */
router.put('/me', requireAuth, async (req, res) => {
  const { firstName, lastName, phone, schoolNo, grade } = req.body || {};
  const data = {};
  if (firstName) data.firstName = String(firstName).slice(0, 80);
  if (lastName) data.lastName = String(lastName).slice(0, 80);
  if (phone) data.phone = String(phone).slice(0, 30);
  if (schoolNo !== undefined) {
    const sNo = parseInt(schoolNo, 10);
    if (!Number.isInteger(sNo) || sNo < 1) return res.status(400).json({ error: "Maktab raqami noto'g'ri" });
    data.schoolNo = sNo;
  }
  if (grade !== undefined) {
    const g = parseInt(grade, 10);
    if (!Number.isInteger(g) || g < 5 || g > 11) {
      return res.status(400).json({ error: "Sinf 5 dan 11 gacha bo'lishi kerak" });
    }
    data.grade = g;
  }
  const user = await prisma.user.update({ where: { id: req.user.id }, data });
  res.json({ user: { id: user.id, firstName: user.firstName, lastName: user.lastName, phone: user.phone, schoolNo: user.schoolNo, grade: user.grade } });
});

/** GET /api/me/scores — "Mening ballarim" */
router.get('/me/scores', requireAuth, async (req, res) => {
  const userId = req.user.id;
  const { stats, attempts } = await getStats(userId);

  // Fanlar bo'yicha
  const subjectAgg = await prisma.attempt.groupBy({
    by: ['unitId'],
    where: { userId, status: { in: ['FINISHED', 'EXPIRED'] } },
    _sum: { score: true, correct: true },
    _count: true,
  });
  const unitIds = subjectAgg.map((a) => a.unitId);
  const units = await prisma.testUnit.findMany({
    where: { id: { in: unitIds } },
    select: { id: true, kind: true, title: true, grade: true, subject: { select: { name: true } }, work: { select: { title: true } } },
  });
  const unitMap = Object.fromEntries(units.map((u) => [u.id, u]));

  const bySubject = [];
  const byWork = [];
  for (const a of subjectAgg) {
    const u = unitMap[a.unitId];
    if (!u) continue;
    const row = {
      unitId: u.id,
      title: u.title,
      name: u.kind === 'SUBJECT' ? `${u.subject?.name || u.title} (${u.grade}-sinfdan)` : u.work?.title || u.title,
      score: a._sum.score || 0,
      correct: a._sum.correct || 0,
      tests: a._count,
    };
    if (u.kind === 'SUBJECT') bySubject.push(row);
    else byWork.push(row);
  }
  bySubject.sort((a, b) => b.score - a.score);
  byWork.sort((a, b) => b.score - a.score);

  // Reytingdagi o'rni (umumiy ball bo'yicha)
  const all = await prisma.attempt.groupBy({
    by: ['userId'],
    where: { status: { in: ['FINISHED', 'EXPIRED'] } },
    _sum: { score: true },
  });
  const ranked = all
    .map((r) => ({ userId: r.userId, score: r._sum.score || 0 }))
    .sort((a, b) => b.score - a.score);
  const rankIndex = ranked.findIndex((r) => r.userId === userId);

  const best = attempts.length
    ? attempts.reduce((m, a) => (a.score > m.score ? a : m), attempts[0])
    : null;

  res.json({
    totalScore: stats.totalScore,
    stats,
    bySubject,
    byWork,
    rank: rankIndex >= 0 ? rankIndex + 1 : null,
    totalStudents: ranked.length,
    best: best ? { score: best.score, stage: best.stage, unitId: best.unitId, finishedAt: best.finishedAt?.toISOString() } : null,
    recent: attempts.slice(0, 10).map((a) => ({
      id: a.id, unitId: a.unitId, stage: a.stage, score: a.score,
      correct: a.correct, wrong: a.wrong, status: a.status,
      finishedAt: a.finishedAt?.toISOString(),
    })),
  });
});

/** GET /api/me/attempts — to'liq test tarixi */
router.get('/me/attempts', requireAuth, async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
  const attempts = await prisma.attempt.findMany({
    where: { userId: req.user.id, status: { in: ['FINISHED', 'EXPIRED'] } },
    include: { unit: { select: { id: true, title: true, kind: true } } },
    orderBy: { finishedAt: 'desc' },
    take: limit,
  });
  res.json({
    attempts: attempts.map((a) => ({
      id: a.id,
      unitId: a.unitId,
      unitTitle: a.unit.title,
      stage: a.stage,
      score: a.score,
      correct: a.correct,
      wrong: a.wrong,
      skipped: a.skipped,
      timeSpentSec: a.timeSpentSec,
      status: a.status,
      timeUp: a.timeUp,
      finishedAt: a.finishedAt?.toISOString(),
    })),
  });
});

export default router;
