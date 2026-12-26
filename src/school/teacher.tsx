import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MathText } from '../components/MathText'
import { api, post, useLoad, type Level, type Question, type SchoolClass } from './api'
import { Growth, TopicMap, type GrowthData, type TopicMapData } from './charts'
import { TopicPicker } from './TopicPicker'
import { Act, Await, clock, Confirm, Dialog, Empty, Field, LETTERS, LevelTag, localInput, Notice, num1, PageHead, Reviewed, Table, Tabs, timeText, tone, useForm, whenText } from './ui'

export const className = (c: { grade: number; letter: string }) => `${c.grade}-${c.letter}`
const STATUS = { scheduled: 'Rejalashtirilgan', open: 'Ochiq', closed: 'Yopilgan' } as const
type Status = keyof typeof STATUS
const StatusTag = ({ s }: { s: Status }) => <span className={`s-tag is-${s === 'open' ? 'good' : 'none'}`}>{STATUS[s]}</span>

export function ExamList() {
  const l = useLoad<{ exams: { id: number; title: string; grade: number; letter: string; starts_at: number; duration_min: number; status: Status; total: number; submitted: number; average: number | null }[] }>('/exams', 15_000)
  return (
    <>
      <PageHead title="Oylik imtihonlar" sub="Imtihonni oldindan tayyorlab qo‘ying, dars boshida “Ochish”ni bosing."><Link className="btn btn-primary" to="/maktab/yangi-imtihon">Imtihon yaratish</Link></PageHead>
      <Await of={l}>{(d) => d.exams.length ? (
        <Table label="Imtihonlar">
          <thead><tr><th scope="col">Imtihon</th><th scope="col">Sinf</th><th scope="col">Sana</th><th scope="col">Holati</th><th scope="col" className="s-r">Topshirdi</th><th scope="col" className="s-r">O‘rtacha ball</th></tr></thead>
          <tbody>{d.exams.map((e) => <tr key={e.id}><th scope="row"><Link to={`/maktab/imtihon/${e.id}`}>{e.title}</Link></th><td>{className(e)}</td><td>{whenText(e.starts_at)}</td><td><StatusTag s={e.status} /></td><td className="s-r">{e.status === 'scheduled' ? '' : e.submitted}</td><td className="s-r">{e.average === null ? '' : `${num1(e.average)} / ${e.total}`}</td></tr>)}</tbody>
        </Table>
      ) : <Empty title="Hali imtihon yo‘q">Sinf, mavzular va vaqtni tanlang: har o‘quvchiga alohida variantni tizim o‘zi tuzadi. <Link to="/maktab/yangi-imtihon">Birinchi imtihonni yaratish</Link></Empty>}</Await>
    </>
  )
}

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
const EXAM_USE = ['imtihon']
interface Check { missing: { level: Level; need: number; have: number }[]; have: Record<Level, number>; students: number }

