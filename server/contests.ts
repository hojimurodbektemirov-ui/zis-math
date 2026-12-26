import { randomInt } from 'node:crypto'
import type { ServerResponse } from 'node:http'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { canSeeClass, me, myClasses, requireClass, type User } from './auth.ts'
import { all, get, marks, run, tx } from './db.ts'
import { markWeak } from './mastery.ts'
import { sendImage, type QuestionRow } from './questions.ts'
import { points, snakeTeams, teamCount } from './teams.ts'
import { AppError, asBody, bad, DAY, idParam, int, newPerm, notFound, oneOf, permute, shownIndex, shuffled, str, strings } from './util.ts'
import { LEVELS, type Level } from './variants.ts'

interface Contest {
  id: number; code: string | null; title: string; teacher_id: number; class_id: number; kind: 'solo' | 'team' | 'self'
  status: 'lobby' | 'running' | 'finished'; phase: 'question' | 'reveal'; hold: number; cur: number; question_sec: number; total_sec: number
  phase_started_at: number | null; phase_ends_at: number | null; levels: string; topics: string; created_at: number
}
interface CItem extends Pick<QuestionRow, 'topic_id' | 'level' | 'body' | 'options' | 'answer' | 'solution' | 'image'> { pos: number; question_id: string; perm: string }

/** Vaqt tugagandan keyin yo‘ldagi javoblar uchun */
const GRACE = 1000
/** To‘g‘ri javob ekranda shuncha turadi, keyin navbatdagi savol o‘zi ochiladi */
const REVEAL = 8000
const COUNTS = [5, 10, 15, 20]

const getContest = (id: number) => {
  const c = get<Contest>('SELECT * FROM contests WHERE id = ?', id)
  if (!c) throw notFound('Musobaqa topilmadi.')
  return c
}
const items = (id: number) => all<CItem>(
  `SELECT i.pos, i.question_id, i.perm, q.topic_id, q.level, q.body, q.options, q.answer, q.solution, q.image
   FROM contest_items i JOIN questions q ON q.id = i.question_id WHERE i.contest_id = ? ORDER BY i.pos`, id)
const shown = (i: CItem) => ({ pos: i.pos, level: i.level, body: i.body, options: permute(i.perm, JSON.parse(i.options) as string[]), image: !!i.image })
const correctOf = (i: CItem) => shownIndex(i.perm, JSON.parse(i.answer) as number)

/* ---------- natija jadvali ---------- */
interface Standing { userId: number; name: string; team: number | null; points: number; correct: number; answered: number; rank: number }
function standings(id: number): Standing[] {
  const rows = all<Omit<Standing, 'rank'>>(
    `SELECT p.user_id AS userId, u.last_name || ' ' || u.first_name AS name, p.team, COALESCE(sum(a.points), 0) AS points, COALESCE(sum(a.correct), 0) AS correct, count(a.pos) AS answered
     FROM contest_players p JOIN users u ON u.id = p.user_id LEFT JOIN contest_answers a ON a.contest_id = p.contest_id AND a.user_id = p.user_id
     WHERE p.contest_id = ? GROUP BY p.user_id ORDER BY points DESC, name`, id)
  return rows.map((r) => ({ ...r, rank: 1 + rows.filter((x) => x.points > r.points).length }))
}
/** Jamoa bali — a’zolarining o‘rtacha bali: kichik jamoa yutqazib qo‘ymaydi */
function teamTable(s: Standing[]) {
  const by = new Map<number, Standing[]>()
  for (const p of s) if (p.team) by.set(p.team, [...(by.get(p.team) ?? []), p])
  const rows = [...by].map(([team, m]) => ({ team, points: Math.round(m.reduce((x, p) => x + p.points, 0) / m.length), members: m.map((p) => ({ id: p.userId, name: p.name })) }))
    .sort((a, b) => b.points - a.points || a.team - b.team)
  return rows.map((r) => ({ ...r, rank: 1 + rows.filter((x) => x.points > r.points).length }))
}

/* ---------- jonli ko‘rinish ---------- */
interface Shared { c: Contest; list: CItem[]; table: Standing[]; teams: ReturnType<typeof teamTable> }
function shared(id: number): Shared {
  const table = standings(id)
  return { c: getContest(id), list: items(id), table, teams: teamTable(table) }
}
function distribution(id: number, pos: number) {
  const d = [0, 0, 0, 0]
  for (const r of all<{ answer: number; n: number }>('SELECT answer, count(*) AS n FROM contest_answers WHERE contest_id = ? AND pos = ? GROUP BY answer', id, pos)) d[r.answer] = r.n
  return d
}

