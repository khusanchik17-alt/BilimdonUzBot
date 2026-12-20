#!/usr/bin/env node
/**
 * BILIMDON — savollar seed generatori.
 *
 * Nima qiladi:
 *   1. Fanlar (5–11 sinflar) va asarlarni yaratadi
 *   2. Har bir sinf-fan va har bir asar uchun test bloklarini yaratadi
 *   3. Har bir blokka 250 ta savol generatsiya qiladi (25 tadan 10 bosqich)
 *
 * Ishlatish:
 *   node database/seeds/generate.mjs            # faqat bo'sh bloklarni to'ldiradi
 *   REGENERATE=1 node database/seeds/generate.mjs  # mavjud savollarni o'chirib qayta yaratadi
 *
 * Eslatma: savollar boshlang'ich seed ma'lumotidir. Sifatni oshirish uchun
 * admin panel orqali tahrirlang yoki Excel/CSV import qiling.
 */
import { prisma, disconnectDb } from '../../backend/src/db.js';
import { generateFromPool, assignStages, mulberry32, hashStr } from './lib/forms.mjs';
import { generateMath, generateInfoNumeric } from './lib/numeric.mjs';
import { ONA_TILI, ADABIYOT, INGIZ_TILI } from './content/subjects-a.mjs';
import { TARIX, GEOGRAFIYA, BIOLOGIYA, FIZIKA } from './content/subjects-b.mjs';
import { KIMYO, INFORMATIKA_POOL, HUQUQ, EKOLOGIYA } from './content/subjects-c.mjs';
import { MEHROBDAN_CHAYON, OQ_KEMA, ALPOMISH, DUNYONING_ISHLARI } from './content/works.mjs';

const QUESTIONS_PER_UNIT = 250;
const REGENERATE = process.env.REGENERATE === '1';

const SUBJECTS = [
  { name: 'Matematika', grades: [5, 6, 7, 8, 9, 10, 11], pool: null, gen: 'math' },
  { name: 'Ona tili', grades: [5, 6, 7, 8, 9, 10, 11], pool: ONA_TILI },
  { name: 'Adabiyot', grades: [5, 6, 7, 8, 9, 10, 11], pool: ADABIYOT },
  { name: 'Ingliz tili', grades: [5, 6, 7, 8, 9, 10, 11], pool: INGIZ_TILI },
  { name: 'Tarix', grades: [5, 6, 7, 8, 9, 10, 11], pool: TARIX },
  { name: 'Geografiya', grades: [5, 6, 7, 8, 9, 10, 11], pool: GEOGRAFIYA },
  { name: 'Biologiya', grades: [6, 7, 8, 9, 10, 11], pool: BIOLOGIYA },
  { name: 'Fizika', grades: [7, 8, 9, 10, 11], pool: FIZIKA },
  { name: 'Kimyo', grades: [7, 8, 9, 10, 11], pool: KIMYO },
  { name: 'Informatika', grades: [5, 6, 7, 8, 9, 10, 11], pool: INFORMATIKA_POOL, gen: 'info' },
  { name: 'Huquq', grades: [9, 10, 11], pool: HUQUQ },
  { name: 'Ekologiya', grades: [6, 7, 8, 9, 10, 11], pool: EKOLOGIYA },
];

const WORKS = [
  { title: 'Mehrobdan chayon', author: 'Abdulla Qodiriy', description: 'O\'zbek xalqining sevimli romani', pool: MEHROBDAN_CHAYON },
  { title: 'Oq kema', author: 'Abdulhamid Cho\'lpon', description: 'Cho\'lponning mashhur asari', pool: OQ_KEMA },
  { title: 'Alpomish', author: 'Xalq ijodi', description: 'O\'zbek xalq dostoni', pool: ALPOMISH },
  { title: 'Dunyoning ishlari', author: 'Abdulla Qodiriy', description: 'Inqilob davri haqida roman', pool: DUNYONING_ISHLARI },
];