export function ExamNew() {
  const nav = useNavigate()
  const classes = useLoad<{ classes: SchoolClass[] }>('/classes')
  const [v, set] = useState({ classId: 0, title: `${MONTHS[new Date().getMonth()]} oyi imtihoni`, at: localInput(Math.ceil(Date.now() / 3600_000) * 3600_000), minutes: 80, nA: 20, nB: 12, nC: 8 })
  const [topics, setTopics] = useState<string[]>([])
  const [check, setCheck] = useState<Check | null>(null)
  const cls = classes.data?.classes.find((c) => c.id === v.classId) ?? classes.data?.classes[0]
  const total = v.nA + v.nB + v.nC
  const f = useForm(async () => {
    if (!cls) throw new Error('Sinf tanlanmagan.')
    if (!topics.length) throw new Error('Kamida bitta mavzuni belgilang.')
    const r = await post<{ id: number }>('/exams', { ...v, classId: cls.id, startsAt: new Date(v.at).getTime(), topics })
    nav(`/maktab/imtihon/${r.id}`)
  })
  // Savol yetadimi: tanlov o‘zgargan zahoti tekshiriladi
  useEffect(() => {
    setCheck(null)
    if (!cls || !topics.length || !total) return
    let live = true
    const t = setTimeout(() => { post<Check>('/exams/check', { classId: cls.id, topics, nA: v.nA, nB: v.nB, nC: v.nC }).then((c) => live && setCheck(c)).catch(() => {}) }, 300)
    return () => { live = false; clearTimeout(t) }
  }, [cls, topics, total, v.nA, v.nB, v.nC])
  const count = (k: 'nA' | 'nB' | 'nC', level: Level, name: string) => {
    const lack = check && check.have[level] < v[k]
    return <Field label={`${level} daraja (${name})`} error={lack ? `Bu mavzularda ${check.have[level]} ta bor` : undefined} hint={check ? `Bazada ${check.have[level]} ta` : undefined}><input className="text-input" type="number" min={0} max={100} value={v[k]} onChange={(e) => set({ ...v, [k]: Math.max(0, Math.floor(Number(e.target.value))) })} /></Field>
  }
  return (
    <>
      <PageHead title="Imtihon yaratish" sub="Har o‘quvchiga alohida variant tuziladi. Mavzu va daraja nisbati hammada bir xil bo‘ladi." />
      <Await of={classes}>{(d) => !d.classes.length ? <Empty title="Sizga hali sinf biriktirilmagan">Administrator sinf biriktirgach, imtihon yaratishingiz mumkin.</Empty> : (
        <form className="s-form is-wide" onSubmit={f.onSubmit} noValidate>
          <div className="s-grid3">
            <Field label="Sinf"><select className="text-input" value={cls?.id} onChange={(e) => set({ ...v, classId: Number(e.target.value) })}>{d.classes.map((c) => <option key={c.id} value={c.id}>{className(c)}, {c.students} o‘quvchi</option>)}</select></Field>
            <Field label="Sana va vaqt"><input className="text-input" type="datetime-local" value={v.at} onChange={(e) => set({ ...v, at: e.target.value })} /></Field>
            <Field label="Davomiyligi, daqiqa"><input className="text-input" type="number" min={5} max={300} value={v.minutes} onChange={(e) => set({ ...v, minutes: Math.floor(Number(e.target.value)) })} /></Field>
          </div>
          <Field label="Nomi"><input className="text-input" maxLength={120} value={v.title} onChange={(e) => set({ ...v, title: e.target.value })} /></Field>
          <TopicPicker grade={cls?.grade ?? null} usages={EXAM_USE} value={topics} onChange={setTopics} />
          <div className="s-grid3">{count('nA', 'A', 'oson')}{count('nB', 'B', 'o‘rta')}{count('nC', 'C', 'qiyin')}</div>
          {check && check.missing.length > 0 && <Notice kind="warn">Tanlangan mavzularda savol yetmaydi. Yana mavzu belgilang, sonini kamaytiring yoki bosh o‘qituvchidan yangi savollar so‘rang. Oxirgi 3 oyda shu sinfga tushgan savollar qayta berilmaydi.</Notice>}
          {f.error && <Notice kind="bad">{f.error}</Notice>}
          <div className="s-actions"><button className="btn btn-primary" disabled={f.busy}>Imtihonni saqlash</button><span className="muted">Jami {total} ta savol, {total} ball</span></div>
        </form>
      )}</Await>
    </>
  )
}

interface Row { userId: number; lastName: string; firstName: string; attemptId: number | null; no: number; status: 'ready' | 'active' | 'submitted' | null; startedAt: number | null; endsAt: number; submittedAt: number; auto: number; seenAt: number; blurs: number; score: number | null; override: number | null; answered: number; notes: number }
interface Detail { exam: { id: number; title: string; class_id: number; className: string; starts_at: number; duration_min: number; extra_min: number; status: Status; total: number }; topics: { id: string; name: string }[]; rows: Row[]; now: number }
type Tab = 'live' | 'map' | 'questions'

