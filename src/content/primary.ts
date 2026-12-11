import { int, pick } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mc, mcr } from './helpers'

/* ---------- 1-sinf ---------- */
const add10 = lesson({
  id: 'g1-add-10',
  title: { uz: '10 ichida qo‘shish va ayirish', ru: 'Сложение и вычитание в пределах 10', en: 'Adding and subtracting within 10' },
  summary: { uz: 'Sonlarni “to‘ldirish” usuli bilan tez hisoblaymiz.', ru: 'Считаем быстро, «дополняя» до 10.', en: 'Count fast by making ten.' },
  minutes: 10,
  theory: [
    { type: 'text', body: 'Qo‘shish — ikki to‘plamni birlashtirish. Ayirish — to‘plamdan bir qismini olib tashlash.' },
    { type: 'rule', title: '10 ning juftlari', body: '$1+9,\\ 2+8,\\ 3+7,\\ 4+6,\\ 5+5$ — bularni yod biling, ular keyingi barcha hisoblarning poydevori.' },
    { type: 'example', problem: '$7 + 3 = ?$', steps: ['7 dan boshlab 3 ta qadam sanaymiz: 8, 9, 10.', 'Javob: $10$.'] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 0, 10), b = int(rng, 0, 10 - a)
      return inp(`$${a} + ${b} = \\,?$`, a + b, [`${a} dan boshlab ${b} ta qadam oldinga sanang.`, `$${a} + ${b} = ${a + b}$`],
        { figure: { type: 'number-line', from: 0, to: 10, marks: [a] }, hints: [`Son o‘qida ${a} dan o‘ngga ${b} qadam yuring.`] })
    },
    (rng) => {
      const a = int(rng, 2, 10), b = int(rng, 0, a)
      return inp(`$${a} - ${b} = \\,?$`, a - b, [`${a} dan ${b} ta qadam orqaga sanang.`, `$${a} - ${b} = ${a - b}$`],
        { hints: ['Ayirish — orqaga sanash.'] })
    },
    (rng) => {
      const a = int(rng, 1, 9)
      return inp(`$${a} + \\square = 10$. Kvadrat o‘rniga qaysi son?`, 10 - a, [`10 ning jufti: $${a} + ${10 - a} = 10$`])
    },
  ],
})

const compare = lesson({
  id: 'g1-compare',
  title: { uz: 'Sonlarni taqqoslash', ru: 'Сравнение чисел', en: 'Comparing numbers' },
  summary: { uz: '$>$, $<$ va $=$ belgilari.', ru: 'Знаки $>$, $<$ и $=$.', en: 'The signs $>$, $<$ and $=$.' },
  minutes: 8,
  theory: [
    { type: 'rule', body: 'Belgining “og‘zi” doim katta son tomonga ochiladi: $9 > 4$, $2 < 6$.' },
    { type: 'example', problem: '$13$ va $31$ ni taqqoslang.', steps: ['Avval o‘nliklarni solishtiramiz: 1 ta va 3 ta.', '3 ta o‘nlik ko‘p, demak $13 < 31$.'] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 0, 50), b = int(rng, 0, 50)
      const s = a > b ? '>' : a < b ? '<' : '='
      return mc(`$${a} \;\\square\; ${b}$ — qaysi belgi qo‘yiladi?`, ['$>$', '$<$', '$=$'], ['>', '<', '='].indexOf(s),
        [`${a} va ${b} ni o‘nliklar, keyin birliklar bo‘yicha solishtiramiz.`, `$${a} ${s} ${b}$`])
    },
  ],
})

