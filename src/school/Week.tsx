import { useState } from 'react'
import { MathText } from '../components/MathText'
import { api, post, useLoad } from './api'
import { useSession } from './session'
import { TypedAnswer } from './TypedAnswer'
import { Await, Confirm, dateText, Empty, PageHead, QuestionBody, TypedResult } from './ui'

interface Problem { week: number; topic: string; body: string; image: boolean; unit: string; typed: string | null; solved: boolean | null; key?: string; solution?: string }
interface MyWeek { endsAt: number; now: Problem | null; last: Problem | null; classSolved: number }
interface Badge { code: string; name: string; how: string; level: number; have: number; next: number | null }

const HOUR = 3_600_000
/** Hafta tugaydigan kun: yakshanba 24:00, shuning uchun bir soat oldingi sana yoziladi */
const lastDay = (endsAt: number) => dateText(endsAt - HOUR)

/** O‘quvchining bosh sahifasidagi hafta masalasi. Masala bo‘lmasa, hech narsa chiqmaydi */
export function WeekCard({ onDone }: { onDone: () => void }) {
  const w = useLoad<MyWeek>('/my/week')
  if (!w.data?.now && !w.data?.last) return null
  const { now, last, endsAt, classSolved } = w.data
  return (
    <section>
      <h2>Hafta masalasi</h2>
      {now && (
        <article className="s-card s-question">
          <p className="muted small s-before">{now.topic}. {lastDay(endsAt)} yakshanbagacha ochiq. {classSolved ? `Sinfingizda ${classSolved} kishi yechdi.` : 'Sinfingizda hali hech kim yechmadi.'}</p>
          <QuestionBody q={now} image={`/api/my/week/${now.week}/image`} />
          {now.solved === null ? (
            <TypedAnswer unit={now.unit} once onSend={async (typed) => { await api('POST', '/my/week', { week: now.week, typed }); await w.reload(); onDone() }} />
          ) : (
            <dl className="s-typed" role="status"><div className={now.solved ? 'is-ok' : 'is-bad'}><dt>{now.solved ? 'To‘g‘ri, javobingiz' : 'Xato, javobingiz'}</dt><dd>{now.typed}</dd></div></dl>
          )}
          {now.solved !== null && <p className="muted small s-after">Javob va yechim hafta tugagach shu yerda ochiladi.{!now.solved && ' Shu vaqtgacha masalani daftarda yana bir ko‘rib chiqing.'}</p>}
        </article>
      )}
      {last && (
        <details className="s-card s-solution-card">
          <summary>O‘tgan hafta masalasi: javob va yechim</summary>
          <QuestionBody q={last} image={`/api/my/week/${last.week}/image`} />
          <TypedResult q={{ typed: last.typed ?? undefined, key: last.key, answer: last.solved ? 1 : 0, correct: 1 }} />
          {last.solution && <MathText as="div" className="s-sol-text" text={last.solution} />}
        </details>
      )}
    </section>
  )
}

/** Nishon: olti burchakli belgi, ichida olingan daraja. Olinmagani ichi bo‘sh, chizig‘i uzuq */
function Mark({ level }: { level: number }) {
  return (
    <svg className={level ? 's-badge-mark is-on' : 's-badge-mark'} viewBox="0 0 48 48" width="48" height="48" aria-hidden>
      <path d="M24 3 42 13.5v21L24 45 6 34.5v-21Z" strokeWidth="2" strokeLinejoin="round" strokeDasharray={level ? undefined : '4 4'} />
      {level > 0 && <text x="24" y="31" textAnchor="middle">{level}</text>}
    </svg>
  )
}
export function Badges() {
  const b = useLoad<{ badges: Badge[] }>('/my/badges')
  return (
    <section>
      <h2>Nishonlarim</h2>
      <Await of={b}>{(d) => (
        <ul className="s-badges">{[...d.badges].sort((x, y) => y.level - x.level).map((x) => (
          <li key={x.code}>
            <Mark level={x.level} />
            <div>
              <b>{x.name}</b>
              <span className="muted small">{x.how}</span>
              <span className="small">{x.level ? `${x.level}-daraja` : 'Hali olinmagan'}{x.next ? `${x.level ? ', keyingisiga' : ','} ${x.have} / ${x.next}` : ', eng yuqorisi'}</span>
            </div>
          </li>
        ))}</ul>
      )}</Await>
    </section>
  )
}

interface StaffWeek { endsAt: number; grades: { grade: number; problem: { id: string; topic: string; body: string; image: boolean; key: string; solution: string; total: number; solved: number } | null }[] }

/** O‘qituvchi va bosh o‘qituvchi: shu haftaning masalalari, sinf darajasi bo‘yicha */
export function WeekPage() {
  const { user } = useSession()
  const w = useLoad<StaffWeek>('/week')
  const [swap, setSwap] = useState<number | null>(null)
  return (
    <>
      <PageHead title="Hafta masalasi" sub="Har dushanba har sinf uchun bittadan yangi masala ochiladi. O‘quvchi bir marta javob beradi, yechim hafta tugagach ko‘rinadi." />
      <Await of={w} rows={6}>{(d) => d.grades.length ? d.grades.map(({ grade, problem: p }) => (
        <article key={grade} className="s-card">
          <div className="s-review-head"><h2>{grade}-sinf</h2>
            {p && <span className="muted small">{p.topic}. {p.total ? `${p.total} kishi javob berdi, ${p.solved} tasi to‘g‘ri` : 'Hali javob yo‘q'}</span>}
            {p && user.role === 'head' && !p.total && <button type="button" className="btn btn-quiet btn-small" onClick={() => setSwap(grade)}>Boshqasiga almashtirish</button>}
          </div>
          {p ? (
            <>
              <QuestionBody q={p} image={`/api/problems/${p.id}/image`} />
              <details className="s-solution"><summary>Javob va yechim</summary><TypedResult q={{ key: p.key }} />{p.solution && <MathText as="div" className="s-sol-text" text={p.solution} />}</details>
            </>
          ) : <p className="muted">Bu sinfda mos masala yo‘q. Javobi son bo‘lgan, B yoki C darajali yozma masalalar tasdiqlansa, o‘zi chiqadi.</p>}
        </article>
      )) : <Empty title="Sinflar hali kiritilmagan">Administrator sinflarni qo‘shgandan keyin masalalar shu yerda chiqadi.</Empty>}</Await>
      {swap && <Confirm title={`${swap}-sinf masalasini almashtirish`} action="Almashtirish" onClose={() => setSwap(null)} run={async () => { await post('/week/swap', { grade: swap }); await w.reload() }}><p>Hozirgi masala o‘rniga bazadan boshqa masala olinadi.</p></Confirm>}
    </>
  )
}
