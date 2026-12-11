import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'

export function NotFound() {
  const { t } = useLang()
  return (
    <section className="empty">
      <p>{t('notFound')}</p>
      <Link to="/" className="btn btn-primary">{t('navHome')}</Link>
    </section>
  )
}
