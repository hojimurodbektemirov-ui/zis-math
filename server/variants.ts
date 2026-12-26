import { shuffled } from './util.ts'

export type Level = 'A' | 'B' | 'C'
export const LEVELS: Level[] = ['A', 'B', 'C']
export interface PlanCell { topic: string; level: Level; n: number }
export type Counts = Record<Level, number>
/** Bo‘sh savollar soni: `M1-05|A` → 12 */
export type Capacity = Map<string, number>
export const cellKey = (topic: string, level: string) => `${topic}|${level}`

export interface PlanResult { plan: PlanCell[]; missing: { level: Level; need: number; have: number }[] }

/**
 * Darajalar nisbatini mavzularga teng taqsimlaydi. Reja butun sinf uchun bitta,
 * shuning uchun hamma variantda mavzu va daraja nisbati bir xil chiqadi.
 */
export function makePlan(topics: string[], counts: Counts, capacity: Capacity): PlanResult {
  const cells = new Map<string, number>()
  const total = new Map(topics.map((t) => [t, 0]))
  const missing: PlanResult['missing'] = []
  for (const level of LEVELS) {
    const have = topics.reduce((s, t) => s + (capacity.get(cellKey(t, level)) ?? 0), 0)
    if (have < counts[level]) { missing.push({ level, need: counts[level], have }); continue }
    for (let i = 0; i < counts[level]; i++) {
      let best = ''
      let score = Infinity
      for (const t of topics) {
        const used = cells.get(cellKey(t, level)) ?? 0
        if (used >= (capacity.get(cellKey(t, level)) ?? 0)) continue
        const s = used * 1000 + total.get(t)! // avval daraja ichida, keyin umumiy tenglik
        if (s < score) { score = s; best = t }
      }
      cells.set(cellKey(best, level), (cells.get(cellKey(best, level)) ?? 0) + 1)
      total.set(best, total.get(best)! + 1)
    }
  }
  const plan: PlanCell[] = []
  for (const level of LEVELS) for (const topic of topics) {
    const n = cells.get(cellKey(topic, level)) ?? 0
    if (n) plan.push({ topic, level, n })
  }
  return { plan, missing }
}

/** Reja bo‘yicha savollarni tanlaydi. Tartib osondan qiyinga, daraja ichida aralash. */
export function pickVariant(plan: PlanCell[], pool: (topic: string, level: Level) => string[]): string[] {
  const out: string[] = []
  for (const level of LEVELS) {
    const part: string[] = []
    for (const c of plan) {
      if (c.level !== level) continue
      const free = pool(c.topic, level)
      if (free.length < c.n) throw new Error(`Savol yetmadi: ${c.topic} ${level}`)
      part.push(...shuffled(free).slice(0, c.n))
    }
    out.push(...shuffled(part))
  }
  return out
}
