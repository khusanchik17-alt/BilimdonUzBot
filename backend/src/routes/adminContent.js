import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import XLSX from 'xlsx';
import { prisma } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAdmin);

const uploadDir = path.resolve('uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 },
});

const VALID_CORRECT = ['A', 'B', 'C', 'D'];

/** ================= FANLAR ================= */

router.get('/subjects', async (req, res) => {
  const subjects = await prisma.subject.findMany({
    orderBy: { id: 'asc' },
    include: { _count: { select: { units: true } } },
  });
  res.json({
    subjects: subjects.map((s) => ({
      id: s.id, name: s.name, slug: s.slug, grades: s.grades, units: s._count.units,
    })),
  });
});

router.post('/subjects', async (req, res) => {
  const { name, grades } = req.body || {};
  if (!name) return res.status(400).json({ error: "Fan nomi talab qilinadi" });
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  const subject = await prisma.subject.create({
    data: { name: String(name), slug, grades: (grades || []).map((g) => parseInt(g, 10)).filter(Boolean) },
  });
  res.json({ ok: true, subject });
});

router.put('/subjects/:id', async (req, res) => {
  const { name, grades } = req.body || {};
  const data = {};
  if (name) data.name = String(name);
  if (grades) data.grades = grades.map((g) => parseInt(g, 10)).filter(Boolean);
  const subject = await prisma.subject.update({ where: { id: parseInt(req.params.id, 10) }, data });
  res.json({ ok: true, subject });
});

router.delete('/subjects/:id', async (req, res) => {
  await prisma.subject.delete({ where: { id: parseInt(req.params.id, 10) } });
  res.json({ ok: true });
});

/** ================= ASARLAR ================= */

router.get('/works', async (req, res) => {
  const works = await prisma.work.findMany({
    orderBy: { id: 'asc' },
    include: { _count: { select: { units: true } } },
  });
  res.json({
    works: works.map((w) => ({
      id: w.id, title: w.title, slug: w.slug, author: w.author, description: w.description, units: w._count.units,
    })),
  });
});

router.post('/works', async (req, res) => {
  const { title, author, description } = req.body || {};
  if (!title) return res.status(400).json({ error: "Asar nomi talab qilinadi" });
  const slug = String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  const work = await prisma.work.create({
    data: { title: String(title), slug, author: String(author || ''), description: String(description || '') },
  });
  // Avtomatik test bloki yaratish
  const unit = await prisma.testUnit.create({
    data: { kind: 'WORK', workId: work.id, title: work.title },
  });
  res.json({ ok: true, work, unit });
});

router.put('/works/:id', async (req, res) => {
  const { title, author, description } = req.body || {};
  const data = {};
  if (title) data.title = String(title);
  if (author !== undefined) data.author = String(author);
  if (description !== undefined) data.description = String(description);
  const work = await prisma.work.update({ where: { id: parseInt(req.params.id, 10) }, data });
  if (title) {
    await prisma.testUnit.updateMany({ where: { workId: work.id }, data: { title: work.title } });
  }
  res.json({ ok: true, work });
});

router.delete('/works/:id', async (req, res) => {
  await prisma.work.delete({ where: { id: parseInt(req.params.id, 10) } });
  res.json({ ok: true });
});

/** ================= TEST BLOKLARI (UNIT) ================= */

/** GET /api/admin/units — barcha bloklar (savollar soni bilan) */
router.get('/units', async (req, res) => {
  const units = await prisma.testUnit.findMany({
    orderBy: [{ kind: 'asc' }, { grade: 'asc' }, { id: 'asc' }],
    include: {
      subject: { select: { name: true } },
      work: { select: { title: true } },
      _count: { select: { questions: true, attempts: true } },
    },
  });
  res.json({
    units: units.map((u) => ({
      id: u.id, kind: u.kind, grade: u.grade, title: u.title,
      subjectName: u.subject?.name || null, workTitle: u.work?.title || null,
      questions: u._count.questions, attempts: u._count.attempts,
    })),
  });
});

/**
 * POST /api/admin/units — yangi test bloki
 * { kind: 'SUBJECT', subjectId, grade } | { kind: 'WORK', workId }
 */
