import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Graph } from '../components/Graph'
import { MasteryChip } from '../components/Mastery'
import { MathText } from '../components/MathText'
import { Medal, Pencil, Poster } from '../components/Olympiad'
import { PracticeSession } from '../components/Practice'
import { Projector } from '../components/Projector'
import { isOlympiad, lessonIndex, lessonsOf } from '../content'
import { useLang } from '../lib/i18n'
import { recordSession, useProgress } from '../lib/progress'
import { NotFound } from './NotFound'

export function LessonPage() {
  const { lessonId } = useParams()
  const ref = lessonIndex.get(lessonId ?? '')
  const { t, tr } = useLang()
  const p = useProgress()
  const nav = useNavigate()
  const [started, setStarted] = useState(false)
  const [show, setShow] = useState(false)
  if (!ref) return <NotFound />
  const { lesson, track, unit } = ref
  const all = lessonsOf(track)
  const i = all.indexOf(lesson)
  const next = all[i + 1]
  const lp = p.lessons[lesson.id]

  return (
    <div lang={lesson.contentLang}>
      <nav className="crumbs">
        <Link to="/">{t('navHome')}</Link>
        <span aria-hidden>/</span>
        <Link to={`/t/${track.id}`}>{tr(track.title)}</Link>
        <span aria-hidden>/</span>
        <span>{tr(unit.title)}</span>
      </nav>
      <Poster size="md" tag={`${tr(track.short)} · ${tr(unit.title)} · ${t('minutes', { n: lesson.minutes })}`} title={tr(lesson.title)}
        art={isOlympiad(track) ? <Medal /> : <Pencil />}
        side={<span className="poster-num poster-num-sm" aria-hidden>{String(i + 1).padStart(2, '0')}<small>/{String(all.length).padStart(2, '0')}</small></span>}>
        <MathText as="p" className="poster-lead" text={tr(lesson.summary)} />
        <div className="lesson-head-meta">
          <MasteryChip level={lp?.mastery ?? 0} />
          {lp && <span className="small">{Math.round(lp.best * 100)}%</span>}
          {(lesson.id === 'g10-solids' || lesson.id === 'g11-volumes') && <Link to="/atlas" className="btn btn-quiet btn-small">{t('navAtlas')} ↗</Link>}
        </div>
      </Poster>

      {show && <Projector lesson={lesson} title={tr(lesson.title)} onClose={() => setShow(false)} />}
      <div className="lesson-grid">
        <section className="theory" aria-labelledby="theory-h">
          <div className="theory-head">
            <h2 id="theory-h">{t('theory')}</h2>
            <button className="btn btn-quiet btn-small" onClick={() => setShow(true)}>{t('projector')}</button>
          </div>
          {lesson.theory.map((b, k) => {
            if (b.type === 'text') return <MathText key={k} as="p" text={b.body} />
            if (b.type === 'rule')
              return (
                <div key={k} className="rule">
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
        </section>

        <section className="practice" aria-labelledby="practice-h">
          <h2 id="practice-h">{t('practice')}</h2>
          {started ? (
            <PracticeSession
              sources={lesson.practice}
              size={lesson.sessionSize ?? 5}
              onFinish={(c, n) => recordSession(lesson.id, c, n, c < n)}
              onExit={() => nav(`/t/${track.id}`)}
            />
          ) : (
            <div className="practice-start">
              <p>{t('masteryRule')}</p>
              <button className="btn btn-primary" onClick={() => setStarted(true)}>{t('startLesson')}</button>
            </div>
          )}
          {next && (
            <p className="next-lesson small">
              {t('nextLesson')}:{' '}
              <Link to={`/l/${next.id}`} onClick={() => setStarted(false)}>{tr(next.title)}</Link>
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
