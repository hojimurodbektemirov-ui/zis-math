import { choices, frac, int, lin, nonZero, pick, sgn } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mc, mcr } from './helpers'

/* ======================= 7-sinf ======================= */
const linear = lesson({
  id: 'a7-linear',
  title: { uz: 'Chiziqli tenglamalar', ru: 'Линейные уравнения', en: 'Linear equations' },
  summary: { uz: '$ax + b = c$ ko‘rinishidagi tenglamalar.', ru: 'Уравнения вида $ax + b = c$.', en: 'Equations like $ax + b = c$.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: 'Tenglamaning ikkala tomoniga bir xil amalni qo‘llasak, ildiz o‘zgarmaydi. Maqsad — $x$ ni yolg‘iz qoldirish.' },
    { type: 'example', problem: '$3x - 7 = 14$', steps: ['Ikkala tomonga 7 qo‘shamiz: $3x = 21$', 'Ikkala tomonni 3 ga bo‘lamiz: $x = 7$', 'Tekshiruv: $3\\cdot 7 - 7 = 14$ ✓'] },
    { type: 'graph', caption: 'To‘g‘ri chiziq $y = ax + 2$: $a$ o‘zgarsa, og‘ish burchagi o‘zgaradi.', fn: (x, a) => a * x + 2, param: { name: 'a', min: -3, max: 3, step: 0.5, value: 1 }, formula: (a) => `y = ${a}x + 2` },
  ],
  practice: [
    (rng) => {
      const a = nonZero(rng, -9, 9), x = int(rng, -10, 10), b = int(rng, -20, 20)
      const c = a * x + b
      return inp(`$${lin(a, b)} = ${c}$`, x, [`$${a}x = ${c} ${sgn(-b)} = ${c - b}$`, `$x = ${c - b} : (${a}) = ${x}$`],
        { label: '$x =$', hints: [`Avval ${b} ni o‘ng tomonga o‘tkazing (ishorasi o‘zgaradi).`] })
    },
    (rng) => {
      const a = int(rng, 2, 7), c = int(rng, 1, a - 1), x = int(rng, -8, 8), b = int(rng, -10, 10)
      const d = a * x + b - c * x
      return inp(`$${lin(a, b)} = ${lin(c, d)}$`, x, [`$x$ li hadlarni chapga: $${a - c}x = ${d} ${sgn(-b)}$`, `$${a - c}x = ${d - b}$`, `$x = ${x}$`], { label: '$x =$' })
    },
    (rng) => {
      const age = int(rng, 8, 14), k = int(rng, 3, 4)
      return inp(`Ota o‘g‘lidan ${k} marta katta. Ikkalasining yoshlari yig‘indisi ${age * (k + 1)}. O‘g‘il necha yoshda?`, age,
        ['O‘g‘il yoshi $x$, ota yoshi $' + k + 'x$.', `$x + ${k}x = ${age * (k + 1)}$`, `$x = ${age}$`])
    },
  ],
})

const formulas = lesson({
  id: 'a7-formulas',
  title: { uz: 'Qisqa ko‘paytirish formulalari', ru: 'Формулы сокращённого умножения', en: 'Special products' },
  summary: { uz: 'Kvadratlar ayirmasi va yig‘indi kvadrati.', ru: 'Разность квадратов и квадрат суммы.', en: 'Difference of squares, square of a sum.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: '$(a+b)^2 = a^2 + 2ab + b^2$\n\n$(a-b)^2 = a^2 - 2ab + b^2$\n\n$a^2 - b^2 = (a-b)(a+b)$' },
    { type: 'example', title: 'Og‘zaki hisobda', problem: '$49 \\cdot 51$', steps: ['$= (50-1)(50+1)$', '$= 50^2 - 1^2 = 2499$'] },
  ],
  practice: [
    (rng) => {
      const n = pick(rng, [20, 30, 40, 50, 60, 70, 100]), d = int(rng, 1, 4)
      return inp(`Og‘zaki hisoblang: $${n - d} \\cdot ${n + d}$`, n * n - d * d, [`$= (${n} - ${d})(${n} + ${d})$`, `$= ${n}^2 - ${d}^2 = ${n * n} - ${d * d} = ${n * n - d * d}$`],
        { hints: ['Kvadratlar ayirmasi formulasini qo‘llang.'] })
    },
    (rng) => {
      const b = int(rng, 1, 9)
      return mcr(rng, `$(x + ${b})^2 = \\,?$`, `$x^2 + ${2 * b}x + ${b * b}$`, [`$x^2 + ${b * b}$`, `$x^2 + ${b}x + ${b * b}$`, `$x^2 + ${2 * b}x + ${2 * b}$`],
        [`$(x+${b})^2 = x^2 + 2\\cdot x \\cdot ${b} + ${b}^2 = x^2 + ${2 * b}x + ${b * b}$`])
    },
    (rng) => {
      const a = int(rng, 11, 40), b = int(rng, 1, a - 1)
      return inp(`$${a}^2 - ${b}^2 = \\,?$`, a * a - b * b, [`$= (${a} - ${b})(${a} + ${b}) = ${a - b}\\cdot ${a + b} = ${a * a - b * b}$`])
    },
  ],
})

