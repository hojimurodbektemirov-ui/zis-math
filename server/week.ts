import type { FastifyInstance } from 'fastify'
import { checkTyped, readKey } from './answers.ts'
import { me } from './auth.ts'
import { all, audit, get, run, tx } from './db.ts'
import { sendImage, type QuestionRow } from './questions.ts'
import { asBody, bad, DAY, int, notFound, str } from './util.ts'

const WEEK = 7 * DAY
/** Hafta Toshkent vaqti (UTC+5) bilan dushanba 00:00 da boshlanadi. 1970-yil 5-yanvar dushanba edi */
const MONDAY = 4 * DAY - 5 * 3_600_000
export const weekStart = (at = Date.now()) => Math.floor((at - MONDAY) / WEEK) * WEEK + MONDAY

/** Shu haftaning masalasi mashqda ham, javobi ochiq “Masalalar to‘plami”da ham chiqmaydi. Parametri: weekStart() */
export const NOT_THIS_WEEK = 'id NOT IN (SELECT question_id FROM weekly WHERE week = ?)'

interface Weekly { week: number; grade: number; question_id: string }
interface Answer { typed: string; correct: number }

/** Javobini sayt tekshira oladigan, hafta masalasi bo‘lmagan savollar. Qiyini (C) birinchi, tugasa B */
const candidate = (grade: number) => get<{ id: string }>(
  `SELECT id FROM questions WHERE grade = ? AND level IN ('B','C') AND kind = 'open' AND auto = 1 AND status = 'tasdiqlangan' AND id NOT IN (SELECT question_id FROM weekly)
   ORDER BY level DESC, random() LIMIT 1`, grade)?.id

/** Har sinf darajasiga haftada bitta masala. Birinchi ochilganda tanlanadi */
function problemOf(week: number, grade: number): Weekly | undefined {
  const find = () => get<Weekly>('SELECT * FROM weekly WHERE week = ? AND grade = ?', week, grade)
  return find() ?? tx(() => {
    const id = find() ? undefined : candidate(grade)
    if (id) run('INSERT INTO weekly (week, grade, question_id) VALUES (?,?,?)', week, grade, id)
    return find()
  })
}
const gradeOf = (classId: number | null) => get<{ grade: number }>('SELECT grade FROM classes WHERE id = ?', classId)?.grade

