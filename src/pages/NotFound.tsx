import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'

export function NotFound() {
  const { t } = useLang()
  return (
    <section className="wrap empty">
      <h1>{t('notFound')}</h1>
      <Link to="/" className="btn btn-primary">{t('navHome')}</Link>
    </section>
  )
}
