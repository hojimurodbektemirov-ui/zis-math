import { MathText } from '../components/MathText'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, post, useLoad, type Question } from './api'
import { useSession } from './session'
import { Act, Await, dateText, Empty, Field, LevelTag, monthShort, Notice, Options, PageHead, QuestionBody, Reviewed, tone, TypedResult, useForm, whenText } from './ui'

interface MyExams {
  inSchool: boolean
  open: { id: number; title: string; minutes: number; total: number; status: 'ready' | 'active' | 'submitted'; no: number }[]
  soon: { id: number; title: string; startsAt: number; minutes: number }[]
  done: { attemptId: number; title: string; at: number; score: number; total: number; open: number }[]
}
interface MyTopic { id: string; book: string; num: number; name: string; grade: number; status: 'weak' | 'mastered' | null; source: string; reviewDue: number | null; questions: number; problems: number; lecture: boolean }
interface MyTopics { grade: number | null; now: number; topics: MyTopic[] }
interface MyContests { contests: { id: number; title: string; kind: string; status: string; createdAt: number; total: number; correct: number }[] }

export function StudentHome() {
  const { user } = useSession()
  const nav = useNavigate()
  const exams = useLoad<MyExams>('/my/exams', 10_000)
  const topics = useLoad<MyTopics>('/my/topics')
  const contests = useLoad<MyContests>('/my/contests')
  const [code, setCode] = useState('')
  const join = useForm(async () => {
    if (code.length !== 6) throw new Error('Ekrandagi 6 raqamni to‘liq yozing.')
    nav(`/maktab/musobaqa/${(await post<{ id: number }>('/contests/join', { code })).id}`)
  })
  const weak = topics.data?.topics.filter((t) => t.status === 'weak') ?? []
  const due = topics.data?.topics.filter((t) => t.reviewDue && t.reviewDue <= topics.data!.now) ?? []
  const live = contests.data?.contests.find((c) => c.status !== 'finished')
  const open = exams.data?.open.filter((e) => e.status !== 'submitted') ?? []

  return (
    <>
      <PageHead title={`${user.firstName}, bugun nima qilamiz?`} sub={`${user.lastName} ${user.firstName}, ${user.className} sinf`} />
      {open.map((e) => (
        <section key={e.id} className="s-card s-call">
          <div><h2>{e.title}</h2><p>{e.total} ta savol, {e.minutes} daqiqa. {e.status === 'active' ? 'Boshlangan: javoblaringiz saqlangan, qolgan joydan davom etasiz.' : 'Kirishingiz bilan vaqt boshlanadi, bir marta topshiriladi.'}</p></div>
          {exams.data!.inSchool ? <Link className="btn btn-primary" to={`/maktab/imtihon/${e.id}`}>{e.status === 'active' ? 'Davom ettirish' : 'Imtihonni boshlash'}</Link>
            : <Notice kind="warn">Imtihon faqat maktab kompyuterlarida ochiladi.</Notice>}
        </section>
      ))}

      <div className="s-two">
        <section>
          <h2>Xatolar ustida ishlash</h2>
          <Await of={topics}>{() => (
            <>
              {due.map((t) => <TopicRow key={`r${t.id}`} t={t} review />)}
              {weak.map((t) => <TopicRow key={t.id} t={t} />)}
              {!weak.length && !due.length && <Empty title="Hozircha ishlanadigan mavzu yo‘q">Imtihon yoki musobaqadan keyin xato qilgan mavzularingiz shu yerda chiqadi. Istagan mavzuni <Link to="/maktab/mavzular">o‘zingiz ham tanlashingiz</Link> mumkin.</Empty>}
            </>
          )}</Await>
        </section>
        <div className="s-stack">
          <form className="s-card s-join" onSubmit={join.onSubmit} noValidate>
            <h2>Musobaqaga qo‘shilish</h2>
            {live && <p>Siz qo‘shilgan musobaqa davom etmoqda: <Link to={`/maktab/musobaqa/${live.id}`}>{live.title}</Link></p>}
            <Field label="Ekrandagi kod" error={join.error}><input className="text-input s-code-in" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="000000" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); join.setError('') }} /></Field>
            <button className="btn btn-primary" disabled={join.busy}>Qo‘shilish</button>
          </form>
          {!!exams.data?.soon.length && <section><h2>Yaqin imtihonlar</h2><ul className="s-list">{exams.data.soon.map((e) => <li key={e.id}><span>{e.title}</span><span className="muted">{whenText(e.startsAt)}</span></li>)}</ul></section>}
        </div>
      </div>

      <section>
        <h2>Natijalarim</h2>
        <Await of={exams}>{(d) => d.done.length ? (
          <>
            {d.done.length > 1 && <ul className="s-bars" aria-label="Imtihon natijalari, foizda">{[...d.done].reverse().slice(-10).map((e) => { const p = Math.round((100 * e.score) / e.total); return <li key={e.attemptId} title={`${e.title}: ${p}%`}><span className="s-bar-v">{p}%</span><i style={{ height: `${Math.max(2, p)}%` }} /><span className="s-bar-x">{monthShort(e.at)}</span></li> })}</ul>}
            <ul className="s-list">{d.done.map((e) => <li key={e.attemptId}><Link to={`/maktab/natija/${e.attemptId}`}>{e.title}</Link><span className="muted">{dateText(e.at)}</span><b className="s-num">{e.score} / {e.total}</b></li>)}</ul>
          </>
        ) : <Empty title="Hali imtihon topshirmagansiz">Birinchi imtihondan keyin ballaringiz va o‘sishingiz shu yerda ko‘rinadi.</Empty>}</Await>
        {!!contests.data?.contests.some((c) => c.status === 'finished') && <><h3>Musobaqalar</h3><ul className="s-list">{contests.data.contests.filter((c) => c.status === 'finished').slice(0, 8).map((c) => <li key={c.id}><Link to={`/maktab/musobaqa/${c.id}/xatolar`}>{c.title}</Link><span className="muted">{dateText(c.createdAt)}</span><b className="s-num">{c.correct} / {c.total}</b></li>)}</ul></>}
      </section>
    </>
  )
}

