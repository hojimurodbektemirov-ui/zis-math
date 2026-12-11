import { frac, fracPlain, gcd, int, lcm, nonZero, pick } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mcr } from './helpers'

/* ---------- 5-sinf ---------- */
const fracAdd = lesson({
  id: 'g5-fraction-add',
  title: { uz: 'Kasrlarni qo‘shish va ayirish', ru: 'Сложение и вычитание дробей', en: 'Adding and subtracting fractions' },
  summary: { uz: 'Umumiy maxrajga keltirish.', ru: 'Приведение к общему знаменателю.', en: 'Finding a common denominator.' },
  minutes: 15,
  theory: [
    { type: 'rule', title: 'Maxrajlari bir xil', body: '$\\frac{a}{n} + \\frac{b}{n} = \\frac{a+b}{n}$' },
    { type: 'rule', title: 'Maxrajlari har xil', body: 'Avval EKUK bo‘yicha umumiy maxrajga keltiramiz: $\\frac{1}{4} + \\frac{1}{6} = \\frac{3}{12} + \\frac{2}{12} = \\frac{5}{12}$.' },
  ],
  practice: [
    (rng) => {
      const d = int(rng, 3, 12), a = int(rng, 1, d - 1), b = int(rng, 1, d - 1)
      return inp(`$\\frac{${a}}{${d}} + \\frac{${b}}{${d}} = \\,?$`, [fracPlain(a + b, d)],
        [`$\\frac{${a} + ${b}}{${d}} = \\frac{${a + b}}{${d}}$`, `Qisqartirsak: $${frac(a + b, d)}$`], { hints: ['Maxraj o‘zgarmaydi, suratlarni qo‘shing.'] })
    },
    (rng) => {
      const d1 = pick(rng, [2, 3, 4, 5, 6]), d2 = pick(rng, [3, 4, 6, 8, 10].filter((x) => x !== d1))
      const a = int(rng, 1, d1 - 1), b = int(rng, 1, d2 - 1), L = lcm(d1, d2)
      const n = a * (L / d1) + b * (L / d2)
      return inp(`$\\frac{${a}}{${d1}} + \\frac{${b}}{${d2}} = \\,?$`, [fracPlain(n, L)],
        [`Umumiy maxraj: EKUK$(${d1}, ${d2}) = ${L}$`, `$\\frac{${a * (L / d1)}}{${L}} + \\frac{${b * (L / d2)}}{${L}} = \\frac{${n}}{${L}}$`, `Javob: $${frac(n, L)}$`],
        { hints: [`${d1} va ${d2} ning EKUKini toping.`] })
    },
  ],
})

const decimals = lesson({
  id: 'g5-decimals',
  title: { uz: 'O‘nli kasrlar', ru: 'Десятичные дроби', en: 'Decimals' },
  summary: { uz: 'Vergulni to‘g‘ri joylab hisoblash.', ru: 'Считаем, правильно ставя запятую.', en: 'Keeping the decimal point in place.' },
  minutes: 12,
  theory: [
    { type: 'rule', body: 'Qo‘shishda vergul tagma-tag yoziladi: $2{,}5 + 0{,}75 = 3{,}25$. Ko‘paytirishda verguldan keyingi raqamlar soni qo‘shiladi: $0{,}3 \\cdot 0{,}2 = 0{,}06$.' },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 11, 99) / 10, b = int(rng, 101, 999) / 100
      const s = Math.round((a + b) * 100) / 100
      return inp(`$${String(a).replace('.', '{,}')} + ${String(b).replace('.', '{,}')} = \\,?$`, s, [`Vergulni tagma-tag yozib qo‘shamiz: $${String(s).replace('.', '{,}')}$`])
    },
    (rng) => {
      const a = int(rng, 2, 9), b = int(rng, 2, 9)
      const r = Math.round(a * b) / 100
      return inp(`$0{,}${a} \\cdot 0{,}${b} = \\,?$`, r, [`$${a}\\cdot ${b} = ${a * b}$`, 'Ikki ko‘paytuvchida jami 2 ta raqam verguldan keyin.', `Javob: $${String(r).replace('.', '{,}')}$`])
    },
  ],
})

/* ---------- 6-sinf ---------- */
const gcdLcm = lesson({
  id: 'g6-gcd-lcm',
  title: { uz: 'EKUB va EKUK', ru: 'НОД и НОК', en: 'GCD and LCM' },
  summary: { uz: 'Tub ko‘paytuvchilarga ajratish orqali.', ru: 'Через разложение на простые множители.', en: 'Using prime factorisation.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: '$\\text{EKUB}(a,b) \\cdot \\text{EKUK}(a,b) = a \\cdot b$' },
    { type: 'example', problem: 'EKUB(24, 36) va EKUK(24, 36)', steps: ['$24 = 2^3\\cdot 3$, $36 = 2^2 \\cdot 3^2$', 'EKUB — kichik darajalar: $2^2\\cdot 3 = 12$', 'EKUK — katta darajalar: $2^3 \\cdot 3^2 = 72$'] },
  ],
  practice: [
    (rng) => {
      const g = int(rng, 2, 12), a = g * int(rng, 2, 7), b = g * int(rng, 2, 7)
      const G = gcd(a, b)
      return inp(`EKUB$(${a}, ${b}) = \\,?$`, G, [`${a} va ${b} ni tub ko‘paytuvchilarga ajrating.`, `Umumiy ko‘paytuvchilar ko‘paytmasi: $${G}$`])
    },
    (rng) => {
      const a = int(rng, 4, 18), b = int(rng, 4, 18)
      return inp(`EKUK$(${a}, ${b}) = \\,?$`, lcm(a, b), [`EKUB$(${a}, ${b}) = ${gcd(a, b)}$`, `EKUK $= \\frac{${a}\\cdot ${b}}{${gcd(a, b)}} = ${lcm(a, b)}$`])
    },
    (rng) => {
      const a = pick(rng, [12, 15, 18, 20]), b = pick(rng, [8, 10, 24, 30])
      return inp(`Bir avtobus har ${a} daqiqada, ikkinchisi har ${b} daqiqada bekatga keladi. Ular hozir birga keldi. Necha daqiqadan keyin yana birga keladi?`, lcm(a, b),
        [`Bu ${a} va ${b} ning EKUKi.`, `EKUK$(${a}, ${b}) = ${lcm(a, b)}$`], { unit: 'daqiqa' })
    },
  ],
})

