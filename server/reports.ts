import type { FastifyInstance, FastifyRequest } from 'fastify'
import PDFDocument from 'pdfkit'
import { createRequire } from 'node:module'
import writeXlsx from 'write-excel-file/node'
import { me, requireClass } from './auth.ts'
import { all, get } from './db.ts'
import { FINAL, LAST, type Exam } from './exams.ts'
import { bad, idParam, notFound } from './util.ts'

interface Topic { id: string; name: string }
export interface TopicMap { topics: Topic[]; rows: { userId: number; name: string; total: number | null; cells: ({ ok: number; n: number; pct: number } | null)[] }[]; average: (number | null)[] }

/** Mavzular xaritasi: har o‘quvchining har mavzudagi to‘g‘ri javoblari foizi. Oxirgi urinish hisobga olinadi. */
export function topicMap(classId: number, examId?: number): TopicMap {
  const rows = all<{ userId: number; name: string; topic: string; ok: number; n: number }>(
    `SELECT a.user_id AS userId, u.last_name || ' ' || u.first_name AS name, i.topic_id AS topic, sum(i.answer IS NOT NULL AND i.answer = i.correct) AS ok, count(*) AS n
     FROM attempts a JOIN exams e ON e.id = a.exam_id JOIN users u ON u.id = a.user_id JOIN attempt_items i ON i.attempt_id = a.id
     WHERE a.status = 'submitted' AND ${LAST} AND ${examId ? 'e.id = ?' : 'e.class_id = ? AND u.class_id = e.class_id AND u.active = 1'} GROUP BY a.user_id, i.topic_id`, examId ?? classId)
  const used = new Set(rows.map((r) => r.topic))
  const topics = all<Topic>('SELECT id, name FROM topics ORDER BY book, num').filter((t) => used.has(t.id))
  const people = new Map<number, TopicMap['rows'][number]>()
  const sum = topics.map(() => ({ ok: 0, n: 0 }))
  const col = new Map(topics.map((t, i) => [t.id, i]))
  for (const r of rows) {
    let p = people.get(r.userId)
    if (!p) people.set(r.userId, (p = { userId: r.userId, name: r.name, total: null, cells: topics.map(() => null) }))
    const i = col.get(r.topic)!
    p.cells[i] = { ok: r.ok, n: r.n, pct: Math.round((100 * r.ok) / r.n) }
    sum[i].ok += r.ok; sum[i].n += r.n
  }
  const list = [...people.values()].sort((a, b) => a.name.localeCompare(b.name))
  for (const p of list) {
    const ok = p.cells.reduce((s, c) => s + (c?.ok ?? 0), 0)
    const n = p.cells.reduce((s, c) => s + (c?.n ?? 0), 0)
    p.total = n ? Math.round((100 * ok) / n) : null
  }
  return { topics, rows: list, average: sum.map((s) => (s.n ? Math.round((100 * s.ok) / s.n) : null)) }
}

/** Savollar tahlili: necha foiz to‘g‘ri yechgan va eng ko‘p tanlangan xato javob (asl variant harfi bilan) */
export function questionStats(examId: number) {
  const rows = all<{ id: string; topic: string; topicName: string; level: string; body: string; options: string; answer: number | null; perm: string; correct: number }>(
    `SELECT i.question_id AS id, i.topic_id AS topic, t.name AS topicName, i.level, i.body, i.options, i.answer, i.perm, i.correct
     FROM attempts a JOIN attempt_items i ON i.attempt_id = a.id JOIN topics t ON t.id = i.topic_id WHERE a.exam_id = ? AND a.status = 'submitted' AND ${LAST}`, examId)
  const by = new Map<string, { id: string; topic: string; topicName: string; level: string; body: string; n: number; ok: number; empty: number; wrong: number[]; options: string[]; answer: number }>()
  for (const r of rows) {
    let q = by.get(r.id)
    if (!q) {
      const o = JSON.parse(r.options) as string[]
      by.set(r.id, (q = { id: r.id, topic: r.topic, topicName: r.topicName, level: r.level, body: r.body, n: 0, ok: 0, empty: 0, wrong: [0, 0, 0, 0], options: [0, 1, 2, 3].map((i) => o[r.perm.indexOf(String(i))]), answer: Number(r.perm[r.correct]) }))
    }
    q.n++
    if (r.answer === null) q.empty++
    else if (r.answer === r.correct) q.ok++
    else q.wrong[Number(r.perm[r.answer])]++
  }
  return [...by.values()].map(({ wrong, ...q }) => {
    const top = wrong.indexOf(Math.max(...wrong))
    return { ...q, pct: Math.round((100 * q.ok) / q.n), topWrong: wrong[top] ? { index: top, n: wrong[top], text: q.options[top] } : null }
  }).sort((a, b) => a.pct - b.pct || a.id.localeCompare(b.id))
}

