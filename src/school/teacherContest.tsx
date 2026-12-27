import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { RopeStrip } from '../arqon/RopeStrip'
import { MathText } from '../components/MathText'
import { post, useLoad, type Level, type Question, type SchoolClass } from './api'
import { useLeft, useLive, type HostLive, type TeamRow } from './live'
import { TopicPicker } from './TopicPicker'
import { Act, Await, clock, Confirm, Dialog, Empty, Field, LETTERS, LevelTag, Loading, Notice, PageHead, QuestionBody, Table, useForm, usePageTitle, whenText } from './ui'

const KIND = { solo: 'Yakka', team: 'Jamoaviy', self: 'O‘z tezligida' } as const
type Kind = keyof typeof KIND
const STATUS = { lobby: 'Kutilmoqda', running: 'Ketmoqda', finished: 'Tugagan' } as const

interface Report { contest: { title: string; kind: Kind }; table: { userId: number; name: string; team: number | null; points: number; correct: number; answered: number; rank: number }[]; teams: TeamRow[]; items: (Question & { distribution: number[] })[] }

export function ContestList() {
  const l = useLoad<{ contests: { id: number; title: string; kind: Kind; status: keyof typeof STATUS; createdAt: number; className: string; players: number; total: number }[] }>('/contests')
  const [open, setOpen] = useState<number | null>(null)
  return (
    <>
      <PageHead title="Musobaqalar" sub="Dars ichida bir daqiqada boshlanadi. Imtihon bahosiga ta’sir qilmaydi."><Link className="btn btn-primary" to="/maktab/yangi-musobaqa">Musobaqa boshlash</Link></PageHead>
      <Await of={l}>{(d) => d.contests.length ? (
        <Table label="Musobaqalar"><thead><tr><th scope="col">Mavzu</th><th scope="col">Sinf</th><th scope="col">Turi</th><th scope="col">Vaqti</th><th scope="col" className="s-r">Qatnashdi</th><th scope="col">Holati</th></tr></thead>
          <tbody>{d.contests.map((c) => <tr key={c.id}><th scope="row">{c.status === 'finished' ? <button type="button" className="s-link" onClick={() => setOpen(c.id)}>{c.title}</button> : <Link to={`/maktab/ekran/${c.id}`}>{c.title}</Link>}</th><td>{c.className}</td><td>{KIND[c.kind]}</td><td>{whenText(c.createdAt)}</td><td className="s-r">{c.players}</td><td><span className={`s-tag is-${c.status === 'finished' ? 'none' : 'good'}`}>{STATUS[c.status]}</span></td></tr>)}</tbody></Table>
      ) : <Empty title="Hali musobaqa o‘tmagan">Mavzu va savollar sonini tanlang, o‘quvchilar ekrandagi 6 xonali kod bilan qo‘shiladi. <Link to="/maktab/yangi-musobaqa">Birinchi musobaqani boshlash</Link></Empty>}</Await>
      {open && <ReportDialog id={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function ReportDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const r = useLoad<Report>(`/contests/${id}/report`)
  return (
    <Dialog title={r.data?.contest.title ?? 'Natijalar'} wide onClose={onClose}>
      <Await of={r}>{(d) => <>
        {d.teams.length > 0 && <Table label="Jamoalar"><thead><tr><th scope="col">Jamoa</th><th scope="col">A’zolari</th><th scope="col" className="s-r">O‘rtacha ball</th></tr></thead><tbody>{d.teams.map((t) => <tr key={t.team}><th scope="row">{t.rank}-o‘rin, {t.team}-jamoa</th><td>{t.members.map((m) => m.name).join(', ')}</td><td className="s-r">{t.points}</td></tr>)}</tbody></Table>}
        <Table label="O‘quvchilar natijasi"><thead><tr><th scope="col" className="s-r">O‘rin</th><th scope="col">O‘quvchi</th><th scope="col" className="s-r">To‘g‘ri</th><th scope="col" className="s-r">Ball</th></tr></thead><tbody>{d.table.map((p) => <tr key={p.userId}><td className="s-r">{p.rank}</td><th scope="row">{p.name}</th><td className="s-r">{p.correct} / {d.items.length}</td><td className="s-r"><b>{p.points}</b></td></tr>)}</tbody></Table>
        <h3>Savollar</h3>
        {d.items.map((q) => <article key={q.pos} className="s-card s-mini"><b>{q.pos}.</b> <MathText text={q.body} /><Bars q={q} d={q.distribution} /></article>)}
      </>}</Await>
    </Dialog>
  )
}

const USE = ['musobaqa', 'mashq']
export function ContestNew() {
  const nav = useNavigate()
  const classes = useLoad<{ classes: SchoolClass[] }>('/classes')
  const [v, set] = useState({ classId: 0, count: 10, questionSec: 60, totalMin: 15, kind: 'solo' as Kind })
  const [levels, setLevels] = useState<Level[]>(['A', 'B'])
  const [topics, setTopics] = useState<string[]>([])
  const cls = classes.data?.classes.find((c) => c.id === v.classId) ?? classes.data?.classes[0]
  const f = useForm(async () => {
    if (!cls) throw new Error('Sinf tanlanmagan.')
    if (!topics.length) throw new Error('Kamida bitta mavzuni belgilang.')
    if (!levels.length) throw new Error('Kamida bitta darajani belgilang.')
    nav(`/maktab/ekran/${(await post<{ id: number }>('/contests', { ...v, classId: cls.id, levels, topics })).id}`)
  })
  return (
    <>
      <PageHead title="Musobaqa boshlash" sub="Savollarni tizim tanlaydi. Keyingi ekranda ularni ko‘rib, almashtirishingiz mumkin." />
      <Await of={classes}>{(d) => !d.classes.length ? <Empty title="Sizga hali sinf biriktirilmagan">Administratorga murojaat qiling.</Empty> : (
        <form className="s-form is-wide" onSubmit={f.onSubmit} noValidate>
          <div className="s-grid3">
            <Field label="Sinf"><select className="text-input" value={cls?.id} onChange={(e) => set({ ...v, classId: Number(e.target.value) })}>{d.classes.map((c) => <option key={c.id} value={c.id}>{c.grade}-{c.letter}, {c.students} o‘quvchi</option>)}</select></Field>
            <Field label="Turi"><select className="text-input" value={v.kind} onChange={(e) => set({ ...v, kind: e.target.value as Kind })}>{Object.entries(KIND).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
            <Field label="Savollar soni"><select className="text-input" value={v.count} onChange={(e) => set({ ...v, count: Number(e.target.value) })}>{[5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}</select></Field>
            {v.kind === 'self' ? <Field label="Umumiy vaqt, daqiqa"><input className="text-input" type="number" min={1} max={120} value={v.totalMin} onChange={(e) => set({ ...v, totalMin: Math.floor(Number(e.target.value)) })} /></Field>
              : <Field label="Bir savolga vaqt, soniya"><input className="text-input" type="number" min={10} max={600} step={5} value={v.questionSec} onChange={(e) => set({ ...v, questionSec: Math.floor(Number(e.target.value)) })} /></Field>}
          </div>
          <p className="muted small">{{ solo: 'Hammaga savol bir vaqtda ochiladi, har kim o‘zi uchun ball yig‘adi.', team: 'Tizim 3–5 kishilik teng kuchli jamoalar tuzadi. Jamoa bali a’zolarining o‘rtachasi. Kamida 6 o‘quvchi kerak.', self: 'Umumiy vaqt beriladi, har kim savollarni o‘z tezligida yechadi.' }[v.kind]}</p>
          <fieldset className="s-checks"><legend>Daraja</legend>{(['A', 'B', 'C'] as Level[]).map((l) => <label key={l}><input type="checkbox" checked={levels.includes(l)} onChange={(e) => setLevels(e.target.checked ? [...levels, l].sort() : levels.filter((x) => x !== l))} />{l}, {{ A: 'oson, 100 ball', B: 'o‘rta, 150 ball', C: 'qiyin, 200 ball' }[l]}</label>)}</fieldset>
          <TopicPicker grade={cls?.grade ?? null} usages={USE} value={topics} onChange={setTopics} />
          {f.error && <Notice kind="bad">{f.error}</Notice>}
          <button className="btn btn-primary" disabled={f.busy}>Kodni ochish</button>
        </form>
      )}</Await>
    </>
  )
}

function Bars({ q, d }: { q: Question; d: number[] }) {
  const max = Math.max(1, ...d)
  return <ul className="s-dist">{q.options.map((o, i) => <li key={i} className={i === q.correct ? 'is-ok' : ''}><span className="s-letter">{LETTERS[i]}</span><MathText text={o} /><span className="s-dist-bar"><i style={{ width: `${(100 * d[i]) / max}%` }} /></span><b>{d[i]}</b>{i === q.correct && <em>to‘g‘ri javob</em>}</li>)}</ul>
}

/** Umumiy ekran: proyektorda ko‘rsatiladi. Uzoqdan o‘qilishi uchun hamma narsa yirik. */
export function ContestHost() {
  const { id } = useParams()
  const nav = useNavigate()
  const { data: d, ok, error, now } = useLive<HostLive>(id)
  const left = useLeft(d?.status === 'running' ? d.endsAt : null, now)
  const [err, setErr] = useState('')
  const [dialog, setDialog] = useState<'items' | 'cancel' | 'stop' | 'report' | null>(null)
  const root = useRef<HTMLDivElement>(null)
  usePageTitle('Musobaqa ekrani')
  useEffect(() => { if (d?.status === 'finished') setDialog((x) => (x === 'stop' ? null : x)) }, [d?.status])
  if (!d) return <div className="s-page">{error ? <Notice kind="bad">{error}</Notice> : <Loading />}</div>
  const act = (path: string, body?: unknown) => async () => { setErr(''); try { await post(`/contests/${id}/${path}`, body) } catch (e) { setErr((e as Error).message) } }
  const teamsOf = Math.max(2, Math.round(d.players / 4))
  return (
    <div className="s-host" ref={root}>
      <header className="s-host-bar">
        <strong>{d.title}</strong>
        <span>{KIND[d.kind]}</span>
        {!ok && <span className="s-tag is-low">Aloqa uzildi, qayta ulanmoqda</span>}
        <div className="s-actions">
          <button type="button" className="btn btn-quiet btn-small" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen())}>Butun ekran</button>
          {d.status === 'lobby' && <button type="button" className="btn btn-quiet btn-small" onClick={() => setDialog('items')}>Savollarni ko‘rish</button>}
          {d.status === 'lobby' && <button type="button" className="btn btn-quiet btn-small" onClick={() => setDialog('cancel')}>Bekor qilish</button>}
          {d.status === 'running' && <button type="button" className="btn btn-quiet btn-small" onClick={() => setDialog('stop')}>Musobaqani tugatish</button>}
          {d.status === 'finished' && <Link className="btn btn-quiet btn-small" to="/maktab/musobaqalar">Musobaqalarga qaytish</Link>}
        </div>
      </header>
      {err && <Notice kind="bad">{err}</Notice>}

      {d.status === 'lobby' && (
        <div className="s-lobby">
          <section className="s-code"><p>Saytga kiring va kodni yozing</p><b aria-label={`Kod ${d.code}`}>{d.code!.slice(0, 3)} {d.code!.slice(3)}</b><p>{d.total} ta savol, {d.kind === 'self' ? `${d.totalSec / 60} daqiqa` : `har biriga ${d.questionSec} soniya`}</p>
            <div className="s-actions"><Act kind="primary" disabled={!d.players} run={act('start')}>Boshlash</Act>{d.kind === 'team' && <Act disabled={d.players < 6} run={act('teams')}>{d.names.some((n) => n.team) ? 'Jamoalarni qayta tuzish' : 'Jamoalarga bo‘lish'}</Act>}</div></section>
          <section><h2>Qo‘shildi: {d.players}</h2>
            {d.kind === 'team' && d.names.some((n) => n.team) ? (
              <div className="s-teams">{Array.from({ length: teamsOf }, (_, i) => i + 1).map((t) => <div key={t} className="s-card"><h3>{t}-jamoa</h3><ul>{d.names.filter((n) => n.team === t).map((n) => <li key={n.id}>{n.name}<select aria-label={`${n.name} jamoasi`} value={t} onChange={(e) => void act('teams', { userId: n.id, team: Number(e.target.value) })()}>{Array.from({ length: teamsOf }, (_, i) => <option key={i} value={i + 1}>{i + 1}-jamoa</option>)}</select></li>)}</ul></div>)}
                {d.names.some((n) => !n.team) && <div className="s-card"><h3>Jamoasiz</h3><ul>{d.names.filter((n) => !n.team).map((n) => <li key={n.id}>{n.name}</li>)}</ul></div>}</div>
            ) : <ul className="s-names" aria-live="polite">{d.names.map((n) => <li key={n.id}>{n.name}</li>)}</ul>}
            {!d.players && <p className="muted">O‘quvchilar qo‘shilishi bilan ismlari shu yerda chiqadi.</p>}
          </section>
        </div>
      )}

      {d.status === 'running' && d.kind === 'self' && (
        <div className="s-self"><p className="s-timer is-huge" role="timer">{clock(left ?? 0)}</p><p>{d.players} o‘quvchidan {d.answered} tasi tugatdi</p><Podium d={d} title="Hozircha birinchilar" /></div>
      )}
      {d.status === 'running' && d.question && (
        <div className={`s-stage ${d.phase === 'reveal' ? 'is-reveal' : ''}`}>
          <div className="s-stage-top"><span>{d.cur} / {d.total}-savol</span><LevelTag level={d.question.level!} />
            {d.phase === 'question' ? <><span>{d.players} o‘quvchidan {d.answered} tasi javob berdi</span><span className={`s-timer ${(left ?? 0) < 6000 ? 'is-late' : ''}`} role="timer">{clock(left ?? 0)}</span></> : <span>{d.hold || d.endsAt === null ? 'To‘xtab turibdi' : `${d.cur === d.total ? 'G‘oliblar' : 'Keyingi savol'} ${Math.ceil((left ?? 0) / 1000)} soniyadan keyin`}</span>}
          </div>
          <div className="s-stage-q"><QuestionBody q={d.question} image={`/api/contests/${d.id}/items/${d.cur}/image`} /></div>
          {d.question.distribution ? <div className="s-two"><Bars q={d.question} d={d.question.distribution} /><Podium d={d} title={d.kind === 'team' ? 'Jamoalar' : 'Birinchi beshlik'} /><Tug d={d} /></div>
            : <ul className="s-opts is-static is-stage">{d.question.options.map((o, i) => <li key={i}><span className="s-letter">{LETTERS[i]}</span><MathText text={o} /></li>)}</ul>}
          <div className="s-actions">
            {!(d.hold || (d.phase === 'reveal' && d.endsAt === null)) && <Act run={act('hold')}>{d.phase === 'question' ? 'Javobdan keyin to‘xtab turish' : 'To‘xtab turish'}</Act>}
            <Act kind="primary" run={act('next', { cur: d.cur })}>{d.phase === 'question' ? 'Javobni ochish' : d.cur === d.total ? 'G‘oliblarni ko‘rsatish' : 'Keyingi savol'}</Act>
          </div>
        </div>
      )}
      {d.status === 'finished' && <div className="s-self"><Podium d={d} title={d.kind === 'team' ? 'G‘olib jamoalar' : 'G‘oliblar'} big /><div className="s-actions"><button type="button" className="btn btn-quiet" onClick={() => setDialog('report')}>To‘liq natijalar</button><Link className="btn btn-primary" to="/maktab/yangi-musobaqa">Yana musobaqa</Link></div></div>}

      {dialog === 'items' && <ItemsDialog id={d.id} onClose={() => setDialog(null)} />}
      {dialog === 'report' && <ReportDialog id={d.id} onClose={() => setDialog(null)} />}
      {dialog === 'cancel' && <Confirm title="Musobaqa bekor qilinsinmi?" action="Bekor qilish" danger onClose={() => setDialog(null)} run={async () => { await post(`/contests/${id}/finish`); nav('/maktab/musobaqalar') }}><p>Kod o‘chadi, qo‘shilgan o‘quvchilar chiqib ketadi.</p></Confirm>}
      {dialog === 'stop' && <Confirm title="Musobaqa hozir tugatilsinmi?" action="Tugatish" onClose={() => setDialog(null)} run={() => post(`/contests/${id}/finish`)}><p>Shu paytgacha yig‘ilgan ballar bilan g‘oliblar aniqlanadi.</p></Confirm>}
    </div>
  )
}

/** Birinchi ikki jamoa (yoki o‘quvchi) o‘rtasidagi arqon: ballar farqi qancha katta bo‘lsa, shuncha tortilgan. */
function Tug({ d }: { d: HostLive }) {
  const rows = d.kind === 'team' ? d.teams.map((t) => ({ name: `${t.team}-jamoa`, points: t.points })) : d.top
  const [a, b] = [...rows].sort((x, y) => y.points - x.points).slice(0, 2).sort((x, y) => x.name.localeCompare(y.name))
  return b && a.points + b.points > 0 ? <RopeStrip left={a} right={b} /> : null
}

function Podium({ d, title, big }: { d: HostLive; title: string; big?: boolean }) {
  const rows = d.kind === 'team' ? d.teams.map((t) => ({ rank: t.rank, name: `${t.team}-jamoa`, sub: t.members.map((m) => m.name).join(', '), points: t.points })) : d.top.map((t) => ({ ...t, sub: '' }))
  return (
    <section className={big ? 's-podium is-big' : 's-podium'}><h2>{title}</h2>
      {rows.length ? <ol>{rows.map((r) => <li key={r.name} className={r.rank === 1 ? 'is-first' : ''}><span>{r.rank}</span><div>{r.name}{r.sub && <small>{r.sub}</small>}</div><b>{r.points}</b></li>)}</ol> : <p className="muted">Hali hech kim ball olmadi.</p>}
    </section>
  )
}

function ItemsDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const l = useLoad<{ items: Question[] }>(`/contests/${id}/items`)
  const [err, setErr] = useState('')
  return (
    <Dialog title="Musobaqa savollari" wide onClose={onClose}>
      <Notice kind="warn">Bu yerda to‘g‘ri javoblar bor. Proyektor yoqilgan bo‘lsa, avval uni to‘xtatib turing.</Notice>
      {err && <Notice kind="bad">{err}</Notice>}
      <Await of={l}>{(d) => <>{d.items.map((q) => (
        <article key={q.pos} className="s-card s-mini"><div className="s-review-head"><b>{q.pos}.</b><LevelTag level={q.level!} /><Act small run={async () => { setErr(''); try { await post(`/contests/${id}/swap`, { pos: q.pos }); await l.reload() } catch (e) { setErr((e as Error).message) } }}>Boshqasiga almashtirish</Act></div>
          <QuestionBody q={q} image={`/api/contests/${id}/items/${q.pos}/image?v=${encodeURIComponent(q.body.slice(0, 20))}`} />
          <ul className="s-opts is-static">{q.options.map((o, i) => <li key={i} className={i === q.correct ? 'is-ok' : ''}><span className="s-letter">{LETTERS[i]}</span><MathText text={o} /></li>)}</ul></article>
      ))}</>}</Await>
    </Dialog>
  )
}
