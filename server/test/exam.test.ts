import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, right, TOPICS, world, type Client, type World } from './helpers.ts'
import { sweepExams } from '../exams.ts'
import { cellKey, makePlan } from '../variants.ts'

let w: World
let t: Client
const now = () => Date.now()
async function openExam(over: Record<string, unknown> = {}) {
  const r = await t.post('/api/exams', { title: 'Oylik', classId: w.classA, topics: TOPICS, startsAt: now(), minutes: 80, nA: 20, nB: 12, nC: 8, ...over })
  expect(r.status, r.text).toBe(200)
  expect((await t.post(`/api/exams/${r.body.id}/open`)).status).toBe(200)
  return r.body.id as number
}
beforeEach(async () => { w = await world({ perCell: 20 }); t = await w.client('ta') })
afterEach(async () => { vi.useRealTimers(); await w.app.close(); db.closeDb() })

describe('variant', () => {
  it('hammaga bir xil mavzu va daraja nisbati, tartib osondan qiyinga, savollar takrorlanmaydi', async () => {
    const id = await openExam()
    const shape = (u: string) => db.all<{ topic_id: string; level: string; n: number }>('SELECT topic_id, level, count(*) n FROM attempt_items i JOIN attempts a ON a.id=i.attempt_id WHERE a.exam_id=? AND a.user_id=? GROUP BY 1,2 ORDER BY 1,2', id, w.ids[u])
    expect(shape('s1')).toEqual(shape('s2'))
    const levels = db.all<{ level: string }>('SELECT level FROM attempt_items i JOIN attempts a ON a.id=i.attempt_id WHERE a.user_id=? ORDER BY pos', w.ids.s1).map((x) => x.level).join('')
    expect(levels).toBe('A'.repeat(20) + 'B'.repeat(12) + 'C'.repeat(8))
    const qs = db.all<{ q: string }>('SELECT question_id q FROM attempt_items i JOIN attempts a ON a.id=i.attempt_id WHERE a.user_id=? ORDER BY pos', w.ids.s1).map((x) => x.q)
    expect(new Set(qs).size).toBe(40)
    expect(qs).not.toEqual(db.all<{ q: string }>('SELECT question_id q FROM attempt_items i JOIN attempts a ON a.id=i.attempt_id WHERE a.user_id=? ORDER BY pos', w.ids.s2).map((x) => x.q))
    expect(qs.every((q) => q.includes('imtihon'))).toBe(true)
  })
  it('uch oy ichida o‘sha savol qaytmaydi, yetmasa ochiq aytadi', async () => {
    const all = await Promise.all(['s1', 's2', 's3'].map((x) => w.client(x)))
    const enter = (id: number) => Promise.all(all.map((s) => s.post(`/api/exams/${id}/enter`)))
    const a = await openExam()
    await enter(a)
    await t.post(`/api/exams/${a}/close`)
    const r = await t.post('/api/exams', { title: 'Ikkinchi', classId: w.classA, topics: TOPICS, startsAt: now(), minutes: 80, nA: 20, nB: 12, nC: 8 })
    const b = r.body.id
    await t.post(`/api/exams/${b}/open`)
    await enter(b)
    expect(db.get<{ n: number }>('SELECT count(*) n FROM (SELECT user_id, question_id FROM attempt_items i JOIN attempts a ON a.id=i.attempt_id GROUP BY 1,2 HAVING count(*)>1)')!.n).toBe(0)
    await t.post(`/api/exams/${b}/close`)
    await openExam() // 60 tadan oxirgi 20 A
    const no = await t.post('/api/exams', { title: 'To‘rtinchi', classId: w.classA, topics: TOPICS, startsAt: now(), minutes: 80, nA: 20, nB: 12, nC: 8 })
    expect(no.status).toBe(400)
    expect(no.body.message).toContain('A daraja: 20 ta kerak, 0 ta bor')
  })
  it('reja darajani mavzularga teng bo‘ladi', () => {
    const cap = new Map(TOPICS.flatMap((x) => ['A', 'B', 'C'].map((l) => [cellKey(x, l), 10] as const)))
    const { plan, missing } = makePlan(TOPICS, { A: 20, B: 12, C: 8 }, cap)
    expect(missing).toEqual([])
    const per = TOPICS.map((x) => plan.filter((c) => c.topic === x).reduce((s, c) => s + c.n, 0))
    expect(Math.max(...per) - Math.min(...per)).toBeLessThanOrEqual(1)
  })
})