export function ExamDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const d = useLoad<Detail>(`/exams/${id}`, 5000)
  const [tab, setTab] = useState<Tab>('live')
  const [ask, setAsk] = useState<'open' | 'close' | 'delete' | 'extra' | null>(null)
  const [who, setWho] = useState<Row | null>(null)
  const [err, setErr] = useState('')
  const act = (path: string, body?: unknown) => async () => { await post(`/exams/${id}/${path}`, body); await d.reload() }
  return (
    <Await of={d}>{({ exam: e, rows, topics, now }) => {
      const lost = rows.filter((r) => r.status === 'active' && now - r.seenAt > 45_000)
      const n = (s: Row['status']) => rows.filter((r) => r.status === s).length
      const person = who && rows.find((r) => r.userId === who.userId)
      return (
        <>
          <PageHead title={e.title} sub={<>{e.className} sinf, {whenText(e.starts_at)}, {e.duration_min + e.extra_min} daqiqa, {e.total} ta savol <StatusTag s={e.status} /></>}>
            {e.status === 'scheduled' && <><button type="button" className="btn btn-primary" onClick={() => setAsk('open')}>Imtihonni ochish</button><button type="button" className="btn btn-quiet" onClick={() => setAsk('delete')}>O‘chirish</button></>}
            {e.status === 'open' && <><button type="button" className="btn btn-quiet" onClick={() => setAsk('extra')}>Sinfga vaqt qo‘shish</button><button type="button" className="btn btn-primary" onClick={() => setAsk('close')}>Imtihonni yopish</button></>}
            {e.status !== 'scheduled' && <><a className="btn btn-quiet" href={`/api/reports/exams/${e.id}/export.xlsx`} download>Excel</a><a className="btn btn-quiet" href={`/api/reports/exams/${e.id}/export.pdf`} download>PDF</a></>}
          </PageHead>
          {err && <Notice kind="bad">{err}</Notice>}
          {e.status === 'scheduled' ? (
            <section><h2>Mavzular</h2><ul className="s-list">{topics.map((t) => <li key={t.id}><span>{t.name}</span></li>)}</ul><p className="muted">Sinfda {rows.length} o‘quvchi bor. Ochilgan zahoti har biriga alohida variant tuziladi.</p></section>
          ) : (
            <>
              <Tabs label="Ko‘rinish" value={tab} onChange={setTab} items={[['live', e.status === 'open' ? 'Kuzatuv' : 'Natijalar'], ['map', 'Mavzular xaritasi'], ['questions', 'Savollar tahlili']]} />
              {tab === 'live' && <>
                <p className="s-counts"><b>{n('active')}</b> ishlamoqda <b>{n('submitted')}</b> topshirdi <b>{rows.length - n('active') - n('submitted')}</b> {e.status === 'open' ? 'hali kirmadi' : 'qatnashmadi'}{e.status === 'open' && lost.length > 0 && <span className="s-tag is-low">{lost.length} kompyuterda aloqa yo‘q</span>}</p>
                <Table label="O‘quvchilar">
                  <thead><tr><th scope="col">O‘quvchi</th><th scope="col">Holati</th><th scope="col">Javoblar</th><th scope="col" className="s-r">Qolgan vaqt</th><th scope="col" className="s-r" title="Boshqa oynaga necha marta o‘tgan">Oyna</th><th scope="col" className="s-r">Ball</th></tr></thead>
                  <tbody>{rows.map((r) => {
                    const score = r.override ?? r.score
                    const off = r.status === 'active' && now - r.seenAt > 45_000
                    return (
                      <tr key={r.userId}>
                        <th scope="row">{r.attemptId ? <button type="button" className="s-link" onClick={() => setWho(r)}>{r.lastName} {r.firstName}</button> : `${r.lastName} ${r.firstName}`}</th>
                        <td>{off ? <span className="s-tag is-low">Aloqa yo‘q, {timeText(r.seenAt)} dan beri</span> : r.status === 'active' ? <span className="s-tag is-mid">Ishlamoqda</span> : r.status === 'submitted' ? <span className="s-tag is-good">{r.auto ? 'Vaqti tugadi' : 'Topshirdi'}, {timeText(r.submittedAt)}</span> : <span className="muted">{e.status === 'open' ? 'Kirmadi' : 'Qatnashmadi'}</span>}{r.no > 1 && <span className="muted small"> {r.no}-urinish</span>}{r.notes > 0 && <span className="muted small"> qaydlar bor</span>}</td>
                        <td>{r.status && r.status !== 'ready' && <span className="s-meter"><i style={{ width: `${(100 * r.answered) / e.total}%` }} /><span>{r.answered} / {e.total}</span></span>}</td>
                        <td className="s-r">{r.status === 'active' ? clock(r.endsAt - now) : ''}</td>
                        <td className="s-r">{r.blurs || ''}</td>
                        <td className="s-r">{score === null ? '' : <b>{score}{r.override !== null && <span title="O‘qituvchi o‘zgartirgan">*</span>}</b>}</td>
                      </tr>
                    )
                  })}</tbody>
                </Table>
              </>}
              {tab === 'map' && <MapTab url={`/reports/exams/${e.id}/map`} />}
              {tab === 'questions' && (e.status === 'closed' ? <QuestionTab id={e.id} /> : <Empty title="Tahlil imtihon yopilgandan keyin ochiladi">Unda to‘g‘ri javoblar ko‘rinadi, shuning uchun hamma topshirguncha yashirin turadi.</Empty>)}
            </>
          )}
          {ask === 'open' && <Confirm title="Imtihon ochilsinmi?" action="Ochish" onClose={() => setAsk(null)} run={act('open')}><p>{rows.length} o‘quvchiga variant tuziladi. Har kimning vaqti o‘zi kirgan paytdan boshlanadi.</p></Confirm>}
          {ask === 'delete' && <Confirm title="Imtihon o‘chirilsinmi?" action="O‘chirish" danger onClose={() => setAsk(null)} run={async () => { await api('DELETE', `/exams/${e.id}`); nav('/maktab') }}><p>“{e.title}” rejasi o‘chadi. Uni qaytarib bo‘lmaydi.</p></Confirm>}
          {ask === 'close' && <Confirm title="Imtihon yopilsinmi?" action="Yopish" onClose={() => setAsk(null)} run={act('close')}>
            <p>O‘quvchilarga to‘g‘ri javoblar va yechimlar ochiladi, xato mavzular ularning ro‘yxatiga tushadi. Imtihonni qayta ochib bo‘lmaydi.</p>
            {n('active') > 0 && <Notice kind="warn">{n('active')} o‘quvchi hali ishlamoqda, ishi hozirgi holatida topshiriladi.</Notice>}
            {lost.length > 0 && <Notice kind="bad">Aloqasi uzilganlar: {lost.map((r) => `${r.lastName} ${r.firstName}`).join(', ')}. Ularning kompyuterida yuborilmagan javoblar bo‘lishi mumkin. Avval tarmoqni tekshiring.</Notice>}
          </Confirm>}
          {ask === 'extra' && <Extra title="Butun sinfga vaqt qo‘shish" onClose={() => setAsk(null)} run={(minutes) => act('extra', { minutes })()} />}
          {person && <Person exam={e} r={person} onClose={() => setWho(null)} reload={d.reload} onError={setErr} />}
        </>
      )
    }}</Await>
  )
}