/* ---------- 2-sinf ---------- */
const add100 = lesson({
  id: 'g2-add-100',
  title: { uz: '100 ichida og‘zaki qo‘shish', ru: 'Устное сложение в пределах 100', en: 'Mental addition within 100' },
  summary: { uz: 'O‘nliklarni alohida, birliklarni alohida qo‘shamiz.', ru: 'Складываем десятки и единицы по отдельности.', en: 'Add tens and ones separately.' },
  minutes: 12,
  theory: [
    { type: 'text', body: 'Og‘zaki hisob ishchi xotirani rivojlantiradi: oraliq natijani eslab qolib, keyingi amalni bajarasiz.' },
    { type: 'example', title: 'Bo‘lib qo‘shish', problem: '$27 + 35$', steps: ['$27 + 30 = 57$ (avval o‘nliklar)', '$57 + 5 = 62$ (keyin birliklar)', 'Javob: $62$'] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 11, 59), b = int(rng, 11, 99 - a)
      const tens = Math.floor(b / 10) * 10, ones = b % 10
      return inp(`$${a} + ${b} = \\,?$`, a + b, [`$${a} + ${tens} = ${a + tens}$`, `$${a + tens} + ${ones} = ${a + b}$`],
        { hints: [`Avval ${tens} ni qo‘shing, keyin ${ones} ni.`] })
    },
    (rng) => {
      const a = int(rng, 40, 99), b = int(rng, 11, a - 10)
      const tens = Math.floor(b / 10) * 10, ones = b % 10
      return inp(`$${a} - ${b} = \\,?$`, a - b, [`$${a} - ${tens} = ${a - tens}$`, `$${a - tens} - ${ones} = ${a - b}$`],
        { hints: [`Avval ${tens} ni ayiring, keyin ${ones} ni.`] })
    },
    (rng) => {
      const p = int(rng, 12, 40), q = int(rng, 10, 45)
      return inp(`Ruchka ${p} ming so‘m, daftar ${q} ming so‘m. Ikkalasi birga necha ming so‘m?`, p + q,
        [`$${p} + ${q} = ${p + q}$`], { unit: 'ming so‘m' })
    },
  ],
})

const mult25 = lesson({
  id: 'g2-mult-2-5',
  title: { uz: 'Ko‘paytirish: 2, 3, 4, 5', ru: 'Умножение на 2, 3, 4, 5', en: 'Times tables 2–5' },
  summary: { uz: 'Ko‘paytirish — teng qo‘shiluvchilarni qo‘shish.', ru: 'Умножение — сложение равных слагаемых.', en: 'Multiplying is repeated adding.' },
  minutes: 10,
  theory: [
    { type: 'rule', body: '$4 \\cdot 3 = 3 + 3 + 3 + 3 = 12$. O‘rin almashtirsa ham natija bir xil: $4\\cdot 3 = 3 \\cdot 4$.' },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 2, 5), b = int(rng, 1, 10)
      return inp(`$${a} \\cdot ${b} = \\,?$`, a * b, [`$${Array(a).fill(b).join(' + ')} = ${a * b}$`])
    },
    (rng) => {
      const a = int(rng, 2, 5), b = int(rng, 2, 9)
      return inp(`Har bir qutida ${b} ta olma bor. ${a} ta qutida nechta olma?`, a * b, [`$${a} \\cdot ${b} = ${a * b}$`])
    },
  ],
})

/* ---------- 3-sinf ---------- */
const mult69 = lesson({
  id: 'g3-mult-6-9',
  title: { uz: 'Ko‘paytirish jadvali: 6–9', ru: 'Таблица умножения: 6–9', en: 'Times tables 6–9' },
  summary: { uz: 'Qiyin qatorlar uchun hiylalar.', ru: 'Приёмы для трудных строк.', en: 'Tricks for the hard rows.' },
  minutes: 12,
  theory: [
    { type: 'rule', title: '9 ga ko‘paytirish', body: '$9 \\cdot n = 10 \\cdot n - n$. Masalan, $9\\cdot 7 = 70 - 7 = 63$.' },
    { type: 'rule', title: 'Bo‘laklash', body: '$7 \\cdot 8 = 7 \\cdot 4 \\cdot 2 = 28 \\cdot 2 = 56$.' },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 6, 9), b = int(rng, 2, 10)
      return inp(`$${a} \\cdot ${b} = \\,?$`, a * b, a === 9
        ? [`$10\\cdot ${b} - ${b} = ${10 * b} - ${b} = ${9 * b}$`]
        : [`$${a}\\cdot ${b} = ${a * b}$`], { hints: ['Qulay bo‘laklarga ajrating yoki o‘nlikdan ayiring.'] })
    },
    (rng) => {
      const a = int(rng, 6, 9), b = int(rng, 2, 9)
      return inp(`$${a * b} : ${a} = \\,?$`, b, [`Qaysi son ${a} ga ko‘paytirilsa ${a * b} chiqadi? $${a}\\cdot ${b} = ${a * b}$`, `Javob: $${b}$`])
    },
  ],
})