export function registerWeek(app: FastifyInstance) {
  const student = { config: { roles: ['student' as const] } }

  /** Joriy masalaning javobi hafta tugaguncha yuborilmaydi: aks holda birinchi yechgan o‘quvchi hammaga aytib beradi */
  function view(w: Weekly, userId: number, open: boolean) {
    const q = get<QuestionRow & { topic: string }>('SELECT q.*, t.name AS topic FROM questions q JOIN topics t ON t.id = q.topic_id WHERE q.id = ?', w.question_id)!
    const mine = get<Answer>('SELECT typed, correct FROM weekly_answers WHERE week = ? AND user_id = ?', w.week, userId)
    const key = JSON.parse(q.answer) as string
    return {
      week: w.week, topicId: q.topic_id, topic: q.topic, body: q.body, image: !!q.image, unit: readKey(key)?.unit ?? '',
      typed: mine?.typed ?? null, solved: mine ? !!mine.correct : null, ...(open ? {} : { key, solution: q.solution }),
    }
  }

  app.get('/api/my/week', student, async (req) => {
    const u = me(req)
    const now = weekStart()
    const grade = gradeOf(u.class_id)
    const w = grade && problemOf(now, grade)
    const before = grade && get<Weekly>('SELECT * FROM weekly WHERE week = ? AND grade = ?', now - WEEK, grade)
    return {
      endsAt: now + WEEK,
      now: w ? view(w, u.id, true) : null,
      last: before ? view(before, u.id, false) : null,
      classSolved: get<{ n: number }>('SELECT count(*) AS n FROM weekly_answers a JOIN users u ON u.id = a.user_id WHERE a.week = ? AND a.correct = 1 AND u.class_id = ?', now, u.class_id)!.n,
    }
  })

  app.post('/api/my/week', student, async (req) => {
    const u = me(req)
    const b = asBody(req.body)
    const grade = gradeOf(u.class_id)
    const w = grade && get<Weekly>('SELECT * FROM weekly WHERE week = ? AND grade = ?', weekStart(), grade)
    if (!w || b.week !== w.week) throw bad('Bu hafta tugadi. Sahifani yangilang, yangi masala ochilgan.')
    const typed = str(b, 'typed', 'Javob', 100)
    const ok = checkTyped(typed, JSON.parse(get<QuestionRow>('SELECT * FROM questions WHERE id = ?', w.question_id)!.answer))
    if (ok === null) throw bad('Javobni o‘qib bo‘lmadi. Faqat son yozing: 12, 0,75, 3/4, 1 1/2, √3. Bir nechta bo‘lsa, orasiga ; qo‘ying.', 'unread')
    // Bir marta javob beriladi: ikkinchi so‘rov birinchisini o‘zgartirmaydi
    run('INSERT OR IGNORE INTO weekly_answers (week, user_id, typed, correct, at) VALUES (?,?,?,?,?)', w.week, u.id, typed, Number(ok), Date.now())
    return view(w, u.id, true)
  })

  app.get('/api/my/week/:week/image', student, async (req, reply) => {
    const week = Number((req.params as { week: string }).week)
    const row = get<{ image: string }>('SELECT q.image FROM weekly w JOIN questions q ON q.id = w.question_id WHERE w.week = ? AND w.grade = ?', Number.isSafeInteger(week) ? week : 0, gradeOf(me(req).class_id) ?? 0)
    if (!row) throw notFound('Rasm topilmadi.')
    return sendImage(reply, row.image)
  })

  /* ---------- o‘qituvchi va bosh o‘qituvchi ---------- */
  const answersOf = (w: Weekly) => get<{ total: number; solved: number }>(
    'SELECT count(*) AS total, COALESCE(sum(a.correct), 0) AS solved FROM weekly_answers a WHERE a.week = ? AND a.user_id IN (SELECT u.id FROM users u JOIN classes c ON c.id = u.class_id WHERE c.grade = ?)', w.week, w.grade)!

  app.get('/api/week', { config: { roles: ['teacher', 'head'] } }, async () => {
    const week = weekStart()
    const grades = all<{ grade: number }>('SELECT DISTINCT grade FROM classes ORDER BY grade')
    return {
      endsAt: week + WEEK,
      grades: grades.map(({ grade }) => {
        const w = problemOf(week, grade)
        if (!w) return { grade, problem: null }
        const q = get<QuestionRow & { topic: string }>('SELECT q.*, t.name AS topic FROM questions q JOIN topics t ON t.id = q.topic_id WHERE q.id = ?', w.question_id)!
        return { grade, problem: { id: q.id, topic: q.topic, body: q.body, image: !!q.image, key: JSON.parse(q.answer) as string, solution: q.solution, ...answersOf(w) } }
      }),
    }
  })

  /** Masala yoqmasa, boshqasiga almashtiriladi. O‘quvchi javob bergandan keyin almashtirib bo‘lmaydi */
  app.post('/api/week/swap', { config: { roles: ['head'] } }, async (req) => {
    const grade = int(asBody(req.body), 'grade', 'Sinf', 5, 11)
    tx(() => {
      const w = problemOf(weekStart(), grade)
      if (!w) throw notFound('Bu sinf uchun hafta masalasi yo‘q.')
      if (answersOf(w).total) throw bad('Bu masalaga javob berilgan, endi almashtirib bo‘lmaydi. Yangisi dushanba kuni ochiladi.')
      const id = candidate(grade)
      if (!id) throw bad('Bu sinfda almashtirish uchun boshqa masala qolmagan.')
      run('UPDATE weekly SET question_id = ? WHERE week = ? AND grade = ?', id, w.week, grade)
      audit(me(req).id, 'hafta masalasi', `${grade}-sinf: ${w.question_id} o‘rniga ${id}`)
    })
    return { ok: true }
  })

  app.get('/api/my/badges', student, async (req) => ({ badges: badges(me(req).id) }))
}

