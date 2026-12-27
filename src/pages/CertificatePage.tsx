import { Link, useParams } from 'react-router-dom'
import { lessonsOf, trackById } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { NotFound } from './NotFound'

/** Chop etiladigan sertifikat (ProStudent’dagi sertifikat g‘oyasi; hozircha server tekshiruvisiz). */
export function CertificatePage() {
  const { trackId } = useParams()
  const track = trackById(trackId ?? '')
  const { t, tr } = useLang()
  const p = useProgress()
  if (!track) return <NotFound />
  const ls = lessonsOf(track)
  const earned = ls.every((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2)
  const last = Math.max(...ls.map((l) => p.lessons[l.id]?.updatedAt ?? 0))

  if (!earned || !p.profile.name) {
    return (
      <section className="wrap empty">
        <p>{!earned ? t('certLocked') : t('certNeedName')}</p>
        <Link to={!earned ? `/t/${track.id}` : '/progress'} className="btn btn-primary">{!earned ? tr(track.title) : t('profile')}</Link>
      </section>
    )
  }
  return (
    <div className="wrap">
      <div className="cert-actions no-print">
        <Link to={`/t/${track.id}`}>{tr(track.title)}</Link>
        <button className="btn btn-primary" onClick={() => window.print()}>{t('certPrint')}</button>
      </div>
      <article className="cert">
        <p className="cert-brand">ZIS-math, Zafar International School</p>
        <h1>{t('certificate')}</h1>
        <p className="cert-name">{p.profile.name}</p>
        <p>{t('certBody')}</p>
        <p className="cert-track">{tr(track.title)}</p>
        <p className="muted">{new Date(last).toLocaleDateString()}</p>
        <p className="muted small">{t('certNote')}</p>
      </article>
    </div>
  )
}
