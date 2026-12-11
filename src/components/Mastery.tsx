import { useLang } from '../lib/i18n'

export function MasteryChip({ level }: { level: 0 | 1 | 2 | 3 }) {
  const { t } = useLang()
  const label = t((['mastery0', 'mastery1', 'mastery2', 'mastery3'] as const)[level])
  return (
    <span className={`mastery m${level}`}>
      <span className="mastery-cells" aria-hidden>
        {[1, 2, 3].map((i) => <i key={i} className={i <= level ? 'on' : ''} />)}
      </span>
      {label}
    </span>
  )
}

export function MasteryBar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="mbar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}
