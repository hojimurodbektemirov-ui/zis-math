import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MathText } from '../components/MathText'
import { post, put, useLoad, type Level, type Topic, type TopicCount } from './api'
import { Act, Await, Confirm, Dialog, Empty, Field, LETTERS, LevelTag, Notice, PageHead, Table, useForm } from './ui'

interface Q { id: string; topic_id: string; grade: number; level: Level; kind: 'choice' | 'match' | 'open'; auto: number; body: string; options: string[]; answer: number | string; solution: string; image: string | null; lecture_ref: string; usage: string; status: string }
const FILTERS = ['book', 'topic', 'kind', 'level', 'usage', 'status', 'q'] as const

export function QuestionsPage() {
  const [p, setP] = useSearchParams()
  const topics = useLoad<{ topics: Topic[]; counts: TopicCount[] }>('/topics')
  const list = useLoad<{ total: number; page: number; pages: number; rows: Q[] }>(`/questions?${p}`)
  const [edit, setEdit] = useState<Q | null>(null)
  const [bulk, setBulk] = useState(false)
  const [err, setErr] = useState('')
  const set = (k: string, v: string) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); if (k === 'book') n.delete('topic'); setP(n, { replace: true }) }
  const val = (k: string) => p.get(k) ?? ''
  const both = async () => { await Promise.all([list.reload(), topics.reload()]) }
  const drafts = topics.data?.counts.filter((c) => c.status === 'qoralama').reduce((s, c) => s + c.n, 0) ?? 0
  const all = topics.data?.counts.reduce((s, c) => s + c.n, 0) ?? 0
  const filter = Object.fromEntries(FILTERS.flatMap((k) => (val(k) ? [[k, val(k)]] : [])))
  const select = (k: string, label: string, items: [string, string][]) => <Field label={label}><select className="text-input" value={val(k)} onChange={(e) => set(k, e.target.value)}><option value="">Hammasi</option>{items.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
  return (
    <>
      <PageHead title="Savollar bazasi" sub={topics.data ? `${all} ta savol, shundan ${all - drafts} tasi tasdiqlangan. O‘quvchilarga faqat tasdiqlangan savollar tushadi.` : undefined}>
        <Link className="btn btn-primary" to="/maktab/savollar/yuklash">Jadvaldan yuklash</Link>
        <Link className="btn btn-quiet" to="/maktab/savollar/mavzular">Mavzular va sinflar</Link>
        <a className="btn btn-quiet" href={`/api/questions/export?${new URLSearchParams(filter)}`} download>Excelga olish</a>
      </PageHead>
      <div className="s-filters is-many">
        <Field label="Matn yoki id"><input className="text-input" type="search" defaultValue={val('q')} onKeyDown={(e) => { if (e.key === 'Enter') set('q', e.currentTarget.value.trim()) }} onBlur={(e) => { if (e.target.value.trim() !== val('q')) set('q', e.target.value.trim()) }} /></Field>
        {select('book', 'Kitob', [...new Set(topics.data?.topics.map((t) => t.book))].map((b) => [b, b]))}
        {select('topic', 'Mavzu', topics.data?.topics.filter((t) => !val('book') || t.book === val('book')).map((t) => [t.id, `${t.id} ${t.name}`]) ?? [])}
        {select('kind', 'Turi', [['choice', 'Test'], ['match', 'Moslashtirish'], ['open', 'Yozma javob']])}
        {select('level', 'Daraja', [['A', 'A, oson'], ['B', 'B, o‘rta'], ['C', 'C, qiyin']])}
        {select('usage', 'Foydalanish', [['imtihon', 'Imtihon'], ['musobaqa', 'Musobaqa'], ['mashq', 'Mashq']])}
        {select('status', 'Holat', [['qoralama', 'Qoralama'], ['tasdiqlangan', 'Tasdiqlangan']])}
      </div>
      {err && <Notice kind="bad">{err}</Notice>}
      <Await of={list} rows={8}>{(d) => d.rows.length ? (
        <>
          <div className="s-sub"><p className="muted">{d.total} ta savol topildi</p>{val('status') !== 'tasdiqlangan' && <button type="button" className="btn btn-quiet btn-small" onClick={() => setBulk(true)}>Topilganlarning hammasini tasdiqlash</button>}</div>
          {d.rows.map((q) => (
            <article key={q.id} className="s-card s-question">
              <div className="s-review-head"><b>{q.id}</b><LevelTag level={q.level} /><span className="muted small">{q.usage}</span><span className={`s-tag is-${q.status === 'tasdiqlangan' ? 'good' : 'mid'}`}>{q.status === 'tasdiqlangan' ? 'Tasdiqlangan' : 'Qoralama'}</span>
                <div className="s-actions"><button type="button" className="btn btn-quiet btn-small" onClick={() => setEdit(q)}>Tahrirlash</button>
                  <Act small kind={q.status === 'qoralama' ? 'primary' : 'quiet'} run={async () => { setErr(''); try { await post('/questions/status', { ids: [q.id], status: q.status === 'qoralama' ? 'tasdiqlangan' : 'qoralama' }); await both() } catch (e) { setErr((e as Error).message) } }}>{q.status === 'qoralama' ? 'Tasdiqlash' : 'Qoralamaga qaytarish'}</Act></div></div>
              <Preview q={q} />
            </article>
          ))}
          <nav className="s-pages" aria-label="Sahifalar"><button type="button" className="btn btn-quiet btn-small" disabled={d.page <= 1} onClick={() => set('page', String(d.page - 1))}>Oldingi</button><span>{d.page} / {d.pages}</span><button type="button" className="btn btn-quiet btn-small" disabled={d.page >= d.pages} onClick={() => set('page', String(d.page + 1))}>Keyingi</button></nav>
          {bulk && <Confirm title={`${d.total} ta savol tasdiqlansinmi?`} action="Hammasini tasdiqlash" onClose={() => setBulk(false)} run={async () => { await post('/questions/status', { filter, status: 'tasdiqlangan' }); await both() }}><p>Hozirgi filtrga tushgan hamma savol o‘quvchilarga ochiladi. Avval har mavzudan bir nechtasini ko‘zdan kechirib chiqing.</p></Confirm>}
        </>
      ) : <Empty title={all ? 'Bu filtrga mos savol yo‘q' : 'Baza hali bo‘sh'}>{all ? <button type="button" className="s-link" onClick={() => setP({})}>Filtrlarni tozalash</button> : 'Tayyor Excel jadvalini “Jadvaldan yuklash” orqali kiriting.'}</Empty>}</Await>
      {edit && <Edit q={edit} onClose={() => setEdit(null)} onSaved={async () => { setEdit(null); await both() }} />}
    </>
  )
}

