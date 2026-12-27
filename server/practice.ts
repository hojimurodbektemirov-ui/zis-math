import type { FastifyInstance, FastifyRequest } from 'fastify'
import { checkTyped, readKey } from './answers.ts'
import { me } from './auth.ts'
import { all, get, run, tx } from './db.ts'
import { lectures } from './lectures.ts'
import { markWeak } from './mastery.ts'
import { sendImage, type QuestionRow } from './questions.ts'
import { asBody, bad, DAY, idParam, int, newPerm, notFound, oneOf, permute, shownIndex, shuffled, str } from './util.ts'
import { NOT_THIS_WEEK, weekStart } from './week.ts'

const PASS = 0.8
const REVIEW_AFTER = 14 * DAY
const REVIEW_COUNT = 3
/** Eslatib ko‘rishda uchtadan kamida ikkitasi to‘g‘ri bo‘lsa, mavzu o‘zlashtirilgan bo‘lib qoladi */
const REVIEW_PASS = 2

interface Practice { id: number; user_id: number; topic_id: string; kind: 'practice' | 'review'; finished_at: number | null; correct: number | null }
interface PItem { pos: number; question_id: string; perm: string; answer: number | null; correct: number | null; typed: string | null }

/** Yangi savol qancha qolganiga qarab 5–10 ta: zaxira bitta mashqda tugab qolmasin */
export function practiceSize(fresh: number): number {
  if (fresh >= 20) return 10
  if (fresh >= 10) return Math.floor(fresh / 2)
  return Math.max(5, fresh)
}

/** “imtihon” savollari bu yerga hech qachon tushmaydi */
function pick(userId: number, topic: string, review: boolean): string[] {
  const rows = all<{ id: string; level: string; usage: string; kind: string; seen: number }>(
    `SELECT q.id, q.level, q.usage, q.kind, max(
       COALESCE((SELECT max(p.created_at) FROM practice_items i JOIN practices p ON p.id = i.practice_id WHERE i.question_id = q.id AND p.user_id = ?), 0),
       COALESCE((SELECT max(a.at) FROM contest_answers a JOIN contest_items i ON i.contest_id = a.contest_id AND i.pos = a.pos WHERE i.question_id = q.id AND a.user_id = ?), 0)) AS seen
     FROM questions q WHERE q.topic_id = ? AND q.status = 'tasdiqlangan' AND q.auto = 1 AND q.usage IN ('mashq','musobaqa') AND q.${NOT_THIS_WEEK}`, userId, userId, topic, weekStart())
  const fresh = rows.filter((r) => !r.seen).length
  const order = shuffled(rows).sort((a, b) => a.seen - b.seen || Number(b.usage === 'mashq') - Number(a.usage === 'mashq'))
  // Yozma masalalar test savollaridan bir necha barobar ko‘p: yangi savollar bitta test, bitta yozma tartibida olinadi
  const turn = new Map<string, number>()
  for (const open of [false, true]) order.filter((r) => !r.seen && (r.kind === 'open') === open).forEach((r, i) => turn.set(r.id, r.usage === 'mashq' ? i : i + rows.length))
  return order.sort((a, b) => a.seen - b.seen || turn.get(a.id)! - turn.get(b.id)! || 0)
    .slice(0, review ? REVIEW_COUNT : practiceSize(fresh))
    .sort((a, b) => a.level.localeCompare(b.level)).map((r) => r.id)
}

const own = (req: FastifyRequest) => {
  const p = get<Practice>('SELECT * FROM practices WHERE id = ? AND user_id = ?', idParam(req.params), me(req).id)
  if (!p) throw notFound('Mashq topilmadi.')
  return p
}
const itemsOf = (id: number) => all<PItem>('SELECT * FROM practice_items WHERE practice_id = ? ORDER BY pos', id)
function view(i: PItem) {
  const q = get<QuestionRow>('SELECT * FROM questions WHERE id = ?', i.question_id)!
  if (q.kind === 'open') {
    const key = JSON.parse(q.answer) as string
    // answer: 1 — to‘g‘ri, 0 — xato; correct doim 1, shunda test savollari bilan bir xil solishtiriladi
    return { pos: i.pos, level: q.level, body: q.body, options: [], open: true, unit: readKey(key)?.unit ?? '', image: !!q.image, answer: i.answer, ...(i.answer === null ? {} : { correct: 1, typed: i.typed, key, solution: q.solution }) }
  }
  return {
    pos: i.pos, level: q.level, body: q.body, options: permute(i.perm, JSON.parse(q.options) as string[]), image: !!q.image, answer: i.answer,
    // To‘g‘ri javob va yechim o‘quvchi javob bergandan keyin ochiladi
    ...(i.answer === null ? {} : { correct: shownIndex(i.perm, JSON.parse(q.answer)), solution: q.solution }),
  }
}

