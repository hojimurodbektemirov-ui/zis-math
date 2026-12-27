import { Link } from 'react-router-dom'
import zisLogo from '../assets/zis-school.webp'
import zisEnglishLogo from '../assets/zis-english.svg'
import proStudentLogo from '../assets/prostudent.svg'
import { examTracks } from '../content'
import { useLang } from '../lib/i18n'

/** Hamkorlar: logotipni bosish o‘sha saytni yangi oynada ochadi. */
const partners = [
  { name: 'Zafar International School', href: 'https://zafar-school.uz/', logo: zisLogo, wide: true },
  { name: 'ZIS English', href: 'https://xojimurodbektemirov.uz/zis-english/', logo: zisEnglishLogo },
  { name: 'ZIS ProStudent', href: 'https://prostudent.uz/', logo: proStudentLogo },
]

export function ItMark() {
  return (
    <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#0F4037" />
      <path d="M23 21 12 32l11 11M41 21l11 11-11 11" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 16 28 48" stroke="#2EB540" strokeWidth="5.5" strokeLinecap="round" />
    </svg>
  )
}

export function Footer() {
  const { t, tr } = useLang()
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="foot-nav">
          <p>ZIS-math</p>
          <nav aria-labelledby="f1">
            <h2 id="f1">{t('footLearn')}</h2>
            <ul>
              <li><Link to="/">{t('navCity')}</Link></li>
              <li><Link to="/tajriba">{t('navLab')}</Link></li>
              <li><Link to="/bellashuv">{t('navDuel')}</Link></li>
              <li><Link to="/atlas">{t('atlasTag')}</Link></li>
            </ul>
          </nav>
          <nav aria-labelledby="f2">
            <h2 id="f2">{t('navExams')}</h2>
            <ul>
              <li><Link to="/olimpiada">{t('navOlympiad')}, IRN</Link></li>
              {examTracks.map((x) => <li key={x.id}><Link to={`/t/${x.id}`}>{tr(x.title)}</Link></li>)}
            </ul>
          </nav>
          <nav aria-labelledby="f3">
            <h2 id="f3">{t('footMore')}</h2>
            <ul>
              <li><Link to="/progress">{t('navProgress')}</Link></li>
              <li><Link to="/ustoz">{t('navTeacher')}</Link></li>
            </ul>
          </nav>
        </div>
        <div className="foot-end">
          <div className="partner-logos" role="group" aria-label={t('partners')}>
            {partners.map((p) => (
              <a key={p.name} href={p.href} target="_blank" rel="noopener" title={p.name} className="plogo">
                <img src={p.logo} alt={p.wide ? p.name : ''} />
                {!p.wide && <span>{p.name}</span>}
              </a>
            ))}
          </div>
          <span className="dev-by"><ItMark /><span><small>{t('developedBy')}</small><b>ZIS IT Department</b></span></span>
        </div>
        <p className="foot-note">© {new Date().getFullYear()} ZIS-math. {t('rights')} {t('savedLocally')}</p>
      </div>
    </footer>
  )
}
