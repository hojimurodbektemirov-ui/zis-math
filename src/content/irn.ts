import { int, nonZero, pick } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mc, mcr } from './helpers'

/* IRN Respublika olimpiadasi formati (irnolympiad.uz): 1-bosqich — 20 ta yopiq test, 60 daqiqa, 100 ball, o‘tish 70+.
   Superfinal — 20 test + 5 ochiq masala. Quyidagi masalalar ZIS-math uchun yangidan tuzilgan. */

const irnPrimaryLogic = lesson({
  id: 'irn-1-4-logic',
  title: { uz: '1–4-sinf: mantiqiy masalalar', ru: '1–4 классы: логические задачи', en: 'Grades 1–4: logic puzzles' },
  summary: { uz: 'Ketma-ketliklar, yosh va sanash masalalari.', ru: 'Последовательности, возраст, счёт.', en: 'Patterns, ages and counting.' },
  minutes: 15,
  theory: [
    { type: 'text', body: 'IRN testida har bir savol 5 ball. Avval oson savollarni yeching, qiyiniga keyin qayting — 60 daqiqa 20 savolga yetadi, agar bittasida 5 daqiqadan ko‘p qolib ketmasangiz.' },
    { type: 'example', problem: '$2, 5, 8, 11, \\dots$ ketma-ketlikning keyingi hadi?', steps: ['Qo‘shni hadlar farqi: $3$.', '$11 + 3 = 14$'] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 1, 9), d = int(rng, 2, 7)
      const seq = [0, 1, 2, 3].map((i) => a + i * d)
      return mcr(rng, `$${seq.join(', ')}, \\dots$ Keyingi son qaysi?`, `$${a + 4 * d}$`, [`$${a + 4 * d + 1}$`, `$${a + 3 * d + 2}$`, `$${a + 4 * d - d + 1}$`],
        [`Har safar $${d}$ qo‘shilyapti.`, `$${seq[3]} + ${d} = ${a + 4 * d}$`])
    },
    (rng) => {
      const kid = int(rng, 5, 10), diff = int(rng, 20, 30), yrs = int(rng, 2, 6)
      return mcr(rng, `Ali ${kid} yoshda, onasi ${kid + diff} yoshda. ${yrs} yildan keyin ularning yoshlari farqi qancha bo‘ladi?`, `$${diff}$`, [`$${diff + yrs}$`, `$${diff - yrs}$`, `$${diff + 2 * yrs}$`],
        ['Yoshlar farqi hech qachon o‘zgarmaydi.', `$${kid + diff} - ${kid} = ${diff}$`])
    },
    (rng) => {
      const legsC = 2, legsR = 4, heads = int(rng, 6, 15), r = int(rng, 1, heads - 1)
      const legs = r * legsR + (heads - r) * legsC
      return mcr(rng, `Hovlida tovuqlar va quyonlar bor: jami ${heads} ta bosh va ${legs} ta oyoq. Quyonlar nechta?`, `$${r}$`, [`$${heads - r}$`, `$${r + 1}$`, `$${Math.max(1, r - 1)}$`],
        [`Hammasi tovuq bo‘lsa, $${2 * heads}$ ta oyoq bo‘lardi.`, `Ortiqcha oyoqlar: $${legs} - ${2 * heads} = ${legs - 2 * heads}$`, `Har bir quyon 2 ta oyoq qo‘shadi: $${legs - 2 * heads} : 2 = ${r}$`])
    },
    mc('Kvadratni 2 ta to‘g‘ri chiziq bilan ko‘pi bilan nechta bo‘lakka bo‘lish mumkin?', ['$3$', '$4$', '$5$', '$6$'], 1,
      ['Ikki chiziq kvadrat ichida kesishsa, 4 ta bo‘lak hosil bo‘ladi.', 'Ikkinchi chiziq birinchisini bir marta kesib, 2 ta yangi bo‘lak qo‘shadi: $2 + 2 = 4$.']),
  ],
})