const triangleSum = lesson({
  id: 'g7-triangle-angles',
  title: { uz: 'Uchburchak burchaklari', ru: 'Углы треугольника', en: 'Angles of a triangle' },
  summary: { uz: 'Ichki burchaklar yig‘indisi $180^\\circ$.', ru: 'Сумма углов равна $180^\\circ$.', en: 'Interior angles add to $180^\\circ$.' },
  minutes: 10,
  theory: [
    { type: 'rule', body: '$\\angle A + \\angle B + \\angle C = 180^\\circ$. Tashqi burchak unga qo‘shni bo‘lmagan ikki ichki burchak yig‘indisiga teng.' },
  ],
  practice: [
    (rng) => {
      const A = int(rng, 25, 90), B = int(rng, 20, 160 - A - 5)
      return inp('Noma’lum burchak $x$ ni toping (gradusda).', 180 - A - B, [`$x = 180^\\circ - ${A}^\\circ - ${B}^\\circ = ${180 - A - B}^\\circ$`],
        { figure: { type: 'triangle-angles', A, B, C: 'x' }, unit: '°' })
    },
    (rng) => {
      const a = int(rng, 30, 80)
      return inp(`Teng yonli uchburchakning uchidagi burchagi $${180 - 2 * a}^\\circ$. Asosdagi burchagini toping.`, a,
        ['Asosdagi burchaklar teng.', `$(180^\\circ - ${180 - 2 * a}^\\circ) : 2 = ${a}^\\circ$`], { unit: '°' })
    },
    (rng) => {
      const A = int(rng, 30, 70), B = int(rng, 30, 70)
      return inp(`Uchburchakning ikki burchagi $${A}^\\circ$ va $${B}^\\circ$. Uchinchi burchakka qo‘shni tashqi burchakni toping.`, A + B,
        ['Tashqi burchak qo‘shni bo‘lmagan ikki ichki burchak yig‘indisiga teng.', `$${A}^\\circ + ${B}^\\circ = ${A + B}^\\circ$`], { unit: '°' })
    },
  ],
})

const angles = lesson({
  id: 'g7-angles',
  title: { uz: 'Qo‘shni va vertikal burchaklar', ru: 'Смежные и вертикальные углы', en: 'Adjacent and vertical angles' },
  summary: { uz: 'Ikki to‘g‘ri chiziq kesishganda hosil bo‘ladigan burchaklar.', ru: 'Углы при пересечении двух прямых.', en: 'Angles where two lines cross.' },
  minutes: 8,
  theory: [{ type: 'rule', body: 'Qo‘shni burchaklar yig‘indisi $180^\\circ$. Vertikal burchaklar teng.' }],
  practice: [
    (rng) => {
      const a = int(rng, 20, 160)
      return inp(`Burchaklardan biri $${a}^\\circ$. Unga qo‘shni burchakni toping.`, 180 - a, [`$180^\\circ - ${a}^\\circ = ${180 - a}^\\circ$`], { unit: '°' })
    },
    (rng) => {
      const k = int(rng, 2, 5), x = 180 / (k + 1)
      if (!Number.isInteger(x)) return inp(`Qo‘shni burchaklardan biri ikkinchisidan 3 marta katta. Kichigini toping.`, 45, ['$x + 3x = 180^\\circ$', '$x = 45^\\circ$'], { unit: '°' })
      return inp(`Qo‘shni burchaklardan biri ikkinchisidan ${k} marta katta. Kichigini toping.`, x, [`$x + ${k}x = 180^\\circ$`, `$x = ${x}^\\circ$`], { unit: '°' })
    },
  ],
})

