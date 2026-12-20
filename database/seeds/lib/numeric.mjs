/**
 * Matematika va Informatika uchun raqamli savol generatorlari.
 * Har bir savol noyob (Set orqali nazorat qilinadi).
 */
import { makeOptions, mulberry32 } from './forms.mjs';

const R = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

function fmt(x) {
  if (Number.isInteger(x)) return String(x);
  return String(Math.round(x * 100) / 100);
}

/** ±4 ta yaqin noto'g'ri javob */
function numOptions(rng, answer) {
  const wrong = new Set();
  const isInt = Number.isInteger(answer);
  let guard = 0;
  while (wrong.size < 3 && guard < 50) {
    guard += 1;
    const delta = R(rng, 1, Math.max(3, Math.round(Math.abs(answer) * 0.2) + 2));
    const sign = rng() < 0.5 ? -1 : 1;
    let w = answer + sign * delta;
    if (isInt) w = Math.round(w);
    else w = Math.round(w * 100) / 100;
    if (w !== answer) wrong.add(String(w));
  }
  const letters = ['A', 'B', 'C', 'D'];
  const all = [String(answer), ...wrong];
  // shuffle
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return {
    optA: all[0], optB: all[1], optC: all[2], optD: all[3],
    correct: letters[all.indexOf(String(answer))],
  };
}

/* ===================== MATHEMATIKA ===================== */

