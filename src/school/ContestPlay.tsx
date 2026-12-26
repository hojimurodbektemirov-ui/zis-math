import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { post } from './api'
import { useLeft, useLive, type PlayerLive } from './live'
import { clock, Empty, LETTERS, Loading, Notice, Options, QuestionBody, usePageTitle } from './ui'

export function ContestPlay() {
  const { id } = useParams()
  const { data: d, ok, error, gone, now } = useLive<PlayerLive>(id)
  const left = useLeft(d?.status === 'running' ? d.endsAt : null, now)
  const [sent, setSent] = useState<{ pos: number; index: number } | null>(null)
  const [err, setErr] = useState('')
  usePageTitle('Musobaqa')
  const pos = d?.question?.pos
  useEffect(() => setErr(''), [pos])

  if (gone) return <Empty title="O‘qituvchi musobaqani bekor qildi"><Link to="/maktab">Bosh sahifaga qaytish</Link></Empty>
  if (!d) return error ? <Notice kind="bad">{error}</Notice> : <Loading />

  const pick = async (i: number) => {
    if (!pos) return
    setSent({ pos, index: i }); setErr('')
    // Aloqa bir lahza uzilsa, javob yo‘qolmasin
    for (let n = 0; ; n++) {
      try { await post(`/contests/${d.id}/answer`, { pos, answer: i }); return }
      catch (e) {
        if ((e as { status: number }).status === 0 && n < 5) { await new Promise((r) => setTimeout(r, 500)); continue }
        setSent(null); setErr((e as Error).message); return
      }
    }
  }
  const mine = d.answer?.index ?? (sent && sent.pos === pos ? sent.index : null)
  const q = d.question

  return (
    <div className="s-play">
      {!ok && <Notice kind="warn">Aloqa uzildi, qayta ulanmoqda.</Notice>}
      {d.status === 'lobby' && (
        <section className="s-card s-wait">
          <h1>Qo‘shildingiz</h1>
          <p className="muted">{d.title}, {d.total} ta savol. O‘qituvchi boshlashi bilan savol shu yerda ochiladi.</p>
          {d.me?.team && <p>Siz <b>{d.me.team}-jamoadasiz</b>. Jamoadoshlaringiz: {d.me.mates.join(', ')}.</p>}
          {d.kind === 'team' && !d.me?.team && <p>Jamoangizni o‘qituvchi hozir e’lon qiladi.</p>}
        </section>
      )}

      {d.status === 'running' && (
        <>
          <header className="s-play-head">
            <span>{d.kind === 'self' ? `${Math.min(d.total, (d.me?.answered ?? 0) + 1)} / ${d.total}` : `${d.cur} / ${d.total}`}-savol</span>
            {d.me?.team && <span>{d.me.team}-jamoa</span>}
            {left !== null && d.phase === 'question' && <span className={`s-timer ${left < 6000 ? 'is-late' : ''}`} role="timer">{clock(left)}</span>}
          </header>
          {q ? (
            <section className="s-card s-exam-q" key={q.pos}>
              <QuestionBody q={q} image={`/api/contests/${d.id}/items/${q.pos}/image`} />
              <Options q={q} value={mine} disabled={mine !== null || d.phase === 'reveal' || left === 0} correct={q.correct} onPick={(i) => void pick(i)} />
              {err && <Notice kind="bad">{err}</Notice>}
              {d.phase === 'question' && mine !== null && d.kind !== 'self' && <p className="s-feedback" role="status">Javobingiz qabul qilindi: {LETTERS[mine]}. Boshqalar tugatishini kuting.</p>}
              {d.phase === 'reveal' && (
                <div className="s-feedback" role="status">
                  <b>{d.answer ? (d.answer.correct ? `To‘g‘ri, +${d.answer.points} ball` : 'Xato') : 'Javob berilmadi'}</b>
                  <span>{d.kind === 'team' ? `Jamoangiz ${d.me?.teamRank}-o‘rinda, o‘rtacha ${d.me?.teamPoints} ball` : `Siz ${d.me?.rank}-o‘rindasiz, jami ${d.me?.points} ball`}</span>
                </div>
              )}
            </section>
          ) : <section className="s-card s-wait"><h1>Hamma savolga javob berdingiz</h1><p className="muted">Natija hamma tugatgach yoki vaqt tugagach chiqadi.</p></section>}
        </>
      )}

      {d.status === 'finished' && d.me && (
        <section className="s-card s-wait">
          <h1>{d.kind === 'team' ? `Jamoangiz ${d.me.teamRank}-o‘rin` : `${d.me.rank}-o‘rin`}</h1>
          <p>{d.me.correct} ta to‘g‘ri javob, {d.me.points} ball.{d.kind === 'team' && ` Jamoa bali: ${d.me.teamPoints}.`} Musobaqa bali imtihon bahosiga qo‘shilmaydi.</p>
          <div className="s-actions"><Link className="btn btn-primary" to={`/maktab/musobaqa/${d.id}/xatolar`}>Xatolarimni ko‘rish</Link><Link className="btn btn-quiet" to="/maktab">Bosh sahifaga qaytish</Link></div>
        </section>
      )}
    </div>
  )
}