/* ======================= 8-sinf ======================= */
const sqrt = lesson({
  id: 'a8-sqrt',
  title: { uz: 'Kvadrat ildiz', ru: 'Квадратный корень', en: 'Square roots' },
  summary: { uz: 'Ildiz ostidan chiqarish va soddalashtirish.', ru: 'Вынесение множителя из-под корня.', en: 'Simplifying radicals.' },
  minutes: 12,
  theory: [
    { type: 'rule', body: '$\\sqrt{ab} = \\sqrt a \\cdot \\sqrt b$ ($a, b \\ge 0$). Masalan, $\\sqrt{72} = \\sqrt{36 \\cdot 2} = 6\\sqrt 2$.' },
  ],
  practice: [
    (rng) => {
      const n = int(rng, 2, 25)
      return inp(`$\\sqrt{${n * n}} = \\,?$`, n, [`$${n}^2 = ${n * n}$`, `Demak $\\sqrt{${n * n}} = ${n}$`])
    },
    (rng) => {
      const k = int(rng, 2, 9), m = pick(rng, [2, 3, 5, 6, 7])
      return mcr(rng, `$\\sqrt{${k * k * m}}$ ni soddalashtiring.`, `$${k}\\sqrt{${m}}$`, [`$${m}\\sqrt{${k}}$`, `$${k * m}$`, `$${k + 1}\\sqrt{${m}}$`],
        [`$${k * k * m} = ${k * k}\\cdot ${m}$`, `$\\sqrt{${k * k}\\cdot ${m}} = ${k}\\sqrt{${m}}$`])
    },
  ],
})

const quadratic = lesson({
  id: 'a8-quadratic',
  title: { uz: 'Kvadrat tenglamalar', ru: 'Квадратные уравнения', en: 'Quadratic equations' },
  summary: { uz: 'Diskriminant va Viyet teoremasi.', ru: 'Дискриминант и теорема Виета.', en: 'The discriminant and Vieta’s formulas.' },
  minutes: 20,
  theory: [
    { type: 'rule', title: 'Diskriminant', body: '$ax^2 + bx + c = 0$ uchun $D = b^2 - 4ac$, $x_{1,2} = \\frac{-b \\pm \\sqrt D}{2a}$.' },
    { type: 'rule', title: 'Viyet teoremasi', body: '$x^2 + px + q = 0$ bo‘lsa, $x_1 + x_2 = -p$, $x_1 x_2 = q$.' },
    { type: 'graph', caption: 'Parabola $y = x^2 - a$: $a > 0$ da ikki ildiz, $a = 0$ da bitta, $a < 0$ da ildiz yo‘q.', fn: (x, a) => x * x - a, param: { name: 'a', min: -3, max: 5, step: 1, value: 4 }, formula: (a) => `y = x^2 ${a >= 0 ? '-' : '+'} ${Math.abs(a)}` },
  ],
  practice: [
    (rng) => {
      const r1 = int(rng, -9, 9), r2 = int(rng, -9, 9)
      const p = -(r1 + r2), q = r1 * r2
      const big = Math.max(r1, r2)
      return inp(`$x^2 ${sgn(p)}x ${sgn(q)} = 0$. Katta ildizni toping.`, big,
        [`Viyet: $x_1 + x_2 = ${-p}$, $x_1 x_2 = ${q}$`, `Ildizlar: $${r1}$ va $${r2}$`, `Katta ildiz: $${big}$`],
        { label: '$x_{\\max} =$', hints: [`Ko‘paytmasi ${q}, yig‘indisi ${-p} bo‘lgan ikki sonni qidiring.`] })
    },
    (rng) => {
      const a = int(rng, 1, 3), b = int(rng, -8, 8), c = int(rng, -6, 6)
      const D = b * b - 4 * a * c
      const n = D > 0 ? '2' : D === 0 ? '1' : '0'
      return mc(`$${a === 1 ? '' : a}x^2 ${sgn(b)}x ${sgn(c)} = 0$ tenglama nechta haqiqiy ildizga ega?`, ['$0$', '$1$', '$2$'], ['0', '1', '2'].indexOf(n),
        [`$D = (${b})^2 - 4\\cdot ${a}\\cdot (${c}) = ${D}$`, D > 0 ? '$D > 0$ — ikki ildiz' : D === 0 ? '$D = 0$ — bitta ildiz' : '$D < 0$ — haqiqiy ildiz yo‘q'])
    },
  ],
})

