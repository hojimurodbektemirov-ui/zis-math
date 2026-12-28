import { beforeEach, describe, expect, it } from 'vitest'

describe('daily reward', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k), clear: () => store.clear(), key: () => null, length: 0,
    } as Storage
  })
  it('follows the n×10 XP rule over a 30-day cycle', async () => {
    const { dailyStatus, today } = await import('../lib/progress')
    const base = { lessons: {}, xp: 0, streak: { count: 0, day: '' }, mistakes: {}, exams: [], profile: { name: '', emoji: '🦉', color: '#000' } }
    const y = today(new Date(Date.now() - 86400000))
    expect(dailyStatus({ ...base, daily: { day: 0, last: '' }, tiles: {}, city: { built: {}, paint: '' } })).toMatchObject({ day: 1, xp: 10, claimed: false })
    expect(dailyStatus({ ...base, daily: { day: 4, last: y }, tiles: {}, city: { built: {}, paint: '' } })).toMatchObject({ day: 5, xp: 50 })
    expect(dailyStatus({ ...base, daily: { day: 30, last: y }, tiles: {}, city: { built: {}, paint: '' } })).toMatchObject({ day: 1, xp: 10 })
    expect(dailyStatus({ ...base, daily: { day: 7, last: '2020-01-01' }, tiles: {}, city: { built: {}, paint: '' } })).toMatchObject({ day: 1 })
    expect(dailyStatus({ ...base, daily: { day: 7, last: today() }, tiles: {}, city: { built: {}, paint: '' } })).toMatchObject({ day: 7, claimed: true, nextXp: 80 })
  })
})
