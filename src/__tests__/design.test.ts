import { describe, expect, it } from 'vitest'
import { ask, levels } from '../arqon/questions'
import { currentGrade, floorOf, FULL, PER_FLOOR, tilesOf } from '../city/level'
import { gradeTracks, lessonIndex, lessonsOf } from '../content'
import { byLesson, experiments } from '../lenta/experiments'
import type { LessonProgress } from '../lib/progress'
import { seeded } from '../lib/rng'

const mastered = (updatedAt = 1): LessonProgress => ({ best: 1, last: 1, sessions: 2, mastery: 2, perfectStreak: 1, updatedAt })

describe('tajribalar', () => {
  it('har sinfda kamida bitta tajriba bor va hammasi mavjud darsga ulangan', () => {
    expect(new Set(experiments.map((e) => e.grade)).size).toBe(11)
    expect(new Set(experiments.map((e) => e.id)).size).toBe(experiments.length)
    for (const e of experiments) {
      expect(lessonIndex.has(e.lesson), e.id).toBe(true)
      expect(byLesson.get(e.lesson), e.id).toBeDefined()
    }
  })
  it('javobi topiladi va tajriba yechilgan holatda boshlanmaydi', () => {
    for (const e of experiments) {
      expect(e.answers.length, e.id).toBeGreaterThan(0)
      for (const a of e.answers) {
        expect(a >= 0 && a <= 1, e.id).toBe(true)
        expect(e.ok(a), e.id).toBe(true)
      }
      expect(e.ok(e.start), e.id).toBe(false)
    }
  })
})

describe('arqon savollari', () => {
  it('to‘rtta turli variant, ichida to‘g‘ri javob, dars mavjud', () => {
    const r = seeded(7)
    for (const l of levels) for (let i = 0; i < 400; i++) {
      const q = ask(l.id, r)
      const name = `${l.id}: ${JSON.stringify(q.text)}`
      expect(new Set(q.options).size, name).toBe(4)
      expect(q.options, name).toContain(q.answer)
      expect(q.options.every(Number.isInteger), name).toBe(true)
      expect(lessonIndex.has(q.lesson), q.lesson).toBe(true)
    }
  })
  it('ishorali savolda ishora xatosi variantlar ichida turadi', () => {
    const r = seeded(3)
    for (let i = 0; i < 200; i++) {
      const q = ask('5–6', r)
      if (q.lesson === 'g6-integers') expect(q.options).toContain(-q.answer)
    }
  })
})

describe('shahar', () => {
  const g = gradeTracks[6]
  const none = { tiles: {}, lessons: {} }
  it('beshta koshin bitta qavat, o‘n beshtasi butun bino', () => {
    expect(tilesOf(none, g)).toBe(0)
    expect(floorOf(tilesOf({ tiles: { [g.id]: PER_FLOOR - 1 }, lessons: {} }, g))).toBe(0)
    expect(floorOf(tilesOf({ tiles: { [g.id]: PER_FLOOR }, lessons: {} }, g))).toBe(1)
    expect(tilesOf({ tiles: { [g.id]: 99 }, lessons: {} }, g)).toBe(FULL)
  })
  it('o‘zlashtirilgan dars qavatga, hamma dars butun binoga teng', () => {
    const ls = lessonsOf(g)
    expect(tilesOf({ tiles: {}, lessons: { [ls[0].id]: mastered() } }, g)).toBe(PER_FLOOR)
    expect(tilesOf({ tiles: {}, lessons: Object.fromEntries(ls.map((l) => [l.id, mastered()])) }, g)).toBe(FULL)
  })
  it('davom ettiriladigan bino: oxirgi ishlangani, bitgan bo‘lsa keyingisi', () => {
    expect(currentGrade(none)).toBe(-1)
    expect(currentGrade({ tiles: { [g.id]: 2 }, lessons: {} })).toBe(6)
    expect(currentGrade({ tiles: { [g.id]: FULL }, lessons: {} })).toBe(7)
  })
})