const pythagoras = lesson({
  id: 'g8-pythagoras',
  title: { uz: 'Pifagor teoremasi', ru: 'Теорема Пифагора', en: 'Pythagorean theorem' },
  summary: { uz: 'To‘g‘ri burchakli uchburchak tomonlari.', ru: 'Стороны прямоугольного треугольника.', en: 'Sides of a right triangle.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: '$a^2 + b^2 = c^2$, bunda $c$ — gipotenuza (to‘g‘ri burchak qarshisidagi tomon).' },
    { type: 'text', body: 'Pifagor uchliklarini yod oling: $(3,4,5)$, $(5,12,13)$, $(8,15,17)$, $(7,24,25)$. Ularning karralari ham uchlik bo‘ladi.' },
  ],
  practice: [
    (rng) => {
      const [a, b, c] = pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]])
      return inp('Gipotenuza $c$ ni toping.', c, [`$c^2 = ${a}^2 + ${b}^2 = ${a * a + b * b}$`, `$c = ${c}$`], { figure: { type: 'right-triangle', a, b, c: 'c' } })
    },
    (rng) => {
      const [a, b, c] = pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [12, 16, 20]])
      return inp('Katet $x$ ni toping.', a, [`$x^2 = ${c}^2 - ${b}^2 = ${c * c - b * b}$`, `$x = ${a}$`], { figure: { type: 'right-triangle', a: 'x', b, c } })
    },
    (rng) => {
      const k = int(rng, 1, 4)
      return inp(`To‘g‘ri to‘rtburchakning tomonlari ${3 * k} va ${4 * k}. Diagonalini toping.`, 5 * k, [`$d^2 = ${3 * k}^2 + ${4 * k}^2 = ${25 * k * k}$`, `$d = ${5 * k}$`])
    },
  ],
})

const areas = lesson({
  id: 'g8-areas',
  title: { uz: 'Ko‘pburchaklar yuzi', ru: 'Площади многоугольников', en: 'Areas of polygons' },
  summary: { uz: 'Uchburchak, parallelogramm, trapetsiya.', ru: 'Треугольник, параллелограмм, трапеция.', en: 'Triangles, parallelograms, trapezoids.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: 'Uchburchak: $S = \\frac12 a h$. Parallelogramm: $S = a h$. Trapetsiya: $S = \\frac{a+b}{2} h$.' },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 3, 20), h = 2 * int(rng, 1, 8)
      return inp(`Uchburchak asosi ${a}, balandligi ${h}. Yuzini toping.`, (a * h) / 2, [`$S = \\frac12 \\cdot ${a} \\cdot ${h} = ${(a * h) / 2}$`])
    },
    (rng) => {
      const a = int(rng, 4, 15), b = int(rng, 2, 12), h = 2 * int(rng, 1, 6)
      return inp(`Trapetsiya asoslari ${a} va ${b}, balandligi ${h}. Yuzini toping.`, ((a + b) * h) / 2, [`$S = \\frac{${a} + ${b}}{2}\\cdot ${h} = ${((a + b) * h) / 2}$`])
    },
  ],
})

/* ======================= 9-sinf ======================= */
const progression = lesson({
  id: 'a9-progression',
  title: { uz: 'Arifmetik va geometrik progressiya', ru: 'Арифметическая и геометрическая прогрессии', en: 'Arithmetic and geometric sequences' },
  summary: { uz: '$n$-had va yig‘indi formulalari.', ru: 'Формулы $n$-го члена и суммы.', en: 'Formulas for the $n$-th term and sum.' },
  minutes: 18,
  theory: [
    { type: 'rule', title: 'Arifmetik', body: '$a_n = a_1 + (n-1)d$, $S_n = \\frac{(a_1 + a_n)n}{2}$' },
    { type: 'rule', title: 'Geometrik', body: '$b_n = b_1 q^{n-1}$' },
    { type: 'example', title: 'Gauss usuli', problem: '$1 + 2 + \\dots + 100$', steps: ['Chetdan juftlab: $1+100 = 2+99 = \\dots = 101$', '50 ta juft: $50 \\cdot 101 = 5050$'] },
  ],
  practice: [
    (rng) => {
      const a1 = int(rng, -10, 15), d = nonZero(rng, -5, 7), n = int(rng, 5, 30)
      return inp(`Arifmetik progressiyada $a_1 = ${a1}$, $d = ${d}$. $a_{${n}}$ ni toping.`, a1 + (n - 1) * d,
        [`$a_{${n}} = ${a1} + ${n - 1}\\cdot (${d}) = ${a1 + (n - 1) * d}$`])
    },
    (rng) => {
      const n = pick(rng, [10, 20, 40, 50, 60, 100])
      return inp(`$1 + 2 + 3 + \\dots + ${n}$ yig‘indini toping.`, (n * (n + 1)) / 2, [`$S = \\frac{(1 + ${n})\\cdot ${n}}{2} = ${(n * (n + 1)) / 2}$`])
    },
    (rng) => {
      const b1 = int(rng, 1, 5), q = pick(rng, [2, 3, -2]), n = int(rng, 3, 6)
      return inp(`Geometrik progressiyada $b_1 = ${b1}$, $q = ${q}$. $b_{${n}}$ ni toping.`, b1 * q ** (n - 1), [`$b_{${n}} = ${b1}\\cdot (${q})^{${n - 1}} = ${b1 * q ** (n - 1)}$`])
    },
  ],
})

