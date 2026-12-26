import { createReadStream } from 'node:fs'
import { basename } from 'node:path'
import type { FastifyInstance } from 'fastify'
import { dropSessions, hashPassword, me, tempPassword, type Role } from './auth.ts'
import { backupPath, listBackups, makeBackup, restoreBackup } from './backup.ts'
import { all, audit, get, marks, run, tx } from './db.ts'
import { asBody, bad, idParam, int, notFound, oneOf, str, type Body } from './util.ts'

const ROLES = ['student', 'teacher', 'head', 'admin'] as const
const CYR: Record<string, string> = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' }
const latin = (s: string) => [...s.toLowerCase()].map((c) => CYR[c] ?? c).join('').normalize('NFD').replace(/[^a-z]/g, '')

/** Familiya va ismning birinchi harfidan login: karimov.a, band bo‘lsa karimov.a2 */
export function makeLogin(last: string, first: string, taken: (login: string) => boolean): string {
  const base = `${latin(last) || 'oquvchi'}.${latin(first)[0] ?? 'x'}`
  for (let i = 1; ; i++) { const l = i === 1 ? base : `${base}${i}`; if (!taken(l)) return l }
}
const taken = (l: string) => !!get('SELECT 1 FROM users WHERE login = ?', l)

export async function createUser(u: { role: Role; first: string; last: string; classId: number | null; login?: string }) {
  const password = tempPassword()
  const hash = await hashPassword(password)
  const login = u.login?.toLowerCase() || makeLogin(u.last, u.first, taken)
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(login)) throw bad('Login 3–40 ta belgi: lotin harfi, raqam, nuqta yoki chiziqcha.')
  if (taken(login)) throw bad(`“${login}” logini band. Boshqasini yozing.`)
  const id = Number(run('INSERT INTO users (login, pass_hash, role, first_name, last_name, class_id, created_at) VALUES (?,?,?,?,?,?,?)', login, hash, u.role, u.first, u.last, u.classId, Date.now()).lastInsertRowid)
  return { id, login, password }
}

