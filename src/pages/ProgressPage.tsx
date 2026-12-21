import { Link } from 'react-router-dom'
import { MasteryBar, MasteryChip } from '../components/Mastery'
import { Poster } from '../components/Olympiad'
import { ProfileCard } from '../components/ProfileCard'
import { allTracks, lessonIndex, lessonsOf, trackById } from '../content'
import { useLang } from '../lib/i18n'
import { resetProgress, useProgress } from '../lib/progress'

export function ProgressPage() {
  const { t, tr } = useLang()
  const p = useProgress()
  const started = allTracks.filter((tk) => lessonsOf(tk).some((l) => p.lessons[l.id]))
  const mistakes = Object.entries(p.mistakes).sort((a, b) => b[1] - a[1]).map(([id]) => lessonIndex.get(id)).filter(Boolean)

  return (
    <>
      <Poster size="md" tag={`${p.profile.name || t('profile')} · ${t('xp', { n: p.xp })}`} title={t('navProgress')}
        side={<span className="poster-num poster-num-sm" aria-hidden>{p.xp}<small>XP</small></span>}>
        <p className="poster-lead">{t('lessonsDone', { d: Object.values(p.lessons).filter((l) => l.mastery >= 2).length, n: allTracks.reduce((a, tk) => a + lessonsOf(tk).length, 0) })}</p>
      </Poster>
      <ProfileCard />
      <div className="stats">
        <div><b>{p.xp}</b><span>XP</span></div>
        <div><b>{p.streak.count}</b><span>{t('streak', { n: '' }).trim()}</span></div>
        <div><b>{Object.values(p.lessons).filter((l) => l.mastery >= 2).length}</b><span>{t('mastery2')}</span></div>
        <div><b>{p.exams.length}</b><span>{t('examResult')}</span></div>
      </div>

      <section className="section">
        <h2>{t('review')}</h2>
        {mistakes.length === 0 ? <p className="muted">{t('reviewEmpty')}</p> : (
          <ul className="lesson-list">
            {mistakes.map((m) => (
              <li key={m!.lesson.id}>
                <Link to={`/l/${m!.lesson.id}`} className="lesson-row">
                  <span className="lesson-main"><strong>{tr(m!.lesson.title)}</strong><span className="muted">{tr(m!.track.title)}</span></span>
                  <MasteryChip level={p.lessons[m!.lesson.id]?.mastery ?? 0} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="section">
        <h2>{t('navTracks')}</h2>
        {started.length === 0 ? (
          <div className="empty">
            <p>{t('progressEmpty')}</p>
            <Link to="/#grades" className="btn btn-primary">{t('pickGrade')}</Link>
          </div>
        ) : (
          <ul className="lesson-list">
            {started.map((tk) => {
              const ls = lessonsOf(tk)
              const d = ls.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length
              return (
                <li key={tk.id}>
                  <Link to={`/t/${tk.id}`} className="lesson-row">
                    <span className="lesson-main"><strong>{tr(tk.title)}</strong><span className="small muted">{t('lessonsDone', { d, n: ls.length })}</span></span>
                    <span className="lesson-meta" style={{ minWidth: 140 }}><MasteryBar done={d} total={ls.length} /></span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {p.exams.length > 0 && (
        <section className="section">
          <h2>{t('examResult')}</h2>
          <ul className="plain-list">
            {[...p.exams].reverse().slice(0, 10).map((e) => (
              <li key={e.at}>{tr(trackById(e.trackId)?.title ?? e.trackId)} — <b>{e.score} / {e.max}</b> <span className="muted small">{new Date(e.at).toLocaleDateString()}</span></li>
            ))}
          </ul>
        </section>
      )}

      <button className="btn btn-danger" onClick={() => { if (confirm(t('resetConfirm'))) resetProgress() }}>{t('resetProgress')}</button>
    </>
  )
}
