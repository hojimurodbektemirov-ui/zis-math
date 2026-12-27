import { Link, useParams } from 'react-router-dom'
import { BuildingArt } from '../city/BuildingArt'
import { tilesOf } from '../city/level'
import { LessonRows } from '../components/LessonRows'
import { MasteryBar } from '../components/Mastery'
import { isOlympiad, lessonsOf, trackById } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { toneOf, toneVars } from '../lib/tone'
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
  const tone = toneVars(toneOf(track))

  return (
    <>
      <section className="track-head tone" style={tone}>
        <div className="wrap">
          <div className="head-in">
            <nav className="crumbs" aria-label={t('navTracks')}>
              <Link to="/">{t('navCity')}</Link>
              {isOlympiad(track) && <><span aria-hidden>/</span><Link to="/olimpiada">{t('navOlympiad')}</Link></>}
            </nav>
            <h1>{tr(track.title)}</h1>
            <p className="lead">{tr(track.description)}{isEn && ` ${t('contentEn')}`}</p>
            <div className="track-bar">
              <MasteryBar done={done} total={ls.length} />
              <span>{t('lessonsDone', { d: done, n: ls.length })}</span>
            </div>
            <div className="acts">
              <Link to={`/l/${nextLesson.id}`} className="btn btn-fg">{done ? t('continue') : t('startLesson')}</Link>
              {done === ls.length && <Link to={`/sertifikat/${track.id}`} className="btn btn-line">{t('certGet')}</Link>}
              {(track.id === 'g10' || track.id === 'g11') && <Link to="/atlas" className="btn btn-line">{t('atlasTag')}</Link>}
            </div>
            {done < ls.length && <p className="small">{t('certLocked')}</p>}
          </div>
          <div className="track-art">
            {track.grade ? <BuildingArt grade={track.grade} tiles={tilesOf(p, track)} /> : <span className="track-word" aria-hidden>{tr(track.short).split(' ')[0]}</span>}
          </div>
        </div>
      </section>

      {track.exam && (
        <section className="exam-cta tone" style={{ '--bg': 'var(--sun)', '--fg': '#1b1500' } as React.CSSProperties}>
          <div className="wrap">
            <div>
              <h2>{t('mockFormat', { q: track.exam.questions, m: track.exam.minutes, p: track.exam.passScore })}</h2>
              <p>{tr(track.exam.note)}</p>
              {lastExam && <p>{t('examResult')}: <strong>{lastExam.score} / {lastExam.max}</strong></p>}
            </div>
            <div className="acts">
              {track.units.length > 1 && track.id === 'irn'
                ? track.units.map((u) => <Link key={u.id} to={`/exam/${track.id}?unit=${u.id}`} className="btn btn-fg">{tr(u.title)}</Link>)
                : <Link to={`/exam/${track.id}`} className="btn btn-fg">{t('mockTest')}</Link>}
            </div>
          </div>
        </section>
      )}

      <div className="wrap sec">
        {track.units.map((u) => (
          <section key={u.id} className="unit">
            <h2>{tr(u.title)}</h2>
            <LessonRows lessons={u.lessons} style={tone} />
          </section>
        ))}
      </div>
    </>
  )
}
