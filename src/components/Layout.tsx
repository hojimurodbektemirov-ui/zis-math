import { useEffect, useState } from 'react'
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
  // Ichki sahifalar uchun 3 ta dizayn yo‘nalishi (tanlov uchun ko‘rinish). Bosh sahifa o‘zgarmaydi.
  const [skin, setSkin] = useState(() => localStorage.getItem('zis-math:skin') || 'a')
  const home = pathname === '/'
  useEffect(() => {
    localStorage.setItem('zis-math:skin', skin)
    if (home) delete document.documentElement.dataset.skin
    else document.documentElement.dataset.skin = skin
  }, [skin, home])
  return (
    <>
      <a className="skip" href="#main">Asosiy qismga o‘tish</a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand" aria-label="ZIS-math">
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden className="brand-mark">
              <rect x="1" y="1" width="30" height="30" fill="var(--leaf)" stroke="var(--rule)" strokeWidth="2" />
              <path d="M9 11h14M16 7v8M9 24l14-6" stroke="#fff" strokeWidth="2.6" strokeLinecap="square" />
            </svg>
            <span>ZIS<b>—math</b></span>
          </Link>
          <nav className="mainnav" aria-label="Asosiy">
            <NavLink to="/" end>{t('navHome')}</NavLink>
            <NavLink to="/olimpiada"><span className="nav-dot" aria-hidden />{t('navOlympiad')}</NavLink>
            <NavLink to="/atlas">{t('navAtlas')}</NavLink>
            <NavLink to="/progress">{t('navProgress')}</NavLink>
            <NavLink to="/ustoz">{t('navTeacher')}</NavLink>
          </nav>
          <div className="topbar-meta">
            {p.streak.count > 0 && <span className="chip chip-sun" title={t('streak', { n: p.streak.count })}>{t('streak', { n: p.streak.count })}</span>}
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
        {/* Sahifa almashganda kontent yumshoq paydo bo‘ladi, plakat sarlavhasi “ochiladi” */}
        <div key={pathname} className={pathname === '/' ? 'route route-home' : 'route'}>
          <Outlet />
        </div>
      </main>
      <Footer />
      {!home && (
        <div className="skin-pick" role="group" aria-label="Dizayn yo‘nalishi">
          <span className="mono">Dizayn</span>
          {[['a', 'A · Yorug‘'], ['b', 'B · Tungi'], ['c', 'C · Daftar']].map(([id, label]) => (
            <button key={id} aria-pressed={skin === id} onClick={() => setSkin(id)}>{label}</button>
          ))}
        </div>
      )}
    </>
  )
}
