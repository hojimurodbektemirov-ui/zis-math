import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { allTracks, lessonIndex } from '../content'
import { isCorrect, parseNumber } from '../lib/check'
import { seeded } from '../lib/rng'
import { buildSession, instantiate, toChoice } from '../lib/session'
import type { Exercise } from '../lib/types'

function mathSegments(s: string) {
  return (s.replace(/\\\$/g, '').match(/\$\$[\s\S]+?\$\$|\$[^$]+?\$/g) ?? []).map((m) => m.replace(/^\$\$?|\$\$?$/g, ''))
}
function assertRenders(s: string, where: string) {
  expect(s, where).not.toMatch(/undefined|NaN|Infinity|\[object/)
  for (const m of mathSegments(s)) {
    expect(() => katex.renderToString(m, { throwOnError: true, strict: false }), `${where}: ${m}`).not.toThrow()
  }
}
function texts(ex: Exercise) {
  return [ex.prompt, ...(ex.hints ?? []), ...ex.solution, ...(ex.kind === 'choice' ? ex.choices : [])]
}

describe('content', () => {
  it('has unique lesson ids and lessons in every track', () => {
    const ids = allTracks.flatMap((t) => t.units.flatMap((u) => u.lessons.map((l) => l.id)))
    expect(new Set(ids).size).toBe(ids.length)
    for (const t of allTracks) expect(t.units.flatMap((u) => u.lessons).length, t.id).toBeGreaterThan(0)
  })

  for (const [id, { lesson }] of lessonIndex) {
    it(`${id}: theory renders`, () => {
      for (const b of lesson.theory) {
        if (b.type === 'text' || b.type === 'rule') assertRenders(b.body, id)
        if (b.type === 'example') [b.problem, ...b.steps].forEach((s) => assertRenders(s, id))
        if (b.type === 'graph') assertRenders(`$${b.formula(b.param?.value ?? 1)}$`, id)
      }
    })
    it(`${id}: every generated exercise is valid and self-consistent`, () => {
      lesson.practice.forEach((src, si) => {
        for (let seed = 1; seed <= 150; seed++) {
          const ex = instantiate(src, seeded(seed * 7919 + si))
          const where = `${id}#${si} seed ${seed}`
          texts(ex).forEach((s) => assertRenders(s, where))
          if (ex.kind === 'choice') {
            expect(ex.answer, where).toBeGreaterThanOrEqual(0)
            expect(ex.answer, where).toBeLessThan(ex.choices.length)
            expect(ex.choices.length, where).toBeGreaterThanOrEqual(2)
            expect(new Set(ex.choices).size, where).toBe(ex.choices.length)
            expect(isCorrect(ex, ex.answer)).toBe(true)
          } else {
            expect(ex.answer.length, where).toBeGreaterThan(0)
            expect(isCorrect(ex, String(ex.answer[0])), where).toBe(true)
            const c = toChoice(ex, seeded(seed))
            expect(new Set(c.choices).size, `${where} toChoice`).toBe(c.choices.length)
            expect(c.choices.length, `${where} toChoice`).toBeGreaterThanOrEqual(3)
          }
          if (typeof src !== 'function') break
        }
      })
    })
  }

  it('builds an IRN mock exam with 20 questions', () => {
    const irn = allTracks.find((t) => t.id === 'irn')!
    for (const u of irn.units) {
      const qs = buildSession(u.lessons.flatMap((l) => l.practice), 20, 42)
      expect(qs.length).toBe(20)
    }
  })
})

describe('answer checking', () => {
  it('parses Uzbek-style decimals and fractions', () => {
    expect(parseNumber('2,5')).toBe(2.5)
    expect(parseNumber(' -3/4 ')).toBe(-0.75)
    expect(parseNumber('1 1/2')).toBe(1.5)
    expect(parseNumber('abc')).toBeNull()
    expect(parseNumber('1/0')).toBeNull()
  })
  it('accepts equivalent forms', () => {
    const ex: Exercise = { kind: 'input', prompt: '', answer: ['5/12'], solution: [] }
    expect(isCorrect(ex, '10/24')).toBe(true)
    expect(isCorrect(ex, '0,41666666667')).toBe(true)
    expect(isCorrect(ex, '5/13')).toBe(false)
  })
})