const irnMiddle = lesson({
  id: 'irn-5-8-mixed',
  title: { uz: '5–8-sinf: aralash test', ru: '5–8 классы: смешанный тест', en: 'Grades 5–8: mixed test' },
  summary: { uz: 'Foizlar, harakat, sonlar va geometriya.', ru: 'Проценты, движение, числа, геометрия.', en: 'Percents, motion, numbers and geometry.' },
  minutes: 20,
  theory: [
    { type: 'rule', title: 'Tez tekshiruv', body: 'Test savolida javoblarni teskari tekshirish ko‘pincha yechishdan tezroq: variantni shartga qo‘yib ko‘ring.' },
  ],
  practice: [
    (rng) => {
      const p = pick(rng, [10, 20, 25, 30, 40]), price = 10 * int(rng, 5, 30)
      const res = price * (1 - p / 100)
      return mcr(rng, `Narxi ${price} ming so‘m bo‘lgan kitob ${p}% arzonlashdi. Yangi narxi qancha?`, `$${res}$ ming so‘m`, [`$${price - p}$ ming so‘m`, `$${price * (1 + p / 100)}$ ming so‘m`, `$${price * (p / 100)}$ ming so‘m`],
        [`$${price}$ ning $${p}\\%$ i: $${(price * p) / 100}$`, `$${price} - ${(price * p) / 100} = ${res}$`])
    },
    (rng) => {
      const v1 = int(rng, 40, 70), v2 = int(rng, 30, 60), t = int(rng, 2, 5)
      return mcr(rng, `Ikki shahardan bir vaqtda bir-biriga qarab ${v1} km/soat va ${v2} km/soat tezlikda ikki mashina yo‘lga chiqdi. ${t} soatda uchrashdi. Shaharlar orasi necha km?`, `$${(v1 + v2) * t}$`, [`$${Math.abs(v1 - v2) * t}$`, `$${v1 * t}$`, `$${(v1 + v2) * (t + 1)}$`],
        [`Yaqinlashish tezligi: $${v1} + ${v2} = ${v1 + v2}$ km/soat`, `$${v1 + v2}\\cdot ${t} = ${(v1 + v2) * t}$ km`])
    },
    (rng) => {
      const n = int(rng, 3, 9)
      return mcr(rng, `Muntazam ${n === 3 ? 6 : n + 3}-burchakning ichki burchaklari yig‘indisi necha gradus?`, `$${(n + 1) * 180}^\\circ$`, [`$${n * 180}^\\circ$`, `$${(n + 2) * 180}^\\circ$`, `$${(n + 3) * 360}^\\circ$`],
        [`$n$-burchak uchun yig‘indi $(n-2)\\cdot 180^\\circ$.`, `$(${n + 3} - 2)\\cdot 180^\\circ = ${(n + 1) * 180}^\\circ$`])
    },
    (rng) => {
      const k = int(rng, 2, 4)
      const n = 10 ** k
      return mcr(rng, `$1$ dan $${n}$ gacha bo‘lgan sonlar ichida nechtasi 4 ga ham, 6 ga ham bo‘linadi?`, `$${Math.floor(n / 12)}$`, [`$${Math.floor(n / 24)}$`, `$${Math.floor(n / 4) + Math.floor(n / 6)}$`, `$${Math.floor(n / 10)}$`],
        ['4 ga ham, 6 ga ham bo‘linadigan son EKUK$(4,6) = 12$ ga bo‘linadi.', `$\\lfloor ${n} / 12 \\rfloor = ${Math.floor(n / 12)}$`])
    },
  ],
})

