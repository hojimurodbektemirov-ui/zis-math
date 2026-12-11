import type { Exercise } from './types'

/** Foydalanuvchi kiritgan javobni songa aylantirish: "3/4", "-2,5", "1 1/2", "√2" emas. */
export function parseNumber(raw: string): number | null {
  let s = raw.trim().replace(/\s+/g, ' ').replace(/,/g, '.').replace(/−/g, '-')
  if (!s) return null
  // aralash son: 1 1/2
  const mixed = s.match(/^(-?)(\d+) (\d+)\/(\d+)$/)
  if (mixed) {
    const v = Number(mixed[2]) + Number(mixed[3]) / Number(mixed[4])
    return mixed[1] ? -v : v
  }
  s = s.replace(/ /g, '')
  const f = s.match(/^(-?\d*\.?\d+)\/(-?\d*\.?\d+)$/)
  if (f) {
    const d = Number(f[2])
    return d === 0 ? null : Number(f[1]) / d
  }
  if (/^-?\d*\.?\d+$/.test(s)) return Number(s)
  return null
}

const normText = (s: string) => s.toLowerCase().replace(/\s+/g, '').replace(/,/g, '.').replace(/−/g, '-')

export function isCorrect(ex: Exercise, given: string | number): boolean {
  if (ex.kind === 'choice') return given === ex.answer
  const raw = String(given)
  const asNum = parseNumber(raw)
  return ex.answer.some((acc) => {
    const accNum = typeof acc === 'number' ? acc : parseNumber(acc)
    if (asNum !== null && accNum !== null) return Math.abs(asNum - accNum) < 1e-6 * Math.max(1, Math.abs(accNum))
    return normText(String(acc)) === normText(raw)
  })
}
