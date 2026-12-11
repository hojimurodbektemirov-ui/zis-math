import { choices, seeded, shuffle } from './rng'
import { parseNumber } from './check'
import type { ChoiceExercise, Exercise, ExerciseSource, Rng } from './types'

export function instantiate(src: ExerciseSource, rng: Rng): Exercise {
  return typeof src === 'function' ? src(rng) : src
}

/** Manbalardan n ta masala tuzadi: avval har bir manbadan bittadan, keyin generatorlardan qo'shimcha. */
export function buildSession(sources: ExerciseSource[], n: number, seed = Date.now()): Exercise[] {
  const rng = seeded(seed)
  const order = shuffle(rng, sources)
  const out: Exercise[] = []
  const seenStatic = new Set<ExerciseSource>()
  let i = 0
  let guard = 0
  while (out.length < n && guard++ < n * 10) {
    const src = order[i % order.length]
    i++
    if (typeof src !== 'function') {
      if (seenStatic.has(src)) {
        if (order.every((s) => typeof s !== 'function') && seenStatic.size >= order.length) break
        continue
      }
      seenStatic.add(src)
    }
    out.push(instantiate(src, rng))
  }
  return out
}

/** Ochiq javobli masalani 4 variantli test savoliga aylantiradi (IRN, Milliy sertifikat Y-1 formati). */
export function toChoice(ex: Exercise, rng: Rng): ChoiceExercise {
  if (ex.kind === 'choice') return ex
  const first = ex.answer[0]
  const num = typeof first === 'number' ? first : parseNumber(String(first))
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100).replace('.', ','))
  let correct: string
  let ds: string[]
  if (num !== null) {
    correct = fmt(num)
    const step = Math.max(1, Math.round(Math.abs(num) * 0.1))
    ds = [num + step, num - step, num * 2 === num ? num + 2 * step : num * 2, -num === num ? num + 3 * step : -num, num + 10].map(fmt)
  } else {
    correct = String(first)
    ds = ex.answer.slice(1).map(String)
    while (ds.length < 3) ds.push(`${correct}${'′'.repeat(ds.length + 1)}`)
  }
  const unit = ex.unit ? ` ${ex.unit}` : ''
  const wrap = (s: string) => `$${s}$${unit}`
  const c = choices(rng, wrap(correct), ds.map(wrap))
  return { kind: 'choice', prompt: ex.prompt, figure: ex.figure, hints: ex.hints, solution: ex.solution, ...c }
}
