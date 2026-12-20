import { Router } from 'express';
import crypto from 'node:crypto';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  STAGE_SIZE, STAGE_COUNT, STAGE_MINUTES,
  getStageStates, expireIfNeeded, finalizeAttempt, computeResult,
} from '../services/scoring.js';
import { notifyUserResult } from '../services/telegram.js';

const router = Router();
router.use(requireAuth);

const MAX_ANSWER_BATCH = 50;

function questionPublic(q) {
  return {
    id: q.id,
    stage: q.stage,
    position: q.position,
    text: q.text,
    optA: q.optA,
    optB: q.optB,
    optC: q.optC,
    optD: q.optD,
    // to'g'ri javob yuborilmaydi — faqat yakunlaganda server hisoblaydi
  };
}

/** Avtomatik vaqt tugashlarini tekshirib, ACTIVE attemptlarni yangilaydi */
async function refreshActiveAttempts(userId) {
  const actives = await prisma.attempt.findMany({ where: { userId, status: 'ACTIVE' } });
  for (const a of actives) await expireIfNeeded(a);
}

/**
 * GET /api/test/unit/:unitId — bosqichlar holati (ochiq/yopiq, natijalar)
 */
router.get('/unit/:unitId', async (req, res) => {
  const unitId = parseInt(req.params.unitId, 10);
  const unit = await prisma.testUnit.findUnique({
    where: { id: unitId },
    include: {
      subject: { select: { name: true } },
      work: { select: { title: true, author: true } },
      _count: { select: { questions: true } },
    },
  });
  if (!unit) return res.status(404).json({ error: 'Test topilmadi' });

  await refreshActiveAttempts(req.user.id);
  const stageStates = await getStageStates(req.user.id, unitId);

  res.json({
    unit: {
      id: unit.id,
      kind: unit.kind,
      grade: unit.grade,
      title: unit.title,
      subjectName: unit.subject?.name || null,
      workTitle: unit.work?.title || null,
      author: unit.work?.author || null,
      questionCount: unit._count.questions,
    },
    stageMinutes: STAGE_MINUTES,
    stageSize: STAGE_SIZE,
    ...stageStates,
  });
});

/**
 * POST /api/test/unit/:unitId/start { stage }
 * Bosqichni boshlaydi (yoki ACTIVE attemptni qayta ochadi — davom ettirish).
 */
router.post('/unit/:unitId/start', async (req, res) => {
  const unitId = parseInt(req.params.unitId, 10);
  const stage = parseInt(req.body?.stage, 10);
  if (!Number.isInteger(stage) || stage < 1 || stage > STAGE_COUNT) {
    return res.status(400).json({ error: "Bosqich noto'g'ri" });
  }

  const unit = await prisma.testUnit.findUnique({ where: { id: unitId } });
  if (!unit) return res.status(404).json({ error: 'Test topilmadi' });

  await refreshActiveAttempts(req.user.id);
  const { stages, maxFinishedStage } = await getStageStates(req.user.id, unitId);
  const st = stages.find((s) => s.stage === stage);
  if (!st || !st.unlocked) {
    return res.status(403).json({ error: 'Bu bosqich hali ochilmagan. Avval oldingi bosqichni tugating.' });
  }

  const questionCount = await prisma.question.count({ where: { unitId, stage } });
  if (questionCount === 0) return res.status(404).json({ error: "Bu bosqichda savollar yo'q" });

  // ACTIVE attempt bor va vaqt hali to'ymagan bo'lsa — davom ettirish
  let attempt = st.activeAttempt
    ? await prisma.attempt.findUnique({ where: { id: st.activeAttempt.id } })
    : null;
  if (attempt) attempt = await expireIfNeeded(attempt);
  if (attempt && attempt.status !== 'ACTIVE') attempt = null;

  if (!attempt) {
    const now = new Date();
    attempt = await prisma.attempt.create({
      data: {
        id: crypto.randomUUID(),
        userId: req.user.id,
        unitId,
        stage,
        startedAt: now,
        expiresAt: new Date(now.getTime() + STAGE_MINUTES * 60 * 1000),
      },
    });
  }

  const questions = await prisma.question.findMany({
    where: { unitId, stage },
    orderBy: { position: 'asc' },
  });
  const answers = await prisma.attemptAnswer.findMany({ where: { attemptId: attempt.id } });

  res.json({
    attempt: {
      id: attempt.id,
      stage: attempt.stage,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      remainingSec: Math.max(0, Math.round((attempt.expiresAt.getTime() - Date.now()) / 1000)),
      status: attempt.status,
    },
    unit: { id: unit.id, title: unit.title, kind: unit.kind },
    questions: questions.map(questionPublic),
    answers: answers.map((a) => ({ questionId: a.questionId, choice: a.choice })),
    maxFinishedStage,
  });
});

/**
 * GET /api/test/active — barcha ACTIVE attemptlar (offline tiklash uchun)
 */
router.get('/active', async (req, res) => {
  await refreshActiveAttempts(req.user.id);
  const actives = await prisma.attempt.findMany({
    where: { userId: req.user.id, status: 'ACTIVE' },
    include: { unit: { select: { id: true, title: true } } },
  });
  res.json({
    attempts: actives.map((a) => ({
      id: a.id,
      unitId: a.unitId,
      unitTitle: a.unit.title,
      stage: a.stage,
      expiresAt: a.expiresAt.toISOString(),
      remainingSec: Math.max(0, Math.round((a.expiresAt.getTime() - Date.now()) / 1000)),
    })),
  });
});

