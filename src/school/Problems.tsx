import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MathText } from '../components/MathText'
import { useLoad, type Level, type Topic } from './api'
import { useSession } from './session'
import { Await, Empty, Field, LevelTag, PageHead, QuestionBody } from './ui'

interface Problem { id: string; level: Level; body: string; image: boolean; answer: string; solution: string }
/** Mavzu id’sidagi M1-05-M-012 dan kitobdagi tartib raqami */
const no = (id: string) => /(\d+[a-z]?)$/.exec(id)?.[1].replace(/^0+/, '') ?? id

/** “Masalalar to‘plami”: kitobdagi yozma masalalar. Javob bosilgandan keyin ochiladi, ball qo‘yilmaydi */
export function ProblemsPage() {
  const { user } = useSession()
  const [p, setP] = useSearchParams()
  const topics = useLoad<{ topics: (Topic & { n: number })[] }>('/problems/topics')
  const set = (v: Record<string, string>) => setP(Object.fromEntries(Object.entries({ topic: p.get('topic') ?? '', level: p.get('level') ?? '', page: '', ...v }).filter(([, x]) => x)), { replace: !('page' in v) })
  return (
    <>
      <PageHead title="Masalalar to‘plami" sub="Masalani daftarda yeching, keyin javobini oching. Bu yerda ball qo‘yilmaydi.">{user.role !== 'student' && <Link className="btn btn-quiet" to="/maktab/hafta">Hafta masalasi</Link>}</PageHead>
      <Await of={topics}>{(d) => {
        const topic = d.topics.find((t) => t.id === p.get('topic'))
        if (!d.topics.length) return <Empty title="Masalalar hali ochilmagan">Bosh o‘qituvchi savollarni tasdiqlagandan keyin shu yerda chiqadi.</Empty>
        return (
          <>
            <div className="s-filters">
              <Field label="Mavzu"><select className="text-input" value={topic?.id ?? ''} onChange={(e) => set({ topic: e.target.value })}><option value="" disabled>Mavzuni tanlang</option>
                {[...new Set(d.topics.map((t) => t.grade))].sort((a, b) => a - b).map((g) => <optgroup key={g} label={`${g}-sinf`}>{d.topics.filter((t) => t.grade === g).map((t) => <option key={t.id} value={t.id}>{t.name} ({t.n})</option>)}</optgroup>)}</select></Field>
              <Field label="Daraja"><select className="text-input" value={p.get('level') ?? ''} onChange={(e) => set({ level: e.target.value })}><option value="">Hammasi</option><option value="A">A, oson</option><option value="B">B, o‘rta</option><option value="C">C, qiyin</option></select></Field>
            </div>
            {topic ? <ProblemList key={p.toString()} query={p.toString()} onPage={(n) => { set({ page: String(n) }); window.scrollTo(0, 0) }} /> : <Empty title="Mavzuni tanlang">Qavs ichida mavzudagi masalalar soni yozilgan.</Empty>}
          </>
        )
      }}</Await>
    </>
  )
}

function ProblemList({ query, onPage }: { query: string; onPage: (n: number) => void }) {
  const list = useLoad<{ total: number; page: number; pages: number; rows: Problem[] }>(`/problems?${query}`)
  return (
    <Await of={list} rows={8}>{(d) => d.rows.length ? (
      <>
        {d.rows.map((q) => <ProblemCard key={q.id} q={q} />)}
        <nav className="s-pages" aria-label="Sahifalar"><button type="button" className="btn btn-quiet btn-small" disabled={d.page <= 1} onClick={() => onPage(d.page - 1)}>Oldingi</button><span>{d.page} / {d.pages}</span><button type="button" className="btn btn-quiet btn-small" disabled={d.page >= d.pages} onClick={() => onPage(d.page + 1)}>Keyingi</button></nav>
      </>
    ) : <Empty title="Bu darajada masala yo‘q">Boshqa darajani tanlang.</Empty>}</Await>
  )
}

function ProblemCard({ q }: { q: Problem }) {
  const [open, setOpen] = useState(false)
  return (
    <article className="s-card s-question">
      <div className="s-review-head"><b>{no(q.id)}-masala</b><LevelTag level={q.level} /></div>
      <QuestionBody q={q} image={`/api/problems/${q.id}/image`} />
      <button type="button" className="btn btn-quiet btn-small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Javobni yashirish' : 'Javobni ko‘rish'}</button>
      {open && <dl className="s-typed"><div className="is-ok"><dt>Javob</dt><dd><MathText text={q.answer} /></dd></div></dl>}
      {open && q.solution && <MathText as="div" className="s-sol-text" text={q.solution} />}
    </article>
  )
}
