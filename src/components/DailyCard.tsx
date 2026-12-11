import { useLang } from '../lib/i18n'
import { claimDaily, dailyStatus, useProgress } from '../lib/progress'

/** ProStudent’dagi kunlik kirish mukofoti: n-kun → n×10 XP, 30 kunlik yo‘l. */
export function DailyCard() {
  const { t } = useLang()
  const p = useProgress()
  const d = dailyStatus(p)
  return (
    <section className="daily" aria-labelledby="daily-h">
      <div className="daily-head">
        <h2 id="daily-h">{t('dailyTitle')}</h2>
        {d.claimed
          ? <p className="small">{t('dailyClaimed', { n: d.xp, m: d.nextXp })}</p>
          : <button className="btn btn-sun" onClick={claimDaily}>{t('dailyClaim', { n: d.xp })}</button>}
      </div>
      <ol className="daily-track" aria-label="30">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((k) => {
          const st = k < d.day || (k === d.day && d.claimed) ? 'done' : k === d.day ? 'now' : ''
          return <li key={k} className={st} title={`${k}: +${k * 10} XP`}>{k}</li>
        })}
      </ol>
      <p className="muted small">{t('dailyRule')}</p>
    </section>
  )
}
