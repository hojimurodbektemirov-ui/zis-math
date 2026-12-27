import writeXlsx from 'write-excel-file/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db, world, type World } from './helpers.ts'
import { checkTyped, isAuto, readKey } from '../answers.ts'
import { COLUMNS } from '../questions.ts'

describe('yozma javobni o‘qish', () => {
  it('bir son turli yozuvda ham taniladi', () => {
    const same: [string, string][] = [
      ['0,75', '$\\tfrac{3}{4}$'], ['3/4', '$0{,}75$'], ['1 1/2', '$1\\tfrac{1}{2}$'], ['√12', '$2\\sqrt{3}$'], ['-2; 2', '$\\pm2$'], ['3 va -1', '$-1;3$'],
      ['12 cm', '$12$ cm'], ['x=5', '$x=5$'], ['2pi/3', '$\\tfrac{2\\pi}{3}$'], ['1/3', '$0{,}(3)$'], ['30°', '$30^{\\circ}$'], ['ha', 'Ha'], ['yo\'q', 'Yo‘q'],
      ['−4', '$-4$'], ['2; 5', '$x=2$ yoki $x=5$'], ['25%', '$25\\%$'],
    ]
    for (const [typed, key] of same) expect([typed, checkTyped(typed, key)]).toEqual([typed, true])
  })
  it('noto‘g‘ri son xato, tushunarsiz yozuv esa xato sanalmaydi', () => {
    expect(checkTyped('0,33', '$\\tfrac{1}{3}$')).toBe(false)
    expect(checkTyped('2', '$\\pm2$')).toBe(false)
    expect(checkTyped('bilmayman', '$4$')).toBe(null)
  })
  it('ifoda, oraliq, isbot va shaklni so‘ragan savollar avtomatik baholanmaydi', () => {
    for (const key of ['$x^{2}+1$', '$(1;3)$', '$[2;+\\infty)$', '$x=1$, $y=2$', '$x\\ne2$', '$5$ ga kamayadi', 'Isbotlandi']) expect([key, readKey(key)]).toEqual([key, null])
    expect(isAuto('Kasrni qisqartiring: $\\frac{36}{48}$', '$\\tfrac{3}{4}$')).toBe(false)
  })
})