const perimeter = lesson({
  id: 'g3-perimeter',
  title: { uz: 'Perimetr va yuza', ru: 'Периметр и площадь', en: 'Perimeter and area' },
  summary: { uz: 'To‘g‘ri to‘rtburchakning perimetri va yuzasi.', ru: 'Периметр и площадь прямоугольника.', en: 'Perimeter and area of a rectangle.' },
  minutes: 12,
  theory: [
    { type: 'rule', body: 'Perimetr — barcha tomonlar yig‘indisi: $P = 2(a + b)$. Yuza: $S = a \\cdot b$.' },
    { type: 'example', problem: 'Tomonlari 6 sm va 4 sm.', steps: ['$P = 2(6+4) = 20$ sm', '$S = 6 \\cdot 4 = 24$ sm²'] },
  ],
  practice: [
    (rng) => {
      const w = int(rng, 3, 12), h = int(rng, 2, 9)
      return inp('Perimetrni toping.', 2 * (w + h), [`$P = 2(${w} + ${h}) = ${2 * (w + h)}$`], { figure: { type: 'rect', w, h, unit: 'sm' }, unit: 'sm' })
    },
    (rng) => {
      const w = int(rng, 3, 12), h = int(rng, 2, 9)
      return inp('Yuzani toping.', w * h, [`$S = ${w}\\cdot ${h} = ${w * h}$`], { figure: { type: 'rect', w, h, unit: 'sm' }, unit: 'sm²' })
    },
    (rng) => {
      const a = int(rng, 3, 9)
      return inp(`Kvadratning perimetri ${4 * a} sm. Uning tomoni necha sm?`, a, [`$P = 4a$, demak $a = ${4 * a} : 4 = ${a}$`], { unit: 'sm' })
    },
  ],
})

/* ---------- 4-sinf ---------- */
const multiDigit = lesson({
  id: 'g4-multidigit',
  title: { uz: 'Ko‘p xonali sonlarni ko‘paytirish', ru: 'Умножение многозначных чисел', en: 'Multi-digit multiplication' },
  summary: { uz: 'Xona birliklariga ajratib ko‘paytirish.', ru: 'Умножаем по разрядам.', en: 'Multiply by place value.' },
  minutes: 15,
  theory: [
    { type: 'example', problem: '$46 \\cdot 7$', steps: ['$40 \\cdot 7 = 280$', '$6 \\cdot 7 = 42$', '$280 + 42 = 322$'] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 12, 99), b = int(rng, 3, 9)
      const t = Math.floor(a / 10) * 10, o = a % 10
      return inp(`$${a} \\cdot ${b} = \\,?$`, a * b, [`$${t}\\cdot ${b} = ${t * b}$`, `$${o}\\cdot ${b} = ${o * b}$`, `$${t * b} + ${o * b} = ${a * b}$`],
        { hints: [`${a} ni ${t} va ${o} ga ajrating.`] })
    },
    (rng) => {
      const a = int(rng, 11, 40), b = int(rng, 11, 25)
      return inp(`$${a} \\cdot ${b} = \\,?$`, a * b, [`$${a}\\cdot ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}$`, `$${a}\\cdot ${b % 10} = ${a * (b % 10)}$`, `Yig‘indi: $${a * b}$`])
    },
  ],
})