export function registerAdmin(app: FastifyInstance) {
  const admin = { config: { roles: ['admin' as const] } }
  const checkClass = (id: number) => { if (!get('SELECT 1 FROM classes WHERE id = ? AND archived = 0', id)) throw bad('Sinf tanlanmagan.') }
  function setClasses(teacher: number, b: Body) {
    if (!Array.isArray(b.classIds)) return
    const ids = [...new Set(b.classIds)].map((x) => { if (!Number.isInteger(x)) throw bad('Sinf noto‘g‘ri.'); checkClass(x as number); return x as number })
    run('DELETE FROM teacher_classes WHERE teacher_id = ?', teacher)
    for (const c of ids) run('INSERT INTO teacher_classes (teacher_id, class_id) VALUES (?,?)', teacher, c)
  }

  app.get('/api/admin/users', admin, async () => ({
    users: all(`SELECT u.id, u.login, u.role, u.first_name AS firstName, u.last_name AS lastName, u.class_id AS classId, u.active, u.must_change AS mustChange,
        (SELECT max(seen_at) FROM sessions s WHERE s.user_id = u.id) AS seenAt, (SELECT json_group_array(class_id) FROM teacher_classes t WHERE t.teacher_id = u.id) AS classIds
      FROM users u ORDER BY u.last_name, u.first_name`).map((u) => ({ ...(u as object), classIds: JSON.parse((u as { classIds: string }).classIds) as number[] })),
    classes: all(`SELECT id, grade, letter, archived, (SELECT count(*) FROM users u WHERE u.class_id = c.id AND u.role = 'student' AND u.active = 1) AS students FROM classes c ORDER BY archived, grade, letter`),
  }))

  app.post('/api/admin/users', admin, async (req) => {
    const b = asBody(req.body)
    const role = oneOf(b, 'role', 'Rol', ROLES)
    const classId = role === 'student' ? int(b, 'classId', 'Sinf', 1, 1e9) : null
    if (classId) checkClass(classId)
    const first = str(b, 'firstName', 'Ism', 60)
    const last = str(b, 'lastName', 'Familiya', 60)
    const u = await createUser({ role, first, last, classId, login: typeof b.login === 'string' ? b.login.trim() : undefined })
    if (role === 'teacher') tx(() => setClasses(u.id, b))
    audit(me(req).id, 'foydalanuvchi', `Qo‘shildi: ${u.login} (${role})`)
    return { created: [{ name: `${last} ${first}`, login: u.login, password: u.password }] }
  })

  /** Butun sinf: har qatorda “Familiya Ism”. Parollar faqat shu javobda ko‘rinadi, bazada xeshi turadi. */
  app.post('/api/admin/users/bulk', admin, async (req) => {
    const b = asBody(req.body)
    const classId = int(b, 'classId', 'Sinf', 1, 1e9)
    checkClass(classId)
    const lines = str(b, 'names', 'Ro‘yxat', 20_000).split('\n').map((l) => l.replace(/^\s*\d+[.)]?\s+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean)
    if (lines.length > 60) throw bad('Bir martada 60 tagacha o‘quvchi qo‘shing.')
    const wrong = lines.find((l) => l.split(' ').length < 2 || l.length > 100)
    if (wrong) throw bad(`Har qatorda familiya va ism bo‘lsin. Tekshiring: “${wrong.slice(0, 60)}”`)
    const created = []
    for (const l of lines) {
      const [last, ...rest] = l.split(' ')
      const u = await createUser({ role: 'student', last, first: rest.join(' '), classId })
      created.push({ name: l, login: u.login, password: u.password })
    }
    audit(me(req).id, 'foydalanuvchi', `${created.length} o‘quvchi qo‘shildi`)
    return { created }
  })

  app.put('/api/admin/users/:id', admin, async (req) => {
    const id = idParam(req.params)
    const u = get<{ role: Role; login: string }>('SELECT role, login FROM users WHERE id = ?', id)
    if (!u) throw notFound('Foydalanuvchi topilmadi.')
    const b = asBody(req.body)
    const active = b.active !== false ? 1 : 0
    if (!active && id === me(req).id) throw bad('O‘zingizni o‘chirib qo‘ya olmaysiz.')
    let classId: number | null = null
    if (u.role === 'student') { classId = int(b, 'classId', 'Sinf', 1, 1e9); if (active) checkClass(classId) }
    tx(() => {
      run('UPDATE users SET first_name = ?, last_name = ?, class_id = ?, active = ? WHERE id = ?', str(b, 'firstName', 'Ism', 60), str(b, 'lastName', 'Familiya', 60), classId, active, id)
      if (u.role === 'teacher') setClasses(id, b)
      if (!active) dropSessions(id)
      audit(me(req).id, 'foydalanuvchi', `${u.login}: ma’lumotlari o‘zgartirildi${active ? '' : ', kirish yopildi'}`)
    })
    return { ok: true }
  })

  app.post('/api/admin/users/reset', admin, async (req) => {
    const ids = asBody(req.body).ids
    if (!Array.isArray(ids) || !ids.length || ids.length > 60 || ids.some((x) => !Number.isInteger(x))) throw bad('Kimning paroli tiklanishini tanlang.')
    const users = all<{ id: number; login: string; first_name: string; last_name: string }>(`SELECT id, login, first_name, last_name FROM users WHERE id IN (${marks(ids)}) ORDER BY last_name, first_name`, ...(ids as number[]))
    const created = []
    for (const u of users) {
      const password = tempPassword()
      run('UPDATE users SET pass_hash = ?, must_change = 1 WHERE id = ?', await hashPassword(password), u.id)
      dropSessions(u.id)
      created.push({ name: `${u.last_name} ${u.first_name}`, login: u.login, password })
    }
    audit(me(req).id, 'parol', `Tiklandi: ${users.map((u) => u.login).join(', ')}`)
    return { created }
  })

  const readClass = (b: Body) => ({ grade: int(b, 'grade', 'Sinf', 5, 11), letter: str(b, 'letter', 'Sinf harfi', 3).toUpperCase() })
  const freeName = (c: { grade: number; letter: string }, except = 0) => { if (get('SELECT 1 FROM classes WHERE grade = ? AND letter = ? AND archived = 0 AND id <> ?', c.grade, c.letter, except)) throw bad(`${c.grade}-${c.letter} sinf allaqachon bor.`) }
  app.post('/api/admin/classes', admin, async (req) => {
    const c = readClass(asBody(req.body))
    freeName(c)
    audit(me(req).id, 'sinf', `Qo‘shildi: ${c.grade}-${c.letter}`)
    return { id: Number(run('INSERT INTO classes (grade, letter) VALUES (?,?)', c.grade, c.letter).lastInsertRowid) }
  })
  app.put('/api/admin/classes/:id', admin, async (req) => {
    const id = idParam(req.params)
    const b = asBody(req.body)
    const c = readClass(b)
    const archived = b.archived === true ? 1 : 0
    if (!archived) freeName(c, id)
    if (!run('UPDATE classes SET grade = ?, letter = ?, archived = ? WHERE id = ?', c.grade, c.letter, archived, id).changes) throw notFound('Sinf topilmadi.')
    audit(me(req).id, 'sinf', `${c.grade}-${c.letter}${archived ? ': arxivga olindi' : ': o‘zgartirildi'}`)
    return { ok: true }
  })

  app.get('/api/admin/audit', admin, async (req) => {
    const page = Math.max(1, Number((req.query as { page?: string }).page) || 1)
    const total = get<{ n: number }>('SELECT count(*) AS n FROM audit_log')!.n
    return { page, pages: Math.max(1, Math.ceil(total / 50)), rows: all(`SELECT l.id, l.at, l.action, l.detail, u.last_name || ' ' || u.first_name AS who FROM audit_log l LEFT JOIN users u ON u.id = l.user_id ORDER BY l.id DESC LIMIT 50 OFFSET ?`, (page - 1) * 50) }
  })

  app.get('/api/admin/backups', admin, async () => ({ backups: listBackups() }))
  app.post('/api/admin/backups', admin, async (req) => { const name = await makeBackup(); audit(me(req).id, 'zaxira', `Nusxa olindi: ${name}`); return { name } })
  app.get('/api/admin/backups/:name', admin, async (req, reply) => {
    const path = backupPath((req.params as { name: string }).name)
    audit(me(req).id, 'zaxira', `Yuklab olindi: ${basename(path)}`)
    return reply.header('content-disposition', `attachment; filename="${basename(path)}"`).type('application/octet-stream').send(createReadStream(path))
  })
  app.post('/api/admin/backups/:name/restore', admin, async (req) => {
    const login = me(req).login
    const name = (req.params as { name: string }).name
    const safety = await restoreBackup(name)
    audit(null, 'zaxira', `${login}: ${name} nusxasidan tiklandi. Oldingi holat: ${safety}`)
    return { safety }
  })
}
