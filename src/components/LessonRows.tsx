import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import type { Lesson } from '../lib/types'
import { MasteryChip } from './Mastery'
import { MathText } from './MathText'

/** Darslar ro‘yxati: katta nom, qisqa izoh, daqiqa va o‘zlashtirish darajasi. */
export function LessonRows({ lessons, style }: { lessons: Lesson[]; style?: CSSProperties }) {
  const { t, tr } = useLang()
  const p = useProgress()
  return (
    <ul className="rows" style={style}>
      {lessons.map((l) => (
        <li key={l.id}>
          <Link to={`/l/${l.id}`}>
            <b>{tr(l.title)}</b>
            <MathText className="mid muted" text={tr(l.summary)} />
            <span className="end">
              <span className="small">{t('minutes', { n: l.minutes })}</span>
              <MasteryChip level={p.lessons[l.id]?.mastery ?? 0} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