function mathProblems(grade, rng) {
  const builders = [];

  if (grade <= 6) {
    builders.push(() => {
      const a = R(rng, 12, 99), b = R(rng, 3, 9), c = R(rng, 2, 9);
      return { text: `${a} × ${b} − ${c} × ${b} necha?`, answer: (a - c) * b };
    });
    builders.push(() => {
      const a = R(rng, 2, 8), b = R(rng, 2, 9), c = R(rng, 10, 50);
      return { text: `(${a} + ${b}) × ${c} necha?`, answer: (a + b) * c };
    });
    builders.push(() => {
      const a = R(rng, 1, 7) * 2, b = R(rng, 1, 7) * 2;
      return { text: `${a}/${b} ni soddalashtiring. Natija necha?`, answer: a / b };
    });
    builders.push(() => {
      const p = R(rng, 10, 90), x = R(rng, 5, 40);
      return { text: `${p} % ${x} necha teng?`, answer: (p * x) / 100 };
    });
    builders.push(() => {
      const w = R(rng, 3, 20), h = R(rng, 3, 20);
      return { text: `${w} × ${h} o'lchamli to'rtburchakning yuzi necha?`, answer: w * h };
    });
    builders.push(() => {
      const w = R(rng, 3, 15), h = R(rng, 3, 15);
      return { text: `${w} × ${h} o'lchamli to'rtburchakning perimetri necha?`, answer: 2 * (w + h) };
    });
    builders.push(() => {
      const a = R(rng, 4, 30), b = R(rng, 4, 30), c = R(rng, 4, 30);
      return { text: `${a}, ${b} va ${c} sonlarining o'rta arifmetigini toping.`, answer: (a + b + c) / 3 };
    });
    builders.push(() => {
      const a = R(rng, 10, 60), b = R(rng, 10, 60);
      return { text: `${a} + ${b} − ${Math.min(a, b)} necha?`, answer: Math.max(a, b) };
    });
  }

  if (grade >= 7 && grade <= 8) {
    builders.push(() => {
      const x = R(rng, -8, 12), a = R(rng, 2, 7);
      const b = R(rng, -15, 20), c = a * x + b;
      return { text: `${a}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = ${c}. x nechaga teng?`, answer: x };
    });
    builders.push(() => {
      const n = R(rng, 2, 9);
      return { text: `${n}² necha?`, answer: n * n };
    });
    builders.push(() => {
      const a = R(rng, 2, 6), b = R(rng, 2, 6), c = R(rng, 2, 6);
      return { text: `${a}² × ${b} necha?`, answer: a * a * b };
    });
    builders.push(() => {
      const k = R(rng, 2, 9), m = R(rng, 2, 9), x = R(rng, 2, 9);
      return { text: `Soddalaning: ${k}:${m} = ${k * x}:${m * x} bo'lsa, x nechaga teng?`, answer: x };
    });
    builders.push(() => {
      const a = R(rng, 3, 12), b = R(rng, 3, 12);
      return { text: `${a} va ${b} sonlarning eng kichik umumiy bo'luvchisi (EKUB) necha?`, answer: gcd(a, b) };
    });
    builders.push(() => {
      const a = R(rng, 3, 12), b = R(rng, 3, 12);
      return { text: `${a} va ${b} sonlarning eng katta umumiy bo'uvchisi (EKOK) necha?`, answer: lcm(a, b) };
    });
    builders.push(() => {
      const a = R(rng, -9, -2), b = R(rng, -9, -2);
      return { text: `(${a}) × (${b}) necha?`, answer: a * b };
    });
  }

  if (grade >= 9) {
    builders.push(() => {
      // x² + bx + c = 0, ildizlar butun
      const r1 = R(rng, -7, 7), r2 = R(rng, -7, 7);
      const b = -(r1 + r2), c = r1 * r2;
      return { text: `x² ${b >= 0 ? '+' : '−'} ${Math.abs(b)}x ${c >= 0 ? '+' : '−'} ${Math.abs(c)} = 0. Katlardan birini toping.`, answer: r1 };
    });
    builders.push(() => {
      const a = R(rng, 2, 9), b = R(rng, 2, 9), c = R(rng, 1, 20);
      const D = b * b - 4 * a * c;
      return { text: `${a}x² + ${b}x + ${c} = 0 tenglamaning diskriminanti necha?`, answer: D };
    });
    builders.push(() => {
      const n = R(rng, 2, 15);
      return { text: `√${n * n} necha?`, answer: n };
    });
    builders.push(() => {
      const a1 = R(rng, 1, 10), d = R(rng, 2, 9), n = R(rng, 5, 15);
      return { text: `Arifmetik progressiyada a₁ = ${a1}, d = ${d} bo'lsa, a${n} nechaga teng?`, answer: a1 + (n - 1) * d };
    });
    builders.push(() => {
      const x = R(rng, 1, 9);
      return { text: `2^${x} necha?`, answer: 2 ** x };
    });
    builders.push(() => {
      const m = R(rng, 2, 9), c = R(rng, 1, 15);
      const x = R(rng, -5, 8);
      const y = m * x + c;
      return { text: `y = ${m}x + ${c} chizig'i uchun x = ${x} da y nechaga teng?`, answer: y };
    });
  }

  if (grade >= 10) {
    builders.push(() => {
      const names = ['sin', 'cos'][R(rng, 0, 1)];
      const angles = [0, 30, 45, 60, 90];
      const ang = angles[R(rng, 0, 4)];
      const table = {
        sin: { 0: '0', 30: '1/2', 45: '√2/2', 60: '√3/2', 90: '1' },
        cos: { 0: '1', 30: '√3/2', 45: '√2/2', 60: '1/2', 90: '0' },
      };
      return { text: `${names} ${ang}° nechaga teng?`, answer: table[names][ang], str: true };
    });
    builders.push(() => {
      const b = R(rng, 2, 9);
      return { text: `log₂ ${2 ** b} nechaga teng?`, answer: b };
    });
    builders.push(() => {
      const n = R(rng, 3, 12);
      return { text: `${n} ta elementdan iborat to'plamdan bitta element tanlashning necha usuli bor?`, answer: n };
    });
    builders.push(() => {
      const a = R(rng, 1, 6), n = R(rng, 2, 8);
      const s = (a * n * (n + 1)) / 2;
      return { text: `${a} + ${2 * a} + ${3 * a} + ... + ${n * a} yig'indisi nechaga teng?`, answer: s };
    });
  }

  return builders;
}

function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