describe('yozma va moslashtirish savollari', () => {
  let w: World
  beforeEach(async () => { w = await world() })
  afterEach(async () => { await w.app.close(); db.closeDb() })

  const cols = [...COLUMNS, 'turi', 'variant_e', 'variant_f'] as const
  type Cells = Partial<Record<(typeof cols)[number], string>>
  const sheet = (rows: Cells[]) => writeXlsx([cols.map((value) => ({ value })), ...rows.map((r) => cols.map((c) => ({ value: r[c] || undefined, type: String })))] as never).toBuffer()
  const base: Cells = { kitob: 'N1', mavzu_raqami: '1', mavzu_nomi: 'Yangi', sinf: '7', daraja: 'A', maruza_havola: 'N1-01', foydalanish: 'mashq', holat: 'tasdiqlangan' }
  const six: Cells = { turi: 'moslashtirish', savol: 'Mosini toping', variant_a: '1', variant_b: '2', variant_c: '3', variant_d: '4', variant_e: 'besh', variant_f: '6', togri_javob: 'E' }
  const rows: Cells[] = [
    ...['1', '2', '3'].map((n) => ({ ...base, id: `N1-01-M-00${n}`, turi: 'yozma', savol: `$${n}+0{,}5$`, togri_javob: `$${n}{,}5$ cm` })),
    ...['4', '5'].map((n) => ({ ...base, ...six, id: `N1-01-M-00${n}` })),
    { ...base, id: 'N1-01-M-006', turi: 'yozma', savol: 'Isbotlang', togri_javob: '$x^{2}\\ge0$' },
    { ...base, id: 'N1-01-M-007', turi: 'yozma', savol: 'Qoralama masala', togri_javob: '$1$', holat: 'qoralama' },
    { ...base, id: 'N1-01-M-008', turi: 'yozma', savol: 'Imtihonga yaramaydi', togri_javob: '$1$', foydalanish: 'imtihon' },
  ]

  it('jadvaldan yuklanadi va eksportdan keyin o‘zgarmay qaytadi', async () => {
    const head = await w.client('head')
    const first = (await head.post('/api/questions/import?apply=1', await sheet(rows))).body
    expect([first.added, first.errors.map((e: { id: string }) => e.id)]).toEqual([7, ['N1-01-M-008']])
    const before = db.all('SELECT id, kind, options, answer, auto FROM questions WHERE topic_id = ? ORDER BY id', 'N1-01')
    const out = await head.get('/api/questions/export?topic=N1-01')
    const again = (await head.post('/api/questions/import?apply=1&update=1', out.raw)).body
    expect([again.updated, again.errors]).toEqual([7, []])
    expect(db.all('SELECT id, kind, options, answer, auto FROM questions WHERE topic_id = ? ORDER BY id', 'N1-01')).toEqual(before)

    const q = (await head.get('/api/questions?topic=N1-01&kind=match')).body
    expect([q.total, q.rows[0].answer, q.rows[0].options.length]).toEqual([2, 4, 6])
    const open = (await head.get('/api/questions?topic=N1-01&q=M-001')).body.rows[0]
    expect((await head.put(`/api/questions/${open.id}`, { ...open, image: '', answer: '$x^{2}$' })).status).toBe(200)
    expect(db.get('SELECT answer, auto FROM questions WHERE id = ?', open.id)).toEqual({ answer: '"$x^{2}$"', auto: 0 })
  })

  it('mashqda baholanadi, javob oldindan ko‘rinmaydi, o‘qib bo‘lmagan yozuv urinishni yo‘qotmaydi', async () => {
    await (await w.client('head')).post('/api/questions/import?apply=1', await sheet(rows))
    const s = await w.client('s1')
    const { id } = (await s.post('/api/practice', { topicId: 'N1-01', kind: 'practice' })).body
    const first = (await s.get(`/api/practice/${id}`)).body
    expect(first.items).toHaveLength(5)
    for (const i of first.items) {
      expect([i.key, i.correct]).toEqual([undefined, undefined])
      if (!i.open) {
        expect(i.options).toHaveLength(6)
        await s.post(`/api/practice/${id}/answer`, { pos: i.pos, answer: i.options.indexOf('besh') })
        continue
      }
      expect(i.unit).toBe('cm')
      expect((await s.post(`/api/practice/${id}/answer`, { pos: i.pos, typed: 'nima?' })).body.error).toBe('unread')
      const r = (await s.post(`/api/practice/${id}/answer`, { pos: i.pos, typed: `${/\d/.exec(i.body)![0]}.5 cm` })).body
      expect([r.answer, r.correct, r.key.includes('cm')]).toEqual([1, 1, true])
    }
    const last = (await s.get(`/api/practice/${id}`)).body
    expect([last.correct, last.passed]).toEqual([5, true])
  })

  it('“Masalalar to‘plami”da faqat tasdiqlangan yozma masalalar; test savollari va javoblari chiqmaydi', async () => {
    await (await w.client('head')).post('/api/questions/import?apply=1', await sheet(rows))
    const s = await w.client('s1')
    const list = (await s.get('/api/problems?topic=N1-01')).body
    expect(list.rows.map((x: { id: string }) => x.id)).toEqual(['N1-01-M-001', 'N1-01-M-002', 'N1-01-M-003', 'N1-01-M-006'])
    expect((await s.get('/api/problems?topic=M1-01')).body.total).toBe(0)
    expect((await s.get('/api/problems/topics')).body.topics).toMatchObject([{ id: 'N1-01', n: 4 }])
    expect((await w.app.inject('/api/problems?topic=N1-01')).statusCode).toBe(401)
  })

  it('yozma masalalar ko‘p bo‘lsa ham, mashqning yarmi test bo‘ladi', async () => {
    const many: Cells[] = Array.from({ length: 60 }, (_, n) => ({ ...base, id: `N1-01-M-${100 + n}`, turi: 'yozma', savol: `$${n}+1$`, togri_javob: `$${n + 1}$` }))
    const tests: Cells[] = Array.from({ length: 8 }, (_, n) => ({ ...base, ...six, id: `N1-01-T-${n}` }))
    await (await w.client('head')).post('/api/questions/import?apply=1', await sheet([...many, ...tests]))
    const s = await w.client('s1')
    const { id } = (await s.post('/api/practice', { topicId: 'N1-01', kind: 'practice' })).body
    const items = (await s.get(`/api/practice/${id}`)).body.items as { open?: boolean }[]
    expect([items.length, items.filter((i) => !i.open).length]).toEqual([10, 5])
  })
})
