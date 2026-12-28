import { Link } from 'react-router-dom'
import { DailyProblem } from '../components/DailyProblem'
import { LessonRows } from '../components/LessonRows'
import { MasteryBar } from '../components/Mastery'
import { lessonsOf, olympiadTracks } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { toneOf, toneVars } from '../lib/tone'

/** Olimpiada bo‘limi: fan olimpiadasi mavzulari va IRN Respublika olimpiadasi bitta sahifada. */
export function OlympiadPage() {
  const { t, tr } = useLang()
  const p = useProgress()
  const irn = olympiadTracks.find((x) => x.id === 'irn')!
  const oly = olympiadTracks.find((x) => x.id === 'olympiad')!
  const all = olympiadTracks.flatMap(lessonsOf)
  const done = all.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length
  const next = all.find((l) => (p.lessons[l.id]?.mastery ?? 0) < 2) ?? all[0]

  return (
    <>
      <section className="track-head tone" style={toneVars(toneOf(oly))}>
        <div className="wrap">
          <div className="head-in">
            <h1>{t('olyTitle')}</h1>
            <p className="lead">{t('olyLead')}</p>
            <div className="track-bar">
              <MasteryBar done={done} total={all.length} />
              <span>{t('lessonsDone', { d: done, n: all.length })}</span>
            </div>
            <Link to={`/l/${next.id}`} className="btn btn-sun">{done ? t('continue') : t('startLesson')}</Link>
          </div>
          <div className="track-art"><span className="track-word" aria-hidden>IRN</span></div>
        </div>
      </section>

      <section className="exam-cta tone" style={toneVars(toneOf(irn))}>
        <div className="wrap">
          <div>
            <h2>{tr(irn.title)}</h2>
            {irn.exam && <p>{t('mockFormat', { q: irn.exam.questions, m: irn.exam.minutes, p: irn.exam.passScore })}</p>}
          </div>
          <div className="acts">
            {irn.units.map((u) => <Link key={u.id} to={`/exam/irn?unit=${u.id}`} className="btn btn-fg">{tr(u.title)}</Link>)}
          </div>
        </div>
      </section>

      <div className="wrap sec"><DailyProblem /></div>

      <div className="wrap" style={{ paddingBottom: 72 }}>
        {olympiadTracks.map((track) => (
          <section key={track.id} className="unit">
            <h2>{tr(track.title)}</h2>
            <LessonRows lessons={lessonsOf(track)} style={toneVars(toneOf(track))} />
          </section>
        ))}
        <section className="unit" aria-labelledby="path-h">
          <h2 id="path-h">{t('path')}</h2>
          <div className="path">
            <h3>{t('pathState')}</h3>
            <ol className="steps">{(['stSchool', 'stDistrict', 'stRegion', 'stRepublic'] as const).map((k) => <li key={k}>{t(k)}</li>)}</ol>
          </div>
          <div className="path">
            <h3>{t('pathIrn')}</h3>
            <ol className="steps"><li>{t('stIrn1')}</li><li>{t('stIrn2')}</li></ol>
          </div>
        </section>
      </div>
    </>
  )
}
