import { describe, expect, it } from 'vitest'
import { ask, levelOf, levels } from '../arqon/questions'
import { buildZis } from '../city/zis/model'

describe('maktab binosi', () => {
  it('hamma qismi yaroqli va hovli chegarasidan chiqmaydi', () => {
    const parts = buildZis()
    expect(parts.length).toBeGreaterThan(300)
    for (const p of parts) for (const f of p.faces) {
      expect(f.length).toBeGreaterThan(2)
      for (const [x, y, z] of f) {
        expect(x).toBeGreaterThan(-3); expect(x).toBeLessThan(31.5)
        expect(y).toBeGreaterThan(-2.5); expect(y).toBeLessThan(16)
        expect(z).toBeGreaterThan(-31); expect(z).toBeLessThan(17)
      }
    }
  })
  it('peshlavha va banner o‘z joyida', () => {
    expect(buildZis().filter((p) => p.art).map((p) => p.art).sort()).toEqual(['banner', 'sign'])
  })
})

describe('hovlidagi tezkor bellashuv', () => {
  it('har sinfga o‘z darajasidagi savol tushadi', () => {
    expect(Array.from({ length: 11 }, (_, i) => levelOf(i + 1))).toEqual(['1–2', '1–2', '3–4', '3–4', '5–6', '5–6', '7–9', '7–9', '7–9', '10–11', '10–11'])
    for (const l of levels) { const q = ask(l.id); expect(new Set(q.options).size).toBe(4); expect(q.options).toContain(q.answer) }
  })
})