const fractionIntro = lesson({
  id: 'g4-fractions',
  title: { uz: 'Kasr tushunchasi', ru: 'Понятие дроби', en: 'What a fraction is' },
  summary: { uz: 'Butunning teng qismlari.', ru: 'Равные доли целого.', en: 'Equal parts of a whole.' },
  minutes: 10,
  theory: [
    { type: 'rule', body: '$\\frac{3}{4}$ — butun 4 ta teng qismga bo‘lingan va shundan 3 tasi olingan. Pastdagi son — maxraj, yuqoridagi — surat.' },
    { type: 'example', problem: '20 ning $\\frac{3}{4}$ qismi', steps: ['$20 : 4 = 5$ — bitta qism', '$5 \\cdot 3 = 15$'] },
  ],
  practice: [
    (rng) => {
      const d = pick(rng, [2, 3, 4, 5, 6, 10]), n = int(rng, 1, d - 1), k = int(rng, 2, 8)
      return inp(`$${d * k}$ ning $\\frac{${n}}{${d}}$ qismini toping.`, n * k, [`$${d * k} : ${d} = ${k}$`, `$${k}\\cdot ${n} = ${n * k}$`])
    },
    (rng) => {
      const d = int(rng, 3, 9), a = int(rng, 1, d - 1)
      let b = int(rng, 1, d - 1)
      if (b === a) b = a === 1 ? 2 : a - 1
      const big = Math.max(a, b)
      return mcr(rng, `Qaysi kasr katta: $\\frac{${a}}{${d}}$ yoki $\\frac{${b}}{${d}}$?`, `$\\frac{${big}}{${d}}$`, [`$\\frac{${Math.min(a, b)}}{${d}}$`, 'Ular teng'],
        ['Maxrajlar bir xil bo‘lsa, surati katta kasr katta bo‘ladi.'])
    },
  ],
})

export const primaryTracks: Track[] = [
  { id: 'g1', group: 'primary', grade: 1, subject: 'math', title: { uz: '1-sinf matematika', ru: 'Математика, 1 класс', en: 'Grade 1 math' }, short: '1',
    description: { uz: 'Sanash, 10 ichida qo‘shish-ayirish, taqqoslash.', ru: 'Счёт, сложение и вычитание до 10, сравнение.', en: 'Counting, adding within 10, comparing.' },
    units: [{ id: 'g1u1', title: { uz: 'Sonlar va amallar', ru: 'Числа и действия', en: 'Numbers and operations' }, lessons: [add10, compare] }] },
  { id: 'g2', group: 'primary', grade: 2, subject: 'math', title: { uz: '2-sinf matematika', ru: 'Математика, 2 класс', en: 'Grade 2 math' }, short: '2',
    description: { uz: '100 ichida og‘zaki hisob, ko‘paytirishga kirish.', ru: 'Устный счёт до 100, введение в умножение.', en: 'Mental math to 100, intro to multiplication.' },
    units: [{ id: 'g2u1', title: { uz: 'Og‘zaki hisob', ru: 'Устный счёт', en: 'Mental math' }, lessons: [add100, mult25] }] },
  { id: 'g3', group: 'primary', grade: 3, subject: 'math', title: { uz: '3-sinf matematika', ru: 'Математика, 3 класс', en: 'Grade 3 math' }, short: '3',
    description: { uz: 'Ko‘paytirish jadvali, perimetr va yuza.', ru: 'Таблица умножения, периметр и площадь.', en: 'Times tables, perimeter and area.' },
    units: [{ id: 'g3u1', title: { uz: 'Ko‘paytirish va geometriya', ru: 'Умножение и геометрия', en: 'Multiplication and shapes' }, lessons: [mult69, perimeter] }] },
  { id: 'g4', group: 'primary', grade: 4, subject: 'math', title: { uz: '4-sinf matematika', ru: 'Математика, 4 класс', en: 'Grade 4 math' }, short: '4',
    description: { uz: 'Ko‘p xonali sonlar, kasrlarga kirish.', ru: 'Многозначные числа, введение в дроби.', en: 'Multi-digit numbers, intro to fractions.' },
    units: [{ id: 'g4u1', title: { uz: 'Sonlar va kasrlar', ru: 'Числа и дроби', en: 'Numbers and fractions' }, lessons: [multiDigit, fractionIntro] }] },
]