export function registerPractice(app: FastifyInstance) {
  const student = { config: { roles: ['student' as const] } }

  app.get('/api/my/topics', student, async (req) => {
    const u = me(req)
    const grade = get<{ grade: number }>('SELECT grade FROM classes WHERE id = ?', u.class_id)?.grade ?? null
    const l = lectures()
    const topics = all<{ id: string }>(
      `SELECT t.id, t.book, t.num, t.name, t.grade, m.status, m.source, m.review_due AS reviewDue, m.updated_at AS updatedAt,
         (SELECT count(*) FROM questions q WHERE q.topic_id = t.id AND q.status = 'tasdiqlangan' AND q.auto = 1 AND q.usage IN ('mashq','musobaqa')) AS questions,
         (SELECT count(*) FROM questions q WHERE q.topic_id = t.id AND q.kind = 'open' AND q.status = 'tasdiqlangan') AS problems
       FROM topics t LEFT JOIN mastery m ON m.topic_id = t.id AND m.user_id = ? ORDER BY t.book, t.num`, u.id)
    return { grade, now: Date.now(), topics: topics.map((t) => ({ ...t, lecture: !!l[t.id] })) }
  })

  app.post('/api/practice', student, async (req) => {
    const u = me(req)
    const b = asBody(req.body)
    const topic = str(b, 'topicId', 'Mavzu', 40)
    const kind = oneOf(b, 'kind', 'Mashq turi', ['practice', 'review'] as const)
    if (!get('SELECT 1 FROM topics WHERE id = ?', topic)) throw notFound('Mavzu topilmadi.')
    if (kind === 'review' && !get('SELECT 1 FROM mastery WHERE user_id = ? AND topic_id = ? AND review_due <= ?', u.id, topic, Date.now())) throw bad('Bu mavzuni eslatib ko‘rish vaqti hali kelmagan.')
    const open = get<{ id: number }>('SELECT id FROM practices WHERE user_id = ? AND topic_id = ? AND kind = ? AND finished_at IS NULL ORDER BY id DESC LIMIT 1', u.id, topic, kind)
    if (open) return { id: open.id }
    const ids = pick(u.id, topic, kind === 'review')
    if (ids.length < (kind === 'review' ? REVIEW_COUNT : 5)) throw bad('Bu mavzuda hali yetarli mashq savoli yo‘q. O‘qituvchingizga ayting.')
    return { id: tx(() => {
      const p = Number(run('INSERT INTO practices (user_id, topic_id, kind, created_at) VALUES (?,?,?,?)', u.id, topic, kind, Date.now()).lastInsertRowid)
      ids.forEach((q, i) => run('INSERT INTO practice_items (practice_id, pos, question_id, perm) VALUES (?,?,?,?)', p, i + 1, q, newPerm(get<{ n: number }>('SELECT json_array_length(options) AS n FROM questions WHERE id = ?', q)!.n)))
      return p
    }) }
  })

  app.get('/api/practice/:id', student, async (req) => {
    const p = own(req)
    const list = itemsOf(p.id)
    const t = get<{ id: string; name: string }>('SELECT id, name FROM topics WHERE id = ?', p.topic_id)!
    const need = p.kind === 'review' ? REVIEW_PASS : Math.ceil(list.length * PASS)
    return { id: p.id, kind: p.kind, topic: t, lecture: !!lectures()[t.id], need, finished: !!p.finished_at, correct: p.correct, passed: p.finished_at ? p.correct! >= need : null, items: list.map(view) }
  })

  app.post('/api/practice/:id/answer', student, async (req) => {
    const p = own(req)
    const b = asBody(req.body)
    const pos = int(b, 'pos', 'Savol', 1, 20)
    const list = itemsOf(p.id)
    const i = list.find((x) => x.pos === pos)
    if (!i) throw notFound('Savol topilmadi.')
    if (i.answer !== null) return view(i)
    const q = get<QuestionRow>('SELECT * FROM questions WHERE id = ?', i.question_id)!
    if (q.kind === 'open') {
      i.typed = str(b, 'typed', 'Javob', 100)
      const ok = checkTyped(i.typed, JSON.parse(q.answer))
      if (ok === null) throw bad('Javobni o‘qib bo‘lmadi. Faqat son yozing: 12, 0,75, 3/4, 1 1/2, √3. Bir nechta bo‘lsa, orasiga ; qo‘ying.', 'unread')
      i.correct = i.answer = Number(ok)
    } else {
      i.answer = int(b, 'answer', 'Javob', 0, i.perm.length - 1)
      i.correct = Number(i.answer === shownIndex(i.perm, JSON.parse(q.answer)))
    }
    tx(() => {
      run('UPDATE practice_items SET answer = ?, correct = ?, typed = ? WHERE practice_id = ? AND pos = ?', i.answer, i.correct, i.typed, p.id, pos)
      if (list.some((x) => x.answer === null)) return
      const ok = list.filter((x) => x.correct).length
      const passed = p.kind === 'review' ? ok >= REVIEW_PASS : ok / list.length >= PASS
      const now = Date.now()
      run('UPDATE practices SET finished_at = ?, correct = ? WHERE id = ?', now, ok, p.id)
      if (passed) {
        run(`INSERT INTO mastery (user_id, topic_id, status, source, updated_at, review_due) VALUES (?,?,'mastered','',?,?)
             ON CONFLICT (user_id, topic_id) DO UPDATE SET status = 'mastered', updated_at = excluded.updated_at, review_due = excluded.review_due`, p.user_id, p.topic_id, now, p.kind === 'review' ? null : now + REVIEW_AFTER)
      } else markWeak(p.user_id, [p.topic_id], p.kind === 'review' ? 'Eslatib ko‘rish' : 'Mashq', now)
    })
    return view(i)
  })

  app.get('/api/practice/:id/items/:pos/image', student, async (req, reply) => {
    const p = own(req)
    return sendImage(reply, get<{ image: string }>('SELECT q.image FROM practice_items i JOIN questions q ON q.id = i.question_id WHERE i.practice_id = ? AND i.pos = ?', p.id, idParam(req.params, 'pos'))?.image)
  })
}
