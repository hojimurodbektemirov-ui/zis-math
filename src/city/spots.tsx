import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ask, levelOf, type Asked } from '../arqon/questions'
import { experiments } from '../lenta/experiments'
import { useLang, type Key } from '../lib/i18n'
import type { Built, PlaceId } from './civ'

/** Maktab: o‘quvchi shu yerdan masalaga, arqonga yoki tajribaga boradi. Maydon va bog‘ hali qurilmagan bo‘lsa, o‘z sahifasi ochiladi. */
export function SchoolSpot({ grade, built, onSolve, onGrade, onGo }: { grade: number; built: Built; onSolve: () => void; onGrade: (i: number) => void; onGo: (id: PlaceId) => void }) {
  const { t } = useLang()
  const [pick, setPick] = useState(false)
  const fresh = grade < 0
  const way = (id: PlaceId, to: string, name: Key, sub: Key) => {
    const text = <><b>{t(name)}</b><span>{t(sub)}</span></>
    return built[id] ? <button type="button" onClick={() => onGo(id)}>{text}</button> : <Link to={to}>{text}</Link>
  }
  return (
    <>
      <p>{t('zisLead')}</p>
      <div className="ways">
        <button type="button" aria-expanded={fresh ? pick : undefined} onClick={() => (fresh ? setPick(!pick) : onSolve())}><b>{t('cityBuild')}</b><span>{t('zisGradeSub')}</span></button>
        {pick && (
          <div className="ways-pick" role="group" aria-label={t('cityStart')}>
            {Array.from({ length: 11 }, (_, i) => <button key={i} type="button" aria-label={t('grade', { n: i + 1 })} onClick={() => onGrade(i)}>{i + 1}</button>)}
          </div>
        )}
        {way('maydon', '/bellashuv', 'spotDuel', 'zisDuelSub')}
        {way('park', '/tajriba', 'spotLab', 'zisLabSub')}
      </div>
      <ul className="city-list"><li><Link to="/ustoz"><b>{t('zisTeachers')}</b></Link></li></ul>
    </>
  )
}

const WIN = 3
/** Hovlidagi tezkor bellashuv: javob 3D arqonni shu zahoti siljitadi. */
export function DuelSpot({ grade, onPull }: { grade: number; onPull: (v: number) => void }) {
  const { t, tr } = useLang()
  const level = levelOf(grade + 1)
  const [q, setQ] = useState<Asked>(() => ask(level))
  const [pull, setPull] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const next = useRef<HTMLButtonElement>(null)
  const over = Math.abs(pull) >= WIN
  const send = useRef(onPull)
  send.current = onPull
  useEffect(() => { send.current(pull) }, [pull])
  useEffect(() => () => send.current(0), [])
  useEffect(() => { if (chosen !== null) next.current?.focus({ preventScroll: true }) }, [chosen])

  function answer(v: number) {
    if (chosen !== null) return
    setChosen(v)
    setPull(pull + (v === q.answer ? 1 : -1))
  }
  function go() {
    if (over) setPull(0)
    setChosen(null)
    setQ(ask(level, Math.random, JSON.stringify(q.text)))
  }
  const num = (v: number) => String(v).replace('-', '−')
  const won = chosen === q.answer
  return (
    <>
      <p>{t('pullLead')}</p>
      <div className="pull-row" role="img" aria-label={`${t('duelYou')}: ${pull}`}>
        {[3, 2, 1, 0, -1, -2, -3].map((v) => <i key={v} className={v === pull ? 'on' : ''} />)}
      </div>
      <div className="city-task">
        <p className="pull-q">{tr(q.text)}</p>
        <div className="pull-ans">
          {q.options.map((v) => (
            <button key={v} type="button" aria-disabled={chosen !== null} onClick={() => answer(v)}
              className={chosen === null ? '' : v === q.answer ? 'is-ok' : v === chosen ? 'is-no' : 'is-off'}>{num(v)}</button>
          ))}
        </div>
        {chosen !== null && (
          <div className="city-next" role="status">
            <b>{over ? t(pull > 0 ? 'duelWin' : 'duelLose') : won ? t('pullMine') : t('pullTheirs', { a: num(q.answer) })}</b>
            <button ref={next} type="button" className="btn btn-sun" onClick={go}>{t(over ? 'duelAgain' : 'next')}</button>
          </div>
        )}
      </div>
      <Link className="btn btn-primary city-more" to="/bellashuv">{t('pullFull')}</Link>
    </>
  )
}

/** Tajriba maydoni: sirg‘aluvchi tugma sahnadagi charxpalakni aylantiradi. */
export function LabSpot({ onAngle }: { onAngle: (a: number | null) => void }) {
  const { t, tr, lang } = useLang()
  const [d, setD] = useState(0)
  const [done, setDone] = useState(false)
  const send = useRef(onAngle)
  send.current = onAngle
  useEffect(() => { send.current((d * Math.PI) / 180) }, [d])
  useEffect(() => () => send.current(null), [])
  const h = 10 * Math.sin((d * Math.PI) / 180),
    shown = Math.abs(h).toFixed(1).replace(/\.0$/, ''),
    vars = { d, h: lang === 'en' ? shown : shown.replace('.', ',') }
  const label = t(shown === '0' ? 'wheelMid' : h > 0 ? 'wheelUp' : 'wheelDown', vars)
  const check = () => { if (d === 30 || d === 150) setDone(true) }
  // 30° va 150° atrofida tugma aniq burchakka yopishadi
  const set = (v: number) => setD(Math.abs(v - 30) < 2 ? 30 : Math.abs(v - 150) < 2 ? 150 : v)
  return (
    <>
      <p>{t('wheelTask')}</p>
      <div className="city-task">
        <output className="wheel-val">{label}</output>
        <input className="wheel-range" type="range" min={0} max={360} value={d} aria-label={t('wheelAngle')} aria-valuetext={label}
          style={{ '--p': `${d / 3.6}%` } as React.CSSProperties} onChange={(e) => set(Number(e.target.value))} onPointerUp={check} onKeyUp={check} />
        {done && <p role="status"><b>{tr(experiments.find((x) => x.id === 'sine')!.why)}</b></p>}
      </div>
      <h3>{t('wheelMore')}</h3>
      <ul className="city-list">
        {experiments.filter((x) => x.id !== 'sine').slice(0, 5).map((x) => <li key={x.id}><Link to={`/tajriba?e=${x.id}`}><b>{tr(x.title)}</b><span>{t('grade', { n: x.grade })}</span></Link></li>)}
      </ul>
      <Link className="btn btn-primary city-more" to="/tajriba">{t('labAll')}</Link>
    </>
  )
}
