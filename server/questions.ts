import katex from 'katex'
import type { FastifyInstance, FastifyReply } from 'fastify'
import { readSheet } from 'read-excel-file/node'
import writeXlsx from 'write-excel-file/node'
import { isAuto } from './answers.ts'
import { me } from './auth.ts'
import { all, audit, get, marks, run, tx } from './db.ts'
import { AppError, asBody, bad, int, notFound, oneOf, str, strings } from './util.ts'
import { NOT_THIS_WEEK, weekStart } from './week.ts'
import type { Level } from './variants.ts'

export const USAGES = ['imtihon', 'musobaqa', 'mashq'] as const
export const STATUSES = ['qoralama', 'tasdiqlangan'] as const
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
/** Jadvaldagi “turi” ustuni → bazadagi tur. Bo‘sh bo‘lsa — test */
const KINDS = { test: 'choice', moslashtirish: 'match', yozma: 'open' } as const
type Kind = (typeof KINDS)[keyof typeof KINDS]
const KIND_NAME = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [v, k])) as Record<string, string>
/** Texnik topshiriqdagi ustunlar, tartibi va nomi bilan */
export const COLUMNS = ['id', 'kitob', 'mavzu_raqami', 'mavzu_nomi', 'sinf', 'daraja', 'savol', 'variant_a', 'variant_b', 'variant_c', 'variant_d', 'togri_javob', 'yechim', 'rasm', 'maruza_havola', 'foydalanish', 'holat'] as const
/** Yozma javobli va 6 variantli savollar uchun qo‘shimcha ustunlar. Jadvalda bo‘lmasa ham bo‘ladi */
const EXTRA = ['turi', 'variant_e', 'variant_f'] as const
type Col = (typeof COLUMNS)[number] | (typeof EXTRA)[number]
export type Row = Record<(typeof COLUMNS)[number], string> & Partial<Record<(typeof EXTRA)[number], string>>
const VARIANTS = ['variant_a', 'variant_b', 'variant_c', 'variant_d', 'variant_e', 'variant_f'] as const
const kindOf = (r: Row): Kind => KINDS[(r.turi || 'test') as keyof typeof KINDS]

export interface QuestionRow {
  id: string; topic_id: string; grade: number; level: Level; kind: string; body: string; options: string; answer: string
  auto: number; solution: string; image: string | null; lecture_ref: string; usage: string; status: string; updated_at: number
}
export const topicId = (book: string, num: number) => `${book.toUpperCase()}-${String(num).padStart(2, '0')}`

/** Matndagi $...$ formulalar ochiladimi? Ochilmasa, sababini qaytaradi. */
export function formulaError(text: string): string | null {
  const plain = text.replace(/\\\$/g, '')
  if ((plain.match(/\$/g) ?? []).length % 2) return 'formula $ belgisi bilan yopilmagan'
  for (const m of plain.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g)) {
    try { katex.renderToString(m[1] ?? m[2], { throwOnError: true, strict: false }) }
    catch (e) { return `formula ochilmaydi: ${String((e as Error).message).replace(/^KaTeX parse error:\s*/, '').slice(0, 120)}` }
  }
  if (/\\(frac|dfrac|sqrt|cdot|log|sin|cos)\b/.test(plain.replace(/\$\$[\s\S]+?\$\$|\$[^$]+\$/g, ''))) return 'formula $...$ ichiga olinmagan'
  return null
}
const norm = (s: string) => s.replace(/\\(d|t)frac/g, '\\frac').replace(/[\s$]|\\[,;! ]/g, '')

