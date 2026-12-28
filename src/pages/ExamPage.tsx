import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { FigureView } from '../components/FigureView'
import { MathText } from '../components/MathText'
import { trackById } from '../content'
import { useLang } from '../lib/i18n'
import { recordExam } from '../lib/progress'
import { seeded } from '../lib/rng'
import { buildSession, toChoice } from '../lib/session'
import { toneOf, toneVars } from '../lib/tone'
import type { ChoiceExercise } from '../lib/types'
import { NotFound } from './NotFound'

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function ExamPage() {
  const { trackId } = useParams()
  const [sp] = useSearchParams()
  const track = trackById(trackId ?? '')
  const { t, tr } = useLang()
  const unitId = sp.get('unit')
  const [seed] = useState(() => Date.now())

  const questions = useMemo<ChoiceExercise[]>(() => {
    if (!track?.exam) return []
    const units = unitId ? track.units.filter((u) => u.id === unitId) : track.units
    const sources = units.flatMap((u) => u.lessons.flatMap((l) => l.practice))
    const rng = seeded(seed + 1)
    return buildSession(sources, track.exam.questions, seed).map((e) => toChoice(e, rng))
  }, [track, unitId, seed])

  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [cur, setCur] = useState(0)
  const [left, setLeft] = useState(() => (track?.exam?.minutes ?? 0) * 60)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (done) return
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [done])

  const fmt = track?.exam
  const correctCount = questions.filter((q, i) => answers[i] === q.answer).length
  const score = fmt ? correctCount * fmt.pointsPerQuestion : 0
  const max = fmt ? questions.length * fmt.pointsPerQuestion : 0

  function finish() {
    if (done || !track) return
    setDone(true)
    recordExam(track.id, score, max)
  }
  useEffect(() => { if (left === 0 && !done && fmt) finish() })

  if (!track || !fmt) return <NotFound />
  const q = questions[cur]
  const unitTitle = unitId ? track.units.find((u) => u.id === unitId)?.title : undefined

  if (done) {
    const pass = score >= fmt.passScore
    return (
      <section className="exam-result wrap exam-page">
        <nav className="crumbs"><Link to={`/t/${track.id}`}>{tr(track.title)}</Link></nav>
        <h1>{t('examResult')}</h1>
        <p className="big-score">{score} <small>/ {max}</small></p>
        <p className={pass ? 'feedback feedback-ok' : 'feedback feedback-retry'}>
          {pass ? t('passed') : t('notPassed', { n: fmt.passScore - score })}
        </p>
        <h2>{t('review')}</h2>
        <ol className="review-list">
          {questions.map((qq, i) => (
            <li key={i} className={answers[i] === qq.answer ? 'ok' : 'bad'}>
              <MathText as="div" className="exercise-prompt" text={qq.prompt} />
              <p className="small">
                {t('yourAnswer')}: {answers[i] == null ? '—' : <MathText text={qq.choices[answers[i]!]} />}{answers[i] !== qq.answer && <>. {t('rightAnswer')}: <MathText text={qq.choices[qq.answer]} /></>}
              </p>
              {answers[i] !== qq.answer && (
                <ol className="solution-inline">{qq.solution.map((s, k) => <MathText key={k} as="li" text={s} />)}</ol>
              )}
            </li>
          ))}
        </ol>
        <Link to={`/t/${track.id}`} className="btn btn-primary">{t('backToTrack')}</Link>
      </section>
    )
  }

  return (
    <section className="exam wrap exam-page">
      <header className="exam-bar tone" style={toneVars(toneOf(track))}>
        <div>
          <strong>{tr(track.title)}</strong>
          {unitTitle && <span>, {tr(unitTitle)}</span>}
        </div>
        <div className={`timer ${left < 300 ? 'timer-low' : ''}`} aria-live="off">
          <span className="small">{t('timeLeft')}</span><b>{mmss(left)}</b>
        </div>
        <button className="btn btn-fg btn-small" onClick={finish}>{t('submitExam')}</button>
      </header>
      <ol className="qnav" aria-label="Savollar">
        {questions.map((_, i) => (
          <li key={i}>
            <button className={`${i === cur ? 'now' : ''} ${answers[i] != null ? 'answered' : ''}`} aria-current={i === cur} onClick={() => setCur(i)}>{i + 1}</button>
          </li>
        ))}
      </ol>
      <article className="exercise panel">
        <p className="exercise-count">{t('problemOf', { i: cur + 1, n: questions.length })}</p>
        <MathText as="div" className="exercise-prompt" text={q.prompt} />
        {q.figure && <FigureView fig={q.figure} />}
        <div className="choices" role="radiogroup">
          {q.choices.map((c, i) => (
            <button key={i} role="radio" aria-checked={answers[cur] === i} className={`choice ${answers[cur] === i ? 'is-picked' : ''}`}
              onClick={() => setAnswers((a) => { const n = a.slice(); n[cur] = i; return n })}>
              <span className="choice-letter">{'ABCD'[i]}</span>
              <MathText text={c} />
            </button>
          ))}
        </div>
        <div className="answer-actions">
          <button className="btn btn-quiet" disabled={cur === 0} onClick={() => setCur(cur - 1)}>{t('prev')}</button>
          {cur + 1 < questions.length
            ? <button className="btn btn-primary" onClick={() => setCur(cur + 1)}>{t('next')}</button>
            : <button className="btn btn-sun" onClick={finish}>{t('submitExam')}</button>}
        </div>
      </article>
    </section>
  )
}
