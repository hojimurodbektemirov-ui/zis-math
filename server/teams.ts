/** Jamoalar soni: har birida 3–5 kishi, imkon qadar 4 kishidan. Kamida ikkita jamoa bo‘lishi uchun 6 o‘quvchi kerak. */
export const teamCount = (players: number) => Math.max(2, Math.round(players / 4))

/** Kuchlilar bitta jamoaga to‘planmasin: 1-2-3, 3-2-1, 1-2-3 … tartibida tarqatiladi. Kirish kuchi bo‘yicha saralangan bo‘lsin. */
export function snakeTeams(sorted: number[]): Map<number, number> {
  const k = teamCount(sorted.length)
  return new Map(sorted.map((id, i) => {
    const lap = Math.floor(i / k)
    return [id, (lap % 2 ? k - 1 - (i % k) : i % k) + 1]
  }))
}

export const BASE = { A: 100, B: 150, C: 200 } as const
/** Ball: to‘g‘ri javob uchun daraja bali + tezlik uchun ko‘pi bilan 20%. Xato javobga 0. */
export function points(level: 'A' | 'B' | 'C', correct: boolean, spentMs: number, limitMs: number): number {
  if (!correct) return 0
  const left = Math.min(1, Math.max(0, 1 - spentMs / limitMs))
  return Math.round(BASE[level] * (1 + 0.2 * left))
}
