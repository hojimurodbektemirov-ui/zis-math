import { int, nonZero, pick, sgn, shuffle } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mcr } from './helpers'

/* Milliy sertifikat (BMBA) matematika spetsifikatsiyasi: Y-1 — bitta to‘g‘ri javobli test, Y-2 — moslashtirish,
   O — a) va b) qismli ochiq savol. Mavzular: sonlar, algebraik shakl almashtirish, tenglama va tengsizliklar,
   funksiyalar, analiz asoslari, geometriya, to‘plam/mantiq/kombinatorika/ehtimollik. */

const y1 = lesson({
  id: 'ms-y1',
  title: { uz: 'Y-1: bitta to‘g‘ri javobli testlar', ru: 'Y-1: тесты с одним ответом', en: 'Y-1: single-answer questions' },
  summary: { uz: 'Algebraik ifodalar va tenglamalar.', ru: 'Алгебраические выражения и уравнения.', en: 'Algebraic expressions and equations.' },
  minutes: 20,
  theory: [
    { type: 'text', body: 'Y-1 savollari qiyinligiga qarab 1,3 yoki 2,2 ball. Noto‘g‘ri javob uchun ball ayirilmaydi — har bir savolga javob belgilang.' },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 2, 6), b = int(rng, 2, 6)
      return mcr(rng, `Soddalashtiring: $\\frac{x^2 - ${a * a}}{x + ${a}} + ${b}$`, `$x ${sgn(b - a)}$`, [`$x ${sgn(a + b)}$`, `$x - ${a}$`, `$x^2 ${sgn(b - a)}$`],
        [`$\\frac{(x-${a})(x+${a})}{x+${a}} = x - ${a}$`, `$x - ${a} + ${b} = x ${sgn(b - a)}$`])
    },
    (rng) => {
      const x = int(rng, 1, 5), base = pick(rng, [2, 3])
      return mcr(rng, `$${base}^{x+1} + ${base}^{x} = ${(base + 1) * base ** x}$ tenglamani yeching.`, `$${x}$`, [`$${x + 1}$`, `$${x - 1}$`, `$${2 * x}$`],
        [`$${base}^x(${base} + 1) = ${(base + 1) * base ** x}$`, `$${base}^x = ${base ** x}$, $x = ${x}$`])
    },
    (rng) => {
      const k = nonZero(rng, -4, 4), b = int(rng, -6, 6)
      return mcr(rng, `$y = ${k}x ${sgn(b)}$ funksiya grafigi $Oy$ o‘qini qaysi nuqtada kesadi?`, `$(0; ${b})$`, [`$(${b}; 0)$`, `$(0; ${k})$`, `$(${-b}; 0)$`], ['$x = 0$ qo‘yamiz.', `$y = ${b}$`])
    },
  ],
})

const y2 = lesson({
  id: 'ms-y2',
  title: { uz: 'Y-2: moslashtirish savollari', ru: 'Y-2: задания на соответствие', en: 'Y-2: matching questions' },
  summary: { uz: 'Har bir ifodaga mos qiymatni toping.', ru: 'Сопоставьте выражения и значения.', en: 'Match each expression to its value.' },
  minutes: 15,
  theory: [{ type: 'text', body: 'Moslashtirishda avval eng ishonchli juftni toping — qolgan variantlar soni kamayadi.' }],
  practice: [
    (rng) => {
      const a = int(rng, 2, 5), b = int(rng, 2, 5)
      const items = [
        { q: `${a}^{${b}}`, v: a ** b },
        { q: `\\log_{${a}} ${a ** b}`, v: b },
        { q: `\\sqrt{${a * a * b * b}}`, v: a * b },
      ]
      const letters = shuffle(rng, ['A', 'B', 'C'])
      const vals = items.map((it, i) => ({ l: letters[i], v: it.v })).sort((x, y) => x.l.localeCompare(y.l))
      const prompt = `Moslang: 1) $${items[0].q}$ 2) $${items[1].q}$ 3) $${items[2].q}$\n\n${vals.map((x) => `${x.l}) $${x.v}$`).join('   ')}`
      const correct = items.map((_, i) => `${i + 1}${letters[i]}`).join(', ')
      const wrong = [
        items.map((_, i) => `${i + 1}${letters[(i + 1) % 3]}`).join(', '),
        items.map((_, i) => `${i + 1}${letters[(i + 2) % 3]}`).join(', '),
        `1${letters[1]}, 2${letters[0]}, 3${letters[2]}`,
      ]
      return mcr(rng, prompt, correct, wrong, items.map((it, i) => `$${it.q} = ${it.v}$ → ${letters[i]}`))
    },
  ],
})