router.post('/units', async (req, res) => {
  const { kind, subjectId, grade, workId } = req.body || {};
  try {
    if (kind === 'SUBJECT') {
      const subject = await prisma.subject.findUnique({ where: { id: parseInt(subjectId, 10) } });
      if (!subject) return res.status(404).json({ error: 'Fan topilmadi' });
      const g = parseInt(grade, 10);
      const unit = await prisma.testUnit.create({
        data: { kind: 'SUBJECT', subjectId: subject.id, grade: g, title: `${subject.name} · ${g}-sinfdan` },
      });
      // Fan ro'yxatiga sinf qo'shish
      if (!subject.grades.includes(g)) {
        await prisma.subject.update({
          where: { id: subject.id },
          data: { grades: [...subject.grades, g].sort((a, b) => a - b) },
        });
      }
      return res.json({ ok: true, unit });
    }
    if (kind === 'WORK') {
      const work = await prisma.work.findUnique({ where: { id: parseInt(workId, 10) } });
      if (!work) return res.status(404).json({ error: 'Asar topilmadi' });
      const unit = await prisma.testUnit.create({
        data: { kind: 'WORK', workId: work.id, title: work.title },
      });
      return res.json({ ok: true, unit });
    }
    res.status(400).json({ error: "kind noto'g'ri" });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Bunday blok allaqachon mavjud' });
    throw err;
  }
});

router.delete('/units/:id', async (req, res) => {
  await prisma.testUnit.delete({ where: { id: parseInt(req.params.id, 10) } });
  res.json({ ok: true });
});

/** ================= SAVOLLAR ================= */

/** GET /api/admin/units/:id/questions?stage=1 */
router.get('/units/:id/questions', async (req, res) => {
  const unitId = parseInt(req.params.id, 10);
  const where = { unitId };
  if (req.query.stage) where.stage = parseInt(req.query.stage, 10);
  const questions = await prisma.question.findMany({
    where,
    orderBy: { position: 'asc' },
    take: 1000,
  });
  res.json({
    questions: questions.map((q) => ({
      id: q.id, stage: q.stage, position: q.position, text: q.text,
      optA: q.optA, optB: q.optB, optC: q.optC, optD: q.optD,
      correct: q.correct, explanation: q.explanation,
    })),
  });
});

/** POST /api/admin/units/:id/questions — bitta savol qo'shish */
router.post('/units/:id/questions', async (req, res) => {
  const unitId = parseInt(req.params.id, 10);
  const { text, optA, optB, optC, optD, correct, stage, explanation } = req.body || {};
  if (!text || !optA || !optB || !optC || !optD) {
    return res.status(400).json({ error: "Savol va 4 ta variant talab qilinadi" });
  }
  if (!VALID_CORRECT.includes(String(correct).toUpperCase())) {
    return res.status(400).json({ error: "To'g'ri javob A, B, C yoki D bo'lishi kerak" });
  }
  const count = await prisma.question.count({ where: { unitId } });
  const position = count + 1;
  const st = parseInt(stage, 10) || Math.min(10, Math.ceil(position / 25));
  const question = await prisma.question.create({
    data: {
      unitId, stage: st, position,
      text: String(text), optA: String(optA), optB: String(optB), optC: String(optC), optD: String(optD),
      correct: String(correct).toUpperCase(), explanation: String(explanation || ''),
    },
  });
  res.json({ ok: true, question });
});

/** PUT /api/admin/questions/:id — tahrirlash */
router.put('/questions/:id', async (req, res) => {
  const { text, optA, optB, optC, optD, correct, explanation } = req.body || {};
  const data = {};
  if (text !== undefined) data.text = String(text);
  if (optA !== undefined) data.optA = String(optA);
  if (optB !== undefined) data.optB = String(optB);
  if (optC !== undefined) data.optC = String(optC);
  if (optD !== undefined) data.optD = String(optD);
  if (explanation !== undefined) data.explanation = String(explanation);
  if (correct !== undefined) {
    if (!VALID_CORRECT.includes(String(correct).toUpperCase())) {
      return res.status(400).json({ error: "To'g'ri javob A, B, C yoki D bo'lishi kerak" });
    }
    data.correct = String(correct).toUpperCase();
  }
  const question = await prisma.question.update({ where: { id: parseInt(req.params.id, 10) }, data });
  res.json({ ok: true, question });
});

/** DELETE /api/admin/questions/:id */
router.delete('/questions/:id', async (req, res) => {
  await prisma.question.delete({ where: { id: parseInt(req.params.id, 10) } });
  res.json({ ok: true });
});

/**
 * POST /api/admin/units/:id/regenerate-stages
 * Savollarni 25 tadan 10 bosqichga avtomatik ajratish (position bo'yicha).
 */
