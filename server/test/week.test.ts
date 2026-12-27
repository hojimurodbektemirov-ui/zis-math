import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, world, type World } from './helpers.ts'
import { badges, weekStart } from '../week.ts'

const DAY = 86_400_000
describe('hafta masalasi', () => {
  let w: World
  const add = (id: string, level = 'C', extra: { usage?: string; status?: string; auto?: number; kind?: string } = {}) =>
    db.run(`INSERT INTO questions (id, topic_id, grade, level, body, options, answer, solution, lecture_ref, usage, status, kind, auto, updated_at) VALUES (?,'M1-01',7,?,'Hafta savoli','[]','"$5$ cm"','MAXFIY-YECHIM','M1-01',?,?,?,?,0)`,
      id, level, extra.usage ?? 'mashq', extra.status ?? 'tasdiqlangan', extra.kind ?? 'open', extra.auto ?? 1)
  beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 11, 23, 7) }); w = await world() })
  afterEach(async () => { vi.useRealTimers(); await w.app.close(); db.closeDb() })

  it('hafta Toshkent vaqti bilan dushanba yarim tunda almashadi', () => {
    const monday = Date.UTC(2026, 11, 20, 19) // 21-dekabr 00:00, UTC+5
    expect(weekStart(monday)).toBe(monday)
    expect(weekStart(monday - 1)).toBe(monday - 7 * DAY)
    expect(weekStart(monday + 7 * DAY - 1)).toBe(monday)
  })

  it('javob hafta tugaguncha chiqmaydi, bir marta javob beriladi', async () => {
    add('C1')
    const s = await w.client('s1')
    const first = await s.get('/api/my/week')
    expect([first.body.now.unit, first.body.now.solved, first.body.last]).toEqual(['cm', null, null])
    const { week } = first.body.now
    expect((await s.post('/api/my/week', { week, typed: 'nima' })).body.error).toBe('unread')
    const wrong = await s.post('/api/my/week', { week, typed: '4' })
    expect(wrong.body.solved).toBe(false)
    expect((await s.post('/api/my/week', { week, typed: '5' })).body).toMatchObject({ solved: false, typed: '4' })
    expect((await (await w.client('s2')).post('/api/my/week', { week, typed: '5 cm' })).body.solved).toBe(true)
    const again = await s.get('/api/my/week')
    expect(again.body.classSolved).toBe(1)
    for (const r of [first, wrong, again]) expect(r.text).not.toMatch(/MAXFIY|"key"/)

    vi.setSystemTime(Date.now() + 7 * DAY)
    const later = await (await w.client('s1')).get('/api/my/week')
    expect(later.body.now).toBe(null)
    expect(later.body.last).toMatchObject({ key: '$5$ cm', solution: 'MAXFIY-YECHIM', solved: false })
    expect((await (await w.client('s3')).post('/api/my/week', { week, typed: '5' })).status).toBe(400)
  })

  it('mos masalani tanlaydi, uni boshqa joyda ko‘rsatmaydi, boshqa sinfga bermaydi', async () => {
    add('B1', 'B'); add('C1'); add('X1', 'C', { status: 'qoralama' }); add('X2', 'C', { auto: 0 }); add('X3', 'A')
    const s = await w.client('s1')
    const total = async () => (await s.get('/api/problems?topic=M1-01')).body.rows.map((x: { id: string }) => x.id)
    expect(await total()).toContain('C1')
    await s.get('/api/my/week')
    expect(db.all('SELECT question_id FROM weekly')).toEqual([{ question_id: 'C1' }])
    expect(await total()).not.toContain('C1')
    expect((await (await w.client('b1')).get('/api/my/week')).body.now).toBe(null)
    for (let i = 0; i < 4; i++) {
      const { id } = (await s.post('/api/practice', { topicId: 'M1-01', kind: 'practice' })).body
      expect(db.get(`SELECT 1 FROM practice_items WHERE practice_id = ? AND question_id = 'C1'`, id)).toBeUndefined()
      db.run('UPDATE practices SET finished_at = 1, correct = 0 WHERE id = ?', id)
    }
    vi.setSystemTime(Date.now() + 7 * DAY)
    await (await w.client('s1')).get('/api/my/week')
    expect(db.all('SELECT question_id FROM weekly ORDER BY week').map((x) => (x as { question_id: string }).question_id)).toEqual(['C1', 'B1'])
  })

  it('bosh o‘qituvchi birinchi javobgacha almashtira oladi', async () => {
    add('C1'); add('C2')
    const head = await w.client('head')
    const now = async () => (await head.get('/api/week')).body.grades.find((g: { grade: number }) => g.grade === 7).problem
    const a = await now()
    expect((await (await w.client('ta')).post('/api/week/swap', { grade: 7 })).status).toBe(403)
    expect((await head.post('/api/week/swap', { grade: 7 })).status).toBe(200)
    const b = await now()
    expect(b.id).not.toBe(a.id)
    const s = await w.client('s1')
    await s.post('/api/my/week', { week: weekStart(), typed: '5' })
    expect((await head.post('/api/week/swap', { grade: 7 })).status).toBe(400)
    expect(await now()).toMatchObject({ id: b.id, total: 1, solved: 1 })
    expect((await s.get('/api/week')).status).toBe(403)
  })
})

