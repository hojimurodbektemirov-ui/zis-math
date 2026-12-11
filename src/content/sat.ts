import { int, lin, nonZero, pick, sgn } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mcr } from './helpers'

const en = 'en' as const

const linearEq = lesson({
  id: 'sat-linear', contentLang: en,
  title: 'Linear equations and inequalities',
  summary: 'The highest-frequency SAT topic: solve, rearrange, interpret.',
  minutes: 15,
  theory: [
    { type: 'text', body: 'On the Digital SAT, about a third of math questions are Algebra. Most are one linear equation, a system, or a linear model in words.' },
    { type: 'rule', title: 'Strategy', body: 'Isolate the variable the question asks for — not always $x$. If asked for $3x + 2$, find that expression directly.' },
    { type: 'example', problem: 'If $4x - 9 = 3x + 5$, what is $2x$?', steps: ['Subtract $3x$: $x - 9 = 5$', '$x = 14$', '$2x = 28$'] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 2, 9), x = int(rng, -10, 12), b = int(rng, -15, 15), k = int(rng, 2, 5)
      const c = a * x + b
      return inp(`If $${lin(a, b)} = ${c}$, what is the value of $${k}x$?`, k * x,
        [`$${a}x = ${c - b}$`, `$x = ${x}$`, `$${k}x = ${k * x}$`], { hints: ['Solve for $x$ first, then multiply.'] })
    },
    (rng) => {
      const fee = int(rng, 20, 60), rate = int(rng, 8, 25), h = int(rng, 3, 12)
      return mcr(rng, `A plumber charges a fixed fee of \\$${fee} plus \\$${rate} per hour. Which equation gives the total cost $C$ for $h$ hours?`,
        `$C = ${rate}h + ${fee}$`, [`$C = ${fee}h + ${rate}$`, `$C = ${rate + fee}h$`, `$C = ${rate}(h + ${fee})$`],
        ['The fixed fee is the constant term; the hourly rate multiplies $h$.', `$C = ${rate}h + ${fee}$ (for $h = ${h}$, $C = ${rate * h + fee}$)`])
    },
    (rng) => {
      const m = nonZero(rng, -6, 6), b = int(rng, -10, 10)
      return mcr(rng, `The line $y = ${lin(m, b)}$ is graphed in the $xy$-plane. What is its $y$-intercept?`, `$(0, ${b})$`, [`$(${b}, 0)$`, `$(0, ${m})$`, `$(${m}, ${b})$`],
        ['The $y$-intercept is the point where $x = 0$.', `$y = ${b}$, so $(0, ${b})$`])
    },
  ],
})

const systems = lesson({
  id: 'sat-systems', contentLang: en,
  title: 'Systems of linear equations',
  summary: 'Elimination, substitution and the “no solution” trap.',
  minutes: 15,
  theory: [
    { type: 'rule', body: 'Two lines: one solution (different slopes), no solution (same slope, different intercept), infinitely many (same line).' },
    { type: 'example', problem: '$x + y = 10$, $x - y = 4$', steps: ['Add the equations: $2x = 14$, $x = 7$', '$y = 3$'] },
  ],
  practice: [
    (rng) => {
      const x = int(rng, -6, 9), y = int(rng, -6, 9)
      return inp(`$x + y = ${x + y}$ and $x - y = ${x - y}$. What is $x$?`, x, [`Add: $2x = ${2 * x}$`, `$x = ${x}$`], { label: '$x =$' })
    },
    (rng) => {
      const a = int(rng, 2, 6), b = int(rng, 2, 6), c = int(rng, 3, 20)
      return inp(`For what value of $k$ does the system $${a}x + ${b}y = ${c}$ and $${2 * a}x + ky = ${c + 1}$ have no solution?`, 2 * b,
        ['No solution means parallel lines: the $x$ and $y$ coefficients are proportional but the constants are not.', `$\\frac{${2 * a}}{${a}} = \\frac{k}{${b}} \\Rightarrow k = ${2 * b}$`, `Check: $\\frac{${c + 1}}{${c}} \\ne 2$ ✓`], { label: '$k =$' })
    },
    (rng) => {
      const adult = int(rng, 8, 15), child = int(rng, 3, 7), A = int(rng, 20, 60), Cn = int(rng, 20, 80)
      return inp(`A museum sold ${A + Cn} tickets for \\$${adult * A + child * Cn}. Adult tickets cost \\$${adult} and child tickets \\$${child}. How many adult tickets were sold?`, A,
        [`$a + c = ${A + Cn}$, $${adult}a + ${child}c = ${adult * A + child * Cn}$`, `Substitute $c = ${A + Cn} - a$: $${adult - child}a = ${adult * A + child * Cn - child * (A + Cn)}$`, `$a = ${A}$`])
    },
  ],
})