function Extra({ title, onClose, run }: { title: string; onClose: () => void; run: (m: number) => Promise<unknown> }) {
  const [m, setM] = useState(5)
  return <Confirm title={title} action={`${m} daqiqa qo‘shish`} onClose={onClose} run={() => run(m)}><Field label="Necha daqiqa"><input className="text-input" type="number" min={1} max={120} value={m} onChange={(e) => setM(Math.floor(Number(e.target.value)))} /></Field></Confirm>
}

const EVENT: Record<string, string> = { start: 'Imtihonni boshladi', submit: 'O‘zi topshirdi', auto_submit: 'Vaqt tugab, tizim topshirdi', extra_time: 'Qo‘shimcha vaqt', takeover: 'Kompyuter almashdi', blur: 'Boshqa oynaga o‘tdi', late_sync: 'Kechikkan javoblar qo‘shildi', late_rejected: 'Kech kelgan, hisobga olinmagan javoblar' }

function Person({ exam, r, onClose, reload, onError }: { exam: Detail['exam']; r: Row; onClose: () => void; reload: () => Promise<void>; onError: (m: string) => void }) {
  const d = useLoad<{ items: Question[] | null; events: { at: number; kind: string; detail: string }[]; changes: { at: number; by: string; oldScore: number; newScore: number; reason: string }[] }>(`/exams/${exam.id}/attempts/${r.attemptId}`)
  const [mode, setMode] = useState<'view' | 'extra' | 'retake' | 'score'>('view')
  const [v, set] = useState({ score: String(r.override ?? r.score ?? ''), reason: '' })
  const f = useForm(async () => {
    if (v.reason.trim().length < 5) throw new Error('Sababni yozing: u jurnalda saqlanadi.')
    await post(`/exams/${exam.id}/attempts/${r.attemptId}/score`, { score: Number(v.score), reason: v.reason.trim() })
    setMode('view'); await Promise.all([reload(), d.reload()])
  })
  if (mode === 'extra') return <Extra title={`${r.lastName} ${r.firstName}ga vaqt qo‘shish`} onClose={() => setMode('view')} run={async (minutes) => { await post(`/exams/${exam.id}/extra`, { minutes, attemptId: r.attemptId }); await reload() }} />
  if (mode === 'retake') return <Confirm title="Qayta topshirishga ruxsat berilsinmi?" action="Ruxsat berish" onClose={() => setMode('view')} run={async () => { try { await post(`/exams/${exam.id}/retake`, { userId: r.userId }); await reload(); onClose() } catch (e) { onError((e as Error).message); throw e } }}><p>O‘quvchiga yangi variant tuziladi va oxirgi natija hisobga olinadi. Oldingi ish ham saqlanib qoladi.</p></Confirm>
  return (
    <Dialog title={`${r.lastName} ${r.firstName}`} onClose={onClose} wide>
      <div className="s-actions">
        {exam.status === 'open' && r.status === 'active' && <button type="button" className="btn btn-quiet btn-small" onClick={() => setMode('extra')}>Vaqt qo‘shish</button>}
        {exam.status === 'open' && r.status === 'submitted' && <button type="button" className="btn btn-quiet btn-small" onClick={() => setMode('retake')}>Qayta ruxsat berish</button>}
        {r.status === 'submitted' && mode !== 'score' && <button type="button" className="btn btn-quiet btn-small" onClick={() => setMode('score')}>Ballni o‘zgartirish</button>}
      </div>
      {mode === 'score' && (
        <form className="s-form" onSubmit={f.onSubmit} noValidate>
          <Field label={`Yangi ball (0–${exam.total})`}><input className="text-input" type="number" min={0} max={exam.total} value={v.score} onChange={(e) => set({ ...v, score: e.target.value })} /></Field>
          <Field label="Sabab" hint="Kim, qachon va nima uchun o‘zgartirgani saqlanadi"><input className="text-input" maxLength={500} value={v.reason} onChange={(e) => set({ ...v, reason: e.target.value })} /></Field>
          {f.error && <Notice kind="bad">{f.error}</Notice>}
          <div className="s-actions"><button className="btn btn-primary btn-small" disabled={f.busy}>Ballni saqlash</button><button type="button" className="btn btn-quiet btn-small" onClick={() => setMode('view')}>Bekor qilish</button></div>
        </form>
      )}
      <Await of={d}>{(x) => <>
        {x.changes.length > 0 && <><h3>Ball o‘zgarishlari</h3><ul className="s-list">{x.changes.map((c, i) => <li key={i}><span>{c.oldScore} o‘rniga {c.newScore}: {c.reason}</span><span className="muted">{c.by}, {whenText(c.at)}</span></li>)}</ul></>}
        <h3>Imtihon davomida</h3>
        {x.events.length ? <ul className="s-list">{x.events.map((e, i) => <li key={i}><span>{EVENT[e.kind] ?? e.kind}{e.detail && e.kind !== 'start' && `: ${e.detail}`}</span><span className="muted">{timeText(e.at)}</span></li>)}</ul> : <p className="muted">Hali kirmagan.</p>}
        {x.items ? x.items.map((q) => <Reviewed key={q.pos} q={q} image={`/api/attempts/${r.attemptId}/items/${q.pos}/image`} />) : <p className="muted">Javoblar imtihon yopilgandan keyin ko‘rinadi.</p>}
      </>}</Await>
    </Dialog>
  )
}