function useStart() {
  const nav = useNavigate()
  const [error, setError] = useState('')
  const start = async (topicId: string, kind: 'practice' | 'review') => {
    setError('')
    try { nav(`/maktab/mashq/${(await post<{ id: number }>('/practice', { topicId, kind })).id}`) } catch (e) { setError((e as Error).message) }
  }
  return { start, error }
}

function TopicRow({ t, review }: { t: MyTopic; review?: boolean }) {
  const { start, error } = useStart()
  return (
    <div className="s-row">
      <div>
        <b>{t.name}</b>
        <span className="muted small">{review ? 'Ikki hafta o‘tdi: 3 ta savol bilan eslab ko‘ring' : t.status === 'weak' ? (t.source ? `${t.source}da xato bo‘lgan` : 'Takrorlash kerak') : t.status === 'mastered' ? 'O‘zlashtirildi' : `${t.grade}-sinf`}</span>
        {error && <span className="s-err" role="alert">{error}</span>}
      </div>
      <div className="s-actions">
        {!review && t.lecture && <Link className="s-text-btn" to={`/maktab/mavzu/${t.id}`}>Ma’ruza</Link>}
        {!review && t.problems > 0 && <Link className="s-text-btn" to={`/maktab/masalalar?topic=${t.id}`}>Masalalar</Link>}
        {t.questions >= 5 && <Act small run={() => start(t.id, review ? 'review' : 'practice')}>{review ? 'Eslab ko‘rish' : 'Mashq qilish'}</Act>}
      </div>
    </div>
  )
}