function growth(classId: number) {
  const exams = all<{ id: number; title: string; at: number; total: number }>(`SELECT id, title, starts_at AS at, n_a + n_b + n_c AS total FROM exams WHERE class_id = ? AND status <> 'scheduled' ORDER BY starts_at`, classId)
  const scores = all<{ exam: number; userId: number; name: string; score: number }>(
    `SELECT a.exam_id AS exam, a.user_id AS userId, u.last_name || ' ' || u.first_name AS name, ${FINAL} AS score FROM attempts a JOIN exams e ON e.id = a.exam_id JOIN users u ON u.id = a.user_id
     WHERE e.class_id = ? AND a.status = 'submitted' AND ${LAST} ORDER BY name`, classId)
  const pct = (exam: { total: number }, s: number) => Math.round((100 * s) / exam.total)
  const people = new Map<number, { userId: number; name: string; points: (number | null)[] }>()
  exams.forEach((e, i) => {
    for (const s of scores.filter((x) => x.exam === e.id)) {
      if (!people.has(s.userId)) people.set(s.userId, { userId: s.userId, name: s.name, points: exams.map(() => null) })
      people.get(s.userId)!.points[i] = pct(e, s.score)
    }
  })
  const students = [...people.values()]
  return {
    exams, students,
    average: exams.map((_, i) => { const v = students.map((s) => s.points[i]).filter((x) => x !== null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null }),
  }
}

const examOf = (req: FastifyRequest) => {
  const e = get<Exam & { className: string }>(`SELECT e.*, c.grade || '-' || c.letter AS className FROM exams e JOIN classes c ON c.id = e.class_id WHERE e.id = ?`, idParam(req.params))
  if (!e) throw notFound('Imtihon topilmadi.')
  requireClass(me(req), e.class_id)
  return e
}
const results = (examId: number) => all<{ name: string; score: number | null; status: string | null; submitted: number | null; auto: number | null; blurs: number | null }>(
  `SELECT u.last_name || ' ' || u.first_name AS name, ${FINAL} AS score, a.status, a.submitted_at AS submitted, a.auto_submitted AS auto, a.blur_count AS blurs
   FROM attempts a JOIN users u ON u.id = a.user_id WHERE a.exam_id = ? AND ${LAST} ORDER BY name`, examId)
export const dateText = (t: number) => { const d = new Date(t); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}` }
const FILL = (p: number) => (p >= 80 ? '#cdeed6' : p >= 50 ? '#fdeeb8' : '#f9cfca')

async function examXlsx(e: Exam & { className: string }) {
  const total = e.n_a + e.n_b + e.n_c
  const bold = (value: string) => ({ value, fontWeight: 'bold', wrap: true })
  const map = topicMap(e.class_id, e.id)
  const sheets = [
    {
      sheet: 'Natijalar', columns: [{ width: 30 }, { width: 10 }, { width: 10 }, { width: 22 }, { width: 20 }],
      data: [[bold(`${e.title}, ${e.className} sinf, ${dateText(e.starts_at)}`)], ['O‘quvchi', `Ball (${total})`, 'Foiz', 'Holati', 'Boshqa oynaga o‘tgan'].map(bold),
        ...results(e.id).map((r) => [{ value: r.name }, r.score === null ? null : { value: r.score, type: Number }, r.score === null ? null : { value: r.score / total, type: Number, format: '0%' },
          { value: r.status === 'submitted' ? (r.auto ? 'Vaqt tugab topshirildi' : 'Topshirdi') : r.status === 'active' ? 'Ishlamoqda' : 'Kelmadi' }, { value: r.blurs ?? 0, type: Number }])],
    },
    {
      sheet: 'Mavzular xaritasi', columns: [{ width: 30 }, { width: 9 }, ...map.topics.map(() => ({ width: 18 }))],
      data: [['O‘quvchi', 'Jami', ...map.topics.map((t) => t.name)].map(bold),
        ...map.rows.map((r) => [{ value: r.name }, r.total === null ? null : { value: r.total / 100, type: Number, format: '0%' }, ...r.cells.map((c) => (c ? { value: c.pct / 100, type: Number, format: '0%', backgroundColor: FILL(c.pct) } : null))]),
        [bold('Sinf o‘rtachasi'), null, ...map.average.map((a) => (a === null ? null : { value: a / 100, type: Number, format: '0%', fontWeight: 'bold' }))]],
    },
    ...(e.status !== 'closed' ? [] : [{
      sheet: 'Savollar tahlili', columns: [{ width: 15 }, { width: 30 }, { width: 8 }, { width: 60 }, { width: 12 }, { width: 12 }, { width: 14 }, { width: 34 }],
      data: [['Savol', 'Mavzu', 'Daraja', 'Matni', 'Nechta tushgan', 'To‘g‘ri', 'To‘g‘ri javob', 'Eng ko‘p tanlangan xato'].map(bold),
        ...questionStats(e.id).map((q) => [{ value: q.id }, { value: q.topicName }, { value: q.level }, { value: q.body, wrap: true }, { value: q.n, type: Number }, { value: q.pct / 100, type: Number, format: '0%', backgroundColor: FILL(q.pct) }, { value: 'ABCD'[q.answer] },
          { value: q.topWrong ? `${'ABCD'[q.topWrong.index]}: ${q.topWrong.text} (${q.topWrong.n} marta)` : 'yo‘q' }])],
    }]),
  ]
  return writeXlsx(sheets as never).toBuffer()
}

const require = createRequire(import.meta.url)
const FONT = { regular: 'DejaVuSansCondensed', bold: 'DejaVuSansCondensed-Bold' }
async function examPdf(e: Exam & { className: string }): Promise<Buffer> {
  const total = e.n_a + e.n_b + e.n_c
  const map = topicMap(e.class_id, e.id)
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36, info: { Title: e.title } })
  const chunks: Buffer[] = []
  doc.on('data', (c: Buffer) => chunks.push(c))
  const done = new Promise<void>((ok) => doc.on('end', () => ok()))
  for (const [k, f] of Object.entries(FONT)) doc.registerFont(k, require.resolve(`dejavu-fonts-ttf/ttf/${f}.ttf`))
  const W = doc.page.width - 72
  type Cell = { t: string; bg?: string; center?: boolean }
  /** Sahifa tugasa, sarlavha qatori yangi sahifada takrorlanadi */
  const table = (head: string[], rows: Cell[][], widths: number[], headH: number) => {
    const line = (cells: Cell[], h: number, b: boolean) => {
      let x = 36
      const y = doc.y
      cells.forEach((c, i) => {
        if (c.bg) doc.rect(x, y, widths[i], h).fill(c.bg)
        doc.font(b ? 'bold' : 'regular').fontSize(b ? 7.5 : 8.5).fillColor('#1b1b1b').text(c.t, x + 3, y + 4, { width: widths[i] - 6, height: h - 5, align: c.center ? 'center' : 'left', ellipsis: true })
        x += widths[i]
      })
      doc.moveTo(36, y + h).lineTo(x, y + h).lineWidth(0.5).strokeColor('#b9b2a6').stroke()
      doc.x = 36; doc.y = y + h
    }
    const top = () => line(head.map((t, i) => ({ t, center: i > 0 })), headH, true)
    top()
    for (const r of rows) {
      if (doc.y + 18 > doc.page.height - 40) { doc.addPage(); top() }
      line(r, 18, false)
    }
  }
  const title = (t: string, sub: string) => {
    doc.font('bold').fontSize(16).fillColor('#1b1b1b').text(t, 36, doc.y, { width: W })
    doc.font('regular').fontSize(9).fillColor('#555').text(sub).moveDown(0.8)
  }
  const res = results(e.id)
  const got = res.filter((r) => r.score !== null)
  const avg = got.length ? (got.reduce((s, r) => s + r.score!, 0) / got.length).toFixed(1).replace('.', ',') : null
  title(e.title, `${e.className} sinf, ${dateText(e.starts_at)}. ${total} ta savol. ${avg ? `O‘rtacha ball: ${avg}` : 'Hali natija yo‘q'}`)
  table(['O‘quvchi', `Ball (${total} dan)`, 'Foiz', 'Holati'], res.map((r) => [
    { t: r.name }, { t: r.score === null ? '' : String(r.score), center: true }, { t: r.score === null ? '' : `${Math.round((100 * r.score) / total)}%`, center: true, bg: r.score === null ? undefined : FILL((100 * r.score) / total) },
    { t: r.status === 'submitted' ? (r.auto ? 'Vaqt tugab topshirildi' : 'Topshirdi') : r.status === 'active' ? 'Ishlamoqda' : 'Kelmadi', center: true }]), [W - 330, 100, 80, 150], 18)
  // Bir varaqqa 9 ta mavzu sig‘adi, qolgani keyingi varaqda davom etadi
  for (let i = 0; i < map.topics.length; i += 9) {
    doc.addPage()
    const part = map.topics.slice(i, i + 9)
    title('Mavzular xaritasi', 'Yashil: 80% va yuqori. Sariq: 50–79%. Qizil: 50% dan past.')
    const cw = Math.min(110, (W - 150) / part.length)
    const cell = (p: number | null | undefined): Cell => (p === null || p === undefined ? { t: '' } : { t: `${p}%`, bg: FILL(p), center: true })
    table(['O‘quvchi', ...part.map((t) => t.name)], [...map.rows.map((r) => [{ t: r.name }, ...r.cells.slice(i, i + 9).map((c) => cell(c?.pct))]), [{ t: 'Sinf o‘rtachasi' }, ...map.average.slice(i, i + 9).map(cell)]], [150, ...part.map(() => cw)], 42)
  }
  doc.end()
  await done
  return Buffer.concat(chunks)
}

export function registerReports(app: FastifyInstance) {
  const staff = { config: { roles: ['teacher' as const, 'head' as const] } }
  const classOf = (req: FastifyRequest) => { const id = idParam(req.params); requireClass(me(req), id); return id }

  app.get('/api/reports/exams/:id/map', staff, async (req) => { const e = examOf(req); return topicMap(e.class_id, e.id) })
  app.get('/api/reports/exams/:id/questions', staff, async (req) => {
    const e = examOf(req)
    // Tahlilda to‘g‘ri javoblar bor, shuning uchun imtihon yopilgandan keyin ochiladi
    if (e.status !== 'closed') throw bad('Savollar tahlili imtihon yopilgandan keyin ochiladi.', 'not_closed')
    return { questions: questionStats(e.id) }
  })
  app.get('/api/reports/exams/:id/export.:ext', staff, async (req, reply) => {
    const e = examOf(req)
    const ext = (req.params as { ext: string }).ext
    if (ext !== 'xlsx' && ext !== 'pdf') throw notFound()
    const name = `Imtihon-${e.className}-${dateText(e.starts_at)}.${ext}`
    reply.header('content-disposition', `attachment; filename="${encodeURIComponent(name)}"; filename*=UTF-8''${encodeURIComponent(name)}`)
    return ext === 'xlsx' ? reply.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(await examXlsx(e)) : reply.type('application/pdf').send(await examPdf(e))
  })
  app.get('/api/reports/classes/:id/map', staff, async (req) => topicMap(classOf(req)))
  app.get('/api/reports/classes/:id/growth', staff, async (req) => growth(classOf(req)))
}