describe('maxfiylik', () => {
  it('ochiq imtihonda to‘g‘ri javob, daraja, savol kodi va yechim hech bir javobda yo‘q', async () => {
    const id = await openExam()
    const s = await w.client('s1')
    const e = await s.post(`/api/exams/${id}/enter`)
    const a = e.body.attempt.id
    expect(Object.keys(e.body.items[0]).sort()).toEqual(['answer', 'body', 'changedAt', 'flagged', 'image', 'options', 'pos'])
    const saved = await s.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 1, answer: 0, flagged: false, at: now() }] })
    const sub = await s.post(`/api/attempts/${a}/submit`)
    const res = await s.get(`/api/attempts/${a}/result`)
    expect(res.body.items).toBeNull()
    const all = [e, saved, sub, res, await s.get('/api/my/exams'), await s.get('/api/topics'), await s.get(`/api/attempts/${a}/ping`)].map((r) => r.text).join('\n')
    expect(all).not.toMatch(/MAXFIY|"correct"|"level"|question_id|-imtihon-/)
    await t.post(`/api/exams/${id}/close`)
    const after = await s.get(`/api/attempts/${a}/result`)
    expect(after.body.items[0]).toHaveProperty('correct')
    expect(after.body.items[0].solution).toContain('MAXFIY')
  })
  it('o‘qituvchi savollar tahlilini ham faqat yopilgandan keyin ko‘radi', async () => {
    const id = await openExam()
    expect((await t.get(`/api/reports/exams/${id}/questions`)).status).toBe(400)
    await t.post(`/api/exams/${id}/close`)
    expect((await t.get(`/api/reports/exams/${id}/questions`)).status).toBe(200)
  })
  it('o‘quvchi birovning ishini, o‘qituvchi begona sinfni ocholmaydi', async () => {
    const id = await openExam()
    const [s1, s2, b1, tb] = await Promise.all(['s1', 's2', 'b1', 'tb'].map((x) => w.client(x)))
    const a = (await s1.post(`/api/exams/${id}/enter`)).body.attempt.id
    for (const r of [await s2.get(`/api/attempts/${a}/result`), await s2.get(`/api/attempts/${a}/ping`), await s2.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 1, answer: 1, flagged: false, at: now() }] }), await s2.post(`/api/attempts/${a}/submit`), await b1.post(`/api/exams/${id}/enter`)]) expect(r.status).toBe(404)
    for (const u of [`/api/exams/${id}`, `/api/reports/exams/${id}/map`, `/api/reports/exams/${id}/export.xlsx`, `/api/exams/${id}/attempts/${a}`]) expect((await tb.get(u)).status, u).toBe(403)
    expect((await tb.post(`/api/exams/${id}/close`)).status).toBe(403)
  })
})

describe('ball', () => {
  it('40 savolli ishning bali qo‘lda sanalgani bilan bir xil, xatoga jarima yo‘q', async () => {
    const id = await openExam()
    const s = await w.client('s1')
    const e = await s.post(`/api/exams/${id}/enter`)
    let expected = 0
    const changes = e.body.items.map((q: { pos: number; options: string[] }, i: number) => {
      const ok = i % 3 !== 0
      if (i % 10 === 9) return { pos: q.pos, answer: null, flagged: true, at: now() }
      if (ok) expected++
      return { pos: q.pos, answer: ok ? right(q.options) : (right(q.options) + 1) % 4, flagged: false, at: now() }
    })
    await s.put(`/api/attempts/${e.body.attempt.id}/answers`, { changes })
    await s.post(`/api/attempts/${e.body.attempt.id}/submit`)
    const r = await s.get(`/api/attempts/${e.body.attempt.id}/result`)
    expect(r.body).toMatchObject({ score: expected, total: 40 })
  })
  it('ballni o‘qituvchi sabab yozib o‘zgartiradi: kim, qachon, nima uchun saqlanadi', async () => {
    const id = await openExam()
    const s = await w.client('s1')
    const a = (await s.post(`/api/exams/${id}/enter`)).body.attempt.id
    await s.post(`/api/attempts/${a}/submit`)
    expect((await t.post(`/api/exams/${id}/attempts/${a}/score`, { score: 5, reason: '' })).status).toBe(400)
    expect((await t.post(`/api/exams/${id}/attempts/${a}/score`, { score: 5, reason: 'Savolda xato bor edi' })).status).toBe(200)
    expect((await s.get(`/api/attempts/${a}/result`)).body).toMatchObject({ score: 5, changed: true })
    const d = await t.get(`/api/exams/${id}/attempts/${a}`)
    expect(d.body.changes[0]).toMatchObject({ oldScore: 0, newScore: 5, reason: 'Savolda xato bor edi', by: 'Fam-ta Ism' })
  })
})

