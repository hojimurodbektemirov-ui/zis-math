import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { lessonsOf, olympiadTracks } from '../content'
import { useLang } from '../lib/i18n'
import { seeded } from '../lib/rng'
import { instantiate } from '../lib/session'
import { ExerciseCard } from './Practice'

/** AoPS va Brilliant’dagi “kun masalasi”: sana bo‘yicha tanlanadi, hamma o‘quvchida bir xil. */
export function DailyProblem() {
  const { t, tr } = useLang()
  const { ex, ref } = useMemo(() => {
    const d = new Date()
    const day = d.getFullYear() * 1000 + Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5)
    const pool = olympiadTracks.flatMap((track) => lessonsOf(track).map((lesson) => ({ lesson, track })))
    const rng = seeded(day)
    const ref = pool[Math.floor(rng() * pool.length)]
    return { ex: instantiate(ref.lesson.practice[Math.floor(rng() * ref.lesson.practice.length)], rng), ref }
  }, [])
  return (
    <section className="oly-day" aria-labelledby="day-h">
      <div>
        <h2 id="day-h">{t('dailyOly')}</h2>
        <p className="lead">{t('dailyOlyNote')}</p>
        <Link to={`/l/${ref.lesson.id}`}>{tr(ref.lesson.title)}</Link>
      </div>
      <div className="panel"><ExerciseCard ex={ex} index={0} total={1} onResolved={() => {}} autoFocus={false} /></div>
    </section>
  )
}