export function StudentTopics() {
  const topics = useLoad<MyTopics>('/my/topics')
  const [grade, setGrade] = useState<number | null>(null)
  const [q, setQ] = useState('')
  return (
    <>
      <PageHead title="Mavzular" sub="Ma’ruzani o‘qing, keyin 5–10 ta savol yeching. 80 foizdan boshlab mavzu o‘zlashtirilgan hisoblanadi." />
      <Await of={topics} rows={8}>{(d) => {
        const grades = [...new Set(d.topics.map((t) => t.grade))].sort((a, b) => a - b)
        const g = grade ?? (d.grade && grades.includes(d.grade) ? d.grade : 0)
        const list = d.topics.filter((t) => (!g || t.grade === g || q) && t.name.toLowerCase().includes(q.trim().toLowerCase()))
        return (
          <>
            <div className="s-filters">
              <Field label="Mavzu qidirish"><input className="text-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
              <Field label="Sinf"><select className="text-input" value={g} onChange={(e) => setGrade(Number(e.target.value))}><option value={0}>Hammasi</option>{grades.map((x) => <option key={x} value={x}>{x}-sinf</option>)}</select></Field>
            </div>
            {list.length ? list.map((t) => <TopicRow key={t.id} t={t} />) : <Empty title="Bunday mavzu topilmadi">Boshqa so‘z bilan qidiring yoki sinfni almashtiring.</Empty>}
          </>
        )
      }}</Await>
    </>
  )
}

export function LecturePage() {
  const { id } = useParams()
  const { user } = useSession()
  const l = useLoad<{ topic: { id: string; name: string; grade: number }; available: boolean; sections: { daraja: number; nomi: string; bet: number }[]; pages: number }>(`/lectures/${id}`)
  const { start, error } = useStart()
  const [cur, setCur] = useState(0)
  return (
    <Await of={l}>{(d) => (
      <>
        <PageHead title={d.topic.name} sub={d.available ? `Ma’ruza, ${d.pages} bet` : undefined}>
          {user.role === 'student' && <Act kind="primary" run={() => start(d.topic.id, 'practice')}>Mashq qilish</Act>}
        </PageHead>
        {error && <Notice kind="bad">{error}</Notice>}
        {d.available ? (
          <div className="s-lecture">
            {d.sections.length > 1 && <nav aria-label="Ma’ruza bo‘limlari"><h2>Bo‘limlar</h2><ul>{d.sections.map((s, i) => <li key={i} className={s.daraja > 1 ? 'is-sub' : ''}><button type="button" aria-current={cur === i} onClick={() => setCur(i)}>{s.nomi}</button></li>)}</ul></nav>}
            <iframe key={cur} title={`${d.topic.name}, ma’ruza`} src={`/api/lectures/${d.topic.id}/file#page=${d.sections[cur]?.bet ?? 1}&navpanes=0&view=FitH`} />
          </div>
        ) : <Empty title="Bu mavzuning ma’ruzasi hali yuklanmagan">O‘qituvchingizga ayting yoki mashqdan boshlang.</Empty>}
      </>
    )}</Await>
  )
}

interface PracticeData { id: number; kind: 'practice' | 'review'; topic: { id: string; name: string }; lecture: boolean; need: number; finished: boolean; correct: number | null; passed: boolean | null; items: Question[] }