const inequalities = lesson({
  id: 'a9-inequalities',
  title: { uz: 'Tengsizliklar', ru: 'Неравенства', en: 'Inequalities' },
  summary: { uz: 'Chiziqli tengsizlik va oraliqlar.', ru: 'Линейные неравенства и промежутки.', en: 'Linear inequalities and intervals.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: 'Tengsizlikni manfiy songa ko‘paytirsak yoki bo‘lsak, belgi teskarisiga o‘zgaradi: $-2x > 6 \\Rightarrow x < -3$.' },
  ],
  practice: [
    (rng) => {
      const a = nonZero(rng, -6, 6), x = int(rng, -8, 8), b = int(rng, -10, 10)
      const c = a * x + b
      const sign = a > 0 ? '>' : '<'
      const correct = `$x ${sign} ${x}$`
      const { choices: ch, answer } = choices(rng, correct, [`$x ${a > 0 ? '<' : '>'} ${x}$`, `$x ${sign} ${-x === x ? x + 1 : -x}$`, `$x ${sign} ${x + 1}$`])
      return mc(`$${lin(a, b)} > ${c}$ tengsizlikni yeching.`, ch, answer,
        [`$${a}x > ${c - b}$`, a < 0 ? `Manfiy songa bo‘lamiz — belgi almashadi: $x < ${x}$` : `$x > ${x}$`])
    },
    (rng) => {
      const lo = int(rng, -5, 2), hi = int(rng, lo + 2, lo + 8)
      return inp(`$${lo} < x \\le ${hi}$ oraliqda nechta butun son bor?`, hi - lo, [`Butun sonlar: $${lo + 1}, \\dots, ${hi}$`, `Soni: $${hi} - (${lo}) = ${hi - lo}$`])
    },
  ],
})

const vectors = lesson({
  id: 'g9-vectors',
  title: { uz: 'Koordinatalar va vektorlar', ru: 'Координаты и векторы', en: 'Coordinates and vectors' },
  summary: { uz: 'Vektor uzunligi va masofa formulasi.', ru: 'Длина вектора и расстояние.', en: 'Vector length and distance.' },
  minutes: 15,
  theory: [
    { type: 'rule', body: '$\\vec a(x; y)$ uzunligi $|\\vec a| = \\sqrt{x^2 + y^2}$. $A(x_1;y_1)$ va $B(x_2;y_2)$ orasidagi masofa $\\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$.' },
  ],
  practice: [
    (rng) => {
      const [a, b, c] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]])
      const sx = pick(rng, [1, -1]), sy = pick(rng, [1, -1])
      return inp(`$\\vec a(${sx * a}; ${sy * b})$ vektor uzunligini toping.`, c, [`$|\\vec a| = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${c * c}} = ${c}$`])
    },
    (rng) => {
      const x1 = int(rng, -5, 5), y1 = int(rng, -5, 5)
      const [a, b, c] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13]])
      return inp(`$A(${x1}; ${y1})$ va $B(${x1 + a}; ${y1 + b})$ nuqtalar orasidagi masofani toping.`, c, [`$\\Delta x = ${a}$, $\\Delta y = ${b}$`, `$AB = \\sqrt{${a * a} + ${b * b}} = ${c}$`])
    },
  ],
})

const circleLesson = lesson({
  id: 'g9-circle',
  title: { uz: 'Aylana uzunligi va doira yuzi', ru: 'Длина окружности и площадь круга', en: 'Circumference and area of a circle' },
  summary: { uz: '$C = 2\\pi r$, $S = \\pi r^2$.', ru: '$C = 2\\pi r$, $S = \\pi r^2$.', en: '$C = 2\\pi r$, $S = \\pi r^2$.' },
  minutes: 10,
  theory: [{ type: 'rule', body: 'Javobni $\\pi$ orqali yozish uchun faqat koeffitsientni kiriting: $S = 25\\pi$ bo‘lsa, $25$ deb yozing.' }],
  practice: [
    (rng) => {
      const r = int(rng, 2, 12)
      return inp('Doira yuzi $S = k\\pi$. $k$ ni toping.', r * r, [`$S = \\pi r^2 = \\pi \\cdot ${r}^2 = ${r * r}\\pi$`], { figure: { type: 'circle', r }, label: '$k =$' })
    },
    (rng) => {
      const r = int(rng, 2, 12)
      return inp('Aylana uzunligi $C = k\\pi$. $k$ ni toping.', 2 * r, [`$C = 2\\pi r = ${2 * r}\\pi$`], { figure: { type: 'circle', r }, label: '$k =$' })
    },
  ],
})