function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[''`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Dublikatlarni olib tashlash va minimal hajmni tekshirish */
function preparePool(pool, label) {
  const seen = new Set();
  const out = [];
  for (const p of pool) {
    const t = String(p.t).trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push({ t, d: String(p.d).trim() });
  }
  if (out.length < 50) {
    throw new Error(`[${label}] pool juda kichik: ${out.length} ta unikal juftlik (kamida 50 kerak)`);
  }
  return out;
}

function buildQuestions(unitKey, spec, grade) {
  const rng = mulberry32(hashStr(unitKey));
  let questions;
  if (spec.gen === 'math') {
    questions = generateMath(grade, QUESTIONS_PER_UNIT, hashStr(unitKey + 'math'));
  } else if (spec.gen === 'info') {
    const numeric = generateInfoNumeric(125, hashStr(unitKey + 'num'));
    const poolQ = generateFromPool(preparePool(spec.pool, spec.name), 125, rng);
    questions = [...numeric, ...poolQ];
  } else {
    questions = generateFromPool(preparePool(spec.pool, spec.name), QUESTIONS_PER_UNIT, rng);
  }
  return assignStages(questions, rng);
}

async function insertQuestions(unitId, questions) {
  const rows = questions.map((q) => ({
    unitId,
    stage: q.stage,
    position: q.position,
    text: q.text,
    optA: q.optA,
    optB: q.optB,
    optC: q.optC,
    optD: q.optD,
    correct: q.correct,
    explanation: q.explanation || '',
  }));
  for (let i = 0; i < rows.length; i += 500) {
    await prisma.question.createMany({ data: rows.slice(i, i + 500) });
  }
}

async function main() {
  const t0 = Date.now();
  console.log('🌱 BILIMDON seed boshlandi...');

  // ---------- 1. Fanlar ----------
  const subjectIdMap = {};
  for (const s of SUBJECTS) {
    const slug = slugify(s.name);
    const existing = await prisma.subject.findUnique({ where: { slug } });
    const subject = existing
      ? await prisma.subject.update({ where: { slug }, data: { grades: s.grades } })
      : await prisma.subject.create({ data: { name: s.name, slug, grades: s.grades } });
    subjectIdMap[s.name] = subject.id;
  }
  console.log(`📚 ${SUBJECTS.length} ta fan ro'yxatga olindi`);

  // ---------- 2. Asarlar ----------
  const workIdMap = {};
  for (const w of WORKS) {
    const slug = slugify(w.title);
    let work = await prisma.work.findUnique({ where: { slug } });
    if (!work) {
      work = await prisma.work.create({
        data: { title: w.title, slug, author: w.author, description: w.description },
      });
      await prisma.testUnit.create({
        data: { kind: 'WORK', workId: work.id, title: w.title },
      });
    }
    workIdMap[w.title] = work.id;
  }
  console.log(`📖 ${WORKS.length} ta asar ro'yxatga olindi`);

  // ---------- 3. Test bloklari (fan × sinf) ----------
  let unitCount = 0;
  for (const s of SUBJECTS) {
    for (const g of s.grades) {
      const existing = await prisma.testUnit.findFirst({
        where: { subjectId: subjectIdMap[s.name], grade: g },
      });
      if (!existing) {
        await prisma.testUnit.create({
          data: {
            kind: 'SUBJECT',
            subjectId: subjectIdMap[s.name],
            grade: g,
            title: `${s.name} · ${g}-sinfdan`,
          },
        });
        unitCount += 1;
      }
    }
  }
  console.log(`🗂  ${unitCount} ta yangi test bloki yaratildi`);

  // ---------- 4. Savollar ----------
  const units = await prisma.testUnit.findMany({
    include: { subject: true, work: true, _count: { select: { questions: true } } },
    orderBy: { id: 'asc' },
  });

  let created = 0;
  let skipped = 0;
  for (const unit of units) {
    if (unit._count.questions >= QUESTIONS_PER_UNIT && !REGENERATE) {
      skipped += 1;
      continue;
    }
    if (REGENERATE && unit._count.questions > 0) {
      await prisma.question.deleteMany({ where: { unitId: unit.id } });
    }

    let spec;
    let grade = unit.grade;
    if (unit.kind === 'WORK') {
      const w = WORKS.find((x) => x.title === unit.work.title);
      if (!w) throw new Error(`Asar topilmadi: ${unit.work.title}`);
      spec = { name: w.title, pool: w.pool };
      grade = 0;
    } else {
      spec = SUBJECTS.find((x) => x.name === unit.subject.name);
      if (!spec) throw new Error(`Fan topilmadi: ${unit.subject.name}`);
    }

    const key = `unit-${unit.id}-${unit.title}`;
    const questions = buildQuestions(key, spec, grade);
    await insertQuestions(unit.id, questions);
    created += 1;
    process.stdout.write(`\r  ✅ ${created}/${units.length - skipped} blok: ${unit.title}      `);
  }
  console.log('');

  const total = await prisma.question.count();
  const totalUnits = await prisma.testUnit.count();
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('🎉 Seed yakunlandi!');
  console.log(`   Bloklar: ${totalUnits} (yangi to'ldirilgan: ${created}, o'tkazib yuborilgan: ${skipped})`);
  console.log(`   Jami savollar: ${total}`);
  console.log(`   Vaqt: ${elapsed}s`);
}

main()
  .catch((err) => {
    console.error('\n❌ Seed xatosi:', err.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDb());
