import type { FastifyInstance } from 'fastify'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.DATA_DIR = mkdtempSync(join(tmpdir(), 'zis-test-'))
process.env.NODE_ENV = 'test'
const { buildApp } = await import('../app.ts')
const { hashPassword } = await import('../auth.ts')
const db = await import('../db.ts')
export { db }

const PASS = 'sinov-paroli-1'
const hash = await hashPassword(PASS)

export class Client {
  app: FastifyInstance
  cookie = ''
  ip: string
  constructor(app: FastifyInstance, ip = '192.168.1.10') { this.app = app; this.ip = ip }
  async req(method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: unknown, headers: Record<string, string> = {}) {
    const raw = Buffer.isBuffer(body)
    const r = await this.app.inject({ method, url, remoteAddress: this.ip, payload: method === 'GET' ? undefined : raw ? body : JSON.stringify(body ?? {}),
      headers: { cookie: this.cookie, 'x-zis': '1', ...(method === 'GET' ? {} : { 'content-type': raw ? 'application/octet-stream' : 'application/json' }), ...headers } })
    const set = r.headers['set-cookie']
    if (set) this.cookie = String(set).split(';')[0]
    let json: any = null
    try { json = r.json() } catch { /* fayl */ }
    return { status: r.statusCode, body: json, text: r.payload, raw: r.rawPayload, headers: r.headers }
  }
  get = (u: string) => this.req('GET', u)
  post = (u: string, b?: unknown) => this.req('POST', u, b)
  put = (u: string, b?: unknown) => this.req('PUT', u, b)
  async login(login: string, password = PASS) { const r = await this.post('/api/login', { login, password }); if (r.status !== 200) throw new Error(r.text); return this }
}

export const TOPICS = ['M1-01', 'M1-02', 'M1-03']
export interface World { app: FastifyInstance; client: (login: string, ip?: string) => Promise<Client>; ids: Record<string, number>; classA: number; classB: number }

/** Yangi baza: ikki sinf, o‘qituvchilar, o‘quvchilar va 3 mavzuda savollar. To‘g‘ri variant doim “t…” bilan boshlanadi. */
export async function world(opt: { students?: number; perCell?: number } = {}): Promise<World> {
  db.openDb(join(process.env.DATA_DIR!, `t${Math.random().toString(36).slice(2)}.db`))
  const { run, tx } = db
  const ids: Record<string, number> = {}
  const add = (login: string, role: string, cls: number | null = null) => {
    ids[login] = Number(run('INSERT INTO users (login, pass_hash, role, first_name, last_name, class_id, must_change, created_at) VALUES (?,?,?,?,?,?,0,?)', login, hash, role, 'Ism', `Fam-${login}`, cls, Date.now()).lastInsertRowid)
  }
  let classA = 0, classB = 0
  tx(() => {
    classA = Number(run(`INSERT INTO classes (grade, letter) VALUES (7,'A')`).lastInsertRowid)
    classB = Number(run(`INSERT INTO classes (grade, letter) VALUES (8,'B')`).lastInsertRowid)
    add('admin', 'admin'); add('head', 'head'); add('ta', 'teacher'); add('tb', 'teacher')
    run('INSERT INTO teacher_classes VALUES (?,?)', ids.ta, classA); run('INSERT INTO teacher_classes VALUES (?,?)', ids.tb, classB)
    for (let i = 1; i <= (opt.students ?? 3); i++) add(`s${i}`, 'student', classA)
    add('b1', 'student', classB)
    TOPICS.forEach((t, i) => run('INSERT INTO topics VALUES (?,?,?,?,?)', t, 'M1', i + 1, `Mavzu ${i + 1}`, 7))
    for (const t of TOPICS) for (const l of ['A', 'B', 'C']) for (const [usage, n] of [['imtihon', opt.perCell ?? 8], ['musobaqa', 6], ['mashq', 6]] as const) for (let k = 0; k < n; k++) {
      const id = `${t}-${l}-${usage}-${k}`
      run(`INSERT INTO questions (id, topic_id, grade, level, body, options, answer, solution, lecture_ref, usage, status, updated_at) VALUES (?,?,7,?,?,?,?,?,?,?,'tasdiqlangan',0)`,
        id, t, l, `Savol matni ${k} (${usage})`, JSON.stringify([0, 1, 2, 3].map((x) => (x === k % 4 ? `t${k}` : `x${k}${x}`))), String(k % 4), `MAXFIY-YECHIM ${id}`, t, usage)
    }
  })
  const app = await buildApp()
  await app.ready()
  return { app, ids, classA, classB, client: (login, ip) => new Client(app, ip).login(login) }
}
export const right = (options: string[]) => options.findIndex((o) => o.startsWith('t'))