/** Har kimga o‘z ko‘rinishi. To‘g‘ri javob faqat “reveal” bosqichida yoki musobaqa tugagach qo‘shiladi. */
function snapshot(s: Shared, u: User) {
  const { c, list, table, teams } = s
  const host = u.role !== 'student'
  const now = Date.now()
  const reveal = c.status === 'running' && c.phase === 'reveal'
  const base = {
    id: c.id, title: c.title, kind: c.kind, status: c.status, phase: c.phase, hold: !!c.hold, cur: c.cur, total: list.length, players: table.length,
    now, startedAt: c.phase_started_at, endsAt: c.phase_ends_at, questionSec: c.question_sec, totalSec: c.total_sec,
  }
  const live = c.status === 'running' && c.kind !== 'self' ? list[c.cur - 1] : undefined
  const question = live ? { ...shown(live), ...(reveal ? { correct: correctOf(live), distribution: distribution(c.id, c.cur) } : {}) } : null

  if (host) {
    // Umumiy ekran: ball bo‘yicha faqat birinchi beshlik yoki jamoalar. To‘liq jadval alohida hisobotda.
    const board = reveal || c.status === 'finished' || (c.kind === 'self' && c.status === 'running')
    return {
      ...base, host: true as const, code: c.code, question,
      answered: live ? get<{ n: number }>('SELECT count(*) AS n FROM contest_answers WHERE contest_id = ? AND pos = ?', c.id, c.cur)!.n : table.filter((p) => p.answered === list.length).length,
      names: c.status === 'lobby' ? table.map((p) => ({ id: p.userId, name: p.name, team: p.team })) : [],
      teams: c.kind === 'team' && (board || c.status === 'lobby') ? teams : [],
      top: board && c.kind !== 'team' ? table.filter((p) => p.points > 0).slice(0, 5).map(({ name, points: pts, rank }) => ({ name, points: pts, rank })) : [],
    }
  }
  const mine = table.find((p) => p.userId === u.id)
  const team = teams.find((t) => t.team === mine?.team)
  let own = question
  if (c.kind === 'self' && c.status === 'running') {
    const done = new Set(all<{ pos: number }>('SELECT pos FROM contest_answers WHERE contest_id = ? AND user_id = ?', c.id, u.id).map((x) => x.pos))
    const next = list.find((i) => !done.has(i.pos))
    own = next ? shown(next) : null
  }
  const answer = live ? get<{ answer: number; correct: number; points: number }>('SELECT answer, correct, points FROM contest_answers WHERE contest_id = ? AND user_id = ? AND pos = ?', c.id, u.id, c.cur) : undefined
  const tell = reveal || c.status === 'finished'
  return {
    ...base, host: false as const, question: own, joined: !!mine,
    answer: answer ? { index: answer.answer, ...(reveal ? { correct: !!answer.correct, points: answer.points } : {}) } : null,
    me: mine ? { answered: mine.answered, team: mine.team, mates: team?.members.filter((m) => m.id !== u.id).map((m) => m.name) ?? [], ...(tell ? { points: mine.points, rank: mine.rank, correct: mine.correct, teamRank: team?.rank, teamPoints: team?.points } : {}) } : null,
  }
}

interface Viewer { user: User; res: ServerResponse }
const viewers = new Map<number, Set<Viewer>>()
const send = (v: Viewer, data: unknown) => { if (!v.res.writableEnded) v.res.write(`data: ${JSON.stringify(data)}\n\n`) }
function broadcast(id: number, who: 'all' | 'host' = 'all') {
  const set = viewers.get(id)
  if (!set?.size) return
  const s = shared(id)
  for (const v of set) if (who === 'all' || v.user.role !== 'student') send(v, snapshot(s, v.user))
}

