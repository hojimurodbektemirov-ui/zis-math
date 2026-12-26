import { hash, verify } from '@node-rs/argon2'
import { createHash, randomBytes, randomInt } from 'node:crypto'
import { BlockList, isIPv6 } from 'node:net'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { config } from './config.ts'
import { all, audit, get, run } from './db.ts'
import { AppError, asBody, bad, DAY, forbidden, str } from './util.ts'

export type Role = 'student' | 'teacher' | 'head' | 'admin'
export interface User {
  id: number
  login: string
  role: Role
  first_name: string
  last_name: string
  class_id: number | null
  must_change: number
  session: string
}
declare module 'fastify' {
  interface FastifyRequest { user: User | null }
  interface FastifyContextConfig { roles?: Role[] | 'public' | 'any'; allowTempPassword?: boolean }
}

const COOKIE = 'zis_session'
const SESSION_AGE: Record<Role, number> = { student: 12 * 3600_000, teacher: 7 * DAY, head: 7 * DAY, admin: 12 * 3600_000 }

/* ---------- parol: Argon2id (OWASP tavsiyasi: 19 MiB, 2 aylanish) ---------- */
const ARGON = { memoryCost: 19_456, timeCost: 2, parallelism: 1 }
export const hashPassword = (p: string) => hash(p, ARGON)
const DUMMY = await hashPassword(randomBytes(16).toString('hex'))

/** Vaqtinchalik parol: o‘xshash belgilarsiz (0/o, 1/l/i) — qog‘ozdan o‘qib yozish oson. */
export function tempPassword(len = 8) {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789'
  return Array.from({ length: len }, () => abc[randomInt(abc.length)]).join('')
}

/* ---------- maktab tarmog‘i ---------- */
const nets = new BlockList()
for (const n of config.schoolNetworks) {
  const [ip, bits] = n.split('/')
  const v6 = isIPv6(ip)
  nets.addSubnet(ip, bits === undefined ? (v6 ? 128 : 32) : Number(bits), v6 ? 'ipv6' : 'ipv4')
}
export function inSchool(req: FastifyRequest): boolean {
  // Proksi ortida turib, TRUST_PROXY sozlanmagan bo‘lsa haqiqiy manzil noma’lum — xavfsiz tomonga: rad etamiz.
  if (!config.trustProxy && req.headers['x-forwarded-for']) return false
  const ip = req.ip.replace(/^::ffff:/, '')
  return nets.check(ip, isIPv6(ip) ? 'ipv6' : 'ipv4')
}

/* ---------- parol tanlashdan himoya ---------- */
const fails = new Map<string, { n: number; until: number; last: number }>()
const LIMIT = { pair: 5, ip: 200 } // butun sinf bitta tashqi manzildan kirishi mumkin
function checkLimit(key: string) {
  const f = fails.get(key)
  if (f && f.until > Date.now()) {
    throw new AppError(429, 'too_many', `Juda ko‘p urinish bo‘ldi. ${Math.ceil((f.until - Date.now()) / 1000)} soniyadan keyin qayta urinib ko‘ring.`)
  }
}
function addFail(key: string, max: number) {
  const now = Date.now()
  const f = fails.get(key)
  const n = f && now - f.last < 15 * 60_000 ? f.n + 1 : 1
  // Har keyingi beshlikda kutish ikki barobar uzayadi: 30 s, 60 s, 120 s … 15 daqiqagacha
  const until = n % max === 0 ? now + Math.min(15 * 60_000, 30_000 * 2 ** (n / max - 1)) : 0
  fails.set(key, { n, until, last: now })
  if (fails.size > 10_000) for (const [k, v] of fails) if (now - v.last > 15 * 60_000) fails.delete(k)
}

const tokenId = (t: string) => createHash('sha256').update(t).digest('hex')

function loadUser(req: FastifyRequest): User | null {
  const token = req.cookies[COOKIE]
  if (!token) return null
  const id = tokenId(token)
  const u = get<User & { created: number; seen: number }>(
    `SELECT u.id, u.login, u.role, u.first_name, u.last_name, u.class_id, u.must_change, s.id AS session, s.created_at AS created, s.seen_at AS seen
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND u.active = 1`, id)
  if (!u) return null
  const now = Date.now()
  if (now - u.created > SESSION_AGE[u.role]) { run('DELETE FROM sessions WHERE id = ?', id); return null }
  if (now - u.seen > 60_000) run('UPDATE sessions SET seen_at = ? WHERE id = ?', now, id)
  return u
}

export const me = (req: FastifyRequest): User => {
  if (!req.user) throw new AppError(401, 'unauthorized', 'Avval tizimga kiring.')
  return req.user
}

/* ---------- sinfga ruxsat ---------- */
export function canSeeClass(u: User, classId: number): boolean {
  if (u.role === 'head') return true
  return u.role === 'teacher' && !!get('SELECT 1 FROM teacher_classes WHERE teacher_id = ? AND class_id = ?', u.id, classId)
}
export function requireClass(u: User, classId: number) {
  if (!canSeeClass(u, classId)) throw forbidden('Bu sinf sizga biriktirilmagan.')
}