function Preview({ q }: { q: Pick<Q, 'id' | 'kind' | 'auto' | 'body' | 'options' | 'answer' | 'solution' | 'image'> }) {
  return (
    <>
      <MathText as="div" className="s-q-body" text={q.body} />
      {q.image && <img className="s-q-img" src={`/api/questions/${q.id}/image?v=${q.image}`} alt="Savolga tegishli chizma" loading="lazy" />}
      {q.kind === 'open' ? <><dl className="s-typed"><div className="is-ok"><dt>To‘g‘ri javob</dt><dd><MathText text={String(q.answer)} /></dd></div></dl>{!q.auto && <p className="muted small">Bu javobni dastur o‘zi baholay olmaydi. Savol faqat “Masalalar to‘plami”da chiqadi.</p>}</>
        : <ul className="s-opts is-static">{q.options.map((o, i) => <li key={i} className={i === q.answer ? 'is-ok' : ''}><span className="s-letter">{LETTERS[i]}</span><MathText text={o} />{i === q.answer && <em>to‘g‘ri javob</em>}</li>)}</ul>}
      {q.solution && <details className="s-solution"><summary>Yechim</summary><MathText as="div" text={q.solution} /></details>}
    </>
  )
}

function Edit({ q, onClose, onSaved }: { q: Q; onClose: () => void; onSaved: () => Promise<void> }) {
  const [v, set] = useState(q)
  const f = useForm(async () => { await put(`/questions/${q.id}`, { ...v, image: v.image ?? '' }); await onSaved() })
  const area = (k: 'body' | 'solution' | 'answer', label: string, hint?: string) => <Field label={label} hint={hint}><textarea className="text-input" rows={4} value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></Field>
  const pick = (k: 'level' | 'usage' | 'status', label: string, items: [string, string][]) => <Field label={label}><select className="text-input" value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })}>{items.map(([x, t]) => <option key={x} value={x}>{t}</option>)}</select></Field>
  return (
    <Dialog title={`${q.id} savolini tahrirlash`} wide onClose={onClose}>
      <form className="s-form is-wide" onSubmit={f.onSubmit} noValidate>
        {area('body', 'Savol matni', 'Formulalar $...$ ichida LaTeX bilan yoziladi')}
        {v.kind === 'open' ? area('answer', 'To‘g‘ri javob', 'Son bo‘lsa $...$ ichida, birligi yonida: $12$ cm') : <fieldset className="s-edit-opts"><legend>Variantlar, to‘g‘risi belgilanadi</legend>{v.options.map((o, i) => <div key={i}><label><input type="radio" name="answer" checked={v.answer === i} onChange={() => set({ ...v, answer: i })} />{LETTERS[i]}</label><input className="text-input" aria-label={`${LETTERS[i]} varianti`} value={o} onChange={(e) => set({ ...v, options: v.options.map((x, k) => (k === i ? e.target.value : x)) })} /></div>)}</fieldset>}
        {area('solution', 'Yechim', v.level === 'C' && v.kind === 'choice' ? 'C daraja uchun shart' : undefined)}
        <div className="s-grid3">
          {pick('level', 'Daraja', [['A', 'A'], ['B', 'B'], ['C', 'C']])}
          {v.kind === 'choice' && pick('usage', 'Foydalanish', [['imtihon', 'Imtihon'], ['musobaqa', 'Musobaqa'], ['mashq', 'Mashq']])}
          {pick('status', 'Holat', [['qoralama', 'Qoralama'], ['tasdiqlangan', 'Tasdiqlangan']])}
        </div>
        <section className="s-card"><h3>Ko‘rinishi</h3><Preview q={v} /></section>
        {f.error && <Notice kind="bad">{f.error}</Notice>}
        <div className="s-actions"><button className="btn btn-primary" disabled={f.busy}>Savolni saqlash</button><button type="button" className="btn btn-quiet" onClick={onClose}>Bekor qilish</button></div>
      </form>
    </Dialog>
  )
}