/* ---------- bosqichlar ---------- */
const timers = new Map<number, NodeJS.Timeout>()
function schedule(id: number) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  const c = get<Contest>('SELECT * FROM contests WHERE id = ?', id)
  if (!c || c.status !== 'running' || !c.phase_ends_at) return
  const wait = c.phase_ends_at - Date.now() + (c.phase === 'question' ? GRACE : 0)
  timers.set(id, setTimeout(() => {
    const x = get<Contest>('SELECT * FROM contests WHERE id = ?', id)
    if (!x || x.status !== 'running') return
    if (x.kind === 'self') finish(id)
    else if (x.phase === 'question') reveal(id)
    else next(id)
  }, Math.max(0, wait)))
}
function reveal(id: number) {
  const now = Date.now()
  run(`UPDATE contests SET phase = 'reveal', phase_started_at = ?, phase_ends_at = CASE WHEN hold THEN NULL ELSE ? END WHERE id = ? AND phase = 'question'`, now, now + REVEAL, id)
  schedule(id); broadcast(id)
}
function next(id: number) {
  const c = getContest(id)
  if (c.cur >= items(id).length) return finish(id)
  const now = Date.now()
  run(`UPDATE contests SET phase = 'question', cur = cur + 1, hold = 0, phase_started_at = ?, phase_ends_at = ? WHERE id = ?`, now, now + c.question_sec * 1000, id)
  schedule(id); broadcast(id)
}
function finish(id: number) {
  const c = getContest(id)
  if (c.status === 'finished') return
  tx(() => {
    run(`UPDATE contests SET status = 'finished', code = NULL, phase_ends_at = NULL, finished_at = ? WHERE id = ?`, Date.now(), id)
    // Berilgan, lekin to‘g‘ri yechilmagan savollarning mavzulari “Xatolar ustida ishlash”ga tushadi
    const asked = c.kind === 'self' ? 1e6 : c.cur
    const wrong = all<{ user_id: number; topic_id: string }>(
      `SELECT DISTINCT p.user_id, q.topic_id FROM contest_players p JOIN contest_items i ON i.contest_id = p.contest_id AND i.pos <= ? JOIN questions q ON q.id = i.question_id
       LEFT JOIN contest_answers a ON a.contest_id = p.contest_id AND a.user_id = p.user_id AND a.pos = i.pos WHERE p.contest_id = ? AND COALESCE(a.correct, 0) = 0`, asked, id)
    const by = new Map<number, string[]>()
    for (const w of wrong) by.set(w.user_id, [...(by.get(w.user_id) ?? []), w.topic_id])
    for (const [u, t] of by) markWeak(u, t, c.title)
  })
  schedule(id); broadcast(id)
}

/** Server qayta ishga tushsa, davom etayotgan musobaqalar to‘xtagan joyidan yuradi */
export function resumeContests() { for (const c of all<{ id: number }>(`SELECT id FROM contests WHERE status = 'running'`)) schedule(c.id) }
export function stopContests() {
  for (const t of timers.values()) clearTimeout(t)
  timers.clear()
  for (const s of viewers.values()) for (const v of s) v.res.end()
  viewers.clear()
}

/* ---------- savol tanlash ---------- */
/** Avval “musobaqa” savollari, yetmasa “mashq”. Shu sinfda ishlatilmagani, keyin eng eskisi birinchi. “imtihon” savollari hech qachon tushmaydi. */
function candidates(classId: number, topics: string[], level: string, exclude: string[] = []): string[] {
  const rows = all<{ id: string; usage: string; last: number }>(
    `SELECT q.id, q.usage, COALESCE((SELECT max(c.created_at) FROM contest_items i JOIN contests c ON c.id = i.contest_id WHERE i.question_id = q.id AND c.class_id = ?), 0) AS last
     FROM questions q WHERE q.status = 'tasdiqlangan' AND q.kind = 'choice' AND q.usage IN ('musobaqa','mashq') AND q.level = ? AND q.topic_id IN (${marks(topics)})`, classId, level, ...topics)
  return shuffled(rows.filter((r) => !exclude.includes(r.id))).sort((a, b) => a.last - b.last || Number(b.usage === 'musobaqa') - Number(a.usage === 'musobaqa')).map((r) => r.id)
}
function pick(classId: number, topics: string[], levels: Level[], count: number): string[] {
  const pools = levels.map((l) => candidates(classId, topics, l))
  const got: string[][] = levels.map(() => [])
  for (let n = 0, i = 0, dry = 0; n < count; i = (i + 1) % levels.length) {
    const id = pools[i].shift()
    if (!id) { if (++dry >= levels.length) throw bad(`Bu mavzuda ${count} ta tasdiqlangan savol yo‘q (${n} ta topildi). Yana mavzu yoki daraja qo‘shing.`); continue }
    dry = 0; got[i].push(id); n++
  }
  return got.flat()
}
function putItem(id: number, pos: number, questionId: string) {
  run('INSERT INTO contest_items (contest_id, pos, question_id, perm) VALUES (?,?,?,?) ON CONFLICT (contest_id, pos) DO UPDATE SET question_id = excluded.question_id, perm = excluded.perm', id, pos, questionId, newPerm())
}
function newCode(): string {
  for (;;) {
    const code = String(randomInt(100_000, 1_000_000))
    if (!get('SELECT 1 FROM contests WHERE code = ?', code)) return code
  }
}