export function checkRow(r: Row, hasImage: (name: string) => boolean): string[] {
  const e: string[] = []
  const kind = kindOf(r)
  if (!kind) return ['turi: test, moslashtirish yoki yozma']
  const variants = VARIANTS.slice(0, kind === 'open' ? 0 : kind === 'match' ? 6 : 4)
  const need: Col[] = ['id', 'kitob', 'mavzu_raqami', 'mavzu_nomi', 'sinf', 'daraja', 'savol', ...variants, 'togri_javob', 'maruza_havola', 'foydalanish', 'holat']
  const empty = need.filter((c) => !r[c])
  if (empty.length) e.push(`bo‘sh maydon: ${empty.join(', ')}`)
  if (r.id && !/^[\w.-]{3,40}$/.test(r.id)) e.push('id faqat lotin harfi, raqam, chiziqcha va nuqtadan iborat bo‘lsin')
  if (r.kitob && !/^[\w]{1,10}$/.test(r.kitob)) e.push('kitob qisqa kod bo‘lsin, masalan M1')
  if (r.mavzu_raqami && !/^[1-9]\d?$/.test(r.mavzu_raqami)) e.push('mavzu_raqami 1–99 oralig‘idagi son bo‘lsin')
  if (r.sinf && !/^([5-9]|1[01])$/.test(r.sinf)) e.push('sinf 5–11 bo‘lsin')
  if (r.daraja && !/^[ABC]$/.test(r.daraja)) e.push('daraja A, B yoki C bo‘lsin')
  if (r.togri_javob && kind !== 'open' && !LETTERS.slice(0, variants.length).includes(r.togri_javob)) e.push(`togri_javob A–${LETTERS[variants.length - 1]} harflaridan biri bo‘lsin`)
  if (kind !== 'choice' && r.foydalanish && r.foydalanish !== 'mashq') e.push('yozma va moslashtirish savollarida foydalanish: mashq')
  if (r.daraja === 'C' && kind === 'choice' && !r.yechim) e.push('C-daraja uchun yechim yozilishi shart')
  if (r.foydalanish && !(USAGES as readonly string[]).includes(r.foydalanish)) e.push('foydalanish: imtihon, musobaqa yoki mashq')
  if (r.holat && !(STATUSES as readonly string[]).includes(r.holat)) e.push('holat: qoralama yoki tasdiqlangan')
  const opts = variants.map((c) => r[c])
  const seen = new Map<string, number>()
  opts.forEach((o, i) => {
    if (!o) return
    const k = norm(o)
    if (seen.has(k)) e.push(`${LETTERS[seen.get(k)!]} va ${LETTERS[i]} variantlar bir xil`)
    else seen.set(k, i)
  })
  for (const c of ['savol', ...variants, ...(kind === 'open' ? ['togri_javob' as const] : []), 'yechim'] as Col[]) {
    const f = r[c] && formulaError(r[c]!)
    if (f) e.push(`${c}: ${f}`)
  }
  if (r.rasm && !hasImage(r.rasm)) e.push(`rasm topilmadi: ${r.rasm}`)
  return e
}

const cell = (v: unknown): string => {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number') return String(v).replace('.', ',') // Excel’da son bo‘lib qolgan javob: 0.5 → 0,5
  if (v instanceof Date) return v.toISOString().slice(0, 10)
  return String(v).trim()
}
/** Bazaga yoziladigan tur, variantlar, javob va avtomatik baholash belgisi */
function stored(r: Row) {
  const kind = kindOf(r)
  if (kind === 'open') return { kind, options: '[]', answer: JSON.stringify(r.togri_javob), auto: Number(isAuto(r.savol, r.togri_javob)) }
  return { kind, options: JSON.stringify(VARIANTS.slice(0, kind === 'match' ? 6 : 4).map((c) => r[c])), answer: String(LETTERS.indexOf(r.togri_javob)), auto: 1 }
}

export interface ImportReport { total: number; ok: number; added: number; updated: number; errors: { row: number; id: string; errors: string[] }[] }

