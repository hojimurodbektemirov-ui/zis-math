import { Link, useParams } from 'react-router-dom'
import { MasteryBar, MasteryChip } from '../components/Mastery'
import { MathText } from '../components/MathText'
import { Medal, Pencil, Poster } from '../components/Olympiad'
import { StarGraph } from '../components/StarGraph'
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
      <Poster
        size="md"
        tag={`N° ${track.grade ? String(track.grade).padStart(2, '0') : tr(track.short)} · ${t('lessons', { n: ls.length })}`}
        title={tr(track.title)}
        art={isOlympiad(track) ? <Medal /> : <Pencil />}
        side={track.group === 'high'
          ? <div className="poster-graph"><StarGraph start={(track.grade ?? 7) - 7} /></div>
          : <span className="poster-num" aria-hidden>{track.grade ? String(track.grade).padStart(2, '0') : tr(track.short)}</span>}
      >
        <p className="poster-lead">{tr(track.description)}</p>
        {isEn && <p className="poster-lead small">{t('contentEn')}</p>}
        <div className="poster-progress">
          <p className="small">{t('lessonsDone', { d: done, n: ls.length })}</p>
          <MasteryBar done={done} total={ls.length} />
        </div>
        <div className="hero-actions">
          <Link to={`/l/${nextLesson.id}`} className="btn btn-sun">{done ? t('continue') : t('startLesson')} →</Link>
          {done === ls.length
            ? <Link to={`/sertifikat/${track.id}`} className="btn btn-quiet">{t('certGet')}</Link>
            : <span className="poster-lead small">{t('certLocked')}</span>}
          {(track.id === 'g10' || track.id === 'g11') && <Link to="/atlas" className="btn btn-quiet">{t('navAtlas')} ↗</Link>}
        </div>
      </Poster>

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
