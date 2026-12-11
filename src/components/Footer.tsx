import zisLogo from '../assets/zis-school.webp'
import { useLang } from '../lib/i18n'

/** ZIS oilasi: maktab va ZIS IT Department ishlab chiqqan platformalar. */
const partners = [
  { name: 'Zafar International School', href: 'https://zafar-school.uz/', note: { uz: 'Rasmiy sayt', ru: 'Официальный сайт', en: 'Official site' } },
  { name: 'ZIS English', href: 'https://xojimurodbektemirov.uz/zis-english/', note: { uz: 'Ingliz tili: CEFR va IELTS', ru: 'Английский: CEFR и IELTS', en: 'English: CEFR and IELTS' } },
  { name: 'ProStudent', href: 'https://prostudent.uz/', note: { uz: 'Informatika va dasturlash', ru: 'Информатика и программирование', en: 'Computer science and coding' } },
  { name: 'AttestatsiyaPRO', href: 'https://xojimurodbektemirov.uz/attestatsiya/', note: { uz: 'O‘qituvchilar attestatsiyasi', ru: 'Аттестация учителей', en: 'Teacher certification prep' } },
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
  const { t, tr } = useLang()
  return (
    <footer className="footer">
      <div className="footer-inner">
        <nav className="partners" aria-label={t('partners')}>
          <h2 className="partners-h">{t('partners')}</h2>
          <ul>
            {partners.map((p) => (
              <li key={p.name}>
                <a href={p.href} target="_blank" rel="noopener">
                  <strong>{p.name}</strong>
                  <span>{tr(p.note)}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="footer-bottom">
          <div className="footer-brand">
            {/* Maktabning rasmiy logotipi o‘z to‘q yashil fonida — uchala rejimda ham bir xil */}
            <a href="https://zafar-school.uz/" target="_blank" rel="noopener" title="Zafar International School">
              <img src={zisLogo} alt="Zafar International School" width="720" height="166" className="zis-logo" />
            </a>
            <span className="footer-name">ZIS-math</span>
            <span className="muted small">© {new Date().getFullYear()} ZIS-math. {t('rights')}</span>
          </div>
          <a className="dev-by" href="https://prostudent.uz/" target="_blank" rel="noopener" title="ZIS IT Department — prostudent.uz">
            <ItMark />
            <span><small>{t('developedBy')}</small><b>ZIS IT Department</b></span>
          </a>
        </div>
        <p className="muted small footer-note">{t('savedLocally')}</p>
      </div>
    </footer>
  )
}