function MapTab({ url }: { url: string }) {
  const m = useLoad<TopicMapData>(url, 30_000)
  return <Await of={m} rows={8}>{(d) => d.rows.length ? <TopicMap d={d} /> : <Empty title="Hali topshirilgan ish yo‘q">Birinchi o‘quvchi topshirishi bilan xarita to‘la boshlaydi.</Empty>}</Await>
}

interface Stat { id: string; topicName: string; level: string; body: string; n: number; ok: number; empty: number; pct: number; options: string[]; answer: number; topWrong: { index: number; n: number; text: string } | null }
function QuestionTab({ id }: { id: number }) {
  const s = useLoad<{ questions: Stat[] }>(`/reports/exams/${id}/questions`)
  const [all, setAll] = useState(false)
  return <Await of={s} rows={8}>{(d) => (
    <>
      <p className="muted">Eng qiyin savollar tepada. Variantlar har xil bo‘lgani uchun har savol o‘quvchilarning bir qismiga tushgan.</p>
      <Table label="Savollar tahlili">
        <thead><tr><th scope="col">Savol</th><th scope="col">Daraja</th><th scope="col" className="s-c">To‘g‘ri</th><th scope="col">To‘g‘ri javob</th><th scope="col">Eng ko‘p tanlangan xato</th></tr></thead>
        <tbody>{(all ? d.questions : d.questions.slice(0, 20)).map((q) => <tr key={q.id}><td className="s-wide"><MathText text={q.body} /><span className="muted small">{q.topicName}, {q.id}</span></td><td><LevelTag level={q.level} /></td><td className={`s-c s-heat is-${tone(q.pct)}`}>{q.pct}%<small>{q.ok} / {q.n}</small></td><td>{LETTERS[q.answer]}: <MathText text={q.options[q.answer]} /></td><td>{q.topWrong ? <>{LETTERS[q.topWrong.index]}: <MathText text={q.topWrong.text} /> <span className="muted small">{q.topWrong.n} o‘quvchi</span></> : <span className="muted">Xato yo‘q</span>}</td></tr>)}</tbody>
      </Table>
      {d.questions.length > 20 && !all && <Act run={() => setAll(true)}>Hamma {d.questions.length} ta savolni ko‘rsatish</Act>}
    </>
  )}</Await>
}