export function PracticePage() {
  const { id } = useParams()
  const p = useLoad<PracticeData>(`/practice/${id}`)
  const { start, error } = useStart()
  const [pos, setPos] = useState<number | null>(null)
  const [done, setDone] = useState<Record<number, Question>>({})
  const [err, setErr] = useState('')
  return (
    <Await of={p}>{(d) => {
      const items = d.items.map((i) => done[i.pos] ?? i)
      const cur = items.find((i) => i.pos === pos) ?? items.find((i) => i.answer === null)
      const image = (n: number) => `/api/practice/${d.id}/items/${n}/image`
      const finished = d.finished && !pos
      if (finished || !cur) return (
        <>
          <PageHead title={d.topic.name} sub={d.kind === 'review' ? 'Eslab ko‘rish yakunlandi' : 'Mashq yakunlandi'} />
          <section className={`s-card s-result is-${d.passed ? 'good' : 'low'}`}>
            <p className="s-big">{d.correct} / {items.length}</p>
            <div><h2>{d.passed ? 'Mavzu o‘zlashtirildi' : 'Yana bir oz ishlash kerak'}</h2>
              <p>{d.passed ? (d.kind === 'review' ? 'Mavzu esingizda turibdi.' : 'Ikki haftadan keyin 3 ta savol bilan eslatamiz.') : `O‘zlashtirish uchun kamida ${d.need} ta to‘g‘ri javob kerak. Yechimlarni ko‘rib chiqing, keyin yangi savollar bilan urinib ko‘ring.`}</p>
              <div className="s-actions">
                {!d.passed && <Act kind="primary" run={() => start(d.topic.id, 'practice')}>Yangi savollar bilan mashq</Act>}
                {!d.passed && d.lecture && <Link className="btn btn-quiet" to={`/maktab/mavzu/${d.topic.id}`}>Ma’ruzani o‘qish</Link>}
                <Link className={d.passed ? 'btn btn-primary' : 'btn btn-quiet'} to="/maktab">Bosh sahifaga qaytish</Link>
              </div>{error && <Notice kind="bad">{error}</Notice>}
            </div>
          </section>
          {items.map((i) => <Reviewed key={i.pos} q={i} image={image(i.pos)} />)}
        </>
      )
      const answered = cur.answer !== null && cur.answer !== undefined
      const last = items.every((i) => i.answer !== null)
      const send = async (n: number, body: { answer: number } | { typed: string }) => {
        setErr('')
        try { const r = await api<Question>('POST', `/practice/${d.id}/answer`, { pos: n, ...body }); setPos(n); setDone((x) => ({ ...x, [n]: r })) } catch (e) { if ('typed' in body) throw e; setErr((e as Error).message) } // yozma javob xatosi maydon ostida chiqadi
      }
      return (
        <>
          <PageHead title={d.topic.name} sub={`${items.length} ta savoldan ${items.filter((i) => i.answer !== null).length} tasi yechildi. O‘zlashtirish uchun ${d.need} ta to‘g‘ri javob kerak.`} />
          <div className="s-steps" aria-hidden>{items.map((i) => <i key={i.pos} className={i.answer === null ? (i.pos === cur.pos ? 'is-now' : '') : i.answer === i.correct ? 'is-ok' : 'is-bad'} />)}</div>
          <section className="s-card s-exam-q">
            <div className="s-exam-qhead"><h2>{cur.pos}-savol</h2>{cur.level && <LevelTag level={cur.level} />}</div>
            <QuestionBody q={cur} image={image(cur.pos)} />
            {!cur.open ? <Options q={cur} value={cur.answer} disabled={answered} correct={answered ? cur.correct : undefined} onPick={(a) => send(cur.pos, { answer: a })} />
              : answered ? <TypedResult q={cur} /> : <TypedAnswer key={cur.pos} unit={cur.unit} onSend={(typed) => send(cur.pos, { typed })} />}
            {err && <Notice kind="bad">{err}</Notice>}
            {answered && (
              <div className="s-feedback" role="status">
                <b>{cur.answer === cur.correct ? 'To‘g‘ri' : 'Xato'}</b>
                {cur.solution && <SolutionText text={cur.solution} />}
                <Act kind="primary" run={async () => { if (last) await p.reload(); setPos(null) }}>{last ? 'Natijani ko‘rish' : 'Keyingi savol'}</Act>
              </div>
            )}
          </section>
        </>
      )
    }}</Await>
  )
}
function TypedAnswer({ unit, onSend }: { unit?: string; onSend: (typed: string) => Promise<void> }) {
  const [v, setV] = useState('')
  const f = useForm(async () => { if (!v.trim()) throw new Error('Avval javobni yozing.'); await onSend(v.trim()) })
  return (
    <form className="s-answer" onSubmit={f.onSubmit} noValidate>
      <Field label={unit ? `Javob, ${unit}` : 'Javob'} error={f.error} hint="Masalan: 0,75 yoki 3/4, 1 1/2, 2√3. Bir nechta javob orasiga ; qo‘ying.">
        <input className="text-input" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={100} value={v} onChange={(e) => { setV(e.target.value); f.setError('') }} />
      </Field>
      <div className="s-actions">
        <button type="button" className="btn btn-quiet" aria-label="Ildiz belgisini qo‘shish" onClick={() => setV(v + '√')}>√</button>
        <button type="button" className="btn btn-quiet" aria-label="Pi sonini qo‘shish" onClick={() => setV(v + 'π')}>π</button>
        <button className="btn btn-primary" disabled={f.busy}>Javobni tekshirish</button>
      </div>
    </form>
  )
}
const SolutionText = ({ text }: { text: string }) => <MathText as="div" className="s-sol-text" text={text} />

