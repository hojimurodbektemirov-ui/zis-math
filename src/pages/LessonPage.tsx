import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Graph } from '../components/Graph'
import { MasteryChip } from '../components/Mastery'
import { MathText } from '../components/MathText'
import { PracticeSession } from '../components/Practice'
import { Projector } from '../components/Projector'
import { lessonIndex, lessonsOf } from '../content'
import { ExperimentView } from '../lenta/Experiment'
import { byLesson } from '../lenta/experiments'
import { useLang } from '../lib/i18n'
import { recordSession, useProgress } from '../lib/progress'
import { toneOf, toneVars } from '../lib/tone'
import { NotFound } from './NotFound'

/** Marshrut o‘zgarganda mashq holati tozalanishi uchun har dars o‘z `key`i bilan chiziladi. */
export function LessonPage() {
  const { lessonId } = useParams()
  return <LessonView key={lessonId} id={lessonId ?? ''} />
}

function LessonView({ id }: { id: string }) {
  const ref = lessonIndex.get(id)
  const { t, tr } = useLang()
  const p = useProgress()
  const nav = useNavigate()
  const [started, setStarted] = useState(false)
  const [show, setShow] = useState(false)
  if (!ref) return <NotFound />
  const { lesson, track, unit } = ref
  const all = lessonsOf(track)
  const next = all[all.indexOf(lesson) + 1]
  const lp = p.lessons[lesson.id]
  const exp = byLesson.get(lesson.id)
  const tone = toneVars(toneOf(track))

  return (
    <div lang={lesson.contentLang}>
      <header className="lesson-head tone" style={tone}>
        <div className="wrap">
          <nav className="crumbs" aria-label={t('navTracks')}>
            <Link to="/">{t('navCity')}</Link>
            <span aria-hidden>/</span>
            <Link to={`/t/${track.id}`}>{tr(track.title)}</Link>
            {tr(unit.title) !== tr(track.title) && <><span aria-hidden>/</span><span style={{ alignSelf: 'center' }}>{tr(unit.title)}</span></>}
          </nav>
          <h1>{tr(lesson.title)}</h1>
          <MathText as="p" className="lead" text={tr(lesson.summary)} />
          <div className="meta-row">
            <span>{t('minutes', { n: lesson.minutes })}</span>
            <MasteryChip level={lp?.mastery ?? 0} />
            {lp && <span>{Math.round(lp.best * 100)}%</span>}
            {(lesson.id === 'g10-solids' || lesson.id === 'g11-volumes') && <Link to="/atlas" className="btn btn-line btn-small">{t('atlasTag')}</Link>}
          </div>
        </div>
      </header>

      {show && <Projector lesson={lesson} title={tr(lesson.title)} tone={tone} onClose={() => setShow(false)} />}
      {exp && <ExperimentView exp={exp} inLesson />}

      <section className="wrap sec" aria-labelledby="theory-h">
        <div className="theory" style={tone}>
          <div className="theory-top">
            <h2 id="theory-h">{t('theory')}</h2>
            <button type="button" className="btn btn-quiet btn-small" onClick={() => setShow(true)}>{t('projector')}</button>
          </div>
          {lesson.theory.map((b, k) => {
            if (b.type === 'text') return <MathText key={k} as="p" text={b.body} />
            if (b.type === 'rule')
              return (
                <div key={k} className="rule tone">
                  {b.title && <h3>{b.title}</h3>}
                  <MathText as="div" className="rule-body" text={b.body} />
                </div>
              )
            if (b.type === 'example')
              return (
                <div key={k} className="example">
                  <h3>{b.title ?? t('example')}</h3>
                  <MathText as="p" text={b.problem} />
                  <ol>{b.steps.map((s, j) => <MathText key={j} as="li" text={s} />)}</ol>
                </div>
              )
            return <Graph key={k} block={b} />
          })}
        </div>
      </section>

      <section className="practice" aria-labelledby="practice-h">
        <div className="wrap sec">
          <div className="practice-in">
            <h2 id="practice-h">{t('practice')}</h2>
            {started ? (
              <PracticeSession
                sources={lesson.practice}
                size={lesson.sessionSize ?? 5}
                onFinish={(c, n) => recordSession(lesson.id, c, n, c < n, track.id)}
                onExit={() => nav(`/t/${track.id}`)}
              />
            ) : (
              <div className="practice-start">
                <p className="lead">{t('masteryRule')}</p>
                <button type="button" className="btn btn-primary" onClick={() => setStarted(true)}>{t('startPractice')}</button>
              </div>
            )}
          </div>
        </div>
      </section>

      {next && (
        <Link className="next-lesson tone" style={tone} to={`/l/${next.id}`}>
          <span className="wrap">
            <span>{t('nextLesson')}<b>{tr(next.title)}</b></span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 12h17M13 5l7 7-7 7" /></svg>
          </span>
        </Link>
      )}
    </div>
  )
}