const irnHigh = lesson({
  id: 'irn-9-11-mixed',
  title: { uz: '9–11-sinf: aralash test', ru: '9–11 классы: смешанный тест', en: 'Grades 9–11: mixed test' },
  summary: { uz: 'Funksiyalar, tenglamalar, ehtimollik.', ru: 'Функции, уравнения, вероятность.', en: 'Functions, equations, probability.' },
  minutes: 25,
  theory: [
    { type: 'rule', body: 'Ehtimollik: $P = \\frac{\\text{qulay holatlar}}{\\text{barcha holatlar}}$.' },
  ],
  practice: [
    (rng) => {
      const s = int(rng, 4, 11)
      const fav = [1, 2, 3, 4, 5, 6].flatMap((a) => [1, 2, 3, 4, 5, 6].map((b) => a + b)).filter((x) => x === s).length
      return mcr(rng, `Ikki o‘yin soqqasi tashlandi. Tushgan sonlar yig‘indisi ${s} bo‘lish ehtimolligi?`, `$\\frac{${fav}}{36}$`, [`$\\frac{${fav + 1}}{36}$`, `$\\frac{1}{${s}}$`, `$\\frac{${fav}}{12}$`],
        ['Barcha holatlar: $6 \\cdot 6 = 36$.', `Yig‘indisi ${s} bo‘lgan juftlar soni: $${fav}$`, `$P = \\frac{${fav}}{36}$`])
    },
    (rng) => {
      const a = int(rng, 2, 4), b = nonZero(rng, -5, 5)
      const x = nonZero(rng, -3, 3)
      return mcr(rng, `$f(x) = ${a}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}$ bo‘lsa, $f(f(${x}))$ ni toping.`, `$${a * (a * x + b) + b}$`, [`$${a * x + b}$`, `$${a * a * x + b}$`, `$${a * (a * x + b)}$`],
        [`$f(${x}) = ${a * x + b}$`, `$f(${a * x + b}) = ${a * (a * x + b) + b}$`])
    },
    (rng) => {
      const r1 = int(rng, 1, 6), r2 = int(rng, 1, 6)
      return inp(`$2^{2x} - ${2 ** r1 + 2 ** r2}\\cdot 2^x + ${2 ** (r1 + r2)} = 0$ tenglama ildizlari yig‘indisini toping.`, r1 + r2,
        ['$t = 2^x$ belgilash: $t^2 - ' + (2 ** r1 + 2 ** r2) + 't + ' + 2 ** (r1 + r2) + ' = 0$', `$t_1 = ${2 ** r1}$, $t_2 = ${2 ** r2}$`, `$x_1 = ${r1}$, $x_2 = ${r2}$, yig‘indi $${r1 + r2}$`],
        { hints: ['$2^{2x} = (2^x)^2$ — yangi o‘zgaruvchi kiriting.'] })
    },
    mc('Kubning nechta yoqi diagonallari kubning fazoviy diagonaliga perpendikulyar bo‘ladi? (Har bir yoqdan bitta diagonalni sanang.)', ['$0$', '$3$', '$6$', '$12$'], 2,
      ['Fazoviy diagonal $(1,1,1)$ yo‘nalishda. Yoq diagonali, masalan $(1,-1,0)$, skalyar ko‘paytmasi $0$.', 'Har bir yoqda shunday bitta diagonal bor — jami $6$ ta.']),
  ],
})

export const irnTrack: Track = {
  id: 'irn', group: 'exam', subject: 'irn',
  title: { uz: 'IRN Respublika olimpiadasi', ru: 'Республиканская олимпиада IRN', en: 'IRN National Olympiad' },
  short: 'IRN',
  description: {
    uz: '1–11-sinflar uchun. Saralash bosqichi formatida mashq: 20 ta yopiq test, 60 daqiqa, 100 ball, o‘tish bali 70.',
    ru: 'Для 1–11 классов. Тренировка в формате отборочного этапа: 20 тестов, 60 минут, 100 баллов, проходной 70.',
    en: 'For grades 1–11. Practice in the qualifying-round format: 20 multiple-choice questions, 60 minutes, 100 points, pass mark 70.',
  },
  exam: {
    questions: 20, minutes: 60, pointsPerQuestion: 5, passScore: 70,
    note: { uz: 'Saralash bosqichi formati irnolympiad.uz saytidan olingan. Superfinalda bunga qo‘shimcha 5 ta ochiq masala bo‘ladi.', ru: 'Формат отборочного этапа взят с irnolympiad.uz. В суперфинале добавляются 5 открытых задач.', en: 'Qualifying-round format from irnolympiad.uz. The superfinal adds 5 open problems.' },
  },
  units: [
    { id: 'irn-u1', title: { uz: '1–4-sinflar', ru: '1–4 классы', en: 'Grades 1–4' }, lessons: [irnPrimaryLogic] },
    { id: 'irn-u2', title: { uz: '5–8-sinflar', ru: '5–8 классы', en: 'Grades 5–8' }, lessons: [irnMiddle] },
    { id: 'irn-u3', title: { uz: '9–11-sinflar', ru: '9–11 классы', en: 'Grades 9–11' }, lessons: [irnHigh] },
  ],
}