interface Result { title: string; score: number; total: number; changed: boolean; auto: boolean; submittedAt: number; closed: boolean; answered: number; attemptId: number; items: Question[] | null }

export function ResultPage() {
  const { id } = useParams()
  const r = useLoad<Result>(`/attempts/${id}/result`, 15_000)
  return (
    <Await of={r}>{(d) => {
      const pct = Math.round((100 * d.score) / d.total)
      return (
        <>
          <PageHead title={d.title} sub={`${whenText(d.submittedAt)} da ${d.auto ? 'vaqt tugab, o‘zi topshirilgan' : 'topshirilgan'}`} />
          <section className={`s-card s-result is-${tone(pct)}`}>
            <p className="s-big">{d.score} <small>/ {d.total}</small></p>
            <div><h2>{pct}% to‘g‘ri</h2><p>{d.answered} ta savolga javob berdingiz.{d.changed && ' Ballni o‘qituvchi qayta ko‘rib chiqqan.'}</p>
              {!d.closed && <p className="muted">To‘g‘ri javoblar va yechimlar o‘qituvchi imtihonni yopgandan keyin shu sahifada ochiladi.</p>}</div>
          </section>
          {d.items && <ReviewList items={d.items} image={(p) => `/api/attempts/${d.attemptId}/items/${p}/image`} />}
        </>
      )
    }}</Await>
  )
}

/** Xatolar mavzular bo‘yicha guruhlanadi: har mavzudan to‘g‘ridan-to‘g‘ri mashqqa o‘tiladi */
function ReviewList({ items, image }: { items: Question[]; image: (pos: number) => string }) {
  const [all, setAll] = useState(false)
  const { start, error } = useStart()
  const wrong = useMemo(() => items.filter((i) => i.answer !== i.correct), [items])
  const topics = [...new Map(wrong.map((i) => [i.topicId!, i.topic!]))].map(([id, name]) => ({ id, name, n: wrong.filter((w) => w.topicId === id).length })).sort((a, b) => b.n - a.n)
  return (
    <>
      {topics.length > 0 && <section><h2>Takrorlash kerak bo‘lgan mavzular</h2>{error && <Notice kind="bad">{error}</Notice>}
        {topics.map((t) => <div className="s-row" key={t.id}><div><b>{t.name}</b><span className="muted small">{t.n} ta xato</span></div><div className="s-actions"><Link className="s-text-btn" to={`/maktab/mavzu/${t.id}`}>Ma’ruza</Link><Act small run={() => start(t.id, 'practice')}>Mashq qilish</Act></div></div>)}</section>}
      <section>
        <div className="s-sub"><h2>{all ? 'Hamma savollar' : 'Xato javoblar'}</h2><button type="button" className="s-link" onClick={() => setAll(!all)}>{all ? 'Faqat xatolarni ko‘rsatish' : `Hamma ${items.length} ta savolni ko‘rsatish`}</button></div>
        {(all ? items : wrong).map((i) => <Reviewed key={i.pos} q={i} image={image(i.pos)} />)}
        {!all && !wrong.length && <Empty title="Birorta ham xato yo‘q">Hamma savolga to‘g‘ri javob berdingiz.</Empty>}
      </section>
    </>
  )
}

export function ContestReview() {
  const { id } = useParams()
  const c = useLoad<{ title: string; items: Question[] }>(`/contests/${id}/mine`)
  return <Await of={c}>{(d) => <><PageHead title={d.title} sub={`Musobaqa. ${d.items.length} ta savoldan ${d.items.filter((i) => i.answer === i.correct).length} tasi to‘g‘ri.`} /><ReviewList items={d.items} image={(p) => `/api/contests/${id}/items/${p}/image`} /></>}</Await>
}
