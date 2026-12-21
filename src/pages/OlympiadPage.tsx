import { Link } from 'react-router-dom'
import { MasteryBar, MasteryChip } from '../components/Mastery'
import { MathText } from '../components/MathText'
import { DailyProblem, Medal, Poster, SplitFlap, TestBoard, useBoardRows } from '../components/Olympiad'
import { SectionHead } from '../components/SectionHead'
import { lessonsOf, olympiadTracks } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'

/** Olimpiada bo‘limi: fan olimpiadasi mavzulari va IRN Respublika olimpiadasi bitta sahifada.
 *  Ilhom: AoPS (mavzular bo‘yicha tuzilgan fikrlash yo‘li), Brilliant (kun masalasi),
 *  Khan Academy (mahorat darajalari), Scrolltide “LAST TRAIN” (sinovlar tablosi). */
export function OlympiadPage() {
  const { t, tr } = useLang()
  const p = useProgress()
  const rows = useBoardRows()
  const irn = olympiadTracks.find((x) => x.id === 'irn')!
  const all = olympiadTracks.flatMap(lessonsOf)
  const done = all.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length
  const next = all.find((l) => (p.lessons[l.id]?.mastery ?? 0) < 2) ?? all[0]

  return (
    <>
      <Poster
        tag="N° 02 · IRN · Olimpiada"
        title={t('olyTitle')}
        art={<Medal />}
        side={
          <div className="poster-card">
            <SplitFlap text={`IRN ${irn.exam?.questions ?? 20} · ${irn.exam?.minutes ?? 60}′`} label="IRN" />
            <p className="small">{t('lessonsDone', { d: done, n: all.length })}</p>
            <MasteryBar done={done} total={all.length} />
            <Link to={`/l/${next.id}`} className="btn btn-primary">{done ? t('continue') : t('startLesson')}</Link>
          </div>
        }
      >
        <p className="poster-lead">{t('olyLead')}</p>
        <span className="poster-foot mono">Invariant · Dirixle · mod n · C(n, k)</span>
      </Poster>

      <section className="section">
        <SectionHead n={1} title={t('board')} aside={`${rows.length}`} />
        <TestBoard rows={rows} />
      </section>

      <section className="section">
        <DailyProblem />
      </section>

      <section className="section">
        <SectionHead n={2} title={t('path')} />
        <div className="paths">
          <div className="path">
            <h3>{t('pathState')}</h3>
            <ol className="path-steps">
              {(['stSchool', 'stDistrict', 'stRegion', 'stRepublic'] as const).map((k, i) => (
                <li key={k}><span className="mono">{String(i + 1).padStart(2, '0')}</span>{t(k)}</li>
              ))}
            </ol>
          </div>
          <div className="path">
            <h3>{t('pathIrn')}</h3>
            <ol className="path-steps path-steps-2">
              <li><span className="mono">01</span>{t('stIrn1')}</li>
              <li><span className="mono">02</span>{t('stIrn2')}</li>
            </ol>
          </div>
        </div>
      </section>

      {olympiadTracks.map((track, ti) => (
        <section key={track.id} className="section">
          <SectionHead n={ti + 3} title={tr(track.title)} aside={t('lessons', { n: lessonsOf(track).length })} />
          <p className="lead">{tr(track.description)}</p>
          <div className="topic-grid">
            {track.units.map((u) => (
              <div key={u.id} className="topic">
                <h3>{tr(u.title)}</h3>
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
                {track.exam && <Link to={`/exam/${track.id}?unit=${u.id}`} className="btn btn-sun btn-small">{t('mockTest')}</Link>}
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
