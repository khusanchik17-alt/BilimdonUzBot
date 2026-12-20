import { Router } from 'express';
import { prisma } from '../db.js';

const router = Router();

/** GET /api/catalog — sinflar, fanlar, asarlar va ularning test bloklari */
router.get('/', async (req, res) => {
  const [subjects, works, units] = await Promise.all([
    prisma.subject.findMany({ orderBy: { id: 'asc' } }),
    prisma.work.findMany({ orderBy: { id: 'asc' } }),
    prisma.testUnit.findMany({
      select: { id: true, kind: true, subjectId: true, grade: true, workId: true, title: true },
      orderBy: { id: 'asc' },
    }),
  ]);

  const grades = [...new Set(subjects.flatMap((s) => s.grades))].sort((a, b) => a - b);

  const subjectRows = subjects.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    grades: s.grades,
    units: units
      .filter((u) => u.kind === 'SUBJECT' && u.subjectId === s.id)
      .map((u) => ({ id: u.id, grade: u.grade, title: u.title })),
  }));

  const workRows = works.map((w) => {
    const unit = units.find((u) => u.kind === 'WORK' && u.workId === w.id);
    return {
      id: w.id,
      title: w.title,
      slug: w.slug,
      author: w.author,
      description: w.description,
      unitId: unit?.id ?? null,
    };
  });

  res.json({ grades, subjects: subjectRows, works: workRows });
});

/** GET /api/catalog/unit/:id — unit meta + savollar soni */
router.get('/unit/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const unit = await prisma.testUnit.findUnique({
    where: { id },
    include: {
      subject: { select: { name: true } },
      work: { select: { title: true, author: true } },
      _count: { select: { questions: true } },
    },
  });
  if (!unit) return res.status(404).json({ error: 'Test topilmadi' });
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
  });
});

export default router;