describe('ishonchlilik', () => {
  it('kompyuter almashsa, o‘sha joydan davom etadi va eski kompyuter yoza olmaydi', async () => {
    const id = await openExam()
    const one = await w.client('s1', '192.168.1.11')
    const a = (await one.post(`/api/exams/${id}/enter`)).body.attempt.id
    await one.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 7, answer: 2, flagged: true, at: now() }] })
    const two = await w.client('s1', '192.168.1.12')
    const ask = await two.post(`/api/exams/${id}/enter`)
    expect(ask.body.error).toBe('confirm_takeover')
    const go = await two.post(`/api/exams/${id}/enter`, { takeover: true })
    expect(go.body.items[6]).toMatchObject({ answer: 2, flagged: true })
    const old = await one.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 7, answer: 1, flagged: false, at: now() }] })
    expect(old).toMatchObject({ status: 409, body: { error: 'other_device' } })
    expect((await t.get(`/api/exams/${id}/attempts/${a}`)).body.events.map((x: { kind: string }) => x.kind)).toContain('takeover')
  })
  it('eski o‘zgarish yangisini bosib ketmaydi, takror yuborish zararsiz', async () => {
    const id = await openExam()
    const s = await w.client('s1')
    const a = (await s.post(`/api/exams/${id}/enter`)).body.attempt.id
    const at = now()
    await s.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 1, answer: 3, flagged: false, at }] })
    await s.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 1, answer: 0, flagged: false, at: at - 5000 }] })
    await s.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 1, answer: 3, flagged: false, at }] })
    expect(db.get<{ answer: number }>('SELECT answer FROM attempt_items WHERE attempt_id=? AND pos=1', a)!.answer).toBe(3)
  })
  it('vaqt tugasa o‘zi topshiriladi; uzilgan kompyuterdagi javob qabul qilinadi, keyin belgilangani yo‘q', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const start = Date.now()
    const id = await openExam()
    const s = await w.client('s1')
    const e = await s.post(`/api/exams/${id}/enter`)
    const a = e.body.attempt.id
    expect(e.body.attempt.endsAt - start).toBe(80 * 60_000)
    vi.setSystemTime(start + 80 * 60_000 + 4000)
    sweepExams()
    expect((await s.get(`/api/attempts/${a}/ping`)).body.status).toBe('submitted')
    vi.setSystemTime(start + 83 * 60_000)
    const q = e.body.items
    const r = await s.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 1, answer: right(q[0].options), flagged: false, at: start + 79 * 60_000 }, { pos: 2, answer: right(q[1].options), flagged: false, at: start + 81 * 60_000 }] })
    expect(r.status).toBe(200)
    expect((await s.get(`/api/attempts/${a}/result`)).body.score).toBe(1)
    // Natijani ko‘rgandan keyin javob qo‘shib bo‘lmaydi
    expect((await s.put(`/api/attempts/${a}/answers`, { changes: [{ pos: 3, answer: right(q[2].options), flagged: false, at: start + 79 * 60_000 }] })).status).toBe(409)
  })
  it('qo‘shimcha vaqt: bitta o‘quvchiga va butun sinfga, keyin kirganlarga ham', async () => {
    const id = await openExam()
    const [s1, s2, s3] = await Promise.all(['s1', 's2', 's3'].map((x) => w.client(x)))
    const a1 = (await s1.post(`/api/exams/${id}/enter`)).body.attempt
    const a2 = (await s2.post(`/api/exams/${id}/enter`)).body.attempt
    await t.post(`/api/exams/${id}/extra`, { minutes: 5, attemptId: a1.id })
    await t.post(`/api/exams/${id}/extra`, { minutes: 10 })
    expect((await s1.get(`/api/attempts/${a1.id}/ping`)).body.endsAt - a1.endsAt).toBe(15 * 60_000)
    expect((await s2.get(`/api/attempts/${a2.id}/ping`)).body.endsAt - a2.endsAt).toBe(10 * 60_000)
    const a3 = (await s3.post(`/api/exams/${id}/enter`)).body.attempt
    expect(a3.endsAt - a3.now).toBeGreaterThan(89 * 60_000)
  })
  it('bir marta topshiriladi, qayta ruxsatni faqat o‘qituvchi beradi', async () => {
    const id = await openExam({ nA: 5, nB: 0, nC: 0 })
    const s = await w.client('s1')
    const a = (await s.post(`/api/exams/${id}/enter`)).body.attempt.id
    await s.post(`/api/attempts/${a}/submit`)
    expect((await s.post(`/api/exams/${id}/enter`)).status).toBe(409)
    expect((await s.post(`/api/exams/${id}/retake`, { userId: w.ids.s1 })).status).toBe(403)
    expect((await t.post(`/api/exams/${id}/retake`, { userId: w.ids.s1 })).status).toBe(200)
    const b = await s.post(`/api/exams/${id}/enter`)
    expect(b.status).toBe(200)
    expect(b.body.attempt.id).not.toBe(a)
  })
  it('ishlatilmagan qayta ruxsat oldingi ballni yashirmaydi, kelmagan o‘quvchining savollari zaxirada qoladi', async () => {
    const id = await openExam()
    const s = await w.client('s1')
    const e = (await s.post(`/api/exams/${id}/enter`)).body
    await s.put(`/api/attempts/${e.attempt.id}/answers`, { changes: [{ pos: 1, answer: right(e.items[0].options), flagged: false, at: Date.now() }] })
    await s.post(`/api/attempts/${e.attempt.id}/submit`)
    await t.post(`/api/exams/${id}/retake`, { userId: w.ids.s1 })
    const used = () => db.all<{ id: string }>('SELECT question_id AS id FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id WHERE a.exam_id = ? AND a.user_id = ?', id, w.ids.s2).length
    expect(used()).toBeGreaterThan(0)
    const body = { classId: w.classA, topics: TOPICS, nA: 1, nB: 1, nC: 1 }
    const before = (await t.post('/api/exams/check', body)).body.have
    await t.post(`/api/exams/${id}/close`)
    const row = (await t.get(`/api/exams/${id}`)).body.rows.find((r: { userId: number }) => r.userId === w.ids.s1)
    expect(row).toMatchObject({ status: 'submitted', score: 1 })
    // s1 ishlagan variant hamon band, ishlatilmagani esa bo‘shadi
    expect((await t.post('/api/exams/check', body)).body.have.A).toBeGreaterThanOrEqual(before.A)
    db.run(`DELETE FROM attempts WHERE exam_id = ? AND user_id = ?`, id, w.ids.s1)
    expect((await t.post('/api/exams/check', body)).body.have.A).toBe(60)
  })
  it('imtihon maktab tarmog‘idan tashqarida ochilmaydi', async () => {
    const id = await openExam()
    const s = await w.client('s1', '84.54.70.1')
    expect(await s.post(`/api/exams/${id}/enter`)).toMatchObject({ status: 403, body: { error: 'not_school' } })
    // X-Forwarded-For bilan aldab bo‘lmaydi
    expect((await s.req('POST', `/api/exams/${id}/enter`, {}, { 'x-forwarded-for': '192.168.1.5' })).status).toBe(403)
    const inside = await w.client('s1')
    expect((await inside.req('POST', `/api/exams/${id}/enter`, {}, { 'x-forwarded-for': '192.168.1.5' })).status).toBe(403)
  })
  it('boshqa oynaga o‘tish yoziladi va imtihonni to‘xtatmaydi', async () => {
    const id = await openExam()
    const s = await w.client('s1')
    const a = (await s.post(`/api/exams/${id}/enter`)).body.attempt.id
    await s.post(`/api/attempts/${a}/blur`, { seconds: 12 })
    const row = (await t.get(`/api/exams/${id}`)).body.rows.find((r: { userId: number }) => r.userId === w.ids.s1)
    expect(row).toMatchObject({ blurs: 1, status: 'active' })
  })
})

