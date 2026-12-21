import { useState } from 'react'
import { Link } from 'react-router-dom'
import { lessonIndex } from '../content'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/types'

/** Scrolltide “Noemi Keys”: 3D klaviatura, har tugma ulkan sarlavhadagi so‘zni almashtiradi va mavzu darsiga olib boradi. */
const KEYS: { sym: string; lesson: string; word: Record<Lang, string> }[] = [
  { sym: '+', lesson: 'g2-add-100', word: { uz: 'qo‘sh', ru: 'сложи', en: 'add' } },
  { sym: '−', lesson: 'g1-add-10', word: { uz: 'ayir', ru: 'вычти', en: 'subtract' } },
  { sym: '×', lesson: 'g3-mult-6-9', word: { uz: 'ko‘paytir', ru: 'умножь', en: 'multiply' } },
  { sym: '÷', lesson: 'g6-proportion', word: { uz: 'bo‘l', ru: 'раздели', en: 'divide' } },
  { sym: 'x²', lesson: 'a8-quadratic', word: { uz: 'kvadrat', ru: 'квадрат', en: 'square' } },
  { sym: '√', lesson: 'a8-sqrt', word: { uz: 'ildiz', ru: 'корень', en: 'root' } },
  { sym: 'π', lesson: 'g9-circle', word: { uz: 'aylana', ru: 'окружность', en: 'circle' } },
  { sym: '∫', lesson: 'a11-integral', word: { uz: 'integral', ru: 'интеграл', en: 'integrate' } },
]

export function KeysHero() {
  const { t, tr, lang } = useLang()
  const [i, setI] = useState(0)
  const k = KEYS[i]
  const ref = lessonIndex.get(k.lesson)
  const word = k.word[lang]
  return (
    <div className="keys">
      <div className="keys-board-wrap" aria-hidden>
        <div className="keys-board">
          {KEYS.map((x, j) => <span key={x.sym} className={`keys-cap${j === i ? ' is-on' : ''}`}>{x.sym}</span>)}
        </div>
      </div>
      <div className="keys-copy">
        <span className="mono">— {t('keysLead')}</span>
        <p key={word} className={`keys-word${word.length > 7 ? ' is-long' : ''}`}>{word}<span>.</span></p>
        {ref && <p className="keys-lesson">{tr(ref.track.title)}: <b>{tr(ref.lesson.title)}</b></p>}
        <div className="keys-row" role="group" aria-label={t('keysTitle')}>
          {KEYS.map((x, j) => (
            <button key={x.sym} type="button" className="key" aria-pressed={j === i} onClick={() => setI(j)} aria-label={x.word[lang]}>{x.sym}</button>
          ))}
          {ref && <Link to={`/l/${ref.lesson.id}`} className="btn btn-primary">{t('keysGo')} →</Link>}
        </div>
      </div>
    </div>
  )
}
