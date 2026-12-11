import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import type { Lang } from '../lib/types'
import { Footer } from './Footer'
import { Avatar } from './ProfileCard'
import { ThemeSwitch } from './ThemeSwitch'

const langs: { id: Lang; label: string }[] = [
  { id: 'uz', label: 'O‘zb' },
  { id: 'ru', label: 'Рус' },
  { id: 'en', label: 'Eng' },
]

export function Layout() {
  const { t, lang, setLang } = useLang()
  const p = useProgress()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <a className="skip" href="#main">Asosiy qismga o‘tish</a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="ZIS-math">
            <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
              <path d="M16 2 4 7v8c0 7.5 5 12.5 12 15 7-2.5 12-7.5 12-15V7L16 2Z" fill="var(--sun)" />
              <path d="M10 13h12M16 9v8M11 22l10-5" stroke="#4a1027" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <span>ZIS<b>-math</b></span>
          </Link>
          <nav className="mainnav" aria-label="Asosiy">
            <NavLink to="/" end>{t('navHome')}</NavLink>
            <NavLink to="/progress">{t('navProgress')}</NavLink>
            <NavLink to="/ustoz">{t('navTeacher')}</NavLink>
          </nav>
          <div className="topbar-meta">
            {p.streak.count > 0 && <span className="chip chip-sun" title={t('streak', { n: p.streak.count })}>{p.streak.count} 🔥</span>}
            <Link to="/progress" className="chip chip-user" title={p.profile.name || t('profile')}>
              <Avatar emoji={p.profile.emoji} color={p.profile.color} size={22} />
              {t('xp', { n: p.xp })}
            </Link>
            <ThemeSwitch />
            <div className="lang" role="group" aria-label="Til">
              {langs.map((l) => (
                <button key={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.label}</button>
              ))}
            </div>
          </div>
        </div>
      </header>
      <main id="main" className="page">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
