import { Link } from 'react-router-dom'
import { FULL, tilesOf } from '../city/level'
import { LessonRows } from '../components/LessonRows'
import { MasteryBar } from '../components/Mastery'
import { ProfileCard } from '../components/ProfileCard'
import { allTracks, gradeTracks, lessonIndex, lessonsOf, trackById } from '../content'
import { useLang } from '../lib/i18n'
import { resetProgress, useProgress } from '../lib/progress'
import { toneOf, toneVars } from '../lib/tone'

export function ProgressPage() {
  const { t, tr } = useLang()
  const p = useProgress()
  const started = allTracks.filter((tk) => !tk.grade && lessonsOf(tk).some((l) => p.lessons[l.id]))
  const mistakes = Object.entries(p.mistakes).sort((a, b) => b[1] - a[1]).flatMap(([id]) => lessonIndex.get(id)?.lesson ?? [])
  const done = Object.values(p.lessons).filter((l) => l.mastery >= 2).length

  return (
    <>
      <section className="tone" style={{ '--bg': 'var(--sun)', '--fg': '#1b1500' } as React.CSSProperties}>
        <div className="wrap head">
          <div className="head-in">
            <h1 style={{ maxWidth: 'none' }}>{p.profile.name || t('navProgress')}</h1>
            <dl className="stats">
              <div><dt>XP</dt><dd>{p.xp}</dd></div>
              <div><dt>{t('days')}</dt><dd>{p.streak.count}</dd></div>
              <div><dt>{t('proficient')}</dt><dd>{done}</dd></div>
              <div><dt>{t('mocks')}</dt><dd>{p.exams.length}</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section className="wrap sec" aria-labelledby="miss-h">
        <div className="sec-top">
          <div>
            <h2 id="miss-h">{t('review')}</h2>
            {mistakes.length === 0 && <p className="lead">{t('reviewEmpty')}</p>}
          </div>
        </div>
        {mistakes.length > 0 && <LessonRows lessons={mistakes} style={{ '--bg': 'var(--bad)', '--fg': 'var(--card)' } as React.CSSProperties} />}
      </section>

      <section aria-labelledby="bars-h">
        <div className="wrap" style={{ paddingBottom: 32 }}><h2 id="bars-h">{t('progressCity')}</h2></div>
        <ol className="grade-bars">
          {gradeTracks.map((g) => {
            const v = Math.round((tilesOf(p, g) / FULL) * 100)
            const face = <><small>{v}%</small>{g.grade}</>
            return (
              <li key={g.id} style={{ '--v': `${v}%` } as React.CSSProperties}>
                <Link to={`/t/${g.id}`} aria-label={`${tr(g.title)}: ${v}%`}><span>{face}</span><span className="hi" aria-hidden>{face}</span></Link>
              </li>
            )
          })}
        </ol>
      </section>

      {started.length > 0 && (
        <section className="wrap sec" aria-labelledby="tr-h">
          <div className="sec-top"><h2 id="tr-h">{t('navExams')}</h2></div>
          <ul className="rows">
            {started.map((tk) => {
              const ls = lessonsOf(tk)
              const d = ls.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length
              return (
                <li key={tk.id}>
                  <Link to={`/t/${tk.id}`} style={toneVars(toneOf(tk))}><b>{tr(tk.title)}</b><span className="mid"><MasteryBar done={d} total={ls.length} /></span><span className="end">{t('lessonsDone', { d, n: ls.length })}</span></Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {p.exams.length > 0 && (
        <section className="wrap sec" aria-labelledby="ex-h">
          <h2 id="ex-h" style={{ marginBottom: 24 }}>{t('examResult')}</h2>
          <ul className="plain-list">
            {[...p.exams].reverse().slice(0, 10).map((e) => (
              <li key={e.at}><span>{tr(trackById(e.trackId)?.title ?? e.trackId)} <span className="muted small">{new Date(e.at).toLocaleDateString()}</span></span><b>{e.score} / {e.max}</b></li>
            ))}
          </ul>
        </section>
      )}

      <div className="wrap sec" style={{ display: 'grid', gap: 40, justifyItems: 'start' }}>
        <ProfileCard />
        <button className="btn btn-danger" onClick={() => { if (confirm(t('resetConfirm'))) resetProgress() }}>{t('resetProgress')}</button>
      </div>
    </>
  )
}
