import { int, pick } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mc, mcr } from './helpers'

const parity = lesson({
  id: 'ol-parity',
  title: { uz: 'Juft-toqlik va invariantlar', ru: 'Чётность и инварианты', en: 'Parity and invariants' },
  summary: { uz: 'O‘zgarmaydigan miqdorni topib, “mumkin emas”ni isbotlash.', ru: 'Найти то, что не меняется, и доказать «невозможно».', en: 'Find what never changes to prove “impossible”.' },
  minutes: 20,
  theory: [
    { type: 'text', body: 'Invariant — jarayon davomida o‘zgarmaydigan xossa. Agar boshlang‘ich va oxirgi holatda invariant har xil bo‘lsa, o‘tish mumkin emas.' },
    { type: 'example', problem: 'Doskada $1, 2, \\dots, 10$ yozilgan. Har qadamda ikki sonni o‘chirib, ularning ayirmasini yozamiz. Oxirida $0$ qolishi mumkinmi?', steps: [
      'Barcha sonlar yig‘indisining juft-toqligini kuzatamiz.', '$a$ va $b$ o‘rniga $a-b$ yozsak, yig‘indi $2b$ ga kamayadi — juft-toqlik saqlanadi.',
      'Boshida yig‘indi $55$ — toq. Demak oxirgi son ham toq, $0$ bo‘la olmaydi.'] },
  ],
  practice: [
    mc('Shaxmat taxtasining ikki qarama-qarshi burchak kataklari kesib olindi. Qolgan 62 katakni 31 ta domino ($1\\times 2$) bilan qoplash mumkinmi?', ['Mumkin', 'Mumkin emas', 'Faqat bitta usulda'], 1,
      ['Har bir domino bitta oq va bitta qora katakni yopadi.', 'Qarama-qarshi burchaklar bir xil rangda — demak 30 ta bir rang va 32 ta boshqa rang qoladi.', 'Teng bo‘lmagani uchun qoplash mumkin emas.'],
      { hints: ['Kataklarni ranglab ko‘ring.'] }),
    (rng) => {
      const n = int(rng, 5, 14), total = (n * (n + 1)) / 2
      return mc(`$1, 2, \\dots, ${n}$ sonlari oldiga “+” yoki “−” qo‘yib, yig‘indini $0$ ga tenglashtirish mumkinmi?`, ['Mumkin', 'Mumkin emas'], total % 2 === 0 ? 0 : 1,
        [`Ishoralar qanday bo‘lmasin, natijaning juft-toqligi $1+2+\\dots+${n} = ${total}$ bilan bir xil.`, total % 2 === 0 ? 'Yig‘indi juft — tanlov mavjud (masalan, juftlab ayirish orqali).' : 'Yig‘indi toq, $0$ esa juft — mumkin emas.'])
    },
    mc('Stolda 7 ta tanga hammasi “gerb” tomoni bilan yotibdi. Har qadamda istalgan 2 ta tangani ag‘darish mumkin. Hammasini “raqam” tomonga keltirish mumkinmi?', ['Mumkin', 'Mumkin emas'], 1,
      ['“Raqam” tomondagi tangalar soni har qadamda $-2$, $0$ yoki $+2$ ga o‘zgaradi — juft-toqligi saqlanadi.', 'Boshida 0 (juft), maqsad 7 (toq). Mumkin emas.']),
  ],
})

const pigeonhole = lesson({
  id: 'ol-pigeonhole',
  title: { uz: 'Dirixle prinsipi', ru: 'Принцип Дирихле', en: 'The pigeonhole principle' },
  summary: { uz: '$n+1$ ta quyon $n$ ta katakda — qaysidir katakda kamida ikkitasi.', ru: '$n+1$ кролик в $n$ клетках.', en: '$n+1$ pigeons in $n$ holes.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: 'Agar $kn + 1$ ta narsa $n$ ta qutiga joylansa, qaysidir qutida kamida $k+1$ ta narsa bo‘ladi.' },
  ],
  practice: [
    (rng) => {
      const colors = int(rng, 3, 6), want = int(rng, 2, 4)
      return inp(`Qutida ${colors} xil rangli paypoqlar ko‘p. Qorong‘ida kamida nechta paypoq olsak, albatta bir xil rangdagi ${want} tasi bo‘ladi?`, colors * (want - 1) + 1,
        [`Eng yomon holat: har rangdan ${want - 1} tadan — jami $${colors * (want - 1)}$ ta.`, `Yana bittasi albatta ${want}-chisini beradi: $${colors * (want - 1) + 1}$`])
    },
    (rng) => {
      const n = pick(rng, [367, 400, 1000])
      return mc(`Maktabda ${n} o‘quvchi bor. Albatta tug‘ilgan kuni (oy va kun) bir xil bo‘lgan ikki o‘quvchi topiladimi?`, ['Ha, albatta', 'Yo‘q, kafolat yo‘q'], 0,
        ['Yilda ko‘pi bilan 366 kun bor.', `${n} > 366, demak Dirixle prinsipiga ko‘ra ha.`])
    },
  ],
})