export async function importXlsx(buf: Buffer, opt: { apply: boolean; update: boolean; userId: number | null; extraImages?: string[] }): Promise<ImportReport> {
  let sheet: unknown[][]
  try { sheet = (await readSheet(buf)) as unknown[][] } catch { throw bad('Fayl ochilmadi. Uni Excel’da .xlsx formatida saqlab, qayta yuklang.') }
  const head = (sheet[0] ?? []).map((h) => cell(h).toLowerCase())
  const lost = COLUMNS.filter((c) => !head.includes(c))
  if (lost.length) throw bad(`Jadvalda ustunlar yetishmayapti: ${lost.join(', ')}. Birinchi qatorda ustun nomlari turishi kerak.`)
  const cols: Col[] = [...COLUMNS, ...EXTRA.filter((c) => head.includes(c))]
  const at = Object.fromEntries(cols.map((c) => [c, head.indexOf(c)])) as Record<Col, number>
  const images = new Set(all<{ name: string }>('SELECT name FROM images').map((x) => x.name))
  const known = new Set(all<{ id: string }>('SELECT id FROM questions').map((x) => x.id))
  const inFile = new Map<string, number>()
  const errors: ImportReport['errors'] = []
  const good: Row[] = []
  let total = 0
  sheet.slice(1).forEach((line, i) => {
    if (line.every((c) => cell(c) === '')) return
    total++
    const r = Object.fromEntries(cols.map((c) => [c, cell(line[at[c]])])) as Row
    r.daraja = r.daraja.toUpperCase()
    if (r.turi) r.turi = r.turi.toLowerCase()
    if (kindOf(r) !== 'open') r.togri_javob = r.togri_javob.toUpperCase()
    for (const c of ['foydalanish', 'holat'] as const) r[c] = r[c].toLowerCase()
    const e = checkRow(r, (n) => images.has(n))
    if (inFile.has(r.id)) e.push(`takror id: ${inFile.get(r.id)}-qatorda ham bor`)
    else if (known.has(r.id) && !opt.update) e.push('takror id: bu savol bazada bor')
    if (r.id && !inFile.has(r.id)) inFile.set(r.id, i + 2)
    if (e.length) errors.push({ row: i + 2, id: r.id, errors: e })
    else good.push(r)
  })
  let added = 0
  let updated = 0
  if (opt.apply) {
    const now = Date.now()
    tx(() => {
      for (const r of good) {
        const num = Number(r.mavzu_raqami)
        const t = topicId(r.kitob, num)
        run('INSERT INTO topics (id, book, num, name, grade) VALUES (?,?,?,?,?) ON CONFLICT (id) DO NOTHING', t, r.kitob.toUpperCase(), num, r.mavzu_nomi, Number(r.sinf))
        const s = stored(r)
        const vals = [t, Number(r.sinf), r.daraja, r.savol, s.kind, s.options, s.answer, s.auto,
          r.yechim, r.rasm || null, r.maruza_havola, r.foydalanish, r.holat, r.holat === 'tasdiqlangan' ? opt.userId : null, opt.userId, now] as const
        if (known.has(r.id)) {
          run('UPDATE questions SET topic_id=?, grade=?, level=?, body=?, kind=?, options=?, answer=?, auto=?, solution=?, image=?, lecture_ref=?, usage=?, status=?, approved_by=?, updated_by=?, updated_at=? WHERE id=?', ...vals, r.id)
          updated++
        } else {
          run('INSERT INTO questions (topic_id, grade, level, body, kind, options, answer, auto, solution, image, lecture_ref, usage, status, approved_by, updated_by, updated_at, id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', ...vals, r.id)
          added++
        }
      }
      audit(opt.userId, 'savollar', `Jadvaldan yuklandi: ${added} ta yangi, ${updated} ta yangilandi, ${errors.length} ta xato qator`)
    })
  }
  return { total, ok: good.length, added, updated, errors }
}

