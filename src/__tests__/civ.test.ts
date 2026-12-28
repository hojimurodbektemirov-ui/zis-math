import { describe, expect, it } from 'vitest'
import { gained, HOUSE, LOTS, nationsOf, nextOf, peopleOf, PLACES, requestOf, stageOf, STAGES, STEPS, walletOf, centerOf } from '../city/civ'

const all = Object.fromEntries(PLACES.map((p) => [p.id, 1]))

describe('shahar bosqichlari', () => {
  it('2000 XP da 2-bosqich, 10000 XP da 3-bosqich', () => {
    expect([0, 1999, 2000, 9999, 10000, 25000, 50000, 1e6].map(stageOf)).toEqual([0, 0, 1, 1, 2, 3, 4, 4])
  })
  it('aholi 10000 XP da 1 mln va hech qachon kamaymaydi', () => {
    expect(peopleOf(70)).toBe(0)
    expect(peopleOf(10000)).toBe(1_000_000)
    let last = 0
    for (let xp = 0; xp <= 60000; xp += 10) { const v = peopleOf(xp); expect(v).toBeGreaterThanOrEqual(last); last = v }
  })
})

describe('qurilish', () => {
  it('birinchi uy asosdan boshlanib 200 XP da ikki qavatli bo‘ladi', () => {
    expect(STEPS.map((s) => s.at)).toEqual([10, 50, 60, 80, 100, 160, 200])
    expect(LOTS[0]).toMatchObject({ from: 0, span: HOUSE, kind: 'uy' })
    expect(gained(0, 10).name).toBe(STEPS[0].name)
    expect(gained(10, 20)).toEqual({})
    expect(gained(1990, 2000)).toEqual({ stage: 1 })
    expect(nextOf(0)).toMatchObject({ from: 0, at: 10 })
    for (let xp = 0; xp < 70000; xp += 130) { const n = nextOf(xp); if (n) expect(n.at).toBeGreaterThan(xp) }
  })
  it('har bosqichda XP bilan yangi uy chiqadi, uylar ustma-ust tushmaydi va orolga sig‘adi', () => {
    STAGES.forEach((s, i) => expect(LOTS.filter((l) => stageOf(l.from) === i).length).toBeGreaterThan(8 - (s.from ? 0 : 1)))
    LOTS.forEach((a, i) => {
      const r = STAGES[stageOf(a.from)].r
      expect(Math.hypot(a.x, a.z - centerOf(r))).toBeLessThan(r - 4)
      LOTS.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x) > 6.9 || Math.abs(a.z - b.z) > 6.9).toBe(true))
      PLACES.forEach((p) => expect(Math.hypot(a.x - p.at[0], a.z - p.at[1])).toBeGreaterThan(p.r + 2.9))
    })
  })
})

describe('xalqning so‘rovlari', () => {
  it('odamlar ko‘chib kelgandan keyin so‘raydi, bozor 500 XP', () => {
    expect(requestOf(70, {})).toBeUndefined()
    expect(requestOf(80, {})?.id).toBe('dokon')
    expect(PLACES.find((p) => p.id === 'bozor')!.cost).toBe(500)
    expect(requestOf(1500, { dokon: 1, maydon: 1, hammom: 1, bozor: 1 })).toBeUndefined()
    expect(requestOf(2000, { dokon: 1, maydon: 1, hammom: 1, bozor: 1 })?.id).toBe('park')
  })
  it('qurish hamyondan yechiladi, bosqich o‘zgarmaydi', () => {
    expect(walletOf(700, {})).toBe(700)
    expect(walletOf(700, { bozor: 1 })).toBe(200)
    expect(walletOf(100, all)).toBe(0)
  })
  it('elchixonadan keyin davlatlar ko‘payadi', () => {
    expect(nationsOf(12000, {})).toEqual([])
    expect(nationsOf(12000, { elchixona: 1 })).toHaveLength(3)
    expect(nationsOf(17000, { elchixona: 1 })).toHaveLength(7)
  })
})
