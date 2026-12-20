/**
 * Savol generatori yadrosi.
 * Pool juftliklari (t = tushuncha/term, d = izoh/definition) dan
 * 5 xil shaklda savollar yaratadi. Har bir juftlikdan 5 ta savol:
 *   1. izoh → tushuncha (tanlov: tushunchalar)
 *   2. tushuncha → izoh (tanlov: izohlar)
 *   3. "to'g'ri bayonot" (birlashtirilgan juftliklar)
 *   4. "noto'g'ri bayonot" (bitta mos kelmaydi)
 *   5. yashirin harfli tushuncha («Meh____on»)
 */

/** Deterministik tasodifiy generator (mulberry32) */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 4 variantli MCQ yasash: correct qiymat + 3 ta noto'g'ri */
export function makeOptions(rng, correct, poolValues, unique = true) {
  const wrong = [];
  const seen = new Set([String(correct)]);
  const candidates = shuffle(rng, poolValues);
  for (const c of candidates) {
    const s = String(c);
    if (unique && seen.has(s)) continue;
    seen.add(s);
    wrong.push(s);
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) {
    // Zaxira: noto'g'ri qiymatlar yetarli emas
    let i = 1;
    while (wrong.length < 3) {
      const fallback = `${correct} (${i})`;
      if (!seen.has(fallback)) {
        seen.add(fallback);
        wrong.push(fallback);
      }
      i += 1;
    }
  }
  const all = shuffle(rng, [String(correct), ...wrong]);
  const idx = all.indexOf(String(correct));
  const letters = ['A', 'B', 'C', 'D'];
  return {
    optA: all[0],
    optB: all[1],
    optC: all[2],
    optD: all[3],
    correct: letters[idx],
  };
}

function maskTerm(t) {
  const s = String(t);
  if (s.length <= 3) return s[0] + '_'.repeat(Math.max(1, s.length - 1)) + s[s.length - 1];
  const mid = s.length - 2;
  return s[0] + '_'.repeat(mid) + s[s.length - 1];
}

const TRUE_STEMS = [
  "Quyidagilardan qaysi biri to'g'ri?",
  "Qaysi bayonot asosli va to'g'ri?",
  "Quyidagi ma'lumotlardan qaysi biri to'g'ri?",
  "To'g'ri bayonotni tanlang:",
];
const FALSE_STEMS = [
  "Quyidagilardan qaysi biri NOTO'G'RI?",
  "Qaysi bayonot asoslangan holda noto'g'ri?",
  "Noto'g'ri bayonotni tanlang:",
  "Quyidagi ma'lumotlardan qaysi biri noto'g'ri?",
];

/**
 * Bitta juftlikdan savol shaklini yaratadi (formIndex 0..4).
 */
export function buildQuestion(pair, formIndex, pool, rng) {
  const { t, d } = pair;
  const terms = pool.map((p) => p.t);
  const defs = pool.map((p) => p.d);

  switch (formIndex) {
    case 0: {
      const o = makeOptions(rng, t, terms);
      return { text: `${d} — bu nima?`, ...o, explanation: `${t} — ${d}` };
    }
    case 1: {
      const o = makeOptions(rng, d, defs);
      return { text: `«${t}» — bu qaysi tushuncha?`, ...o, explanation: `${t} — ${d}` };
    }
    case 2: {
      // To'g'ri bayonot: 1 mos juftlik + 3 mos kelmaydigan
      const others = shuffle(rng, pool.filter((p) => p.t !== t));
      const distractors = others.slice(0, 3).map((p) => `${t} — ${p.d}`);
      const correctStatement = `${t} — ${d}`;
      const o = makeOptions(rng, correctStatement, [...distractors, correctStatement], false);
      return { text: pick(rng, TRUE_STEMS), ...o, explanation: correctStatement };
    }
    case 3: {
      // Noto'g'ri bayonot: 3 mos juftlik + 1 mos kelmaydigan
      const others = shuffle(rng, pool.filter((p) => p.t !== t));
      const wrongPair = others[0];
      const wrongStatement = `${t} — ${wrongPair.d}`;
      const corrects = others.slice(1, 4).map((p) => `${p.t} — ${p.d}`);
      if (corrects.length < 3) {
        const extra = shuffle(rng, pool.filter((p) => p.t !== t && p.t !== wrongPair.t));
        while (corrects.length < 3 && extra.length) corrects.push(`${extra.pop().t} — ${extra.pop().d}`);
      }
      const o = makeOptions(rng, wrongStatement, [...corrects, wrongStatement], false);
      return { text: pick(rng, FALSE_STEMS), ...o, explanation: `To'g'risi: ${t} — ${d}` };
    }
    case 4: {
      const o = makeOptions(rng, t, terms);
      return { text: `«${maskTerm(t)}» — bu qaysi tushuncha?`, ...o, explanation: `${t} — ${d}` };
    }
    default:
      throw new Error('formIndex 0..4');
  }
}

/**
 * Pool dan `count` ta noyob savol yaratadi.
 * @param {Array<{t:string,d:string}>} pool
 * @param {number} count
 * @param {() => number} rng
 * @returns {Array<{text,optA,optB,optC,optD,correct,explanation}>}
 */
export function generateFromPool(pool, count, rng) {
  const usable = pool.filter((p) => p && p.t && p.d);
  if (usable.length < Math.ceil(count / 5)) {
    throw new Error(
      `Pool juda kichik: ${usable.length} juftlik, kamida ${Math.ceil(count / 5)} ta kerak`,
    );
  }
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < count && guard < count * 10) {
    guard += 1;
    const formIndex = out.length % 5;
    const pairIndex = Math.floor(rng() * usable.length);
    const key = `${formIndex}:${pairIndex}`;
    if (used.has(key)) continue;
    // Barcha juftlik-form kombinatsiyalari tugaganda — takrorlashga ruxsat (tartib xilma-xil)
    if (used.size >= usable.length * 5) used.clear();
    used.add(key);
    try {
      out.push(buildQuestion(usable[pairIndex], formIndex, usable, rng));
    } catch {
      continue;
    }
  }
  if (out.length < count) {
    throw new Error(`Yetarli savol yaratilmadi: ${out.length}/${count}`);
  }
  return out.slice(0, count);
}

/** Savollarni aralashtirib, position va stage (1..10) beradi */
export function assignStages(questions, rng) {
  const shuffled = shuffle(rng, questions);
  return shuffled.map((q, i) => ({
    ...q,
    position: i + 1,
    stage: Math.min(10, Math.floor(i / 25) + 1),
  }));
}