const proportion = lesson({
  id: 'g6-proportion',
  title: { uz: 'Nisbat va proporsiya', ru: 'Отношения и пропорции', en: 'Ratios and proportions' },
  summary: { uz: 'Chetki hadlar ko‘paytmasi o‘rta hadlar ko‘paytmasiga teng.', ru: 'Произведение крайних равно произведению средних.', en: 'Cross-multiplication.' },
  minutes: 12,
  theory: [
    { type: 'rule', body: '$\\frac{a}{b} = \\frac{c}{d} \\iff a\\cdot d = b \\cdot c$' },
    { type: 'example', problem: '3 kg olma 45 ming so‘m. 5 kg qancha?', steps: ['$\\frac{3}{45} = \\frac{5}{x}$', '$3x = 225$, $x = 75$ ming so‘m'] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 2, 9), k = int(rng, 2, 9), c = int(rng, 2, 12)
      return inp(`$\\frac{${a}}{${a * k}} = \\frac{${c}}{x}$. $x$ ni toping.`, c * k, [`$${a}\\cdot x = ${a * k}\\cdot ${c}$`, `$x = ${c * k}$`], { label: '$x =$' })
    },
    (rng) => {
      const kg = int(rng, 2, 5), price = int(rng, 8, 20), want = int(rng, 3, 9)
      return inp(`${kg} kg uzum ${kg * price} ming so‘m turadi. ${want} kg uzum necha ming so‘m?`, want * price,
        [`1 kg: $${kg * price} : ${kg} = ${price}$`, `$${want} \\cdot ${price} = ${want * price}$`], { unit: 'ming so‘m' })
    },
  ],
})

const integers = lesson({
  id: 'g6-integers',
  title: { uz: 'Musbat va manfiy sonlar', ru: 'Положительные и отрицательные числа', en: 'Positive and negative numbers' },
  summary: { uz: 'Ishoralar qoidasi.', ru: 'Правило знаков.', en: 'Sign rules.' },
  minutes: 12,
  theory: [
    { type: 'rule', body: 'Bir xil ishorali sonlar ko‘paytmasi musbat, har xil ishorali — manfiy: $(-3)\\cdot(-4) = 12$, $(-3)\\cdot 4 = -12$.' },
    { type: 'text', body: 'Qo‘shishni son o‘qida harakat deb tasavvur qiling: manfiy son qo‘shish — chapga yurish.' },
  ],
  practice: [
    (rng) => {
      const a = nonZero(rng, -15, 15), b = nonZero(rng, -15, 15)
      return inp(`$${a} + (${b}) = \\,?$`, a + b, [`Son o‘qida ${a} dan ${b > 0 ? 'o‘ngga' : 'chapga'} ${Math.abs(b)} qadam.`, `$= ${a + b}$`],
        { figure: { type: 'number-line', from: -20, to: 20, marks: [a] } })
    },
    (rng) => {
      const a = nonZero(rng, -9, 9), b = nonZero(rng, -9, 9)
      return mcr(rng, `$(${a}) \\cdot (${b}) = \\,?$`, `$${a * b}$`, [`$${-a * b}$`, `$${a + b}$`, `$${a * b + (a * b > 0 ? 1 : -1)}$`],
        [a * b > 0 ? 'Ishoralar bir xil — natija musbat.' : 'Ishoralar har xil — natija manfiy.', `$|${a}|\\cdot|${b}| = ${Math.abs(a * b)}$`])
    },
  ],
})

export const middleTracks: Track[] = [
  { id: 'g5', group: 'middle', grade: 5, subject: 'math', title: { uz: '5-sinf matematika', ru: 'Математика, 5 класс', en: 'Grade 5 math' }, short: '5',
    description: { uz: 'Oddiy va o‘nli kasrlar.', ru: 'Обыкновенные и десятичные дроби.', en: 'Fractions and decimals.' },
    units: [{ id: 'g5u1', title: { uz: 'Kasrlar', ru: 'Дроби', en: 'Fractions' }, lessons: [fracAdd, decimals] }] },
  { id: 'g6', group: 'middle', grade: 6, subject: 'math', title: { uz: '6-sinf matematika', ru: 'Математика, 6 класс', en: 'Grade 6 math' }, short: '6',
    description: { uz: 'Bo‘linish, proporsiya, butun sonlar.', ru: 'Делимость, пропорции, целые числа.', en: 'Divisibility, proportions, integers.' },
    units: [
      { id: 'g6u1', title: { uz: 'Sonlar nazariyasi', ru: 'Делимость', en: 'Divisibility' }, lessons: [gcdLcm] },
      { id: 'g6u2', title: { uz: 'Proporsiya va butun sonlar', ru: 'Пропорции и целые числа', en: 'Proportions and integers' }, lessons: [proportion, integers] },
    ] },
]