describe('hisobotlar', () => {
  it('mavzular xaritasi, tahlil, Excel va PDF', async () => {
    const id = await openExam()
    const s = await w.client('s1')
    const e = await s.post(`/api/exams/${id}/enter`)
    await s.put(`/api/attempts/${e.body.attempt.id}/answers`, { changes: e.body.items.map((q: { pos: number; options: string[] }) => ({ pos: q.pos, answer: right(q.options), flagged: false, at: now() })) })
    await s.post(`/api/attempts/${e.body.attempt.id}/submit`)
    await t.post(`/api/exams/${id}/close`)
    const map = (await t.get(`/api/reports/exams/${id}/map`)).body
    expect(map.rows[0]).toMatchObject({ total: 100 })
    expect(map.rows).toHaveLength(1) // kelmaganlar “0%” bo‘lib ko‘rinmaydi
    expect((await t.get(`/api/reports/exams/${id}/questions`)).body.questions[0]).toMatchObject({ pct: 100, n: 1, topWrong: null })
    expect((await t.get(`/api/reports/classes/${w.classA}/growth`)).body.average).toEqual([100])
    expect((await t.get(`/api/reports/exams/${id}/export.xlsx`)).raw.subarray(0, 2).toString()).toBe('PK')
    expect((await t.get(`/api/reports/exams/${id}/export.pdf`)).raw.subarray(0, 5).toString()).toBe('%PDF-')
    // Xato qilmagan o‘quvchida ishlanadigan mavzu yo‘q, kelmaganlarda ham
    expect(db.all('SELECT * FROM mastery')).toEqual([])
  })
})