/* ======================= 10-sinf ======================= */
const trig = lesson({
  id: 'a10-trig',
  title: { uz: 'Trigonometrik funksiyalar', ru: 'Тригонометрические функции', en: 'Trigonometric functions' },
  summary: { uz: 'Asosiy burchaklar qiymatlari va asosiy ayniyat.', ru: 'Значения для основных углов и основное тождество.', en: 'Key angle values and the main identity.' },
  minutes: 18,
  theory: [
    { type: 'rule', body: '$\\sin^2\\alpha + \\cos^2\\alpha = 1$. $\\sin 30^\\circ = \\frac12$, $\\sin 45^\\circ = \\frac{\\sqrt2}{2}$, $\\sin 60^\\circ = \\frac{\\sqrt3}{2}$.' },
    { type: 'graph', caption: '$y = a\\sin x$: $a$ amplitudani o‘zgartiradi.', fn: (x, a) => a * Math.sin(x), param: { name: 'a', min: 0.5, max: 4, step: 0.5, value: 2 }, xRange: [-7, 7], yRange: [-5, 5], formula: (a) => `y = ${a}\\sin x` },
  ],
  practice: [
    (rng) => {
      const items: [string, string, string[]][] = [
        ['\\sin 30^\\circ', '\\frac12', ['\\frac{\\sqrt3}{2}', '\\frac{\\sqrt2}{2}', '1']],
        ['\\cos 60^\\circ', '\\frac12', ['\\frac{\\sqrt3}{2}', '0', '1']],
        ['\\sin 60^\\circ', '\\frac{\\sqrt3}{2}', ['\\frac12', '\\frac{\\sqrt2}{2}', '\\sqrt3']],
        ['\\tan 45^\\circ', '1', ['0', '\\sqrt3', '\\frac{\\sqrt3}{3}']],
        ['\\cos 0^\\circ', '1', ['0', '-1', '\\frac12']],
        ['\\sin 90^\\circ', '1', ['0', '\\frac12', '-1']],
        ['\\tan 60^\\circ', '\\sqrt3', ['\\frac{\\sqrt3}{3}', '1', '\\frac{\\sqrt3}{2}']],
      ]
      const [q, a, ds] = pick(rng, items)
      return mcr(rng, `$${q} = \\,?$`, `$${a}$`, ds.map((d) => `$${d}$`), ['Birlik aylanani yoki maxsus uchburchaklarni ($30^\\circ$-$60^\\circ$-$90^\\circ$, $45^\\circ$-$45^\\circ$-$90^\\circ$) eslang.', `$${q} = ${a}$`])
    },
    (rng) => {
      const [s, c] = pick(rng, [[3, 4], [4, 3], [5, 12], [12, 5], [8, 15]])
      const h = Math.sqrt(s * s + c * c)
      return mcr(rng, `$\\alpha$ — o‘tkir burchak, $\\sin\\alpha = \\frac{${s}}{${h}}$. $\\cos\\alpha = \\,?$`, `$${frac(c, h)}$`, [`$${frac(s, c)}$`, `$${frac(h - s, h)}$`, `$${frac(c, s)}$`],
        [`$\\cos^2\\alpha = 1 - \\frac{${s * s}}{${h * h}} = \\frac{${c * c}}{${h * h}}$`, `O‘tkir burchakda $\\cos\\alpha > 0$: $\\cos\\alpha = ${frac(c, h)}$`])
    },
  ],
})

const logs = lesson({
  id: 'a10-logarithms',
  title: { uz: 'Logarifmlar', ru: 'Логарифмы', en: 'Logarithms' },
  summary: { uz: 'Ta’rif va xossalar.', ru: 'Определение и свойства.', en: 'Definition and properties.' },
  minutes: 18,
  theory: [
    { type: 'rule', body: '$\\log_a b = c \\iff a^c = b$. $\\log_a(xy) = \\log_a x + \\log_a y$, $\\log_a x^k = k\\log_a x$.' },
  ],
  practice: [
    (rng) => {
      const a = pick(rng, [2, 3, 5, 10]), c = int(rng, 1, a === 2 ? 8 : 4)
      return inp(`$\\log_{${a}} ${a ** c} = \\,?$`, c, [`$${a}^{${c}} = ${a ** c}$`, `Demak javob $${c}$`])
    },
    (rng) => {
      const a = pick(rng, [2, 3]), x = int(rng, 1, 4), y = int(rng, 1, 4)
      return inp(`$\\log_{${a}} ${a ** x} + \\log_{${a}} ${a ** y} = \\,?$`, x + y, [`$= \\log_{${a}}(${a ** x}\\cdot ${a ** y}) = \\log_{${a}} ${a ** (x + y)} = ${x + y}$`])
    },
    (rng) => {
      const a = pick(rng, [2, 3, 5]), c = int(rng, 2, 4)
      return inp(`$\\log_{${a}} x = ${c}$. $x$ ni toping.`, a ** c, [`$x = ${a}^{${c}} = ${a ** c}$`], { label: '$x =$' })
    },
  ],
})