const quadratics = lesson({
  id: 'sat-quadratics', contentLang: en,
  title: 'Quadratics and nonlinear functions',
  summary: 'Vertex form, roots, and reading a parabola.',
  minutes: 20,
  theory: [
    { type: 'rule', body: 'Vertex form $y = a(x-h)^2 + k$ shows the vertex $(h, k)$. Factored form $y = a(x - r)(x - s)$ shows the $x$-intercepts $r, s$.' },
    { type: 'graph', caption: 'Drag $a$ to see how it stretches and flips the parabola $y = a(x-1)^2 - 2$.', fn: (x, a) => a * (x - 1) ** 2 - 2, param: { name: 'a', min: -2, max: 2, step: 0.25, value: 1 }, formula: (a) => `y = ${a}(x-1)^2 - 2` },
  ],
  practice: [
    (rng) => {
      const h = nonZero(rng, -5, 5), k = nonZero(rng, -9, 9), a = pick(rng, [1, 2, -1, 3])
      return mcr(rng, `What is the vertex of $y = ${a === 1 ? '' : a === -1 ? '-' : a}(x ${sgn(-h)})^2 ${sgn(k)}$?`, `$(${h}, ${k})$`, [`$(${-h}, ${k})$`, `$(${h}, ${-k})$`, `$(${k}, ${h})$`],
        ['Vertex form is $a(x - h)^2 + k$.', `Here $h = ${h}$ and $k = ${k}$.`])
    },
    (rng) => {
      const r = int(rng, -7, 7), s = int(rng, -7, 7)
      return inp(`$f(x) = x^2 ${sgn(-(r + s))}x ${sgn(r * s)}$. What is the sum of the solutions to $f(x) = 0$?`, r + s,
        ['For $x^2 + bx + c$, the sum of the roots is $-b$.', `Sum $= ${r + s}$`])
    },
    (rng) => {
      const p = int(rng, 100, 900), r = pick(rng, [2, 3]), t = int(rng, 2, 4)
      return inp(`A bacteria culture starts with ${p} cells and ${r === 2 ? 'doubles' : 'triples'} every hour. How many cells after ${t} hours?`, p * r ** t, [`$N = ${p}\\cdot ${r}^{t}$`, `$${p}\\cdot ${r}^{${t}} = ${p * r ** t}$`])
    },
  ],
})

const data = lesson({
  id: 'sat-data', contentLang: en,
  title: 'Percentages, ratios and statistics',
  summary: 'Problem Solving and Data Analysis.',
  minutes: 15,
  theory: [
    { type: 'rule', body: 'Percent change $= \\frac{\\text{new} - \\text{old}}{\\text{old}} \\cdot 100\\%$. Two successive changes multiply: $+20\\%$ then $-20\\%$ is $1.2 \\cdot 0.8 = 0.96$, a $4\\%$ loss.' },
  ],
  practice: [
    (rng) => {
      const up = pick(rng, [10, 20, 25, 50]), down = pick(rng, [10, 20, 25, 50])
      const net = Math.round(((1 + up / 100) * (1 - down / 100) - 1) * 10000) / 100
      return inp(`A price increases by ${up}% and then decreases by ${down}%. What is the net percent change? (Enter a negative number for a decrease.)`, net,
        [`Multiply the factors: $${1 + up / 100} \\cdot ${1 - down / 100} = ${Math.round((1 + up / 100) * (1 - down / 100) * 10000) / 10000}$`, `Net change: $${net}\\%$`], { unit: '%' })
    },
    (rng) => {
      const vals = Array.from({ length: 5 }, () => int(rng, 2, 20))
      const sum = vals.reduce((s, v) => s + v, 0)
      const m = Math.ceil((sum + 25) / 6) + int(rng, 0, 4)
      const add = 6 * m - sum
      return inp(`The values ${vals.join(', ')} have a mean of ${sum / 5}. After one more value, ${add}, is added, what is the new mean?`, m,
        [`New sum: $${sum} + ${add} = ${sum + add}$`, `New mean: $${sum + add} / 6 = ${m}$`], { hints: ['Mean = sum ÷ count. Find the old sum first.'] })
    },
    (rng) => {
      const a = int(rng, 2, 7), b = int(rng, 2, 7), total = (a + b) * int(rng, 3, 12)
      return inp(`The ratio of boys to girls in a club is ${a}:${b}. There are ${total} members. How many girls?`, (total / (a + b)) * b,
        [`One part $= ${total} / ${a + b} = ${total / (a + b)}$`, `Girls $= ${b} \\cdot ${total / (a + b)} = ${(total / (a + b)) * b}$`])
    },
  ],
})