/** O‘quvchining o‘tgan natijalari (0–1): jamoalarni teng kuchli qilish uchun. Tarixi yo‘q bo‘lsa — 0,5 */
function strength(userId: number): number {
  const r = get<{ s: number | null }>(
    `SELECT avg(x) AS s FROM (
       SELECT CAST(COALESCE(a.score_override, a.score) AS REAL) / (e.n_a + e.n_b + e.n_c) AS x FROM attempts a JOIN exams e ON e.id = a.exam_id WHERE a.user_id = ? AND a.status = 'submitted'
       UNION ALL SELECT avg(correct) FROM contest_answers WHERE user_id = ? GROUP BY contest_id)`, userId, userId)
  return r?.s ?? 0.5
}
function makeTeams(id: number) {
  const ids = shuffled(all<{ user_id: number }>('SELECT user_id FROM contest_players WHERE contest_id = ?', id).map((p) => p.user_id))
  if (ids.length < 6) throw bad('Jamoaviy musobaqa uchun kamida 6 o‘quvchi qo‘shilsin: har jamoada 3–5 kishi bo‘ladi.')
  const power = new Map(ids.map((u) => [u, strength(u)]))
  const teams = snakeTeams(ids.sort((a, b) => power.get(b)! - power.get(a)!))
  tx(() => { for (const [u, t] of teams) run('UPDATE contest_players SET team = ? WHERE contest_id = ? AND user_id = ?', t, id, u) })
}

const staffContest = (req: FastifyRequest) => { const c = getContest(idParam(req.params)); requireClass(me(req), c.class_id); return c }
const isPlayer = (c: Contest, u: User) => !!get('SELECT 1 FROM contest_players WHERE contest_id = ? AND user_id = ?', c.id, u.id)
/** O‘quvchi — faqat qo‘shilgan musobaqasini, o‘qituvchi — o‘z sinfinikini ko‘radi */
const viewable = (req: FastifyRequest) => {
  const c = getContest(idParam(req.params))
  const u = me(req)
  if (u.role === 'student' ? !isPlayer(c, u) : !canSeeClass(u, c.class_id)) throw notFound('Musobaqa topilmadi.')
  return c
}