/**
 * GET /api/test/attempts/:id — attemptni to'liq tiklash (savollar + javoblar)
 */
router.get('/attempts/:id', async (req, res) => {
  let attempt = await prisma.attempt.findUnique({
    where: { id: req.params.id },
    include: { unit: { select: { id: true, title: true } } },
  });
  if (!attempt || attempt.userId !== req.user.id) {
    return res.status(404).json({ error: 'Test topilmadi' });
  }
  attempt = await expireIfNeeded(attempt);

  const questions = await prisma.question.findMany({
    where: { unitId: attempt.unitId, stage: attempt.stage },
    orderBy: { position: 'asc' },
  });
  const answers = await prisma.attemptAnswer.findMany({ where: { attemptId: attempt.id } });

  res.json({
    attempt: {
      id: attempt.id,
      stage: attempt.stage,
      status: attempt.status,
      timeUp: attempt.timeUp,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      remainingSec: Math.max(0, Math.round((attempt.expiresAt.getTime() - Date.now()) / 1000)),
      score: attempt.score,
      correct: attempt.correct,
      wrong: attempt.wrong,
      skipped: attempt.skipped,
      finishedAt: attempt.finishedAt?.toISOString(),
    },
    unit: attempt.unit,
    questions: questions.map(questionPublic),
    answers: answers.map((a) => ({ questionId: a.questionId, choice: a.choice })),
  });
});

/**
 * POST /api/test/attempts/:id/answers { answers: [{questionId, choice}] }
 * Javoblarni avtomatik saqlash (debounced batch).
 */
router.post('/attempts/:id/answers', async (req, res) => {
  const attempt = await prisma.attempt.findUnique({ where: { id: req.params.id } });
  if (!attempt || attempt.userId !== req.user.id) {
    return res.status(404).json({ error: 'Test topilmadi' });
  }
  if (attempt.status !== 'ACTIVE') return res.status(410).json({ error: 'Test allaqachon yakunlangan' });
  if (new Date() > attempt.expiresAt) {
    await expireIfNeeded(attempt);
    return res.status(410).json({ error: 'Vaqt tugadi', expired: true });
  }

  const list = Array.isArray(req.body?.answers) ? req.body.answers.slice(0, MAX_ANSWER_BATCH) : [];
  const stageQuestions = await prisma.question.findMany({
    where: { unitId: attempt.unitId, stage: attempt.stage },
    select: { id: true },
  });
  const validIds = new Set(stageQuestions.map((q) => q.id));

  let saved = 0;
  for (const a of list) {
    const qid = parseInt(a?.questionId, 10);
    const choice = String(a?.choice || '').toUpperCase();
    if (!validIds.has(qid) || !['A', 'B', 'C', 'D'].includes(choice)) continue;
    await prisma.attemptAnswer.upsert({
      where: { attemptId_questionId: { attemptId: attempt.id, questionId: qid } },
      update: { choice },
      create: { attemptId: attempt.id, questionId: qid, choice },
    });
    saved += 1;
  }
  res.json({ saved, remainingSec: Math.max(0, Math.round((attempt.expiresAt.getTime() - Date.now()) / 1000)) });
});

/**
 * POST /api/test/attempts/:id/finish — testni yakunlash
 */
router.post('/attempts/:id/finish', async (req, res) => {
  let attempt = await prisma.attempt.findUnique({ where: { id: req.params.id } });
  if (!attempt || attempt.userId !== req.user.id) {
    return res.status(404).json({ error: 'Test topilmadi' });
  }
  if (attempt.status !== 'ACTIVE') {
    // Ikki marta yakunlangan bo'lsa — mavjud natijani qaytarish
    const questions = await prisma.question.count({ where: { unitId: attempt.unitId, stage: attempt.stage } });
    const accuracy = questions ? Math.round((attempt.correct / questions) * 100) : 0;
    return res.json({
      alreadyFinished: true,
      result: {
        correct: attempt.correct, wrong: attempt.wrong, skipped: attempt.skipped,
        total: questions, score: attempt.score, accuracy,
        timeSpentSec: attempt.timeSpentSec, timeUp: attempt.timeUp,
        status: attempt.status,
      },
      attemptId: attempt.id,
    });
  }

  const timeUp = new Date() > attempt.expiresAt;
  const { result } = await finalizeAttempt(attempt, { timeUp });

  // Keyingi bosqich ochildimi?
  const { stages, maxFinishedStage } = await getStageStates(req.user.id, attempt.unitId);
  const nextStage = attempt.stage < STAGE_COUNT ? attempt.stage + 1 : null;
  const nextUnlocked = nextStage ? maxFinishedStage >= nextStage - 1 : false;

  // Telegram orqali natija xabari (ixtiyoriy, xato bloklamasin)
  const unit = await prisma.testUnit.findUnique({ where: { id: attempt.unitId } });
  notifyUserResult(req.user, unit?.title || 'Test', attempt.stage, result.score, result.accuracy).catch(() => {});

  res.json({
    result,
    attemptId: attempt.id,
    stage: attempt.stage,
    nextStage: nextUnlocked ? nextStage : null,
    stages: stages.map((s) => ({ stage: s.stage, unlocked: s.unlocked, finished: s.finished, bestScore: s.bestScore })),
  });
});

export default router;