/** Nishon chegaralari: 1-, 2- va 3-daraja */
const BADGES: { code: string; name: string; how: string; steps: number[] }[] = [
  { code: 'mavzu', name: 'Mavzu ustasi', how: 'Mashqda mavzuni 80 foizdan yuqori natija bilan yopish', steps: [1, 5, 20] },
  { code: 'qayta', name: 'Bo‘sh kelmadi', how: 'Avval o‘ta olmagan mavzuni qayta mashq qilib yopish', steps: [1, 3, 10] },
  { code: 'xotira', name: 'Esda qolgan', how: 'Ikki haftalik eslab ko‘rishdan o‘tish', steps: [1, 5, 15] },
  { code: 'doimiy', name: 'Har hafta mashq', how: 'Turli haftalarda kamida bitta mashq tugatish', steps: [2, 6, 15] },
  { code: 'hafta', name: 'Hafta masalasi', how: 'Haftaning qiyin masalasini to‘g‘ri yechish', steps: [1, 4, 12] },
  { code: 'imtihon', name: 'Yashil natija', how: 'Oylik imtihonda 80 foiz va undan yuqori ball olish', steps: [1, 3, 6] },
  { code: 'osish', name: 'O‘sish', how: 'Oldingi imtihondan kamida 10 foiz yuqori natija ko‘rsatish', steps: [1, 2, 4] },
  { code: 'musobaqa', name: 'Kuchli uchlik', how: 'Kamida 5 kishilik musobaqada birinchi uchlikka kirish', steps: [1, 3, 10] },
]

/** Nishonlar alohida saqlanmaydi, natijalar tarixidan hisoblanadi: ball o‘zgarsa, nishon ham to‘g‘ri qoladi */
export function badges(userId: number) {
  const done = all<{ topic_id: string; kind: string; at: number; ok: number }>(
    `SELECT p.topic_id, p.kind, p.finished_at AS at, CASE p.kind WHEN 'review' THEN p.correct >= 2 ELSE p.correct >= 0.8 * (SELECT count(*) FROM practice_items i WHERE i.practice_id = p.id) END AS ok
     FROM practices p WHERE p.user_id = ? AND p.finished_at IS NOT NULL ORDER BY p.id`, userId)
  const practice = done.filter((p) => p.kind === 'practice')
  const failed = new Set<string>(), again = new Set<string>()
  for (const p of practice) if (!p.ok) failed.add(p.topic_id); else if (failed.has(p.topic_id)) again.add(p.topic_id)
  // Qayta ruxsat berilgan imtihonda oxirgi topshirilgan urinish hisobga olinadi
  const exams = all<{ pct: number }>(
    `SELECT 100.0 * COALESCE(a.score_override, a.score) / (SELECT count(*) FROM attempt_items i WHERE i.attempt_id = a.id) AS pct
     FROM attempts a JOIN exams e ON e.id = a.exam_id WHERE a.user_id = ? AND a.status = 'submitted' AND e.status = 'closed'
       AND a.no = (SELECT max(b.no) FROM attempts b WHERE b.exam_id = a.exam_id AND b.user_id = a.user_id AND b.status = 'submitted')
     ORDER BY a.submitted_at`, userId).map((x) => Math.round(x.pct))
  const top = get<{ n: number }>(
    `WITH s AS (SELECT p.contest_id, p.user_id, COALESCE((SELECT sum(a.points) FROM contest_answers a WHERE a.contest_id = p.contest_id AND a.user_id = p.user_id), 0) AS pts
       FROM contest_players p JOIN contests c ON c.id = p.contest_id WHERE c.status = 'finished' AND p.contest_id IN (SELECT contest_id FROM contest_players WHERE user_id = ?))
     SELECT count(*) AS n FROM s m WHERE m.user_id = ? AND m.pts > 0 AND (SELECT count(*) FROM s x WHERE x.contest_id = m.contest_id) >= 5
       AND (SELECT count(*) FROM s x WHERE x.contest_id = m.contest_id AND x.pts > m.pts) < 3`, userId, userId)!.n
  const have: Record<string, number> = {
    mavzu: new Set(practice.filter((p) => p.ok).map((p) => p.topic_id)).size,
    qayta: again.size,
    xotira: done.filter((p) => p.kind === 'review' && p.ok).length,
    doimiy: new Set(done.map((p) => weekStart(p.at))).size,
    hafta: get<{ n: number }>('SELECT count(*) AS n FROM weekly_answers WHERE user_id = ? AND correct = 1', userId)!.n,
    imtihon: exams.filter((p) => p >= 80).length,
    osish: exams.filter((p, i) => i > 0 && p - exams[i - 1] >= 10).length,
    musobaqa: top,
  }
  return BADGES.map(({ code, name, how, steps }) => {
    const level = steps.filter((s) => have[code] >= s).length
    return { code, name, how, level, have: have[code], next: steps[level] ?? null }
  })
}