export function ClassPage() {
  const classes = useLoad<{ classes: SchoolClass[] }>('/classes')
  const [p, setP] = useSearchParams()
  const id = Number(p.get('id')) || classes.data?.classes[0]?.id
  const growth = useLoad<GrowthData>(id ? `/reports/classes/${id}/growth` : null)
  return (
    <>
      <PageHead title="Sinflar" sub="Oydan oyga o‘sish va mavzular bo‘yicha umumiy holat." />
      <Await of={classes}>{(d) => !d.classes.length ? <Empty title="Sizga hali sinf biriktirilmagan">Administratorga murojaat qiling.</Empty> : (
        <>
          <Tabs label="Sinf" value={String(id)} onChange={(v) => setP({ id: v })} items={d.classes.map((c) => [String(c.id), className(c)])} />
          <Await of={growth}>{(g) => g.exams.length ? <>
            <section><h2>O‘sish</h2><Growth key={id} d={g} /></section>
            <section><h2>Hamma imtihonlar bo‘yicha mavzular</h2><MapTab url={`/reports/classes/${id}/map`} /></section>
          </> : <Empty title="Bu sinfda hali imtihon o‘tmagan">Birinchi imtihondan keyin o‘sish grafigi va mavzular xaritasi chiqadi.</Empty>}</Await>
        </>
      )}</Await>
    </>
  )
}
