import { copyFileSync, utimesSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db, right, TOPICS, world, type Client, type World } from './helpers.ts'
import { hashPassword } from '../auth.ts'
import { backupPath, restoreBackup, makeBackup, listBackups } from '../backup.ts'
import { checkRow, COLUMNS, exportXlsx, formulaError, importXlsx, saveImage } from '../questions.ts'
import { points, snakeTeams, teamCount } from '../teams.ts'
import { makeLogin } from '../admin.ts'
import { practiceSize } from '../practice.ts'

let w: World
beforeEach(async () => { w = await world({ students: 8 }) })
afterEach(async () => { vi.useRealTimers(); await w.app.close(); db.closeDb() })

describe('kirish va rollar', () => {
  it('har bir /api yo‘li rolni tekshiradi: mehmon hech narsa ololmaydi, kodlangan yo‘l ham', async () => {
    const routes = ['/api/questions', '/api/questions/export', '/%61pi/questions/export', '/api/exams', '/api/admin/users', '/api/admin/backups', '/api/topics', '/api/my/exams', '/api/contests/1/stream', '/api/lectures/M1-01/file']
    for (const u of routes) expect((await w.app.inject(u)).statusCode, u).toBe(401)
    const s = await w.client('s1')
    for (const u of routes.filter((r) => !r.includes('my') && !r.includes('topics') && !r.includes('lectures') && !r.includes('contests/1'))) expect((await s.get(u)).status, u).toBe(403)
    const t = await w.client('ta')
    for (const u of ['/api/questions', '/api/admin/users', '/api/admin/audit']) expect((await t.get(u)).status, u).toBe(403)
    const a = await w.client('admin')
    for (const u of ['/api/questions', '/api/exams', '/api/contests']) expect((await a.get(u)).status, u).toBe(403)
  })
  it('vaqtinchalik parol birinchi kirishda almashtiriladi; tiklash eski sessiyani uzadi', async () => {
    const a = await w.client('admin')
    const c = (await a.post('/api/admin/users/bulk', { classId: w.classA, names: '1. Tursunov Ali Vali o‘g‘li\nTursunov Akmal' })).body.created
    expect(c.map((x: { login: string }) => x.login)).toEqual(['tursunov.a', 'tursunov.a2'])
    const s = await w.client('s1')
    s.cookie = ''
    await s.login(c[0].login, c[0].password)
    expect((await s.get('/api/my/exams')).body.error).toBe('must_change')
    expect((await s.post('/api/password', { old: c[0].password, next: 'qisqa' })).status).toBe(400)
    expect((await s.post('/api/password', { old: c[0].password, next: 'yangi-parolim-7' })).status).toBe(200)
    expect((await s.get('/api/my/exams')).status).toBe(200)
    await a.post('/api/admin/users/reset', { ids: [db.get<{ id: number }>('SELECT id FROM users WHERE login=?', c[0].login)!.id] })
    expect((await s.get('/api/my/exams')).status).toBe(401)
    expect(db.get<{ pass_hash: string }>('SELECT pass_hash FROM users WHERE login=?', c[1].login)!.pass_hash).toMatch(/^\$argon2id\$/)
  })
  it('besh marta xato paroldan keyin kutish so‘raladi; boshqa saytdan yozish rad etiladi', async () => {
    const s = await w.client('s1', '192.168.9.9')
    for (let i = 0; i < 5; i++) expect((await s.post('/api/login', { login: 's2', password: 'xato' })).status).toBe(401)
    expect((await s.post('/api/login', { login: 's2', password: 'xato' })).status).toBe(429)
    expect((await s.req('POST', '/api/logout', {}, { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
    expect((await s.req('POST', '/api/logout', {}, { 'x-zis': '' })).status).toBe(403)
  })
  it('login familiyadan tuziladi, kirill va o‘ g‘ harflari bilan ham', () => {
    expect(makeLogin('G‘aniyeva', 'O‘g‘iloy', () => false)).toBe('ganiyeva.o')
    expect(makeLogin('Шарипов', 'Жасур', () => false)).toBe('sharipov.j')
  })
})

describe('savollar bazasi', () => {
  const row = { id: 'M9-01-A-001', kitob: 'M9', mavzu_raqami: '1', mavzu_nomi: 'Yangi', sinf: '7', daraja: 'A', savol: '$2+2$ nechaga teng?', variant_a: '$4$', variant_b: '$5$', variant_c: '$6$', variant_d: '$7$', togri_javob: 'A', yechim: '', rasm: '', maruza_havola: 'M9-01', foydalanish: 'mashq', holat: 'qoralama' }
  const err = (o: object) => checkRow({ ...row, ...o }, (n) => n === 'bor.png').join('; ')
  it('xato qatorlarni aytadi', () => {
    expect(err({})).toBe('')
    expect(err({ savol: '' })).toContain('bo‘sh maydon: savol')
    expect(err({ variant_b: '$ 4 $' })).toContain('A va B variantlar bir xil')
    expect(err({ savol: '$\\frac{1$' })).toContain('formula ochilmaydi')
    expect(err({ rasm: 'yoq.png' })).toContain('rasm topilmadi')
    expect(err({ daraja: 'C' })).toContain('yechim')
    expect(formulaError('narxi $5 so‘m')).toContain('yopilmagan')
  })
  it('eksport qilingan jadval qayta yuklanadi, takror id rad etiladi', async () => {
    const q = db.all<never>(`SELECT q.*, t.book, t.num, t.name FROM questions q JOIN topics t ON t.id=q.topic_id WHERE q.id LIKE 'M1-01-A-mashq%'`)
    const buf = await exportXlsx(q)
    const h = await w.client('head')
    const again = await h.post('/api/questions/import?apply=1', buf)
    expect(again.body).toMatchObject({ total: 6, ok: 0, added: 0 })
    expect(again.body.errors[0].errors[0]).toContain('takror id')
    expect(await importXlsx(buf, { apply: true, update: true, userId: w.ids.head })).toMatchObject({ updated: 6, errors: [] })
    expect(COLUMNS).toHaveLength(17)
  })
  it('qoralama savol o‘quvchiga tushmaydi; rasm o‘rniga skript yuklab bo‘lmaydi', async () => {
    const h = await w.client('head')
    await h.post('/api/questions/status', { status: 'qoralama', filter: { topic: 'M1-01' } })
    const s = await w.client('s1')
    expect((await s.post('/api/practice', { topicId: 'M1-01', kind: 'practice' })).status).toBe(400)
    expect(() => saveImage('a.png', Buffer.from('<svg onload=alert(1)>'))).toThrow()
  })
})

describe('musobaqa', () => {
  const make = async (t: Client, over = {}) => (await t.post('/api/contests', { classId: w.classA, topics: TOPICS, levels: ['A', 'B'], count: 5, kind: 'solo', questionSec: 30, ...over })).body.id as number
  const code = (id: number) => db.get<{ code: string }>('SELECT code FROM contests WHERE id=?', id)!.code
  it('to‘liq o‘yin: javob faqat vaqt tugagach ochiladi, ball va o‘rinlar to‘g‘ri', async () => {
    const t = await w.client('ta')
    const id = await make(t)
    expect(db.all<{ q: string }>('SELECT question_id q FROM contest_items WHERE contest_id=?', id).every((x) => !x.q.includes('imtihon'))).toBe(true)
    const [s1, s2, b1] = await Promise.all(['s1', 's2', 'b1'].map((x) => w.client(x)))
    expect(code(id)).toMatch(/^\d{6}$/)
    expect((await b1.post('/api/contests/join', { code: code(id) })).status).toBe(404)
    for (const s of [s1, s2]) expect((await s.post('/api/contests/join', { code: code(id) })).status).toBe(200)
    expect((await b1.get(`/api/contests/${id}/state`)).status).toBe(404)
    expect((await s1.get(`/api/contests/${id}/state`)).body.question).toBeNull()
    await t.post(`/api/contests/${id}/start`)
    for (let pos = 1; pos <= 5; pos++) {
      const st = (await s1.get(`/api/contests/${id}/state`)).body
      expect(st).toMatchObject({ cur: pos, phase: 'question' })
      expect(st.question.correct).toBeUndefined()
      const ok = right(st.question.options)
      await s1.post(`/api/contests/${id}/answer`, { pos, answer: ok })
      const mid = (await s1.get(`/api/contests/${id}/state`)).body
      expect(mid.answer).toEqual({ index: ok }) // to‘g‘ri-noto‘g‘riligi hali aytilmaydi
      expect(mid.me.points).toBeUndefined()
      await s2.post(`/api/contests/${id}/answer`, { pos, answer: (ok + 1) % 4 })
      const rev = (await s2.get(`/api/contests/${id}/state`)).body
      expect(rev).toMatchObject({ phase: 'reveal', question: { correct: ok }, me: { rank: 2, points: 0 } })
      expect(rev.question.distribution.reduce((a: number, b: number) => a + b)).toBe(2)
      expect(rev.top).toBeUndefined()
      expect((await s2.post(`/api/contests/${id}/answer`, { pos, answer: ok })).status).toBe(409)
      await t.post(`/api/contests/${id}/next`, { cur: pos })
    }
    const host = (await t.get(`/api/contests/${id}/state`)).body
    expect(host).toMatchObject({ status: 'finished', code: null })
    expect(host.top).toHaveLength(1) // nol ball umumiy ekranda ko‘rsatilmaydi
    const mine = (await s2.get(`/api/contests/${id}/mine`)).body.items
    expect(mine).toHaveLength(5)
    expect(mine[0].solution).toContain('MAXFIY')
    expect((await s2.get('/api/my/topics')).body.topics.filter((x: { status: string }) => x.status === 'weak').length).toBeGreaterThan(0)
  })
  it('vaqt tugasa savol o‘zi yopiladi, “to‘xtab turing” keyingisini kutdiradi', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
    const t = await w.client('ta')
    const s = await w.client('s1')
    const id = await make(t, { questionSec: 10 })
    await s.post('/api/contests/join', { code: code(id) })
    await t.post(`/api/contests/${id}/start`)
    const phase = () => db.get<{ phase: string; cur: number; status: string }>('SELECT phase, cur, status FROM contests WHERE id=?', id)
    vi.advanceTimersByTime(11_100)
    expect(phase()).toMatchObject({ phase: 'reveal', cur: 1 })
    vi.advanceTimersByTime(8_100)
    expect(phase()).toMatchObject({ phase: 'question', cur: 2 })
    await t.post(`/api/contests/${id}/hold`)
    vi.advanceTimersByTime(60_000)
    expect(phase()).toMatchObject({ phase: 'reveal', cur: 2 })
    await t.post(`/api/contests/${id}/next`, { cur: 2 })
    await t.post(`/api/contests/${id}/next`, { cur: 2 }) // ikki marta bosildi
    expect(phase()).toMatchObject({ phase: 'question', cur: 3 })
  })
  it('jamoalar 3–5 kishidan, jamoa bali o‘rtacha', async () => {
    const t = await w.client('ta')
    const id = await make(t, { kind: 'team' })
    for (let i = 1; i <= 7; i++) await (await w.client(`s${i}`)).post('/api/contests/join', { code: code(id) })
    await t.post(`/api/contests/${id}/teams`)
    const teams = (await t.get(`/api/contests/${id}/state`)).body.teams
    expect(teams.map((x: { members: unknown[] }) => x.members.length).sort()).toEqual([3, 4])
    expect((await t.post(`/api/contests/${id}/start`)).status).toBe(200)
  })
  it('o‘z tezligida: savollar ketma-ket, hamma tugatsa musobaqa yakunlanadi', async () => {
    const t = await w.client('ta')
    const s = await w.client('s1')
    const id = await make(t, { kind: 'self', totalMin: 10 })
    await s.post('/api/contests/join', { code: code(id) })
    await t.post(`/api/contests/${id}/start`)
    for (let i = 0; i < 5; i++) {
      const q = (await s.get(`/api/contests/${id}/state`)).body.question
      expect(q.correct).toBeUndefined()
      await s.post(`/api/contests/${id}/answer`, { pos: q.pos, answer: right(q.options) })
    }
    expect((await s.get(`/api/contests/${id}/state`)).body).toMatchObject({ status: 'finished', me: { correct: 5, rank: 1 } })
  })
  it('ball qoidasi va jamoa taqsimoti', () => {
    expect([points('A', true, 0, 1000), points('B', true, 1000, 1000), points('C', true, 500, 1000), points('C', false, 0, 1000)]).toEqual([120, 150, 220, 0])
    for (let n = 6; n <= 40; n++) {
      const sizes = new Map<number, number>()
      for (const x of snakeTeams(Array.from({ length: n }, (_, i) => i)).values()) sizes.set(x, (sizes.get(x) ?? 0) + 1)
      expect(sizes.size).toBe(teamCount(n))
      expect(Math.min(...sizes.values())).toBeGreaterThanOrEqual(3)
      expect(Math.max(...sizes.values())).toBeLessThanOrEqual(5)
    }
  })
})

describe('xatolar ustida ishlash', () => {
  async function play(s: Client, id: number, wrong = 0) {
    const p = (await s.get(`/api/practice/${id}`)).body
    for (const q of p.items) {
      expect(q.correct).toBeUndefined()
      const ok = right(q.options)
      const r = await s.post(`/api/practice/${id}/answer`, { pos: q.pos, answer: q.pos <= wrong ? (ok + 1) % 4 : ok })
      expect(r.body.correct).toBe(ok)
    }
    return (await s.get(`/api/practice/${id}`)).body
  }
  it('80% dan past bo‘lsa yangi savollar, o‘tsa o‘zlashtirildi, ikki haftadan keyin 3 ta savol', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const s = await w.client('s1')
    const start = async (kind: string) => (await s.post('/api/practice', { topicId: 'M1-01', kind })).body.id
    const one = await play(s, await start('practice'), 3)
    expect(one).toMatchObject({ passed: false })
    const two = await play(s, await start('practice'), 1)
    const q = db.all<{ q: string }>('SELECT question_id q FROM practice_items')
    expect(new Set(q.map((x) => x.q)).size).toBe(q.length) // savollar yangi
    expect(q.every((x) => !x.q.includes('imtihon'))).toBe(true)
    expect(two.passed).toBe(true)
    expect(db.get('SELECT status FROM mastery')).toEqual({ status: 'mastered' })
    expect(await start('review')).toBeUndefined()
    vi.setSystemTime(Date.now() + 14 * 86_400_000 + 1000)
    s.cookie = ''; await s.login('s1')
    const rid = await start('review')
    expect((await play(s, rid, 0)).items).toHaveLength(3)
  })
  it('mashq hajmi 5–10 oralig‘ida', () => expect([0, 6, 12, 18, 40].map(practiceSize)).toEqual([5, 6, 6, 9, 10]))
})

describe('zaxira nusxa', () => {
  it('to‘liq tiklanadi, oldingi holat ham saqlab qolinadi', async () => {
    const name = await makeBackup()
    db.run('UPDATE users SET first_name = ? WHERE login = ?', 'O‘zgargan', 's1')
    db.run('INSERT INTO users (login, pass_hash, role, first_name, last_name, created_at) VALUES (?,?,?,?,?,0)', 'keyingi', await hashPassword('x'), 'head', 'a', 'b')
    const safety = await restoreBackup(name)
    expect(db.get('SELECT first_name FROM users WHERE login = ?', 's1')).toEqual({ first_name: 'Ism' })
    expect(db.get('SELECT 1 FROM users WHERE login = ?', 'keyingi')).toBeUndefined()
    expect(listBackups().map((b) => b.name)).toContain(safety)
    expect((await (await w.client('ta')).get('/api/exams')).status).toBe(200)
  })
  it('muddati o‘tgan eski nusxadan ham tiklanadi: tozalash uni yo‘lda o‘chirib yubormaydi', async () => {
    const name = await makeBackup()
    const old = new Date(Date.now() - 60 * 86_400_000)
    utimesSync(backupPath(name), old, old)
    for (const s of ['01', '02', '03']) copyFileSync(backupPath(name), backupPath(name).replace(/\d{4}-\d\d-\d\d_\d{6}/, `2020-01-01_0000${s}`))
    await restoreBackup(name)
    expect(db.get('SELECT 1 FROM users WHERE login = ?', 's1')).toBeTruthy()
  })
})
