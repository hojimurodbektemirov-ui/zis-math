import { int, nonZero, pick, sgn } from '../lib/rng'
import type { Track } from '../lib/types'
import { inp, lesson, mc, mcr } from './helpers'

const en = 'en' as const

const limits = lesson({
  id: 'ap-limits', contentLang: en,
  title: 'Limits and continuity',
  summary: 'Factor-and-cancel, and limits at infinity.',
  minutes: 20,
  theory: [
    { type: 'rule', body: 'If direct substitution gives $\\frac00$, factor and cancel: $\\lim_{x\\to 2}\\frac{x^2-4}{x-2} = \\lim_{x\\to2}(x+2) = 4$.' },
    { type: 'rule', title: 'At infinity', body: 'For rational functions compare degrees: equal degrees → ratio of leading coefficients.' },
  ],
  practice: [
    (rng) => {
      const a = nonZero(rng, -6, 6)
      return inp(`$\\displaystyle\\lim_{x\\to ${a}} \\frac{x^2 - ${a * a}}{x ${sgn(-a)}}$`, 2 * a, [`$x^2 - ${a * a} = (x ${sgn(-a)})(x ${sgn(a)})$`, `Cancel: $\\lim (x ${sgn(a)}) = ${2 * a}$`])
    },
    (rng) => {
      const p = int(rng, 1, 9), q = int(rng, 1, 9), r = int(rng, 1, 9)
      return inp(`$\\displaystyle\\lim_{x\\to\\infty} \\frac{${p * q}x^2 + ${r}x}{${q}x^2 - 1}$`, p, ['Same degree: divide leading coefficients.', `$\\frac{${p * q}}{${q}} = ${p}$`])
    },
  ],
})

const derivRules = lesson({
  id: 'ap-derivatives', contentLang: en,
  title: 'Derivative rules',
  summary: 'Power, product, chain rule.',
  minutes: 25,
  theory: [
    { type: 'rule', body: "Product: $(fg)' = f'g + fg'$. Chain: $(f(g(x)))' = f'(g(x))\\,g'(x)$." },
    { type: 'example', problem: "$\\frac{d}{dx}(3x^2+1)^4$", steps: ['Outer: $4u^3$, inner: $u = 3x^2 + 1$, $u\' = 6x$', "$= 4(3x^2+1)^3 \\cdot 6x = 24x(3x^2+1)^3$"] },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 1, 4), b = int(rng, 1, 5), n = int(rng, 2, 4), x0 = pick(rng, [0, 1])
      const val = n * (a * x0 + b) ** (n - 1) * a
      return inp(`$f(x) = (${a === 1 ? '' : a}x + ${b})^{${n}}$. Find $f'(${x0})$.`, val, [`$f'(x) = ${n}(${a === 1 ? '' : a}x + ${b})^{${n - 1}}\\cdot ${a}$`, `$f'(${x0}) = ${n}\\cdot ${a * x0 + b}^{${n - 1}}\\cdot ${a} = ${val}$`], { hints: ['Use the chain rule.'] })
    },
    mc("If $f(x) = x\\sin x$, then $f'(x) =$", ['$\\sin x + x\\cos x$', '$\\cos x$', '$x\\cos x$', '$\\sin x - x\\cos x$'], 0, ["Product rule: $(x)'\\sin x + x(\\sin x)'$", '$= \\sin x + x\\cos x$']),
    mc("$\\frac{d}{dx} e^{3x} =$", ['$e^{3x}$', '$3e^{3x}$', '$3xe^{3x - 1}$', '$\\frac{e^{3x}}{3}$'], 1, ['Chain rule: $(e^u)\' = e^u u\'$', "$u = 3x$, $u' = 3$"]),
  ],
})

const integrals = lesson({
  id: 'ap-integrals', contentLang: en,
  title: 'Definite integrals and accumulation',
  summary: 'Fundamental Theorem of Calculus.',
  minutes: 25,
  theory: [
    { type: 'rule', body: '$\\int_a^b f(x)\\,dx = F(b) - F(a)$. Geometrically: signed area between the graph and the $x$-axis.' },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 1, 3), b = a + int(rng, 1, 3)
      return inp(`$\\int_{${a}}^{${b}} 2x\\,dx$`, b * b - a * a, ['$F(x) = x^2$', `$${b}^2 - ${a}^2 = ${b * b - a * a}$`])
    },
    (rng) => {
      const v = int(rng, 2, 8), t = int(rng, 2, 6)
      return inp(`A particle moves with velocity $v(t) = ${v}$ m/s from $t = 0$ to $t = ${t}$. Its displacement in meters?`, v * t, [`Displacement $= \\int_0^{${t}} ${v}\\,dt = ${v * t}$`])
    },
  ],
})