describe('nishonlar', () => {
  let w: World
  beforeEach(async () => { w = await world({ students: 6 }) })
  afterEach(async () => { await w.app.close(); db.closeDb() })

  it('natijalar tarixidan hisoblanadi', async () => {
    const u = w.ids.s1
    const of = (code: string, id = u) => badges(id).find((x) => x.code === code)!
    expect(badges(u).every((x) => x.level === 0 && x.next)).toBe(true)

    const practice = (topic: string, kind: string, correct: number, n: number, at: number) => {
      const p = Number(db.run('INSERT INTO practices (user_id, topic_id, kind, created_at, finished_at, correct) VALUES (?,?,?,?,?,?)', u, topic, kind, at, at, correct).lastInsertRowid)
      for (let i = 0; i < n; i++) db.run('INSERT INTO practice_items (practice_id, pos, question_id, perm) VALUES (?,?,?,?)', p, i + 1, `M1-01-A-mashq-${i}`, '0123')
    }
    const now = Date.now()
    practice('M1-01', 'practice', 3, 5, now - 8 * DAY)
    expect([of('mavzu').have, of('doimiy').have]).toEqual([0, 1])
    practice('M1-01', 'practice', 4, 5, now)
    practice('M1-01', 'practice', 5, 5, now)
    practice('M1-02', 'practice', 5, 5, now)
    practice('M1-01', 'review', 2, 3, now)
    expect([of('mavzu').have, of('qayta').have, of('xotira').have, of('doimiy').level]).toEqual([2, 1, 1, 1])

    const attempt = (score: number, at: number, no = 1, exam?: number) => {
      const e = exam ?? Number(db.run(`INSERT INTO exams (class_id, title, starts_at, duration_min, n_a, n_b, n_c, plan, status, teacher_id, created_at) VALUES (?,'T',0,40,5,0,0,'[]','closed',?,0)`, w.classA, w.ids.ta).lastInsertRowid)
      const a = Number(db.run(`INSERT INTO attempts (exam_id, user_id, no, status, created_at, submitted_at, score) VALUES (?,?,?,'submitted',0,?,?)`, e, u, no, at, score).lastInsertRowid)
      for (let i = 0; i < 5; i++) db.run('INSERT INTO attempt_items (attempt_id, pos, question_id, topic_id, level, perm, correct, body, options, solution) VALUES (?,?,?,\'M1-01\',\'A\',?,0,\'\',\'[]\',\'\')', a, i + 1, `M1-01-A-imtihon-${i}`, '0123')
      return e
    }
    const e1 = attempt(5, 1); attempt(2, 2, 2, e1) // qayta topshirish: oxirgisi hisobga olinadi
    expect([of('imtihon').have, of('osish').have]).toEqual([0, 0])
    attempt(4, 3)
    expect([of('imtihon').have, of('osish').have]).toEqual([1, 1])

    const c = Number(db.run(`INSERT INTO contests (class_id, title, kind, status, question_sec, total_sec, levels, topics, teacher_id, created_at) VALUES (?,'M','solo','finished',30,30,'[]','[]',?,0)`, w.classA, w.ids.ta).lastInsertRowid)
    for (let i = 1; i <= 6; i++) {
      db.run('INSERT INTO contest_players (contest_id, user_id, joined_at) VALUES (?,?,0)', c, w.ids[`s${i}`])
      if (i < 6) db.run('INSERT INTO contest_answers VALUES (?,?,1,0,1,?,0)', c, w.ids[`s${i}`], 100 - i * 10)
    }
    expect([1, 3, 4, 6].map((i) => of('musobaqa', w.ids[`s${i}`]).have)).toEqual([1, 1, 0, 0])
    expect((await (await w.client('s1')).get('/api/my/badges')).body.badges).toHaveLength(8)
  })
})