const geoTrig = lesson({
  id: 'sat-geometry', contentLang: en,
  title: 'Geometry and trigonometry',
  summary: 'Right triangles, circles, and SOH-CAH-TOA.',
  minutes: 15,
  theory: [
    { type: 'rule', body: 'In a right triangle: $\\sin\\theta = \\frac{\\text{opp}}{\\text{hyp}}$, $\\cos\\theta = \\frac{\\text{adj}}{\\text{hyp}}$. Complementary angles: $\\sin x^\\circ = \\cos(90 - x)^\\circ$.' },
    { type: 'rule', title: 'Circle equation', body: '$(x-h)^2 + (y-k)^2 = r^2$ has center $(h,k)$ and radius $r$.' },
  ],
  practice: [
    (rng) => {
      const x = int(rng, 10, 80)
      return inp(`In a right triangle, $\\sin(${x}^\\circ) = \\cos(k^\\circ)$ and $0 < k < 90$. What is $k$?`, 90 - x, [`$\\sin x^\\circ = \\cos(90 - x)^\\circ$`, `$k = 90 - ${x} = ${90 - x}$`], { label: '$k =$' })
    },
    (rng) => {
      const h = int(rng, -6, 6), k = int(rng, -6, 6), r = int(rng, 2, 9)
      return inp(`The circle $(x ${sgn(-h)})^2 + (y ${sgn(-k)})^2 = ${r * r}$. What is its radius?`, r, [`$r^2 = ${r * r}$`, `$r = ${r}$`])
    },
    (rng) => {
      const [a, b, c] = pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17]])
      return mcr(rng, `A right triangle has legs ${a} and ${b}. What is the sine of the angle opposite the leg of length ${a}?`, `$\\frac{${a}}{${c}}$`, [`$\\frac{${b}}{${c}}$`, `$\\frac{${a}}{${b}}$`, `$\\frac{${c}}{${a}}$`],
        [`Hypotenuse $= \\sqrt{${a * a} + ${b * b}} = ${c}$`, `$\\sin = \\frac{\\text{opp}}{\\text{hyp}} = \\frac{${a}}{${c}}$`])
    },
  ],
})

export const satTrack: Track = {
  id: 'sat', group: 'exam', subject: 'sat',
  title: 'SAT Math', short: 'SAT',
  description: {
    uz: 'Digital SAT Math’ning to‘rt bo‘limi: Algebra, Advanced Math, Data Analysis, Geometry & Trig. Baxriddin ustoz tizimi asosida: mavzu, strategiya, cheksiz mashq va vaqtli modul.',
    ru: 'Четыре раздела Digital SAT Math. Система Бахриддина устоза: тема, стратегия, бесконечная практика и модуль на время.',
    en: 'The four Digital SAT Math domains, built around Baxriddin ustoz’s system: topic, strategy, endless practice and a timed module.',
  },
  exam: {
    questions: 22, minutes: 35, pointsPerQuestion: 1, passScore: 18,
    note: { uz: 'Bitta Digital SAT moduli hajmida: 22 savol, 35 daqiqa. 18/22 — 700+ maqsadi uchun mashq mezoni, rasmiy ball shkalasi emas.', ru: 'Объём одного модуля Digital SAT: 22 вопроса, 35 минут. 18/22 — ориентир для цели 700+, не официальная шкала.', en: 'One Digital SAT module: 22 questions, 35 minutes. 18/22 is a practice target for 700+, not the official scale.' },
  },
  units: [
    { id: 'sat-u1', title: 'Algebra', lessons: [linearEq, systems] },
    { id: 'sat-u2', title: 'Advanced Math', lessons: [quadratics] },
    { id: 'sat-u3', title: 'Problem Solving and Data Analysis', lessons: [data] },
    { id: 'sat-u4', title: 'Geometry and Trigonometry', lessons: [geoTrig] },
  ],
}
