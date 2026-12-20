import { prisma } from '../db.js';

export const STAGE_SIZE = 25;
export const STAGE_COUNT = 10;
export const STAGE_MINUTES = 25;
export const SCORE_PER_CORRECT = 4; // har to'g'ri javob = 4 ball (25 savol → 100 ball)

/**
 * Natijani hisoblaydi: to'g'ri / noto'g'ri / javobsiz + ball + aniqlik.
 */
export function computeResult(questions, answersMap) {
  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  for (const q of questions) {
    const choice = answersMap[q.id];
    if (!choice) skipped += 1;
    else if (choice === q.correct) correct += 1;
    else wrong += 1;
  }
  const total = questions.length;
  const score = correct * SCORE_PER_CORRECT;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  return { correct, wrong, skipped, total, score, accuracy };
}

/** Bosqich ochiqmi? 1-bosqich doim ochiq; keyingisi — oldingisi tugatilganda. */
export function isStageUnlocked(maxFinishedStage, stage) {
  if (stage <= 1) return true;
  return maxFinishedStage >= stage - 1;
}

/**
 * Unit bo'yicha foydalanuvchining bosqich holatini qaytaradi.
 */
export async function getStageStates(userId, unitId) {
  const attempts = await prisma.attempt.findMany({
    where: { userId, unitId, status: { in: ['FINISHED', 'EXPIRED'] } },
    select: { stage: true, score: true, status: true, timeSpentSec: true, finishedAt: true, id: true },
    orderBy: { finishedAt: 'desc' },
  });
  const actives = await prisma.attempt.findMany({
    where: { userId, unitId, status: 'ACTIVE' },
    select: { id: true, stage: true, expiresAt: true, startedAt: true },
  });

  let maxFinished = 0;
  const best = {};
  const last = {};
  for (const a of attempts) {
    if (a.stage > maxFinished) maxFinished = a.stage;
    if (!best[a.stage] || a.score > best[a.stage].score) best[a.stage] = a;
    if (!last[a.stage]) last[a.stage] = a;
  }

  const stages = [];
  for (let s = 1; s <= STAGE_COUNT; s += 1) {
    const active = actives.find((a) => a.stage === s) || null;
    stages.push({
      stage: s,
      from: (s - 1) * STAGE_SIZE + 1,
      to: s * STAGE_SIZE,
      unlocked: isStageUnlocked(maxFinished, s),
      finished: Boolean(best[s]),
      bestScore: best[s]?.score ?? null,
      lastScore: last[s]?.score ?? null,
      attemptsCount: attempts.filter((a) => a.stage === s).length,
      activeAttempt: active
        ? { id: active.id, expiresAt: active.expiresAt.toISOString(), startedAt: active.startedAt.toISOString() }
        : null,
    });
  }
  return { stages, maxFinishedStage: maxFinished, activeAttempts: actives };
}

/**
 * Vaqt tugagan ACTIVE attemptni avtomatik yakunlaydi (server tomonida).
 */
export async function expireIfNeeded(attempt) {
  if (attempt.status !== 'ACTIVE') return attempt;
  if (new Date() <= attempt.expiresAt) return attempt;
  return finalizeAttempt(attempt, { timeUp: true });
}

/**
 * Attemptni yakunlaydi (vaqt tugagan yoki foydalanuvchi tugatdi).
 */
export async function finalizeAttempt(attempt, { timeUp = false } = {}) {
  const questions = await prisma.question.findMany({
    where: { unitId: attempt.unitId, stage: attempt.stage },
    orderBy: { position: 'asc' },
  });
  const answerRows = await prisma.attemptAnswer.findMany({
    where: { attemptId: attempt.id },
  });
  const answersMap = {};
  for (const a of answerRows) answersMap[a.questionId] = a.choice;

  const r = computeResult(questions, answersMap);
  const now = new Date();
  const timeSpentSec = Math.min(
    Math.max(0, Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000)),
    STAGE_MINUTES * 60,
  );

  const updated = await prisma.attempt.update({
    where: { id: attempt.id },
    data: {
      status: timeUp ? 'EXPIRED' : 'FINISHED',
      timeUp,
      finishedAt: now,
      correct: r.correct,
      wrong: r.wrong,
      skipped: r.skipped,
      score: r.score,
      timeSpentSec,
    },
  });
  return { attempt: updated, result: { ...r, accuracy: r.accuracy, timeSpentSec, timeUp } };
}
