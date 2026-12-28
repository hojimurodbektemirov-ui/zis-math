import { useEffect, useRef, type CSSProperties } from 'react'
import { useLang } from '../lib/i18n'
import type { Lesson } from '../lib/types'
import { MathText } from './MathText'

/** “Sinfda ko‘rsatish” (ProStudent’dan): darsni proyektorga katta shriftda, to‘liq ekranda chiqarish. */
export function Projector({ lesson, title, tone, onClose }: { lesson: Lesson; title: string; tone: CSSProperties; onClose: () => void }) {
  const { t } = useLang()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    el?.focus()
    el?.requestFullscreen?.().catch(() => { /* to‘liq ekran ruxsat etilmasa, oyna baribir ochiladi */ })
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    const onFs = () => { if (!document.fullscreenElement) onClose() }
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFs)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [onClose])
  return (
    <div className="projector" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}>
      <button className="btn btn-quiet projector-close" onClick={onClose}>{t('projectorClose')}</button>
      <h1>{title}</h1>
      {lesson.theory.map((b, k) => {
        if (b.type === 'text') return <MathText key={k} as="p" text={b.body} />
        if (b.type === 'rule') return <div key={k} className="rule tone" style={tone}>{b.title && <h3>{b.title}</h3>}<MathText as="div" className="rule-body" text={b.body} /></div>
        if (b.type === 'example') return (
          <div key={k} className="example" style={tone}>
            <h3>{b.title ?? t('example')}</h3>
            <MathText as="p" text={b.problem} />
            <ol>{b.steps.map((s, j) => <MathText key={j} as="li" text={s} />)}</ol>
          </div>
        )
        return null
      })}
    </div>
  )
}