export async function exportXlsx(rows: (QuestionRow & { book: string; num: number; name: string })[]): Promise<Buffer> {
  const cols = [...COLUMNS, ...EXTRA]
  const head = cols.map((c) => ({ value: c, fontWeight: 'bold' as const }))
  const data = rows.map((q) => {
    const o = JSON.parse(q.options) as string[]
    const a = JSON.parse(q.answer) as string | number
    return [q.id, q.book, q.num, q.name, q.grade, q.level, q.body, ...[0, 1, 2, 3].map((i) => o[i] ?? ''), typeof a === 'number' ? LETTERS[a] : a, q.solution, q.image ?? '', q.lecture_ref, q.usage, q.status, KIND_NAME[q.kind], o[4] ?? '', o[5] ?? '']
      .map((v) => (typeof v === 'number' ? { value: v, type: Number } : { value: v || undefined, type: String }))
  })
  return writeXlsx([head, ...data] as never, { stickyRowsCount: 1, columns: cols.map((c) => ({ width: c === 'savol' || c === 'yechim' ? 60 : c.startsWith('variant') || c === 'mavzu_nomi' ? 26 : 14 })) } as never).toBuffer()
}

/** Rasm turi fayl nomiga emas, birinchi baytlariga qarab aniqlanadi. SVG qabul qilinmaydi (ichida skript bo‘lishi mumkin). */
function sniff(b: Buffer): string | null {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp'
  return null
}
export function saveImage(name: string, data: Buffer) {
  if (!/^[\w.-]{1,80}\.(png|jpe?g|webp)$/i.test(name)) throw bad('Rasm nomi lotin harflari bilan va .png, .jpg yoki .webp bilan tugasin.')
  const mime = sniff(data)
  if (!mime) throw bad(`${name}: rasm fayli emas.`)
  run('INSERT INTO images (name, mime, data) VALUES (?,?,?) ON CONFLICT (name) DO UPDATE SET mime = excluded.mime, data = excluded.data', name, mime, data)
}
export function sendImage(reply: FastifyReply, name: string | null | undefined) {
  const i = name ? get<{ mime: string; data: Buffer }>('SELECT mime, data FROM images WHERE name = ?', name) : null
  if (!i) throw notFound('Rasm topilmadi.')
  return reply.header('cache-control', 'private, max-age=3600').type(i.mime).send(i.data)
}

function filter(q: Record<string, string | undefined>) {
  const w: string[] = []
  const p: string[] = []
  for (const [k, col] of [['topic', 'q.topic_id'], ['level', 'q.level'], ['kind', 'q.kind'], ['usage', 'q.usage'], ['status', 'q.status'], ['book', 't.book']] as const) {
    if (q[k]) { w.push(`${col} = ?`); p.push(q[k]) }
  }
  if (q.q) { w.push('(q.id LIKE ? OR q.body LIKE ?)'); const s = `%${q.q.replace(/[%_]/g, '')}%`; p.push(s, s) }
  return { sql: w.length ? `WHERE ${w.join(' AND ')}` : '', p }
}

const JOIN = 'FROM questions q JOIN topics t ON t.id = q.topic_id'