export function registerContests(app: FastifyInstance) {
  const staff = { config: { roles: ['teacher' as const, 'head' as const] } }
  const student = { config: { roles: ['student' as const] } }
  const both = { config: { roles: ['student' as const, 'teacher' as const, 'head' as const] } }

  app.get('/api/contests', staff, async (req) => {
    const ids = myClasses(me(req)).map((c) => c.id)
    if (!ids.length) return { contests: [] }
    return { contests: all(
      `SELECT c.id, c.title, c.kind, c.status, c.created_at AS createdAt, k.grade || '-' || k.letter AS className, (SELECT count(*) FROM contest_players p WHERE p.contest_id = c.id) AS players,
         (SELECT count(*) FROM contest_items i WHERE i.contest_id = c.id) AS total
       FROM contests c JOIN classes k ON k.id = c.class_id WHERE c.class_id IN (${marks(ids)}) ORDER BY c.created_at DESC LIMIT 100`, ...ids) }
  })

  app.post('/api/contests', staff, async (req) => {
    const u = me(req)
    const b = asBody(req.body)
    const classId = int(b, 'classId', 'Sinf', 1, 1e9)
    requireClass(u, classId)
    const topics = strings(b, 'topics', 'Mavzu')
    const levels = strings(b, 'levels', 'Daraja', 3) as Level[]
    if (levels.some((l) => !LEVELS.includes(l))) throw bad('Daraja A, B yoki C bo‘lsin.')
    levels.sort()
    const count = int(b, 'count', 'Savollar soni', 5, 20)
    if (!COUNTS.includes(count)) throw bad('Savollar soni 5, 10, 15 yoki 20 bo‘lsin.')
    const kind = oneOf(b, 'kind', 'Musobaqa turi', ['solo', 'team', 'self'] as const)
    const sec = int(b, 'questionSec', 'Bir savolga vaqt (soniya)', 10, 600)
    const total = kind === 'self' ? int(b, 'totalMin', 'Umumiy vaqt (daqiqa)', 1, 120) * 60 : sec * count
    const ids = pick(classId, topics, levels, count)
    const names = all<{ name: string }>(`SELECT name FROM topics WHERE id IN (${marks(topics)}) ORDER BY book, num`, ...topics).map((t) => t.name)
    const title = b.title ? str(b, 'title', 'Nomi', 120) : names.length > 1 ? `${names[0]} va yana ${names.length - 1} mavzu` : names[0]
    const id = tx(() => {
      // Boshlanmay qolib ketgan eski musobaqalar kodini band qilib turmasin
      run(`DELETE FROM contests WHERE status = 'lobby' AND created_at < ?`, Date.now() - DAY)
      const c = Number(run(`INSERT INTO contests (code, title, teacher_id, class_id, kind, status, question_sec, total_sec, levels, topics, created_at) VALUES (?,?,?,?,?,'lobby',?,?,?,?,?)`,
        newCode(), title, u.id, classId, kind, sec, total, JSON.stringify(levels), JSON.stringify(topics), Date.now()).lastInsertRowid)
      ids.forEach((q, i) => putItem(c, i + 1, q))
      return c
    })
    return { id }
  })

  /** O‘qituvchi uchun savollar ro‘yxati (javoblari bilan): umumiy ekranda emas, alohida ochiladi */
  app.get('/api/contests/:id/items', staff, async (req) => {
    const c = staffContest(req)
    return { items: items(c.id).map((i) => ({ ...shown(i), topicId: i.topic_id, correct: correctOf(i), solution: i.solution })) }
  })

  app.post('/api/contests/:id/swap', staff, async (req) => {
    const c = staffContest(req)
    if (c.status !== 'lobby') throw bad('Musobaqa boshlangach savolni almashtirib bo‘lmaydi.')
    const pos = int(asBody(req.body), 'pos', 'Savol', 1, 20)
    const list = items(c.id)
    const old = list.find((i) => i.pos === pos)
    if (!old) throw notFound('Savol topilmadi.')
    const other = candidates(c.class_id, JSON.parse(c.topics), old.level, list.map((i) => i.question_id))[0]
    if (!other) throw bad(`Bu mavzularda boshqa ${old.level}-daraja savol qolmagan.`)
    putItem(c.id, pos, other)
    return { ok: true }
  })

  app.post('/api/contests/:id/teams', staff, async (req) => {
    const c = staffContest(req)
    if (c.kind !== 'team' || c.status !== 'lobby') throw bad('Jamoalar faqat boshlanishdan oldin tuziladi.')
    const b = (req.body ?? {}) as Record<string, unknown>
    if (b.userId === undefined) makeTeams(c.id)
    else {
      const userId = int(b, 'userId', 'O‘quvchi', 1, 1e12)
      const n = get<{ n: number }>('SELECT count(*) AS n FROM contest_players WHERE contest_id = ?', c.id)!.n
      const team = int(b, 'team', 'Jamoa', 1, teamCount(n))
      run('UPDATE contest_players SET team = ? WHERE contest_id = ? AND user_id = ?', team, c.id, userId)
    }
    broadcast(c.id)
    return { ok: true }
  })

  app.post('/api/contests/:id/start', staff, async (req) => {
    const c = staffContest(req)
    if (c.status !== 'lobby') throw bad('Musobaqa allaqachon boshlangan.')
    const players = all<{ team: number | null }>('SELECT team FROM contest_players WHERE contest_id = ?', c.id)
    if (!players.length) throw bad('Hali hech kim qo‘shilmadi. O‘quvchilar kodni yozib kirsin.')
    if (c.kind === 'team') {
      if (players.some((p) => !p.team)) makeTeams(c.id)
      const sizes = new Map<number, number>()
      for (const p of all<{ team: number }>('SELECT team FROM contest_players WHERE contest_id = ?', c.id)) sizes.set(p.team, (sizes.get(p.team) ?? 0) + 1)
      if (sizes.size < 2 || [...sizes.values()].some((n) => n < 3 || n > 5)) throw bad('Har jamoada 3–5 o‘quvchi bo‘lsin. Jamoalarni to‘g‘rilang yoki qayta tuzing.')
    }
    const now = Date.now()
    run(`UPDATE contests SET status = 'running', phase = 'question', cur = 1, phase_started_at = ?, phase_ends_at = ? WHERE id = ?`, now, now + (c.kind === 'self' ? c.total_sec : c.question_sec) * 1000, c.id)
    schedule(c.id); broadcast(c.id)
    return { ok: true }
  })

  /** “To‘xtab turish” — javob muhokamasi uchun; “Keyingi savol” — davom etish */
  app.post('/api/contests/:id/hold', staff, async (req) => {
    const c = staffContest(req)
    if (c.status !== 'running' || c.kind === 'self') throw bad('Hozir to‘xtatib bo‘lmaydi.')
    run(`UPDATE contests SET hold = 1, phase_ends_at = CASE WHEN phase = 'reveal' THEN NULL ELSE phase_ends_at END WHERE id = ?`, c.id)
    schedule(c.id); broadcast(c.id)
    return { ok: true }
  })
  app.post('/api/contests/:id/next', staff, async (req) => {
    const c = staffContest(req)
    if (c.status !== 'running' || c.kind === 'self') throw bad('Musobaqa ketmayapti.')
    // Ikki marta bosilsa, savol sakrab ketmasin
    if (int(asBody(req.body), 'cur', 'Savol', 1, 20) !== c.cur) return { ok: true }
    if (c.phase === 'question') reveal(c.id)
    else next(c.id)
    return { ok: true }
  })
  app.post('/api/contests/:id/finish', staff, async (req) => {
    const c = staffContest(req)
    if (c.status === 'lobby') { run('DELETE FROM contests WHERE id = ?', c.id); for (const v of viewers.get(c.id) ?? []) { v.res.write('event: gone\ndata: {}\n\n'); v.res.end() } }
    else finish(c.id)
    return { ok: true }
  })

  /** To‘liq natija — faqat o‘qituvchi panelida */
  app.get('/api/contests/:id/report', staff, async (req) => {
    const c = staffContest(req)
    const list = items(c.id)
    const table = standings(c.id)
    return {
      contest: { id: c.id, title: c.title, kind: c.kind, status: c.status }, table, teams: c.kind === 'team' ? teamTable(table) : [],
      items: c.status === 'finished' ? list.map((i) => ({ ...shown(i), correct: correctOf(i), distribution: distribution(c.id, i.pos) })) : [],
    }
  })

  /* ================= o‘quvchi ================= */
  app.post('/api/contests/join', student, async (req) => {
    const u = me(req)
    const code = str(asBody(req.body), 'code', 'Kod', 10).replace(/\D/g, '')
    const c = get<Contest>('SELECT * FROM contests WHERE code = ? AND class_id = ?', code, u.class_id)
    if (!c) throw new AppError(404, 'bad_code', 'Bunday kodli musobaqa topilmadi. Ekrandagi 6 raqamni qayta tekshiring.')
    if (!isPlayer(c, u)) {
      // Boshlangandan keyin kelgan o‘quvchi eng kichik jamoaga tushadi
      const team = c.kind === 'team' && c.status === 'running'
        ? get<{ team: number }>('SELECT team FROM contest_players WHERE contest_id = ? GROUP BY team ORDER BY count(*), team LIMIT 1', c.id)!.team : null
      run('INSERT INTO contest_players (contest_id, user_id, team, joined_at) VALUES (?,?,?,?)', c.id, u.id, team, Date.now())
      broadcast(c.id, 'host')
    }
    return { id: c.id }
  })

  app.get('/api/my/contests', student, async (req) => ({
    contests: all(
      `SELECT c.id, c.title, c.kind, c.status, c.created_at AS createdAt, (SELECT count(*) FROM contest_items i WHERE i.contest_id = c.id) AS total,
         (SELECT COALESCE(sum(a.correct), 0) FROM contest_answers a WHERE a.contest_id = c.id AND a.user_id = p.user_id) AS correct
       FROM contest_players p JOIN contests c ON c.id = p.contest_id WHERE p.user_id = ? ORDER BY c.created_at DESC LIMIT 30`, me(req).id),
  }))

  app.post('/api/contests/:id/answer', student, async (req) => {
    const u = me(req)
    const c = getContest(idParam(req.params))
    if (!isPlayer(c, u)) throw notFound('Musobaqa topilmadi.')
    const b = asBody(req.body)
    const pos = int(b, 'pos', 'Savol', 1, 20)
    const answer = int(b, 'answer', 'Javob', 0, 3)
    const now = Date.now()
    if (c.status !== 'running' || now > c.phase_ends_at! + GRACE || (c.kind !== 'self' && (c.phase !== 'question' || pos !== c.cur))) throw new AppError(409, 'late', 'Bu savolning vaqti tugadi.')
    const i = items(c.id).find((x) => x.pos === pos)
    if (!i) throw notFound('Savol topilmadi.')
    let from = c.phase_started_at!
    let limit = c.question_sec * 1000
    if (c.kind === 'self') {
      // O‘z tezligida: har savolga umumiy vaqtning teng ulushi to‘g‘ri keladi, tezlik shunga nisbatan o‘lchanadi
      const n = get<{ n: number }>('SELECT count(*) AS n FROM contest_items WHERE contest_id = ?', c.id)!.n
      limit = (c.total_sec * 1000) / n
      const last = get<{ at: number | null; joined: number }>('SELECT (SELECT max(at) FROM contest_answers WHERE contest_id = p.contest_id AND user_id = p.user_id) AS at, joined_at AS joined FROM contest_players p WHERE contest_id = ? AND user_id = ?', c.id, u.id)!
      from = last.at ?? Math.max(from, last.joined)
    }
    const correct = answer === correctOf(i)
    const r = run('INSERT INTO contest_answers (contest_id, user_id, pos, answer, correct, points, at) VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING', c.id, u.id, pos, answer, correct ? 1 : 0, points(i.level, correct, now - from, limit), now)
    if (!r.changes) return { ok: true } // birinchi javob hisobda qoladi
    const s = shared(c.id)
    for (const v of viewers.get(c.id) ?? []) if (v.user.id === u.id || v.user.role !== 'student') send(v, snapshot(s, v.user))
    if (c.kind === 'self') { if (s.table.every((p) => p.answered === s.list.length)) finish(c.id) }
    else if (get<{ n: number }>('SELECT count(*) AS n FROM contest_answers WHERE contest_id = ? AND pos = ?', c.id, pos)!.n >= s.table.length) reveal(c.id)
    return { ok: true }
  })

  /** O‘quvchining o‘z savollari: to‘g‘ri javob va yechim bilan, faqat musobaqa tugagach */
  app.get('/api/contests/:id/mine', student, async (req) => {
    const c = viewable(req)
    if (c.status !== 'finished') throw bad('Natijalar musobaqa tugagach ochiladi.')
    const u = me(req)
    const ans = new Map(all<{ pos: number; answer: number }>('SELECT pos, answer FROM contest_answers WHERE contest_id = ? AND user_id = ?', c.id, u.id).map((a) => [a.pos, a.answer]))
    const names = new Map(all<{ id: string; name: string }>('SELECT id, name FROM topics').map((t) => [t.id, t.name]))
    const list = items(c.id).filter((i) => c.kind === 'self' || i.pos <= c.cur)
    return { title: c.title, items: list.map((i) => ({ ...shown(i), answer: ans.get(i.pos) ?? null, correct: correctOf(i), solution: i.solution, topicId: i.topic_id, topic: names.get(i.topic_id) })) }
  })

  app.get('/api/contests/:id/items/:pos/image', both, async (req, reply) => {
    const c = viewable(req)
    const pos = idParam(req.params, 'pos')
    if (me(req).role === 'student' && (c.status === 'lobby' || (c.kind !== 'self' && pos > c.cur))) throw notFound('Rasm topilmadi.')
    return sendImage(reply, items(c.id).find((i) => i.pos === pos)?.image)
  })

  app.get('/api/contests/:id/state', both, async (req) => snapshot(shared(viewable(req).id), me(req)))

  app.get('/api/contests/:id/stream', both, async (req, reply) => {
    const c = viewable(req)
    const v: Viewer = { user: me(req), res: reply.raw }
    reply.hijack()
    reply.raw.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', connection: 'keep-alive' })
    reply.raw.write('retry: 1000\n\n')
    const set = viewers.get(c.id) ?? new Set()
    viewers.set(c.id, set.add(v))
    send(v, snapshot(shared(c.id), v.user))
    const beat = setInterval(() => reply.raw.write(': bor\n\n'), 15_000)
    reply.raw.on('close', () => { clearInterval(beat); set.delete(v); if (!set.size) viewers.delete(c.id) })
  })
}