const open = lesson({
  id: 'ms-open',
  title: { uz: 'O: ochiq savollar (a va b qismlar)', ru: 'O: открытые вопросы (части a и b)', en: 'O: open questions (parts a and b)' },
  summary: { uz: 'Javobni o‘zingiz yozasiz.', ru: 'Ответ записываете сами.', en: 'You write the answer yourself.' },
  minutes: 20,
  theory: [{ type: 'text', body: 'O savolida a) qism 1,5 ball, b) qism 1,7 ball, ikkalasi to‘g‘ri bo‘lsa 3,2 ball. Bu yerda har bir qism alohida masala sifatida beriladi.' }],
  practice: [
    (rng) => {
      const a1 = int(rng, 1, 9), d = int(rng, 2, 6), n = int(rng, 8, 20)
      return inp(`Arifmetik progressiyada $a_1 = ${a1}$, $d = ${d}$. a) $a_{${n}}$ ni toping.`, a1 + (n - 1) * d, [`$a_{${n}} = ${a1} + ${n - 1}\\cdot ${d} = ${a1 + (n - 1) * d}$`])
    },
    (rng) => {
      const a1 = int(rng, 1, 9), d = int(rng, 2, 6), n = int(rng, 8, 20)
      const an = a1 + (n - 1) * d
      return inp(`Arifmetik progressiyada $a_1 = ${a1}$, $d = ${d}$. b) Dastlabki ${n} ta had yig‘indisi $S_{${n}}$ ni toping.`, ((a1 + an) * n) / 2, [`$a_{${n}} = ${an}$`, `$S_{${n}} = \\frac{(${a1} + ${an})\\cdot ${n}}{2} = ${((a1 + an) * n) / 2}$`])
    },
    (rng) => {
      const r1 = int(rng, -6, -1), r2 = int(rng, 1, 7)
      return inp(`$x^2 ${sgn(-(r1 + r2))}x ${sgn(r1 * r2)} \\le 0$ tengsizlikning butun yechimlari sonini toping.`, r2 - r1 + 1,
        [`Ildizlar: $${r1}$ va $${r2}$`, `Yechim: $[${r1}; ${r2}]$`, `Butun sonlar: $${r2} - (${r1}) + 1 = ${r2 - r1 + 1}$`])
    },
  ],
})

export const msTrack: Track = {
  id: 'ms', group: 'exam', subject: 'ms',
  title: { uz: 'Milliy sertifikat', ru: 'Национальный сертификат', en: 'National Certificate' },
  short: { uz: 'Milliy sertifikat', ru: 'Нац. сертификат', en: 'National Cert.' },
  description: {
    uz: 'BMBA matematika spetsifikatsiyasidagi uch savol turi: Y-1, Y-2 va O.',
    ru: 'Три типа заданий спецификации по математике: Y-1, Y-2 и O.',
    en: 'The three question types in the national math specification: Y-1, Y-2 and O.',
  },
  units: [{ id: 'ms-u1', title: { uz: 'Savol turlari', ru: 'Типы заданий', en: 'Question types' }, lessons: [y1, y2, open] }],
}
