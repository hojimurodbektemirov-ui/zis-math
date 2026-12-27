import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { isCorrect } from '../lib/check'
import { useLang } from '../lib/i18n'
import { buildSession } from '../lib/session'
import type { Exercise, ExerciseSource } from '../lib/types'
import { FigureView } from './FigureView'
import { Keypad } from './Keypad'
import { MathText } from './MathText'

type Status = 'idle' | 'retry' | 'correct' | 'wrong'

export function ExerciseCard({
  ex, index, total, onResolved, autoFocus = true,
}: { ex: Exercise; index: number; total: number; onResolved: (firstTry: boolean, correct: boolean) => void; autoFocus?: boolean }) {
  const { t } = useLang()
  const [value, setValue] = useState('')
  const [picked, setPicked] = useState<number | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [hints, setHints] = useState(0)
  const [showSol, setShowSol] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [pad, setPad] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches)
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const done = status === 'correct' || status === 'wrong'

  useEffect(() => { if (autoFocus) inputRef.current?.focus() }, [autoFocus])

  const canCheck = ex.kind === 'choice' ? picked !== null : value.trim() !== ''
  function check() {
    if (!canCheck || done) return
    const ok = isCorrect(ex, ex.kind === 'choice' ? picked! : value)
    const n = attempts + 1
    setAttempts(n)
    if (ok) { setStatus('correct'); onResolved(n === 1, true) }
    else if (n === 1) setStatus('retry')
    else { setStatus('wrong'); setShowSol(true); onResolved(false, false) }
  }

  return (
    <article className={`exercise is-${status}`} aria-live="polite">
      {total > 1 && <p className="exercise-count">{t('problemOf', { i: index + 1, n: total })}</p>}
      <MathText as="div" className="exercise-prompt" text={ex.prompt} />
      {ex.figure && <FigureView fig={ex.figure} />}

      <form className="answer" onSubmit={(e) => { e.preventDefault(); check() }}>
        {ex.kind === 'choice' ? (
          <div className="choices" role="radiogroup" aria-label={t('yourAnswer')}>
            {ex.choices.map((c, i) => {
              const state = done && i === ex.answer ? 'is-answer' : picked === i ? 'is-picked' : ''
              return (
                <button type="button" role="radio" aria-checked={picked === i} key={i} disabled={done}
                  className={`choice ${state}`} onClick={() => { setPicked(i); if (status === 'retry') setStatus('idle') }}>
                  <span className="choice-letter">{'ABCD'[i]}</span>
                  <MathText text={c} />
                </button>
              )
            })}
          </div>
        ) : (
          <div className="input-row">
            <label htmlFor={id} className="input-label">
              {ex.label ? <MathText text={ex.label} /> : t('yourAnswer')}
            </label>
            <input id={id} ref={inputRef} value={value} disabled={done} inputMode="decimal" autoComplete="off"
              onChange={(e) => { setValue(e.target.value); if (status === 'retry') setStatus('idle') }}
              aria-describedby={`${id}-h`} />
            {ex.unit && <span className="input-unit">{ex.unit}</span>}
            <small id={`${id}-h`} className="muted">{t('answerHint')}
              {!done && <button type="button" className="pad-toggle" aria-expanded={pad} onClick={() => setPad(!pad)}>{pad ? t('keypadHide') : t('keypad')}</button>}
            </small>
            {pad && !done && <Keypad value={value} disabled={done} onChange={(v) => { setValue(v); if (status === 'retry') setStatus('idle') }} />}
          </div>
        )}

        <div className="answer-actions">
          {!done && <button type="submit" className="btn btn-primary" disabled={!canCheck}>{t('check')}</button>}
          {!done && ex.hints && hints < ex.hints.length && (
            <button type="button" className="btn btn-quiet" onClick={() => setHints(hints + 1)}>
              {hints === 0 ? t('hint') : t('moreHint')}
            </button>
          )}
          {done && !showSol && (
            <button type="button" className="btn btn-quiet" onClick={() => setShowSol(true)}>{t('showSteps')}</button>
          )}
        </div>
      </form>

      {status === 'retry' && <p className="feedback feedback-retry">{t('tryAgain')}</p>}
      {status === 'correct' && <p className="feedback feedback-ok">{t('correct')}</p>}
      {status === 'wrong' && <p className="feedback feedback-bad">{t('wrong')}</p>}

      {hints > 0 && ex.hints && (
        <ol className="hints">
          {ex.hints.slice(0, hints).map((h, i) => <MathText as="li" key={i} text={h} />)}
        </ol>
      )}
      {showSol && (
        <div className="solution">
          <h4>{t('showSteps')}</h4>
          <ol>{ex.solution.map((s, i) => <MathText as="li" key={i} text={s} />)}</ol>
        </div>
      )}
    </article>
  )
}

export function PracticeSession({
  sources, size, onFinish, onExit,
}: { sources: ExerciseSource[]; size: number; onFinish: (correct: number, total: number) => void; onExit: () => void }) {
  const { t } = useLang()
  const [seed, setSeed] = useState(() => Date.now())
  const items = useMemo(() => buildSession(sources, size, seed), [sources, size, seed])
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<(boolean | null)[]>([])
  const [finished, setFinished] = useState(false)
  const resolved = results[idx] !== undefined && results[idx] !== null
  const correct = results.filter(Boolean).length

  function resolve(ok: boolean) {
    setResults((r) => { const c = r.slice(); c[idx] = ok; return c })
  }
  function next() {
    if (idx + 1 >= items.length) {
      setFinished(true)
      onFinish(results.filter(Boolean).length, items.length)
    } else setIdx(idx + 1)
  }
  function restart() { setSeed(Date.now()); setIdx(0); setResults([]); setFinished(false) }

  if (finished) {
    const pct = Math.round((correct / items.length) * 100)
    return (
      <section className="session-done">
        <h3>{t('sessionDone')}</h3>
        <p className="big-score">{pct}%</p>
        <p>{t('score', { c: correct, n: items.length })}</p>
        <p className="muted">{t('masteryRule')}</p>
        <div className="answer-actions">
          <button className="btn btn-primary" onClick={restart}>{t('again')}</button>
          <button className="btn btn-quiet" onClick={onExit}>{t('backToTrack')}</button>
        </div>
      </section>
    )
  }

  return (
    <section className="session">
      <ol className="dots" aria-hidden>
        {items.map((_, i) => (
          <li key={i} className={results[i] === true ? 'ok' : results[i] === false ? 'bad' : i === idx ? 'now' : ''} />
        ))}
      </ol>
      <ExerciseCard key={`${seed}-${idx}`} ex={items[idx]} index={idx} total={items.length} onResolved={resolve} />
      {resolved && (
        <div className="next-row">
          <button className="btn btn-primary" onClick={next} autoFocus>
            {idx + 1 >= items.length ? t('finish') : t('next')}
          </button>
        </div>
      )}
    </section>
  )
}