/** Matematika uchun `count` ta noyob savol */
export function generateMath(grade, count, seed) {
  const rng = mulberry32(seed);
  const builders = mathProblems(grade, rng);
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < count && guard < count * 30) {
    guard += 1;
    const build = builders[Math.floor(rng() * builders.length)];
    const p = build();
    if (seen.has(p.text)) continue;
    seen.add(p.text);
    if (p.str) {
      const wrongs = ['1/2', '√3', '2', '√2'].filter((w) => w !== p.answer).slice(0, 3);
      const all = [p.answer, ...wrongs];
      for (let i = all.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      const letters = ['A', 'B', 'C', 'D'];
      out.push({
        text: p.text,
        optA: all[0], optB: all[1], optC: all[2], optD: all[3],
        correct: letters[all.indexOf(p.answer)],
        explanation: `Javob: ${p.answer}`,
      });
    } else {
      out.push({
        text: p.text,
        ...numOptions(rng, p.answer),
        explanation: `Javob: ${fmt(p.answer)}`,
      });
    }
  }
  if (out.length < count) throw new Error(`Matematika: yetarli savol emas ${out.length}/${count}`);
  return out;
}

/* ===================== INFORMATIKA ===================== */

/** Informatika: raqamli savollar (binary, hex, bayt) */
export function generateInfoNumeric(count, seed) {
  const rng = mulberry32(seed);
  const out = [];
  const seen = new Set();
  const builders = [
    () => {
      const n = R(rng, 1, 200);
      return { text: `${n} sonining ikkilik (binary) yozuvi qaysi?`, answer: n.toString(2), str: true, distractors: [n.toString(2) + '0', n.toString(2).slice(1), (n + 1).toString(2)] };
    },
    () => {
      const n = R(rng, 1, 250);
      const b = n.toString(2);
      return { text: `${b} ikkilik soni o'nlikka nechaga teng?`, answer: n };
    },
    () => {
      const n = R(rng, 10, 255);
      return { text: `${n} sonining oltilik (hex) yozuvi qaysi?`, answer: '0x' + n.toString(16).toUpperCase(), str: true, distractors: ['0x' + (n + 1).toString(16).toUpperCase(), '0x' + (n - 1).toString(16).toUpperCase(), '0x' + n.toString(2).toUpperCase()] };
    },
    () => {
      const kb = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512][R(rng, 0, 9)];
      return { text: `${kb} KB necha bayt?`, answer: kb * 1024 };
    },
    () => {
      const mb = [1, 2, 4, 8, 16, 32, 64][R(rng, 0, 6)];
      return { text: `${mb} MB necha KB?`, answer: mb * 1024 };
    },
    () => {
      const b = R(rng, 100, 900);
      return { text: `${b} bayt necha kilobaytga (1024 bayt = 1 KB) teng? Aynan nechaga? (qoldiqsiz bo'lsa)`, answer: Math.round((b / 1024) * 100) / 100 };
    },
    () => {
      const n = R(rng, 4, 20);
      return { text: `2 × 2 × ... × 2 ( ${n} marta) nechaga teng?`, answer: 2 ** n };
    },
    () => {
      const bits = [4, 8, 16][R(rng, 0, 2)];
      return { text: `${bits} bitda nechta xilma-xil holat saqlansa bo'ladi?`, answer: 2 ** bits };
    },
  ];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const p = builders[Math.floor(rng() * builders.length)]();
    if (seen.has(p.text)) continue;
    seen.add(p.text);
    if (p.str) {
      const letters = ['A', 'B', 'C', 'D'];
      const wrongs = (p.distractors || []).filter((w) => w !== p.answer).slice(0, 3);
      while (wrongs.length < 3) wrongs.push(`${p.answer}?`);
      const all = [p.answer, ...wrongs];
      for (let i = all.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [all[i], all[j]] = [all[j], all[i]];
      }
      out.push({
        text: p.text,
        optA: all[0], optB: all[1], optC: all[2], optD: all[3],
        correct: letters[all.indexOf(p.answer)],
        explanation: `Javob: ${p.answer}`,
      });
    } else {
      out.push({ text: p.text, ...numOptions(rng, p.answer), explanation: `Javob: ${p.answer}` });
    }
  }
  if (out.length < count) throw new Error(`Informatika: yetarli raqamli savol emas ${out.length}/${count}`);
  return out;
}