const solids = lesson({
  id: 'g10-solids',
  title: { uz: 'Fazodagi jismlar: kub va parallelepiped', ru: 'Куб и параллелепипед', en: 'Cubes and boxes' },
  summary: { uz: 'Hajm, sirt va fazoviy diagonal.', ru: 'Объём, поверхность, диагональ.', en: 'Volume, surface area and space diagonal.' },
  minutes: 15,
  theory: [{ type: 'rule', body: 'To‘g‘ri burchakli parallelepiped: $V = abc$, $S = 2(ab + bc + ca)$, $d = \\sqrt{a^2 + b^2 + c^2}$.' }],
  practice: [
    (rng) => {
      const a = int(rng, 2, 9), b = int(rng, 2, 9), c = int(rng, 2, 9)
      return inp(`O‘lchamlari ${a}, ${b}, ${c} bo‘lgan parallelepiped hajmini toping.`, a * b * c, [`$V = ${a}\\cdot ${b}\\cdot ${c} = ${a * b * c}$`])
    },
    (rng) => {
      const [a, b, c, d] = pick(rng, [[1, 2, 2, 3], [2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9]])
      return inp(`O‘lchamlari ${a}, ${b}, ${c} bo‘lgan parallelepipedning diagonalini toping.`, d, [`$d = \\sqrt{${a * a} + ${b * b} + ${c * c}} = \\sqrt{${d * d}} = ${d}$`])
    },
  ],
})

/* ======================= 11-sinf ======================= */
const derivative = lesson({
  id: 'a11-derivative',
  title: { uz: 'Hosila', ru: 'Производная', en: 'Derivatives' },
  summary: { uz: 'Darajali funksiya hosilasi va urinma og‘ishi.', ru: 'Производная степени и наклон касательной.', en: 'Power rule and slope of a tangent.' },
  minutes: 20,
  theory: [
    { type: 'rule', body: '$(x^n)\' = n x^{n-1}$, $(c\\cdot f)\' = c f\'$, $(f + g)\' = f\' + g\'$.' },
    { type: 'text', body: '$f\'(x_0)$ — grafikka $x_0$ nuqtada o‘tkazilgan urinmaning burchak koeffitsienti.' },
    { type: 'graph', caption: '$y = x^3 - a x$: $a$ oshsa, funksiyada ikki ekstremum paydo bo‘ladi (bu yerda $y\' = 0$).', fn: (x, a) => x ** 3 - a * x, param: { name: 'a', min: -2, max: 6, step: 1, value: 3 }, xRange: [-4, 4], yRange: [-8, 8], formula: (a) => `y = x^3 ${a >= 0 ? '-' : '+'} ${Math.abs(a)}x` },
  ],
  practice: [
    (rng) => {
      const a = nonZero(rng, -5, 5), n = int(rng, 2, 5), b = int(rng, -9, 9), x0 = int(rng, -2, 2)
      const val = a * n * x0 ** (n - 1) + b
      return inp(`$f(x) = ${a}x^{${n}} ${sgn(b)}x$. $f'(${x0})$ ni toping.`, val,
        [`$f'(x) = ${a * n}x^{${n - 1}} ${sgn(b)}$`, `$f'(${x0}) = ${a * n}\\cdot (${x0})^{${n - 1}} ${sgn(b)} = ${val}$`], { hints: ['Darajali funksiya hosilasi: $(x^n)\' = nx^{n-1}$.'] })
    },
    (rng) => {
      const r = int(rng, -5, 5), c = int(rng, -5, 5)
      return inp(`$f(x) = x^2 ${sgn(-2 * r)}x ${sgn(c)}$ funksiya qaysi $x$ da eng kichik qiymatga erishadi?`, r,
        [`$f'(x) = 2x ${sgn(-2 * r)} = 0$`, `$x = ${r}$`], { label: '$x =$' })
    },
  ],
})

const integral = lesson({
  id: 'a11-integral',
  title: { uz: 'Boshlang‘ich funksiya va integral', ru: 'Первообразная и интеграл', en: 'Antiderivatives and integrals' },
  summary: { uz: 'Nyuton–Leybnits formulasi.', ru: 'Формула Ньютона–Лейбница.', en: 'The Newton–Leibniz formula.' },
  minutes: 20,
  theory: [
    { type: 'rule', body: '$\\int x^n dx = \\frac{x^{n+1}}{n+1} + C$, $\\int_a^b f(x)dx = F(b) - F(a)$.' },
  ],
  practice: [
    (rng) => {
      const k = int(rng, 1, 4), b = int(rng, 1, 3)
      const val = k * b * b
      return inp(`$\\int_0^{${b}} ${2 * k === 1 ? '' : 2 * k}x\\,dx = \\,?$`, val, [`Boshlang‘ich: $F(x) = ${k === 1 ? '' : k}x^2$`, `$F(${b}) - F(0) = ${val}$`])
    },
    (rng) => {
      const b = int(rng, 1, 3)
      return inp(`$\\int_0^{${b}} 3x^2\\,dx = \\,?$`, b ** 3, ['$F(x) = x^3$', `$${b}^3 - 0 = ${b ** 3}$`])
    },
  ],
})