export const publicUser = (u: User) => {
  const c = u.class_id ? get<{ grade: number; letter: string }>('SELECT grade, letter FROM classes WHERE id = ?', u.class_id) : null
  return { id: u.id, login: u.login, role: u.role, firstName: u.first_name, lastName: u.last_name, className: c ? `${c.grade}-${c.letter}` : null, mustChange: !!u.must_change }
}

export function dropSessions(userId: number, except = '') { run('DELETE FROM sessions WHERE user_id = ? AND id <> ?', userId, except) }

export function registerAuth(app: FastifyInstance) {
  app.decorateRequest('user', null)

  app.addHook('onRequest', async (req) => {
    // req.url emas, topilgan yo‘l tekshiriladi: “/%61pi/…” kabi yozuv tekshiruvni aylanib o‘tolmaydi
    if (!(req.routeOptions.url ?? req.url).startsWith('/api/')) return
    // CSRF: cookie SameSite=Strict, ustiga boshqa saytdan kelgan yozish so‘rovlari rad etiladi
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const site = req.headers['sec-fetch-site']
      if ((site && site !== 'same-origin') || req.headers['x-zis'] !== '1') throw forbidden('So‘rov boshqa saytdan kelgan.')
    }
    req.user = loadUser(req)
    const c = req.routeOptions.config
    // Rol ko‘rsatilmagan yo‘l ochiq qolib ketmasin
    const roles = c?.roles
    if (roles === 'public') return
    const u = me(req)
    if (u.must_change && !c?.allowTempPassword) throw new AppError(403, 'must_change', 'Avval vaqtinchalik parolni almashtiring.')
    if (roles === 'any') return
    if (!roles?.includes(u.role)) throw forbidden()
  })

  app.post('/api/login', { config: { roles: 'public' } }, async (req, reply: FastifyReply) => {
    const b = asBody(req.body)
    const login = str(b, 'login', 'Login', 60).toLowerCase()
    const password = str(b, 'password', 'Parol', 200)
    const pair = `${login}|${req.ip}`
    checkLimit(pair); checkLimit(req.ip)
    const u = get<User & { pass_hash: string; active: number }>('SELECT * FROM users WHERE login = ?', login)
    // Login yo‘q bo‘lsa ham xesh hisoblanadi: javob vaqti qaysi login borligini oshkor qilmaydi
    const ok = await verify(u?.pass_hash ?? DUMMY, password).catch(() => false)
    if (!u || !u.active || !ok) {
      addFail(pair, LIMIT.pair); addFail(req.ip, LIMIT.ip)
      throw new AppError(401, 'bad_login', 'Login yoki parol mos kelmadi. Parolni unutgan bo‘lsangiz, administratorga ayting.')
    }
    fails.delete(pair)
    const token = randomBytes(32).toString('base64url')
    const now = Date.now()
    run('DELETE FROM sessions WHERE created_at < ?', now - 7 * DAY)
    run('INSERT INTO sessions (id, user_id, created_at, seen_at, ip) VALUES (?,?,?,?,?)', tokenId(token), u.id, now, now, req.ip)
    reply.setCookie(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'strict', secure: config.cookieSecure, maxAge: SESSION_AGE[u.role] / 1000 })
    return { user: publicUser({ ...u, session: '' }) }
  })

  app.post('/api/logout', { config: { roles: 'any', allowTempPassword: true } }, async (req, reply) => {
    run('DELETE FROM sessions WHERE id = ?', me(req).session)
    reply.clearCookie(COOKIE, { path: '/' })
    return { ok: true }
  })

  app.get('/api/me', { config: { roles: 'public' } }, async (req) => ({ user: req.user ? publicUser(req.user) : null, inSchool: inSchool(req), now: Date.now() }))

  app.post('/api/password', { config: { roles: 'any', allowTempPassword: true } }, async (req) => {
    const u = me(req)
    const b = asBody(req.body)
    const old = str(b, 'old', 'Hozirgi parol', 200)
    const next = str(b, 'next', 'Yangi parol', 200, 8)
    checkLimit(`pw|${u.id}`)
    const row = get<{ pass_hash: string }>('SELECT pass_hash FROM users WHERE id = ?', u.id)!
    if (!(await verify(row.pass_hash, old))) { addFail(`pw|${u.id}`, 5); throw bad('Hozirgi parol mos kelmadi.') }
    if (next === old) throw bad('Yangi parol eskisidan farq qilsin.')
    if (next.toLowerCase().includes(u.login.toLowerCase())) throw bad('Parolda login qatnashmasin.')
    run('UPDATE users SET pass_hash = ?, must_change = 0 WHERE id = ?', await hashPassword(next), u.id)
    dropSessions(u.id, u.session)
    audit(u.id, 'parol', 'O‘z parolini almashtirdi')
    return { ok: true }
  })
}

export const myClasses = (u: User) =>
  u.role === 'head'
    ? all<{ id: number; grade: number; letter: string }>('SELECT id, grade, letter FROM classes WHERE archived = 0 ORDER BY grade, letter')
    : all<{ id: number; grade: number; letter: string }>(
        'SELECT c.id, c.grade, c.letter FROM classes c JOIN teacher_classes t ON t.class_id = c.id WHERE t.teacher_id = ? AND c.archived = 0 ORDER BY grade, letter', u.id)
