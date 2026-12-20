import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

/**
 * GET /api/rankings?type=student|school|class&limit=50&offset=0
 * Uch xil reyting: o'quvchilar, maktablar, sinflar.
 */
router.get('/', requireAuth, async (req, res) => {
  const type = req.query.type || 'student';
  const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

  const attempts = await prisma.attempt.findMany({
    where: { status: { in: ['FINISHED', 'EXPIRED'] } },
    select: {
      score: true, correct: true, unitId: true,
      user: { select: { id: true, firstName: true, lastName: true, schoolNo: true, grade: true, isBlocked: true } },
    },
  });

  // O'quvchilar bo'yicha
  const byUser = new Map();
  for (const a of attempts) {
    const u = a.user;
    if (!u || u.isBlocked) continue;
    let row = byUser.get(u.id);
    if (!row) {
      row = { key: u.id, userId: u.id, name: `${u.firstName} ${u.lastName}`.trim(), schoolNo: u.schoolNo, grade: u.grade, score: 0, correct: 0, tests: 0 };
      byUser.set(u.id, row);
    }
    row.score += a.score;
    row.correct += a.correct;
    row.tests += 1;
  }

  let rows;
  let myRank = null;
  let total = 0;

  if (type === 'school') {
    const map = new Map();
    for (const r of byUser.values()) {
      const key = r.schoolNo || 0;
      let row = map.get(key);
      if (!row) {
        row = { key, schoolNo: key, name: `${key}-maktab`, score: 0, students: 0, tests: 0 };
        map.set(key, row);
      }
      row.score += r.score;
      row.students += 1;
      row.tests += r.tests;
    }
    rows = [...map.values()].sort((a, b) => b.score - a.score);
    total = rows.length;
    const idx = rows.findIndex((r) => r.schoolNo === req.user.schoolNo);
    myRank = idx >= 0 ? idx + 1 : null;
    rows = rows.slice(offset, offset + limit).map((r, i) => ({ ...r, rank: offset + i + 1 }));
  } else if (type === 'class') {
    const map = new Map();
    for (const r of byUser.values()) {
      const key = `${r.schoolNo || 0}-${r.grade || 0}`;
      let row = map.get(key);
      if (!row) {
        row = { key, schoolNo: r.schoolNo, grade: r.grade, name: `${r.schoolNo}-maktab · ${r.grade}-sinf`, score: 0, students: 0, tests: 0 };
        map.set(key, row);
      }
      row.score += r.score;
      row.students += 1;
      row.tests += r.tests;
    }
    rows = [...map.values()].sort((a, b) => b.score - a.score);
    total = rows.length;
    const idx = rows.findIndex(
      (r) => r.schoolNo === req.user.schoolNo && r.grade === req.user.grade,
    );
    myRank = idx >= 0 ? idx + 1 : null;
    rows = rows.slice(offset, offset + limit).map((r, i) => ({ ...r, rank: offset + i + 1 }));
  } else {
    rows = [...byUser.values()].sort((a, b) => b.score - a.score || b.correct - a.correct);
    total = rows.length;
    const idx = rows.findIndex((r) => r.userId === req.user.id);
    myRank = idx >= 0 ? idx + 1 : null;
    rows = rows.slice(offset, offset + limit).map((r, i) => ({ ...r, rank: offset + i + 1 }));
  }

  res.json({ type, rows, total, myRank, mySchool: req.user.schoolNo, myGrade: req.user.grade });
});

export default router;