const series = lesson({
  id: 'ap-series', contentLang: en,
  title: 'Series (Calculus BC)',
  summary: 'Geometric series and convergence tests.',
  minutes: 25,
  theory: [
    { type: 'rule', body: 'Geometric series $\\sum_{n=0}^\\infty ar^n = \\frac{a}{1-r}$ when $|r| < 1$. The $p$-series $\\sum \\frac{1}{n^p}$ converges iff $p > 1$.' },
  ],
  practice: [
    (rng) => {
      const a = int(rng, 1, 9), d = pick(rng, [2, 3, 4, 5])
      const s = (a * d) / (d - 1)
      return inp(`$\\sum_{n=0}^{\\infty} ${a}\\left(\\frac{1}{${d}}\\right)^n$`, s, [`$\\frac{${a}}{1 - 1/${d}} = ${Math.round(s * 1000) / 1000}$`], { hints: ['Fraction answers like 9/2 are fine.'] })
    },
    (rng) => {
      const p = pick(rng, ['1/2', '1', '2', '3/2'])
      const conv = p === '2' || p === '3/2'
      return mc(`Does $\\sum_{n=1}^\\infty \\frac{1}{n^{${p}}}$ converge?`, ['Converges', 'Diverges'], conv ? 0 : 1, [`$p$-series with $p = ${p}$.`, conv ? '$p > 1$ — converges.' : '$p \\le 1$ — diverges.'])
    },
  ],
})

const stats = lesson({
  id: 'ap-stats', contentLang: en,
  title: 'AP Statistics: describing data and probability',
  summary: 'Mean, standard deviation, z-scores, independent events.',
  minutes: 20,
  theory: [
    { type: 'rule', body: '$z = \\frac{x - \\mu}{\\sigma}$. For independent events, $P(A \\cap B) = P(A)P(B)$.' },
  ],
  practice: [
    (rng) => {
      const mu = 10 * int(rng, 5, 9), sd = pick(rng, [4, 5, 8, 10]), z = pick(rng, [-2, -1, 1, 2, 1.5])
      return inp(`Test scores have mean ${mu} and standard deviation ${sd}. What is the z-score of a score of ${mu + z * sd}?`, z, [`$z = \\frac{${mu + z * sd} - ${mu}}{${sd}} = ${z}$`])
    },
    (rng) => {
      const p = pick(rng, [0.2, 0.3, 0.5]), q = pick(rng, [0.4, 0.5, 0.6])
      const r = Math.round(p * q * 100) / 100
      return mcr(rng, `$P(A) = ${p}$, $P(B) = ${q}$, $A$ and $B$ independent. $P(A \\text{ and } B) =$`, `$${r}$`, [`$${Math.round((p + q) * 100) / 100}$`, `$${Math.round((p + q - p * q) * 100) / 100}$`, `$${Math.abs(Math.round((q - p) * 100) / 100)}$`],
        [`Independent: multiply. $${p}\\cdot ${q} = ${r}$`])
    },
    (rng) => {
      const v = Array.from({ length: 5 }, () => int(rng, 1, 9)).sort((a, b) => a - b)
      return inp(`Find the median of ${v.join(', ')}.`, v[2], ['Sorted already; the middle (3rd) value.', `Median $= ${v[2]}$`])
    },
  ],
})

export const apTrack: Track = {
  id: 'ap', group: 'exam', subject: 'ap',
  title: 'AP Calculus va Statistics', short: 'AP',
  description: {
    uz: 'AP Calculus AB/BC va AP Statistics asosiy mavzulari, ingliz tilida.',
    ru: 'Основные темы AP Calculus AB/BC и AP Statistics, на английском.',
    en: 'Core topics of AP Calculus AB/BC and AP Statistics.',
  },
  units: [
    { id: 'ap-u1', title: 'Calculus AB', lessons: [limits, derivRules, integrals] },
    { id: 'ap-u2', title: 'Calculus BC', lessons: [series] },
    { id: 'ap-u3', title: 'Statistics', lessons: [stats] },
  ],
}
