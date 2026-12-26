import type { FastifyInstance, FastifyRequest } from 'fastify'
import { canSeeClass, inSchool, me, myClasses, requireClass } from './auth.ts'
import { all, audit, get, marks, run, tx } from './db.ts'
import { markWeak } from './mastery.ts'
import { sendImage, type QuestionRow } from './questions.ts'
import { AppError, asBody, bad, DAY, forbidden, idParam, int, newPerm, notFound, permute, shownIndex, str, strings, type Body } from './util.ts'
import { cellKey, LEVELS, makePlan, pickVariant, type Capacity, type Counts, type Level, type PlanCell } from './variants.ts'

export interface Exam {
  id: number; title: string; class_id: number; teacher_id: number; starts_at: number; duration_min: number; extra_min: number
  n_a: number; n_b: number; n_c: number; plan: string; status: 'scheduled' | 'open' | 'closed'; opened_at: number | null; closed_at: number | null
}
export interface Attempt {
  id: number; exam_id: number; user_id: number; no: number; status: 'ready' | 'active' | 'submitted'; session_id: string | null
  started_at: number | null; ends_at: number | null; submitted_at: number | null; auto_submitted: number; result_seen: number
  seen_at: number | null; blur_count: number; score: number | null; score_override: number | null
}
export interface Item { attempt_id: number; pos: number; question_id: string; topic_id: string; level: Level; perm: string; correct: number; body: string; options: string; solution: string; image: string | null; answer: number | null; flagged: number; changed_at: number }

/** Bitta savol shu muddat ichida o‘sha o‘quvchiga qayta tushmaydi. Kelmagan o‘quvchi ko‘rmagan variant hisobga olinmaydi. */
const NO_REPEAT_MONTHS = 3
/** Vaqt tugagach yo‘lda qolgan javoblarni kutish */
const GRACE = 3_000
/** Internet uzilgan o‘quvchining javoblari vaqt tugagandan keyin ham shuncha muddat qabul qilinadi */
const LATE_SYNC = 10 * 60_000

const monthsAgo = (n: number) => { const d = new Date(); d.setMonth(d.getMonth() - n); return d.getTime() }
export const FINAL = 'COALESCE(a.score_override, a.score)'
/** Har o‘quvchining oxirgi urinishi hisobga olinadi */
export const LAST = 'a.no = (SELECT max(b.no) FROM attempts b WHERE b.exam_id = a.exam_id AND b.user_id = a.user_id)'

function event(attemptId: number, kind: string, detail = '', at = Date.now()) {
  run('INSERT INTO attempt_events (attempt_id, at, kind, detail) VALUES (?,?,?,?)', attemptId, at, kind, detail)
}

/* ---------- savollar zaxirasi ---------- */
function poolFor(userId: number, topics: string[]): Map<string, string[]> {
  const rows = all<{ id: string; topic_id: string; level: string }>(
    `SELECT id, topic_id, level FROM questions
     WHERE usage = 'imtihon' AND status = 'tasdiqlangan' AND kind = 'choice' AND topic_id IN (${marks(topics)})
       AND id NOT IN (SELECT i.question_id FROM attempt_items i JOIN attempts a ON a.id = i.attempt_id JOIN exams e ON e.id = a.exam_id
         WHERE a.user_id = ? AND a.created_at > ? AND (a.status <> 'ready' OR e.status = 'open'))`,
    ...topics, userId, monthsAgo(NO_REPEAT_MONTHS))
  const m = new Map<string, string[]>()
  for (const r of rows) { const k = cellKey(r.topic_id, r.level); m.set(k, [...(m.get(k) ?? []), r.id]) }
  return m
}
const students = (classId: number) => all<{ id: number }>(`SELECT id FROM users WHERE class_id = ? AND role = 'student' AND active = 1`, classId).map((s) => s.id)

