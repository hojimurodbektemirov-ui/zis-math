import { Link, useParams } from 'react-router-dom'
import { MasteryBar, MasteryChip } from '../components/Mastery'
import { MathText } from '../components/MathText'
import { SectionHead } from '../components/SectionHead'
import { isOlympiad, lessonsOf, trackById } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { NotFound } from './NotFound'

export function TrackPage() {
  const { trackId } = useParams()
  const track = trackById(trackId ?? '')
  const { t, tr } = useLang()
  const p = useProgress()
  if (!track) return <NotFound />
  const ls = lessonsOf(track)
  const done = ls.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length
  const nextLesson = ls.find((l) => (p.lessons[l.id]?.mastery ?? 0) < 2) ?? ls[0]
  const isEn = ls.some((l) => l.contentLang === 'en')
  const lastExam = [...p.exams].reverse().find((e) => e.trackId === track.id)

  return (
    <>
      <nav className="crumbs"><Link to="/">{t('navHome')}</Link>{isOlympiad(track) && <Link to="/olimpiada">{t('navOlympiad')}</Link>}</nav>
      <header className="track-head">
        <div>
          <h1>{tr(track.title)}</h1>
          <p className="lead">{tr(track.description)}</p>
          {isEn && <p className="muted small">{t('contentEn')}</p>}
        </div>
        <aside className="track-side">
          <p className="small">{t('lessonsDone', { d: done, n: ls.length })}</p>
          <MasteryBar done={done} total={ls.length} />
          <Link to={`/l/${nextLesson.id}`} className="btn btn-primary">{done ? t('continue') : t('startLesson')}</Link>
          {done === ls.length
            ? <Link to={`/sertifikat/${track.id}`} className="btn btn-sun">{t('certGet')}</Link>
            : <p className="muted small">{t('certLocked')}</p>}
        </aside>
      </header>

      {track.exam && (
        <section className="exam-cta">
          <div>
            <h2>{t('mockTest')}</h2>
            <p>{t('mockFormat', { q: track.exam.questions, m: track.exam.minutes, p: track.exam.passScore })}</p>
            <p className="muted small">{tr(track.exam.note)}</p>
            {lastExam && <p className="small">{t('examResult')}: <strong>{lastExam.score} / {lastExam.max}</strong></p>}
          </div>
          <div className="exam-cta-actions">
            {track.units.length > 1 && track.id === 'irn'
              ? track.units.map((u) => (
                  <Link key={u.id} to={`/exam/${track.id}?unit=${u.id}`} className="btn btn-sun">{tr(u.title)}</Link>
                ))
              : <Link to={`/exam/${track.id}`} className="btn btn-sun">{t('mockTest')}</Link>}
          </div>
        </section>
      )}

      {track.units.map((u, ui) => (
        <section key={u.id} className="unit">
          <SectionHead n={ui + 1} title={tr(u.title)} aside={t('lessons', { n: u.lessons.length })} />
          <ul className="lesson-list">
            {u.lessons.map((l) => (
              <li key={l.id}>
                <Link to={`/l/${l.id}`} className="lesson-row">
                  <span className="lesson-main">
                    <strong>{tr(l.title)}</strong>
                    <MathText className="muted" text={tr(l.summary)} />
                  </span>
                  <span className="lesson-meta">
                    <span className="small muted">{t('minutes', { n: l.minutes })}</span>
                    <MasteryChip level={p.lessons[l.id]?.mastery ?? 0} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
