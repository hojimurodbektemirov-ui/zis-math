/**
 * Yuk sinovi: 100 ta sinov o‘quvchisi bir vaqtda imtihon topshiradi (npm run load).
 * Alohida vaqtinchalik bazada ishlaydi, maktab bazasiga tegmaydi. Hech bir javob yo‘qolmaganini va ballar to‘g‘riligini ham tekshiradi.
 */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const USERS = Number(process.argv[2] ?? 100)
const PACE = Number(process.argv[3] ?? 1000) // har o‘quvchi shuncha ms da bitta javob beradi (haqiqatda ~2 daqiqada bitta)
const dir = mkdtempSync(join(tmpdir(), 'zis-load-'))
process.env.DATA_DIR = dir
const { buildApp } = await import('./app.ts')
const { hashPassword } = await import('./auth.ts')
const db = await import('./db.ts')
const { sweepExams } = await import('./exams.ts')

db.openDb(join(dir, 'load.db'))
const hash = await hashPassword('yuk-sinovi-1')
const classes: number[] = []
db.tx(() => {
  const user = (login: string, role: string, cls: number | null) => Number(db.run('INSERT INTO users (login, pass_hash, role, first_name, last_name, class_id, must_change, created_at) VALUES (?,?,?,?,?,?,0,0)', login, hash, role, 'Sinov', login, cls).lastInsertRowid)
  const t = user('ustoz', 'teacher', null)
  for (let c = 0; c < Math.ceil(USERS / 25); c++) {
    classes.push(Number(db.run('INSERT INTO classes (grade, letter) VALUES (?,?)', 5 + (c % 7), `S${c}`).lastInsertRowid))
    db.run('INSERT INTO teacher_classes VALUES (?,?)', t, classes[c])
  }
  for (let i = 0; i < USERS; i++) user(`s${i}`, 'student', classes[Math.floor(i / 25)])
  for (let k = 1; k <= 5; k++) {
    db.run('INSERT INTO topics VALUES (?,?,?,?,?)', `L-0${k}`, 'L', k, `Mavzu ${k}`, 7)
    for (const l of ['A', 'B', 'C']) for (let q = 0; q < 12; q++) db.run(`INSERT INTO questions (id, topic_id, grade, level, body, options, answer, solution, lecture_ref, usage, status, updated_at) VALUES (?,?,7,?,?,?,?,'','x','imtihon','tasdiqlangan',0)`, `L-0${k}-${l}-${q}`, `L-0${k}`, l, `Savol ${q}`, JSON.stringify(['a', 'b', 'c', 'd'].map((x) => `${x}${q}`)), String(q % 4))
  }
})
const app = await buildApp()
const base = await app.listen({ port: 0, host: '127.0.0.1' })
const sweep = setInterval(() => sweepExams(), 2000)

const times: Record<string, number[]> = {}
async function client(login: string) {
  let cookie = ''
  const call = async (kind: string, method: string, path: string, body: unknown = {}) => {
    const t = performance.now()
    const r = await fetch(base + path, { method, headers: { cookie, 'x-zis': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const json = await r.json() as any
    ;(times[kind] ??= []).push(performance.now() - t)
    if (!r.ok) throw new Error(`${path}: ${r.status} ${JSON.stringify(json)}`)
    cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie
    return json
  }
  await call('Kirish', 'POST', '/api/login', { login, password: 'yuk-sinovi-1' })
  return call
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const teacher = await client('ustoz')
const exams: number[] = []
for (const classId of classes) {
  const { id } = await teacher('Yaratish', 'POST', '/api/exams', { title: 'Yuk sinovi', classId, topics: [1, 2, 3, 4, 5].map((k) => `L-0${k}`), startsAt: Date.now(), minutes: 80, nA: 20, nB: 12, nC: 8 })
  await teacher('Ochish', 'POST', `/api/exams/${id}/open`)
  exams.push(id)
}
let lost = 0
let wrongScore = 0
await Promise.all(Array.from({ length: USERS }, async (_, i) => {
  const call = await client(`s${i}`)
  const e = await call('Imtihonni ochish', 'POST', `/api/exams/${exams[Math.floor(i / 25)]}/enter`)
  const id = e.attempt.id as number
  const mine = new Map<number, number>()
  await wait(Math.random() * PACE)
  for (const q of e.items) {
    const answer = Math.floor(Math.random() * 4)
    mine.set(q.pos, answer)
    await call('Javobni saqlash', 'PUT', `/api/attempts/${id}/answers`, { changes: [{ pos: q.pos, answer, flagged: false, at: Date.now() }] })
    await wait(PACE * (0.5 + Math.random()))
  }
  await call('Topshirish', 'POST', `/api/attempts/${id}/submit`)
  const rows = db.all<{ pos: number; answer: number; correct: number }>('SELECT pos, answer, correct FROM attempt_items WHERE attempt_id = ?', id)
  lost += rows.filter((r) => mine.get(r.pos) !== r.answer).length
  const score = db.get<{ score: number }>('SELECT score FROM attempts WHERE id = ?', id)!.score
  if (score !== rows.filter((r) => mine.get(r.pos) === r.correct).length) wrongScore++
}))
clearInterval(sweep)
await app.close(); db.closeDb(); rmSync(dir, { recursive: true, force: true })

console.log(`${USERS} o‘quvchi, har biri ${PACE} ms da bitta javob\n`)
for (const [k, v] of Object.entries(times)) {
  v.sort((a, b) => a - b)
  const p = (x: number) => `${v[Math.min(v.length - 1, Math.floor(v.length * x))].toFixed(0)} ms`
  console.log(`${k.padEnd(18)} ${String(v.length).padStart(5)} ta   o‘rtacha ${p(0.5).padStart(7)}   95% ${p(0.95).padStart(7)}   eng sekini ${p(1).padStart(7)}`)
}
const slow = times['Javobni saqlash'].at(-1)!
const ok = !lost && !wrongScore && slow < 2000
console.log(`\nYo‘qolgan javob: ${lost}. Noto‘g‘ri ball: ${wrongScore}. ${ok ? 'SINOVDAN O‘TDI' : 'SINOVDAN O‘TMADI'}`)
process.exit(ok ? 0 : 1)