export function registerQuestions(app: FastifyInstance) {
  const head = { config: { roles: ['head' as const] } }

  app.get('/api/topics', { config: { roles: 'any' } }, async (req) => {
    const staff = me(req).role !== 'student'
    const topics = all<{ id: string; book: string; num: number; name: string; grade: number }>('SELECT * FROM topics ORDER BY book, num')
    if (!staff) return { topics }
    const counts = all<{ topic_id: string; kind: string; level: string; usage: string; status: string; n: number }>('SELECT topic_id, kind, level, usage, status, count(*) AS n FROM questions GROUP BY 1,2,3,4,5')
    return { topics, counts }
  })

  app.put('/api/topics/:id', head, async (req) => {
    const id = (req.params as { id: string }).id
    const b = asBody(req.body)
    const r = run('UPDATE topics SET name = ?, grade = ? WHERE id = ?', str(b, 'name', 'Mavzu nomi', 200), int(b, 'grade', 'Sinf', 5, 11), id)
    if (!r.changes) throw notFound('Mavzu topilmadi.')
    audit(me(req).id, 'mavzu', `${id}: nomi yoki sinfi o‘zgartirildi`)
    return { ok: true }
  })

  app.get('/api/questions', head, async (req) => {
    const q = req.query as Record<string, string>
    const f = filter(q)
    const page = Math.max(1, Number(q.page) || 1)
    const total = get<{ n: number }>(`SELECT count(*) AS n ${JOIN} ${f.sql}`, ...f.p)!.n
    const rows = all<QuestionRow>(`SELECT q.* ${JOIN} ${f.sql} ORDER BY q.id LIMIT 25 OFFSET ?`, ...f.p, (page - 1) * 25)
    return { total, page, pages: Math.max(1, Math.ceil(total / 25)), rows: rows.map((r) => ({ ...r, options: JSON.parse(r.options), answer: JSON.parse(r.answer) })) }
  })

  /** “Masalalar to‘plami”: tasdiqlangan yozma masalalar, javobi bilan. Test savollari bu yerda ko‘rinmaydi */
  app.get('/api/problems', { config: { roles: ['student', 'teacher', 'head'] } }, async (req) => {
    const q = req.query as Record<string, string>
    const level = ['A', 'B', 'C'].includes(q.level) ? q.level : ''
    const where = `topic_id = ? AND kind = 'open' AND status = 'tasdiqlangan' AND ${NOT_THIS_WEEK} ${level && 'AND level = ?'}`
    const p = [q.topic ?? '', weekStart(), ...(level ? [level] : [])]
    const total = get<{ n: number }>(`SELECT count(*) AS n FROM questions WHERE ${where}`, ...p)!.n
    const page = Math.max(1, Math.trunc(Number(q.page)) || 1)
    const rows = all<QuestionRow>(`SELECT * FROM questions WHERE ${where} ORDER BY id LIMIT 20 OFFSET ?`, ...p, (page - 1) * 20)
    return { total, page, pages: Math.max(1, Math.ceil(total / 20)), rows: rows.map((r) => ({ id: r.id, level: r.level, body: r.body, image: !!r.image, answer: JSON.parse(r.answer), solution: r.solution })) }
  })
  app.get('/api/problems/topics', { config: { roles: ['student', 'teacher', 'head'] } }, async () => ({
    topics: all(`SELECT t.id, t.book, t.num, t.name, t.grade, count(*) AS n FROM topics t JOIN questions q ON q.topic_id = t.id WHERE q.kind = 'open' AND q.status = 'tasdiqlangan' AND q.${NOT_THIS_WEEK} GROUP BY t.id ORDER BY t.book, t.num`, weekStart()),
  }))
  app.get('/api/problems/:id/image', { config: { roles: ['student', 'teacher', 'head'] } }, async (req, reply) =>
    sendImage(reply, get<{ image: string }>(`SELECT image FROM questions WHERE id = ? AND kind = 'open' AND status = 'tasdiqlangan'`, (req.params as { id: string }).id)?.image))

  app.get('/api/questions/export', head, async (req, reply) => {
    const f = filter(req.query as Record<string, string>)
    const rows = all<QuestionRow & { book: string; num: number; name: string }>(`SELECT q.*, t.book, t.num, t.name ${JOIN} ${f.sql} ORDER BY q.id`, ...f.p)
    return reply.header('content-disposition', 'attachment; filename="Savollar-bazasi.xlsx"').type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(await exportXlsx(rows))
  })

  app.get('/api/questions/:id/image', head, async (req, reply) => sendImage(reply, get<{ image: string }>('SELECT image FROM questions WHERE id = ?', (req.params as { id: string }).id)?.image))

  app.put('/api/questions/:id', head, async (req) => {
    const u = me(req)
    const id = (req.params as { id: string }).id
    const old = get<QuestionRow>('SELECT * FROM questions WHERE id = ?', id)
    if (!old) throw notFound('Savol topilmadi.')
    const b = asBody(req.body)
    const count = { choice: 4, match: 6, open: 0 }[old.kind as Kind]
    const options = b.options as string[]
    if (!Array.isArray(options) || options.length !== count || options.some((o) => typeof o !== 'string')) throw bad('Variantlarning hammasini yozing.')
    const t = get<{ book: string; num: number; name: string }>('SELECT * FROM topics WHERE id = ?', old.topic_id)!
    const row = {
      id, kitob: t.book, mavzu_raqami: String(t.num), mavzu_nomi: t.name, sinf: String(int(b, 'grade', 'Sinf', 5, 11)), daraja: oneOf(b, 'level', 'Daraja', ['A', 'B', 'C']),
      savol: str(b, 'body', 'Savol matni', 5000), turi: KIND_NAME[old.kind],
      variant_a: '', variant_b: '', variant_c: '', variant_d: '', ...Object.fromEntries(options.map((o, i) => [VARIANTS[i], o.trim()])),
      togri_javob: count ? LETTERS[int(b, 'answer', 'To‘g‘ri javob', 0, count - 1)] : str(b, 'answer', 'To‘g‘ri javob', 2000), yechim: typeof b.solution === 'string' ? b.solution.trim().slice(0, 5000) : '',
      rasm: typeof b.image === 'string' ? b.image : '', maruza_havola: str(b, 'lecture_ref', 'Ma’ruza havolasi', 200),
      foydalanish: oneOf(b, 'usage', 'Foydalanish', USAGES), holat: oneOf(b, 'status', 'Holat', STATUSES),
    } satisfies Row
    const e = checkRow(row, (n) => !!get('SELECT 1 FROM images WHERE name = ?', n))
    if (e.length) throw bad(`Saqlanmadi. ${e.join('; ')}.`)
    const s = stored(row)
    run('UPDATE questions SET grade=?, level=?, body=?, options=?, answer=?, auto=?, solution=?, image=?, lecture_ref=?, usage=?, status=?, approved_by=?, updated_by=?, updated_at=? WHERE id=?',
      Number(row.sinf), row.daraja, row.savol, s.options, s.answer, s.auto, row.yechim, row.rasm || null,
      row.maruza_havola, row.foydalanish, row.holat, row.holat === 'tasdiqlangan' ? u.id : null, u.id, Date.now(), id)
    audit(u.id, 'savol', `${id} tahrirlandi`)
    return { ok: true }
  })

  /** Tanlangan yoki filtrga tushgan savollarni birdaniga tasdiqlash / qoralamaga qaytarish */
  app.post('/api/questions/status', head, async (req) => {
    const u = me(req)
    const b = asBody(req.body)
    const status = oneOf(b, 'status', 'Holat', STATUSES)
    let ids: string[]
    if (b.filter) {
      const f = filter(asBody(b.filter) as Record<string, string>)
      ids = all<{ id: string }>(`SELECT q.id ${JOIN} ${f.sql}`, ...f.p).map((x) => x.id)
    } else ids = strings(b, 'ids', 'Savollar', 5000)
    let n = 0
    tx(() => {
      for (let i = 0; i < ids.length; i += 500) {
        const part = ids.slice(i, i + 500)
        n += Number(run(`UPDATE questions SET status = ?, approved_by = ?, updated_by = ?, updated_at = ? WHERE status <> ? AND id IN (${marks(part)})`, status, status === 'tasdiqlangan' ? u.id : null, u.id, Date.now(), status, ...part).changes)
      }
      audit(u.id, 'savollar', `${n} ta savol holati: ${status}`)
    })
    return { changed: n }
  })

  app.post('/api/questions/import', { ...head, bodyLimit: 20 * 1024 * 1024 }, async (req) => {
    if (!Buffer.isBuffer(req.body)) throw bad('Fayl tanlanmagan.')
    const q = req.query as Record<string, string>
    return importXlsx(req.body, { apply: q.apply === '1', update: q.update === '1', userId: me(req).id })
  })

  app.put('/api/images/:name', { ...head, bodyLimit: 5 * 1024 * 1024 }, async (req) => {
    if (!Buffer.isBuffer(req.body)) throw new AppError(400, 'bad_request', 'Rasm tanlanmagan.')
    const name = (req.params as { name: string }).name
    saveImage(name, req.body)
    audit(me(req).id, 'rasm', name)
    return { ok: true }
  })
}
