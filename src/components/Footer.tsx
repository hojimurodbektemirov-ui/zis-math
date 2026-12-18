import zisLogo from '../assets/zis-school.webp'
import zisEnglishLogo from '../assets/zis-english.svg'
import proStudentLogo from '../assets/prostudent.svg'
import { useLang } from '../lib/i18n'

/** Hamkorlar: logotipni bosish o‘sha saytni yangi oynada ochadi. */
const partners = [
  { name: 'Zafar International School', href: 'https://zafar-school.uz/', logo: zisLogo, wide: true },
  { name: 'ZIS English', href: 'https://xojimurodbektemirov.uz/zis-english/', logo: zisEnglishLogo },
  { name: 'ZIS ProStudent', href: 'https://prostudent.uz/', logo: proStudentLogo },
]

export function ItMark() {
  return (
    <svg viewBox="0 0 64 64" width="36" height="36" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#0F4037" />
      <path d="M23 21 12 32l11 11M41 21l11 11-11 11" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 16 28 48" stroke="#2EB540" strokeWidth="5.5" strokeLinecap="round" />
    </svg>
  )
}

export function Footer() {
  const { t } = useLang()
  return (
    <footer className="footer">
      <div className="footer-inner">
        <p className="footer-word" aria-hidden>ZIS<span>—</span>math</p>
        <div className="footer-bottom">
          <nav className="partner-logos" aria-label={t('partners')}>
            {partners.map((p) => (
              <a key={p.name} href={p.href} target="_blank" rel="noopener" title={p.name} className={p.wide ? 'plogo plogo-wide' : 'plogo'}>
                <img src={p.logo} alt={p.wide ? p.name : ''} />
                {!p.wide && <span>{p.name}</span>}
              </a>
            ))}
          </nav>
          <div className="footer-meta">
            <span className="muted small">© {new Date().getFullYear()} ZIS-math. {t('rights')}</span>
            <span className="dev-by"><ItMark /><span><small>{t('developedBy')}</small><b>ZIS IT Department</b></span></span>
          </div>
        </div>
        <p className="muted small footer-note">{t('savedLocally')}</p>
      </div>
    </footer>
  )
}