const volumes = lesson({
  id: 'g11-volumes',
  title: { uz: 'Silindr, konus va shar hajmi', ru: 'Объёмы цилиндра, конуса и шара', en: 'Volumes of cylinders, cones and spheres' },
  summary: { uz: 'Aylanish jismlari.', ru: 'Тела вращения.', en: 'Solids of revolution.' },
  minutes: 15,
  theory: [{ type: 'rule', body: 'Silindr: $V = \\pi r^2 h$. Konus: $V = \\frac13 \\pi r^2 h$. Shar: $V = \\frac43 \\pi r^3$. Javobni $k\\pi$ ko‘rinishida kiriting.' }],
  practice: [
    (rng) => {
      const r = int(rng, 1, 6), h = int(rng, 2, 10)
      return inp(`Silindr: $r = ${r}$, $h = ${h}$. $V = k\\pi$, $k = \\,?$`, r * r * h, [`$V = \\pi\\cdot ${r}^2 \\cdot ${h} = ${r * r * h}\\pi$`], { label: '$k =$' })
    },
    (rng) => {
      const r = int(rng, 1, 6), h = 3 * int(rng, 1, 4)
      return inp(`Konus: $r = ${r}$, $h = ${h}$. $V = k\\pi$, $k = \\,?$`, (r * r * h) / 3, [`$V = \\frac13 \\pi \\cdot ${r * r}\\cdot ${h} = ${(r * r * h) / 3}\\pi$`], { label: '$k =$' })
    },
    (rng) => {
      const r = 3 * int(rng, 1, 2)
      return inp(`Shar: $r = ${r}$. $V = k\\pi$, $k = \\,?$`, (4 * r ** 3) / 3, [`$V = \\frac43\\pi\\cdot ${r}^3 = ${(4 * r ** 3) / 3}\\pi$`], { label: '$k =$' })
    },
  ],
})

const u = (id: string, subj: 'alg' | 'geo', lessons: ReturnType<typeof lesson>[]) => ({
  id,
  title: subj === 'alg' ? { uz: 'Algebra', ru: 'Алгебра', en: 'Algebra' } : { uz: 'Geometriya', ru: 'Геометрия', en: 'Geometry' },
  lessons,
})

const gradeTrack = (n: number, desc: { uz: string; ru: string; en: string }, alg: ReturnType<typeof lesson>[], geo: ReturnType<typeof lesson>[]): Track => ({
  id: `g${n}`, group: 'high', grade: n, subject: 'algebra',
  title: { uz: `${n}-sinf algebra va geometriya`, ru: `Алгебра и геометрия, ${n} класс`, en: `Grade ${n} algebra and geometry` },
  short: String(n), description: desc, units: [u(`g${n}a`, 'alg', alg), u(`g${n}g`, 'geo', geo)],
})

export const highTracks: Track[] = [
  gradeTrack(7, { uz: 'Chiziqli tenglamalar, formulalar, burchaklar.', ru: 'Линейные уравнения, формулы, углы.', en: 'Linear equations, identities, angles.' }, [linear, formulas], [triangleSum, angles]),
  gradeTrack(8, { uz: 'Ildizlar, kvadrat tenglamalar, Pifagor, yuzalar.', ru: 'Корни, квадратные уравнения, Пифагор, площади.', en: 'Roots, quadratics, Pythagoras, areas.' }, [sqrt, quadratic], [pythagoras, areas]),
  gradeTrack(9, { uz: 'Progressiyalar, tengsizliklar, vektorlar, aylana.', ru: 'Прогрессии, неравенства, векторы, окружность.', en: 'Sequences, inequalities, vectors, circles.' }, [progression, inequalities], [vectors, circleLesson]),
  gradeTrack(10, { uz: 'Trigonometriya, logarifmlar, stereometriya.', ru: 'Тригонометрия, логарифмы, стереометрия.', en: 'Trigonometry, logarithms, solid geometry.' }, [trig, logs], [solids]),
  gradeTrack(11, { uz: 'Hosila, integral, aylanish jismlari.', ru: 'Производная, интеграл, тела вращения.', en: 'Derivatives, integrals, solids of revolution.' }, [derivative, integral], [volumes]),
]