export function TopicsPage() {
  const l = useLoad<{ topics: Topic[]; counts: TopicCount[] }>('/topics')
  const [err, setErr] = useState('')
  return (
    <>
      <PageHead title="Mavzular va sinflar" sub="Mavzu qaysi sinfga tegishli ekanini shu yerda belgilang. Savollar soni: tasdiqlangani, qavsda jami."><Link className="btn btn-quiet" to="/maktab/savollar">Savollarga qaytish</Link></PageHead>
      {err && <Notice kind="bad">{err}</Notice>}
      <Await of={l} rows={10}>{(d) => {
        const n = (t: string, u: string) => { const c = d.counts.filter((x) => x.topic_id === t && x.usage === u); const s = (x: TopicCount[]) => x.reduce((a, b) => a + b.n, 0); return `${s(c.filter((x) => x.status === 'tasdiqlangan'))} (${s(c)})` }
        return (
          <Table label="Mavzular"><thead><tr><th scope="col">Mavzu</th><th scope="col">Sinf</th><th scope="col" className="s-r">Imtihon</th><th scope="col" className="s-r">Musobaqa</th><th scope="col" className="s-r">Mashq</th></tr></thead>
            <tbody>{d.topics.map((t) => <tr key={t.id}><th scope="row"><Link to={`/maktab/savollar?topic=${t.id}`}>{t.name}</Link> <span className="muted small">{t.id}</span></th>
              <td><select className="text-input is-small" aria-label={`${t.name} sinfi`} value={t.grade} onChange={async (e) => { setErr(''); try { await put(`/topics/${t.id}`, { name: t.name, grade: Number(e.target.value) }); await l.reload() } catch (x) { setErr((x as Error).message) } }}>{[5, 6, 7, 8, 9, 10, 11].map((g) => <option key={g} value={g}>{g}-sinf</option>)}</select></td>
              <td className="s-r">{n(t.id, 'imtihon')}</td><td className="s-r">{n(t.id, 'musobaqa')}</td><td className="s-r">{n(t.id, 'mashq')}</td></tr>)}</tbody></Table>
        )
      }}</Await>
    </>
  )
}