router.post('/units/:id/regenerate-stages', async (req, res) => {
  const unitId = parseInt(req.params.id, 10);
  const questions = await prisma.question.findMany({ where: { unitId }, orderBy: { position: 'asc' } });
  for (let i = 0; i < questions.length; i += 1) {
    const stage = Math.min(10, Math.floor(i / 25) + 1);
    const position = i + 1;
    if (questions[i].stage !== stage || questions[i].position !== position) {
      await prisma.question.update({
        where: { id: questions[i].id },
        data: { stage, position },
      });
    }
  }
  res.json({ ok: true, count: questions.length, message: `${questions.length} savol 25 tadan bosqichlarga ajratildi` });
});

/**
 * POST /api/admin/units/:id/import — Excel/CSV orqali ommaviy yuklash
 * Ustunlar: Savol | A | B | C | D | Javob (A/B/C/D) | Izoh (ixtiyoriy)
 * Bosqich avtomatik: har 25 savoldan 1 bosqich.
 */
router.post('/units/:id/import', upload.single('file'), async (req, res) => {
  const unitId = parseInt(req.params.id, 10);
  if (!req.file) return res.status(400).json({ error: 'Fayl yuklanmadi' });
  try {
    const wb = XLSX.readFile(req.file.path, { defval: '' });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    const existing = await prisma.question.count({ where: { unitId } });
    let position = existing;
    let imported = 0;
    const errors = [];

    const batch = [];
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const text = String(r['Savol'] ?? r['savol'] ?? r['Question'] ?? r['text'] ?? '').trim();
      const optA = String(r['A'] ?? '').trim();
      const optB = String(r['B'] ?? '').trim();
      const optC = String(r['C'] ?? '').trim();
      const optD = String(r['D'] ?? '').trim();
      const correct = String(r['Javob'] ?? r['correct'] ?? '').trim().toUpperCase();
      const explanation = String(r['Izoh'] ?? r['explanation'] ?? '').trim();
      if (!text || !optA || !optB || !optC || !optD) {
        errors.push(`${i + 2}-qator: to'liq emas`);
        continue;
      }
      if (!VALID_CORRECT.includes(correct)) {
        errors.push(`${i + 2}-qator: Javob A/B/C/D emas`);
        continue;
      }
      position += 1;
      batch.push({
        unitId,
        stage: Math.min(10, Math.floor((position - 1) / 25) + 1),
        position,
        text, optA, optB, optC, optD, correct, explanation,
      });
      imported += 1;
    }
    // 500 tadan partsiyalarda
    for (let i = 0; i < batch.length; i += 500) {
      await prisma.question.createMany({ data: batch.slice(i, i + 500) });
    }
    fs.unlink(req.file.path, () => {});
    res.json({ ok: true, imported, errors: errors.slice(0, 50), totalErrors: errors.length });
  } catch (err) {
    fs.unlink(req.file.path, () => {});
    res.status(400).json({ error: `Faylni o'qib bo'lmadi: ${err.message}` });
  }
});

/** GET /api/admin/units/:id/export.csv — savollarni CSV qilib yuklab olish */
router.get('/units/:id/export.csv', async (req, res) => {
  const unitId = parseInt(req.params.id, 10);
  const questions = await prisma.question.findMany({ where: { unitId }, orderBy: { position: 'asc' } });
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const lines = ['Savol,A,B,C,D,Javob,Izoh,Bosqich'];
  for (const q of questions) {
    lines.push([esc(q.text), esc(q.optA), esc(q.optB), esc(q.optC), esc(q.optD), q.correct, esc(q.explanation), q.stage].join(','));
  }
  const unit = await prisma.testUnit.findUnique({ where: { id: unitId } });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="unit-${unitId}-${(unit?.title || 'questions').replace(/[^\w]+/g, '_')}.csv"`);
  res.send('\uFEFF' + lines.join('\n'));
});

/** GET /api/admin/import-template.csv — namuna fayl */
router.get('/import-template.csv', (req, res) => {
  const esc = (s) => `"${s}"`;
  const sample = [
    'Savol,A,B,C,D,Javob,Izoh',
    [esc('2 + 2 necha?'), esc('3'), esc('4'), esc('5'), esc('6'), 'B', esc('')].join(','),
    [esc('Toshkent qaysi davlat poytaxti?'), esc('O\'zbekiston'), esc('Qozog\'iston'), esc('Tojikiston'), esc('Qirg\'iziston'), 'A', esc('')].join(','),
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="bilimdon-savol-namuna.csv"');
  res.send('\uFEFF' + sample.join('\n'));
});

export default router;