/** Sinfdagi har bir o‘quvchiga yetadigan savollar soni (eng kami bo‘yicha) */
function capacity(classId: number, topics: string[]): Capacity {
  const cap: Capacity = new Map()
  for (const t of topics) for (const l of LEVELS) cap.set(cellKey(t, l), Infinity)
  const ids = students(classId)
  for (const id of ids.length ? ids : [0]) {
    const pool = poolFor(id, topics)
    for (const k of cap.keys()) cap.set(k, Math.min(cap.get(k)!, pool.get(k)?.length ?? 0))
  }
  return cap
}

function createAttempt(exam: Exam, userId: number, no = 1): number {
  const plan = JSON.parse(exam.plan) as PlanCell[]
  const pool = poolFor(userId, [...new Set(plan.map((c) => c.topic))])
  let ids: string[]
  try { ids = pickVariant(plan, (t, l) => pool.get(cellKey(t, l)) ?? []) }
  catch (e) { throw new AppError(409, 'no_questions', `Yangi variant uchun savol yetmadi (${(e as Error).message.replace('Savol yetmadi: ', '')}). Bazaga shu mavzudan savol qo‘shing yoki tasdiqlang.`) }
  const now = Date.now()
  const a = Number(run(`INSERT INTO attempts (exam_id, user_id, no, status, created_at) VALUES (?,?,?,'ready',?)`, exam.id, userId, no, now).lastInsertRowid)
  ids.forEach((id, i) => {
    const q = get<QuestionRow>('SELECT * FROM questions WHERE id = ?', id)!
    const perm = newPerm()
    run('INSERT INTO attempt_items (attempt_id, pos, question_id, topic_id, level, perm, correct, body, options, solution, image) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      a, i + 1, id, q.topic_id, q.level, perm, shownIndex(perm, JSON.parse(q.answer)), q.body, JSON.stringify(permute(perm, JSON.parse(q.options))), q.solution, q.image)
  })
  return a
}

/* ---------- yakunlash va ball ---------- */
export function countScore(attemptId: number): number {
  return get<{ n: number }>('SELECT count(*) AS n FROM attempt_items WHERE attempt_id = ? AND answer = correct', attemptId)!.n
}
function finalize(a: Attempt, auto: boolean, at = Date.now()) {
  if (a.status === 'submitted') return
  run(`UPDATE attempts SET status = 'submitted', submitted_at = ?, auto_submitted = ?, score = ? WHERE id = ? AND status <> 'submitted'`, at, auto ? 1 : 0, countScore(a.id), a.id)
  event(a.id, auto ? 'auto_submit' : 'submit', '', at)
}
/** Vaqti tugagan ishlarni topshiradi. Har ikki soniyada chaqiriladi. */
export function sweepExams(now = Date.now()) {
  const due = all<Attempt>(`SELECT * FROM attempts WHERE status = 'active' AND ends_at < ?`, now - GRACE)
  if (due.length) tx(() => due.forEach((a) => finalize(a, true, a.ends_at!)))
}

const getExam = (id: number) => {
  const e = get<Exam>('SELECT * FROM exams WHERE id = ?', id)
  if (!e) throw notFound('Imtihon topilmadi.')
  return e
}
const staffExam = (req: FastifyRequest) => { const e = getExam(idParam(req.params)); requireClass(me(req), e.class_id); return e }
const getAttempt = (id: number) => {
  const a = get<Attempt>('SELECT * FROM attempts WHERE id = ?', id)
  if (!a) throw notFound('Imtihon ishi topilmadi.')
  return a
}
/** O‘quvchining o‘z ishi. Birovniki so‘ralsa, bor-yo‘qligi ham aytilmaydi. */
const ownAttempt = (req: FastifyRequest) => {
  const a = getAttempt(idParam(req.params))
  if (a.user_id !== me(req).id) throw notFound('Imtihon ishi topilmadi.')
  return a
}
/** Imtihon paytidagi har bir so‘rov: maktab tarmog‘i + shu kompyuterga bog‘langan sessiya */
function activeGuard(req: FastifyRequest, a: Attempt) {
  if (!inSchool(req)) throw new AppError(403, 'not_school', 'Oylik imtihon faqat maktab tarmog‘ida ishlaydi.')
  if (a.session_id !== me(req).session) throw new AppError(409, 'other_device', 'Imtihon boshqa kompyuterda davom ettirilgan. Bu yerdan javob yozib bo‘lmaydi.')
}

/** Brauzerga boradigan savol: to‘g‘ri javob, daraja va savol kodi ataylab yo‘q. */
const publicItem = (i: Item) => ({ pos: i.pos, body: i.body, options: JSON.parse(i.options) as string[], image: !!i.image, answer: i.answer, flagged: !!i.flagged, changedAt: i.changed_at })
const items = (id: number) => all<Item>('SELECT * FROM attempt_items WHERE attempt_id = ? ORDER BY pos', id)
const progress = (a: Attempt) => ({ id: a.id, status: a.status, endsAt: a.ends_at, now: Date.now() })

function readCounts(b: Body): Counts {
  const c = { A: int(b, 'nA', 'A daraja soni', 0, 100), B: int(b, 'nB', 'B daraja soni', 0, 100), C: int(b, 'nC', 'C daraja soni', 0, 100) }
  if (c.A + c.B + c.C < 1) throw bad('Kamida bitta savol tanlang.')
  if (c.A + c.B + c.C > 100) throw bad('Savollar 100 tadan oshmasin.')
  return c
}
function checkTopics(ids: string[]) {
  const n = get<{ n: number }>(`SELECT count(*) AS n FROM topics WHERE id IN (${marks(ids)})`, ...ids)!.n
  if (n !== ids.length) throw bad('Tanlangan mavzulardan biri bazada yo‘q.')
}
const missingText = (m: { level: Level; need: number; have: number }[]) => m.map((x) => `${x.level} daraja: ${x.need} ta kerak, ${x.have} ta bor`).join('; ')

/** Imtihon yopilgach: javoblar ochiladi, xato mavzular o‘quvchining ro‘yxatiga tushadi. */
function closeExam(e: Exam) {
  tx(() => {
    const now = Date.now()
    for (const a of all<Attempt>(`SELECT * FROM attempts WHERE exam_id = ? AND status = 'active'`, e.id)) finalize(a, true, Math.min(now, a.ends_at!))
    // Berilgan, lekin boshlanmagan qayta urinish oldingi ballni yashirib qo‘ymasin
    run(`DELETE FROM attempts WHERE exam_id = ? AND status = 'ready' AND no > 1`, e.id)
    run(`UPDATE exams SET status = 'closed', closed_at = ? WHERE id = ?`, now, e.id)
    const wrong = all<{ user_id: number; topic_id: string }>(
      `SELECT DISTINCT a.user_id, i.topic_id FROM attempts a JOIN attempt_items i ON i.attempt_id = a.id
       WHERE a.exam_id = ? AND a.status = 'submitted' AND ${LAST} AND (i.answer IS NULL OR i.answer <> i.correct)`, e.id)
    const by = new Map<number, string[]>()
    for (const w of wrong) by.set(w.user_id, [...(by.get(w.user_id) ?? []), w.topic_id])
    for (const [u, t] of by) markWeak(u, t, e.title, now)
  })
}

export function registerExams(app: FastifyInstance) {
  const staff = { config: { roles: ['teacher' as const, 'head' as const] } }
  const student = { config: { roles: ['student' as const] } }

  /* ================= o‘qituvchi ================= */
  app.get('/api/classes', staff, async (req) => ({
    classes: myClasses(me(req)).map((c) => ({ ...c, students: students(c.id).length })),
  }))

  app.get('/api/exams', staff, async (req) => {
    const ids = myClasses(me(req)).map((c) => c.id)
    if (!ids.length) return { exams: [] }
    return {
      exams: all(
        `SELECT e.id, e.title, e.class_id, c.grade, c.letter, e.starts_at, e.duration_min, e.status, e.n_a + e.n_b + e.n_c AS total,
           (SELECT count(*) FROM attempts a WHERE a.exam_id = e.id AND a.status = 'submitted' AND ${LAST}) AS submitted,
           (SELECT avg(${FINAL}) FROM attempts a WHERE a.exam_id = e.id AND a.status = 'submitted' AND ${LAST}) AS average
         FROM exams e JOIN classes c ON c.id = e.class_id WHERE e.class_id IN (${marks(ids)}) ORDER BY e.status = 'closed', e.starts_at DESC LIMIT 200`, ...ids),
    }
  })

  /** Tanlangan mavzularda savol yetadimi — imtihon yaratishdan oldin ko‘rsatiladi */
  app.post('/api/exams/check', staff, async (req) => {
    const b = asBody(req.body)
    const classId = int(b, 'classId', 'Sinf', 1, 1e9)
    requireClass(me(req), classId)
    const topics = strings(b, 'topics', 'Mavzular')
    checkTopics(topics)
    const cap = capacity(classId, topics)
    const { plan, missing } = makePlan(topics, readCounts(b), cap)
    const have = Object.fromEntries(LEVELS.map((l) => [l, topics.reduce((s, t) => s + (cap.get(cellKey(t, l)) ?? 0), 0)]))
    return { plan, missing, have, students: students(classId).length }
  })

  app.post('/api/exams', staff, async (req) => {
    const u = me(req)
    const b = asBody(req.body)
    const classId = int(b, 'classId', 'Sinf', 1, 1e9)
    requireClass(u, classId)
    const topics = strings(b, 'topics', 'Mavzular')
    checkTopics(topics)
    const counts = readCounts(b)
    const title = str(b, 'title', 'Imtihon nomi', 120)
    const startsAt = int(b, 'startsAt', 'Sana va vaqt', Date.now() - 400 * DAY, Date.now() + 400 * DAY)
    const minutes = int(b, 'minutes', 'Imtihon vaqti (daqiqa)', 5, 300)
    if (!students(classId).length) throw bad('Bu sinfda hali o‘quvchi yo‘q. Administrator o‘quvchilarni qo‘shsin.')
    const { plan, missing } = makePlan(topics, counts, capacity(classId, topics))
    if (missing.length) throw bad(`Savol yetmaydi. ${missingText(missing)}. Yana mavzu qo‘shing yoki sonini kamaytiring.`)
    const id = tx(() => {
      const e = Number(run(`INSERT INTO exams (title, class_id, teacher_id, starts_at, duration_min, n_a, n_b, n_c, plan, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,'scheduled',?)`,
        title, classId, u.id, startsAt, minutes, counts.A, counts.B, counts.C, JSON.stringify(plan), Date.now()).lastInsertRowid)
      for (const t of topics) run('INSERT INTO exam_topics (exam_id, topic_id) VALUES (?,?)', e, t)
      return e
    })
    return { id }
  })

  app.delete('/api/exams/:id', staff, async (req) => {
    const e = staffExam(req)
    if (e.status !== 'scheduled') throw bad('Ochilgan imtihonni o‘chirib bo‘lmaydi: natijalar saqlanishi kerak.')
    run('DELETE FROM exams WHERE id = ?', e.id)
    audit(me(req).id, 'imtihon', `O‘chirildi: ${e.title}`)
    return { ok: true }
  })

  app.post('/api/exams/:id/open', staff, async (req) => {
    const e = staffExam(req)
    if (e.status !== 'scheduled') throw bad('Bu imtihon allaqachon ochilgan.')
    tx(() => {
      for (const s of students(e.class_id)) createAttempt(e, s)
      run(`UPDATE exams SET status = 'open', opened_at = ? WHERE id = ?`, Date.now(), e.id)
    })
    audit(me(req).id, 'imtihon', `Ochildi: ${e.title}`)
    return { ok: true }
  })

  app.post('/api/exams/:id/close', staff, async (req) => {
    const e = staffExam(req)
    if (e.status !== 'open') throw bad('Imtihon ochiq emas.')
    closeExam(e)
    audit(me(req).id, 'imtihon', `Yopildi: ${e.title}`)
    return { ok: true }
  })

  /** Qo‘shimcha vaqt: bitta o‘quvchiga (attemptId) yoki butun sinfga */
  app.post('/api/exams/:id/extra', staff, async (req) => {
    const e = staffExam(req)
    if (e.status !== 'open') throw bad('Imtihon ochiq emas.')
    const b = asBody(req.body)
    const minutes = int(b, 'minutes', 'Qo‘shimcha vaqt (daqiqa)', 1, 120)
    const ms = minutes * 60_000
    tx(() => {
      if (b.attemptId !== undefined) {
        const a = getAttempt(int(b, 'attemptId', 'O‘quvchi', 1, 1e12))
        if (a.exam_id !== e.id) throw notFound()
        if (a.status !== 'active') throw bad('Qo‘shimcha vaqt faqat hozir ishlayotgan o‘quvchiga beriladi.')
        run('UPDATE attempts SET ends_at = max(ends_at, ?) + ? WHERE id = ?', Date.now(), ms, a.id)
        event(a.id, 'extra_time', `+${minutes} daqiqa`)
      } else {
        run('UPDATE exams SET extra_min = extra_min + ? WHERE id = ?', minutes, e.id)
        for (const a of all<Attempt>(`SELECT * FROM attempts WHERE exam_id = ? AND status = 'active'`, e.id)) {
          run('UPDATE attempts SET ends_at = max(ends_at, ?) + ? WHERE id = ?', Date.now(), ms, a.id)
          event(a.id, 'extra_time', `+${minutes} daqiqa (butun sinf)`)
        }
      }
    })
    return { ok: true }
  })

  /** Qayta urinish: yangi variant bilan, eski ish saqlanib qoladi */
  app.post('/api/exams/:id/retake', staff, async (req) => {
    const e = staffExam(req)
    if (e.status !== 'open') throw bad('Qayta ruxsat berish uchun imtihon ochiq bo‘lishi kerak.')
    const userId = int(asBody(req.body), 'userId', 'O‘quvchi', 1, 1e12)
    const a = get<Attempt>('SELECT * FROM attempts WHERE exam_id = ? AND user_id = ? ORDER BY no DESC LIMIT 1', e.id, userId)
    if (!a) throw notFound('O‘quvchi topilmadi.')
    if (a.status !== 'submitted') throw bad('O‘quvchi hali birinchi urinishini tugatmagan.')
    const id = tx(() => createAttempt(e, userId, a.no + 1))
    audit(me(req).id, 'imtihon', `Qayta ruxsat: ${e.title}, o‘quvchi ${userId}`)
    return { id }
  })

  /** Kuzatuv: kim kirdi, nechta javob berdi, kim topshirdi */
  app.get('/api/exams/:id', staff, async (req) => {
    const e = staffExam(req)
    const c = get<{ grade: number; letter: string }>('SELECT grade, letter FROM classes WHERE id = ?', e.class_id)!
    const topics = all('SELECT t.id, t.name, t.book, t.num FROM exam_topics x JOIN topics t ON t.id = x.topic_id WHERE x.exam_id = ? ORDER BY t.book, t.num', e.id)
    const rows = all(
      `SELECT u.id AS userId, u.last_name AS lastName, u.first_name AS firstName, a.id AS attemptId, a.no, a.status, a.started_at AS startedAt, a.ends_at AS endsAt, a.submitted_at AS submittedAt,
         a.auto_submitted AS auto, a.seen_at AS seenAt, a.blur_count AS blurs, a.score, a.score_override AS override,
         (SELECT count(*) FROM attempt_items i WHERE i.attempt_id = a.id AND i.answer IS NOT NULL) AS answered,
         (SELECT count(*) FROM attempt_events v WHERE v.attempt_id = a.id AND v.kind IN ('takeover','late_sync','late_rejected')) AS notes
       FROM users u LEFT JOIN attempts a ON a.user_id = u.id AND a.exam_id = ? AND ${LAST}
       WHERE (u.class_id = ? AND u.role = 'student' AND u.active = 1) OR a.id IS NOT NULL
       ORDER BY u.last_name, u.first_name`, e.id, e.class_id)
    const { plan: _, ...exam } = e
    return { exam: { ...exam, total: e.n_a + e.n_b + e.n_c, className: `${c.grade}-${c.letter}` }, topics, rows, now: Date.now() }
  })

  /** Bitta o‘quvchining ishi (o‘qituvchi uchun): javoblar, hodisalar va ball o‘zgarishlari */
  app.get('/api/exams/:id/attempts/:attemptId', staff, async (req) => {
    const e = staffExam(req)
    const a = getAttempt(idParam(req.params, 'attemptId'))
    if (a.exam_id !== e.id) throw notFound()
    const u = get<{ first_name: string; last_name: string }>('SELECT first_name, last_name FROM users WHERE id = ?', a.user_id)!
    return {
      student: `${u.last_name} ${u.first_name}`, attempt: { ...progress(a), no: a.no, score: a.score, override: a.score_override, startedAt: a.started_at, submittedAt: a.submitted_at },
      // Ochiq imtihonda javoblar o‘qituvchi ekranida ham ko‘rsatilmaydi: ekran sinfga ochiq turgan bo‘lishi mumkin
      items: e.status === 'closed' ? review(a.id) : null,
      events: all('SELECT at, kind, detail FROM attempt_events WHERE attempt_id = ? ORDER BY at', a.id),
      changes: all(`SELECT s.old_score AS oldScore, s.new_score AS newScore, s.reason, s.at, u.last_name || ' ' || u.first_name AS by FROM score_changes s JOIN users u ON u.id = s.changed_by WHERE attempt_id = ? ORDER BY s.at`, a.id),
    }
  })

  app.post('/api/exams/:id/attempts/:attemptId/score', staff, async (req) => {
    const e = staffExam(req)
    const a = getAttempt(idParam(req.params, 'attemptId'))
    if (a.exam_id !== e.id) throw notFound()
    if (a.status !== 'submitted') throw bad('Ball faqat topshirilgan ishda o‘zgartiriladi.')
    const b = asBody(req.body)
    const score = int(b, 'score', 'Ball', 0, e.n_a + e.n_b + e.n_c)
    const reason = str(b, 'reason', 'Sabab', 500, 5)
    const old = a.score_override ?? a.score ?? 0
    if (old === score) throw bad('Ball o‘zgarmadi.')
    tx(() => {
      run('UPDATE attempts SET score_override = ? WHERE id = ?', score, a.id)
      run('INSERT INTO score_changes (attempt_id, old_score, new_score, reason, changed_by, at) VALUES (?,?,?,?,?,?)', a.id, old, score, reason, me(req).id, Date.now())
      audit(me(req).id, 'ball', `Ish ${a.id}: ${old} → ${score}. ${reason}`)
    })
    return { ok: true }
  })

  /* ================= o‘quvchi ================= */
  app.get('/api/my/exams', student, async (req) => {
    const u = me(req)
    const open = all(
      `SELECT e.id, e.title, e.duration_min + e.extra_min AS minutes, e.n_a + e.n_b + e.n_c AS total, COALESCE(a.status, 'ready') AS status, a.no
       FROM exams e LEFT JOIN attempts a ON a.exam_id = e.id AND a.user_id = ? AND ${LAST}
       WHERE e.status = 'open' AND (a.id IS NOT NULL OR e.class_id = ?)`, u.id, u.class_id)
    const soon = all(`SELECT id, title, starts_at AS startsAt, duration_min AS minutes FROM exams WHERE status = 'scheduled' AND class_id = ? AND starts_at > ? ORDER BY starts_at LIMIT 3`, u.class_id, Date.now() - DAY)
    const done = all(
      `SELECT a.id AS attemptId, e.title, a.submitted_at AS at, ${FINAL} AS score, e.n_a + e.n_b + e.n_c AS total, e.status = 'closed' AS open
       FROM attempts a JOIN exams e ON e.id = a.exam_id WHERE a.user_id = ? AND a.status = 'submitted' ORDER BY a.submitted_at DESC LIMIT 50`, u.id)
    return { open, soon, done, inSchool: inSchool(req) }
  })

  app.post('/api/exams/:id/enter', student, async (req) => {
    const u = me(req)
    const e = getExam(idParam(req.params))
    const found = get<Attempt>('SELECT * FROM attempts WHERE exam_id = ? AND user_id = ? ORDER BY no DESC LIMIT 1', e.id, u.id)
    if (!found && e.class_id !== u.class_id) throw notFound('Imtihon topilmadi.')
    if (!inSchool(req)) throw new AppError(403, 'not_school', 'Oylik imtihon faqat maktab tarmog‘ida ishlaydi. Maktab kompyuteridan kiring.')
    if (e.status === 'scheduled') throw bad('Imtihonni o‘qituvchi hali ochmagan.')
    if (e.status === 'closed') throw new AppError(409, 'closed', 'Imtihon yopilgan.')
    // Imtihon ochilgandan keyin sinfga qo‘shilgan o‘quvchiga variant shu yerda tuziladi
    const a = found ?? getAttempt(tx(() => createAttempt(e, u.id)))
    if (a.status === 'submitted') throw new AppError(409, 'submitted', 'Siz bu imtihonni topshirgansiz.', { attemptId: a.id })
    if (a.session_id && a.session_id !== u.session && (req.body as Body | null)?.takeover !== true) {
      throw new AppError(409, 'confirm_takeover', 'Bu imtihon boshqa kompyuterda ochilgan. Shu yerda davom etsangiz, u kompyuterda to‘xtaydi.')
    }
    const now = Date.now()
    tx(() => {
      if (a.status === 'ready') {
        run(`UPDATE attempts SET status = 'active', started_at = ?, ends_at = ?, session_id = ?, seen_at = ? WHERE id = ?`, now, now + (e.duration_min + e.extra_min) * 60_000, u.session, now, a.id)
        event(a.id, 'start', req.ip)
      } else {
        if (a.session_id !== u.session) event(a.id, 'takeover', `Boshqa kompyuterda davom etdi: ${req.ip}`)
        run('UPDATE attempts SET session_id = ?, seen_at = ? WHERE id = ?', u.session, now, a.id)
      }
    })
    return { exam: { id: e.id, title: e.title }, attempt: progress(getAttempt(a.id)), items: items(a.id).map(publicItem) }
  })

  app.get('/api/attempts/:id/ping', student, async (req) => {
    const a = ownAttempt(req)
    if (a.status === 'active') { activeGuard(req, a); run('UPDATE attempts SET seen_at = ? WHERE id = ?', Date.now(), a.id) }
    return progress(a)
  })

  /**
   * Javoblarni saqlash. Bir yoki bir nechta o‘zgarish birga keladi: internet uzilganda yig‘ilgan javoblar ham shu yerdan o‘tadi.
   * Takror yuborish xavfsiz — faqat yangiroq o‘zgarish yoziladi.
   */
  app.put('/api/attempts/:id/answers', student, async (req) => {
    const a = ownAttempt(req)
    const b = asBody(req.body)
    const list = b.changes
    if (!Array.isArray(list) || !list.length || list.length > 200) throw bad('Javoblar ro‘yxati noto‘g‘ri.')
    const changes = list.map((c) => {
      const x = asBody(c)
      return { pos: int(x, 'pos', 'Savol', 1, 100), answer: x.answer === null ? null : int(x, 'answer', 'Javob', 0, 3), flagged: x.flagged === true ? 1 : 0, at: int(x, 'at', 'Vaqt', 0, Number.MAX_SAFE_INTEGER) }
    })
    const now = Date.now()
    activeGuard(req, a)
    const late = a.status === 'submitted' || now > a.ends_at! + GRACE
    if (late) {
      const exam = getExam(a.exam_id)
      const allowed = (a.status === 'active' || (a.auto_submitted && !a.result_seen)) && exam.status === 'open' && now < a.ends_at! + LATE_SYNC
      if (!allowed) {
        // Javob yo‘qolmasin: o‘qituvchi ko‘rib, ballni qo‘lda tuzatishi mumkin
        if (a.auto_submitted && !a.result_seen && !get(`SELECT 1 FROM attempt_events WHERE attempt_id = ? AND kind = 'late_rejected'`, a.id)) {
          event(a.id, 'late_rejected', changes.map((c) => `${c.pos}${c.answer === null ? '–' : 'ABCD'[c.answer]}`).join(' '))
        }
        throw new AppError(409, 'submitted', 'Imtihon topshirilgan, javoblar endi o‘zgarmaydi.', { attemptId: a.id })
      }
    }
    tx(() => {
      let n = 0
      for (const c of changes) {
        const at = Math.min(c.at, now)
        if (late && at > a.ends_at!) continue // vaqt tugagandan keyin belgilangan javob
        n += Number(run('UPDATE attempt_items SET answer = ?, flagged = ?, changed_at = ? WHERE attempt_id = ? AND pos = ? AND changed_at <= ?', c.answer, c.flagged, at, a.id, c.pos, at).changes)
      }
      run('UPDATE attempts SET seen_at = ? WHERE id = ?', now, a.id)
      if (late && n) {
        event(a.id, 'late_sync', `${n} ta javob aloqa tiklangach keldi`)
        if (a.status === 'submitted') run('UPDATE attempts SET score = ? WHERE id = ?', countScore(a.id), a.id)
      }
    })
    return { ...progress(getAttempt(a.id)), saved: changes.map((c) => ({ pos: c.pos, at: c.at })) }
  })

  /** Boshqa oynaga o‘tish: imtihonni to‘xtatmaydi, faqat o‘qituvchiga ko‘rinadi */
  app.post('/api/attempts/:id/blur', student, async (req) => {
    const a = ownAttempt(req)
    if (a.status !== 'active') return { ok: true }
    activeGuard(req, a)
    const sec = int(asBody(req.body), 'seconds', 'Vaqt', 0, 86_400)
    run('UPDATE attempts SET blur_count = blur_count + 1 WHERE id = ?', a.id)
    event(a.id, 'blur', `${sec} soniya`)
    return { ok: true }
  })

  app.post('/api/attempts/:id/submit', student, async (req) => {
    const a = ownAttempt(req)
    if (a.status !== 'submitted') { activeGuard(req, a); tx(() => finalize(a, false)) }
    return { attemptId: a.id }
  })

  app.get('/api/attempts/:id/items/:pos/image', { config: { roles: ['student', 'teacher', 'head'] } }, async (req, reply) => {
    const a = getAttempt(idParam(req.params))
    const u = me(req)
    if (a.user_id !== u.id && !canSeeClass(u, getExam(a.exam_id).class_id)) throw notFound('Rasm topilmadi.')
    // “ready” holatda savol hali ochilmagan
    if (u.role === 'student' && a.status === 'ready') throw notFound('Rasm topilmadi.')
    if (u.role === 'student' && a.status === 'active') activeGuard(req, a)
    return sendImage(reply, get<{ image: string }>('SELECT image FROM attempt_items WHERE attempt_id = ? AND pos = ?', a.id, idParam(req.params, 'pos'))?.image)
  })

  /** Natija: ball darhol, to‘g‘ri javob va yechimlar faqat imtihon yopilgandan keyin */
  app.get('/api/attempts/:id/result', student, async (req) => {
    const a = ownAttempt(req)
    if (a.status !== 'submitted') throw forbidden('Avval ishni topshiring.')
    const e = getExam(a.exam_id)
    if (!a.result_seen) run('UPDATE attempts SET result_seen = 1 WHERE id = ?', a.id)
    const closed = e.status === 'closed'
    return {
      title: e.title, score: a.score_override ?? a.score, total: e.n_a + e.n_b + e.n_c, changed: a.score_override !== null, auto: !!a.auto_submitted, submittedAt: a.submitted_at, closed,
      answered: get<{ n: number }>('SELECT count(*) AS n FROM attempt_items WHERE attempt_id = ? AND answer IS NOT NULL', a.id)!.n,
      items: closed ? review(a.id) : null, attemptId: a.id,
    }
  })
}

/** To‘g‘ri javoblar bilan. Chaqirishdan oldin imtihon yopilganini tekshirish shart. */
function review(attemptId: number) {
  const names = new Map(all<{ id: string; name: string }>('SELECT id, name FROM topics').map((t) => [t.id, t.name]))
  return items(attemptId).map((i) => ({ ...publicItem(i), correct: i.correct, solution: i.solution, topicId: i.topic_id, topic: names.get(i.topic_id) ?? i.topic_id }))
}
