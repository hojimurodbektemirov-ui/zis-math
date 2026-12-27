import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { examTracks, gradeTracks, lessonsOf, olympiadTracks } from '../content'
import { ExperimentView } from '../lenta/Experiment'
import { experiments } from '../lenta/experiments'
import { useLang } from '../lib/i18n'
import { isCalm } from '../lib/theme'
import { toneOf, toneVars } from '../lib/tone'

/** Tajribalar lentasi: har surishda bitta tajriba, oxirida hamma mavzular. */
export function LabPage() {
  const { t, tr } = useLang()
  const [q] = useSearchParams()
  const feed = useRef<HTMLDivElement>(null)
  const [cur, setCur] = useState(0)
  const [ok, setOk] = useState<Record<string, boolean>>({})
  const total = experiments.length
  const go = (i: number, smooth = true) => feed.current?.children[i]?.scrollIntoView({ behavior: smooth && !isCalm() ? 'smooth' : 'auto', block: 'start' })

  const from = q.get('e')
  useEffect(() => { const i = experiments.findIndex((e) => e.id === from); if (i > 0) feed.current?.children[i].scrollIntoView({ block: 'start' }) }, [from])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, a')) return
      const d = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : 0
      if (!d) return
      e.preventDefault()
      go(Math.max(0, Math.min(total, cur + d)))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [cur, total])

  return (
    <>
      <div className="feed" ref={feed} onScroll={(e) => { const el = e.currentTarget, i = Math.min(total, Math.round(el.scrollTop / el.clientHeight)); if (i !== cur) setCur(i) }}>
        {experiments.map((e, i) => (
          <ExperimentView key={e.id} exp={e} first={i === 0} tag={`${t('grade', { n: e.grade })}, ${t('labOf', { i: i + 1, n: total })}`}
            onNext={() => go(i + 1)} onDone={() => setOk((o) => ({ ...o, [e.id]: true }))} />
        ))}
        <section className="topics" aria-labelledby="all-h">
          <div className="wrap">
            <h2 id="all-h">{t('labTopics')}</h2>
            <ul className="topic-grid">
              {gradeTracks.map((g) => (
                <li key={g.id}><Link className="tone" style={toneVars(toneOf(g))} to={`/t/${g.id}`} aria-label={tr(g.title)}><b>{g.grade}</b><span>{tr(lessonsOf(g)[0].title)}</span></Link></li>
              ))}
              {[...olympiadTracks, ...examTracks].map((x, i) => (
                <li key={x.id} className={i ? 'is-wide' : ''}><Link className="tone" style={toneVars(toneOf(x))} to={`/t/${x.id}`}><b style={i ? undefined : { fontSize: '1.7rem', lineHeight: 1 }}>{tr(x.short)}</b><span>{t('lessons', { n: lessonsOf(x).length })}</span></Link></li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      {cur < total && (
        <nav className="rail" aria-label={t('navLab')} style={{ color: experiments[cur].tone.fg }}>
          {experiments.map((e, i) => (
            <button key={e.id} type="button" className={ok[e.id] ? 'ok' : ''} aria-current={i === cur} aria-label={tr(e.title)} title={tr(e.title)} onClick={() => go(i)}><i /></button>
          ))}
        </nav>
      )}
    </>
  )
}