const modular = lesson({
  id: 'ol-modular',
  title: { uz: 'Qoldiqlar arifmetikasi', ru: 'Арифметика остатков', en: 'Modular arithmetic' },
  summary: { uz: 'Oxirgi raqam va bo‘linish masalalari.', ru: 'Последняя цифра и делимость.', en: 'Last digits and divisibility.' },
  minutes: 20,
  theory: [
    { type: 'rule', body: 'Oxirgi raqam — 10 ga bo‘lgandagi qoldiq. Darajalarning oxirgi raqamlari davriy takrorlanadi: $2^n$: $2, 4, 8, 6, 2, \\dots$' },
    { type: 'example', problem: '$7^{2026}$ ning oxirgi raqami', steps: ['$7^n$ oxirgi raqamlari: $7, 9, 3, 1$ — davr 4.', '$2026 = 4\\cdot 506 + 2$', 'Ikkinchi o‘rindagi: $9$'] },
  ],
  practice: [
    (rng) => {
      const base = pick(rng, [2, 3, 7, 8, 9]), e = int(rng, 20, 2030)
      const cyc: number[] = []
      let v = base % 10
      while (!cyc.includes(v)) { cyc.push(v); v = (v * base) % 10 }
      const ans = cyc[(e - 1) % cyc.length]
      return inp(`$${base}^{${e}}$ sonining oxirgi raqamini toping.`, ans,
        [`Oxirgi raqamlar davri: $${cyc.join(', ')}$ (uzunligi ${cyc.length})`, `$${e}$-daraja davrdagi ${((e - 1) % cyc.length) + 1}-o‘ringa to‘g‘ri keladi.`, `Javob: $${ans}$`],
        { hints: [`${base} ning dastlabki bir nechta darajasini yozib, oxirgi raqamlarni kuzating.`] })
    },
    (rng) => {
      const m = pick(rng, [3, 9]), a = int(rng, 100000, 999999)
      return inp(`$${a}$ ni ${m} ga bo‘lgandagi qoldiqni toping.`, a % m, [`Raqamlar yig‘indisi: $${String(a).split('').join('+')} = ${String(a).split('').reduce((s, d) => s + Number(d), 0)}$`, `Uni ${m} ga bo‘lgandagi qoldiq: $${a % m}$`],
        { hints: [`${m} ga bo‘linish belgisi raqamlar yig‘indisiga bog‘liq.`] })
    },
  ],
})

const combinatorics = lesson({
  id: 'ol-combinatorics',
  title: { uz: 'Kombinatorika asoslari', ru: 'Основы комбинаторики', en: 'Counting basics' },
  summary: { uz: 'Ko‘paytirish qoidasi, o‘rin almashtirish, guruhlash.', ru: 'Правило произведения, перестановки, сочетания.', en: 'Product rule, permutations, combinations.' },
  minutes: 20,
  theory: [
    { type: 'rule', body: '$n! = 1\\cdot 2 \\cdots n$; $C_n^k = \\frac{n!}{k!(n-k)!}$ — $n$ tadan $k$ tasini tanlash usullari.' },
  ],
  practice: [
    (rng) => {
      const n = int(rng, 4, 8)
      const f = Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1)
      return inp(`${n} kishi bir qatorga necha xil usulda turishi mumkin?`, f, [`Birinchi o‘ringa ${n}, ikkinchisiga ${n - 1}, ... tanlov.`, `$${n}! = ${f}$`])
    },
    (rng) => {
      const n = int(rng, 5, 10)
      return inp(`Turnirda ${n} jamoa bor, har biri boshqasi bilan bir martadan o‘ynaydi. Jami nechta o‘yin?`, (n * (n - 1)) / 2, [`$C_{${n}}^2 = \\frac{${n}\\cdot ${n - 1}}{2} = ${(n * (n - 1)) / 2}$`])
    },
    (rng) => {
      const d = int(rng, 3, 5)
      return mcr(rng, `${d} xonali sonlar ichida barcha raqamlari toq bo‘lganlari nechta?`, `$${5 ** d}$`, [`$${5 ** (d - 1) * 4}$`, `$${9 * 10 ** (d - 1)}$`, `$${5 * d}$`],
        ['Har bir xonaga 5 ta toq raqam (1, 3, 5, 7, 9) qo‘yish mumkin.', `$5^{${d}} = ${5 ** d}$`])
    },
  ],
})

export const olympiadTrack: Track = {
  id: 'olympiad', group: 'exam', subject: 'olympiad',
  title: { uz: 'Olimpiadaga tayyorgarlik', ru: 'Подготовка к олимпиадам', en: 'Olympiad preparation' },
  short: { uz: 'Olimpiada', ru: 'Олимпиада', en: 'Olympiad' },
  description: {
    uz: 'Fikrlashga o‘rgatadigan mavzular: invariantlar, Dirixle, qoldiqlar, kombinatorika. Tuman, viloyat va respublika bosqichlari uchun.',
    ru: 'Темы, которые учат думать: инварианты, Дирихле, остатки, комбинаторика.',
    en: 'Topics that train thinking: invariants, pigeonhole, remainders, counting.',
  },
  units: [
    { id: 'olu1', title: { uz: 'Mantiq va isbot', ru: 'Логика и доказательство', en: 'Logic and proof' }, lessons: [parity, pigeonhole] },
    { id: 'olu2', title: { uz: 'Sonlar va sanash', ru: 'Числа и подсчёт', en: 'Numbers and counting' }, lessons: [modular, combinatorics] },
  ],
}
