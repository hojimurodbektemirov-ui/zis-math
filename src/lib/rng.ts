import type { Rng } from './types'

/** mulberry32 — takrorlanadigan tasodifiy sonlar */
export function seeded(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const int = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1))
export const pick = <X,>(rng: Rng, arr: readonly X[]): X => arr[Math.floor(rng() * arr.length)]
export const nonZero = (rng: Rng, min: number, max: number) => {
  let v = 0
  while (v === 0) v = int(rng, min, max)
  return v
}
export function shuffle<X>(rng: Rng, arr: X[]): X[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b)

/** Variantli savol yasash: to'g'ri javob + chalg'ituvchilar, aralashtirilgan */
export function choices(rng: Rng, correct: string, distractors: string[]) {
  const uniq = Array.from(new Set(distractors.filter((d) => d !== correct))).slice(0, 3)
  const all = shuffle(rng, [correct, ...uniq])
  return { choices: all, answer: all.indexOf(correct) }
}

/** Kasrni LaTeX ko'rinishida */
export function frac(n: number, d: number): string {
  if (d < 0) { n = -n; d = -d }
  const g = gcd(n, d)
  n /= g; d /= g
  if (d === 1) return String(n)
  return `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`
}
export function fracPlain(n: number, d: number): string {
  if (d < 0) { n = -n; d = -d }
  const g = gcd(n, d)
  n /= g; d /= g
  return d === 1 ? String(n) : `${n}/${d}`
}
/** ax+b ni chiroyli yozish */
export function lin(a: number, b: number, v = 'x'): string {
  const ax = a === 1 ? v : a === -1 ? `-${v}` : `${a}${v}`
  if (b === 0) return ax
  return `${ax} ${b > 0 ? '+' : '-'} ${Math.abs(b)}`
}
export const sgn = (n: number) => (n < 0 ? `- ${Math.abs(n)}` : `+ ${n}`)
