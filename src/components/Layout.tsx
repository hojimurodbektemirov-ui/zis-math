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

export function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#1f48c4" />
      <path d="M9 10.5h14M16 6v9M9 24l14-6" stroke="#ffc928" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  )
}

export function Layout() {
  const { t, lang, setLang } = useLang()
  const p = useProgress()
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  useEffect(() => { window.scrollTo(0, 0); setMenu(false) }, [pathname])
  useEffect(() => {
    if (!menu) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    const wide = window.matchMedia('(min-width: 1101px)')
    const shut = () => setMenu(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    wide.addEventListener('change', shut)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', key)
      wide.removeEventListener('change', shut)
    }
  }, [menu])

  const links = (
    <>
      <NavLink to="/" end>{t('navCity')}</NavLink>
      <NavLink to="/tajriba">{t('navLab')}</NavLink>
      <NavLink to="/bellashuv">{t('navDuel')}</NavLink>
      <NavLink to="/olimpiada">{t('navOlympiad')}</NavLink>
      <NavLink to="/progress">{t('navProgress')}</NavLink>
      {import.meta.env.VITE_SCHOOL && <NavLink to="/maktab">{t('navSchool')}</NavLink>}
    </>
  )
  const lings = (
    <div className="seg" role="group" aria-label={t('language')}>
      {langs.map((l) => <button key={l.id} type="button" aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.label}</button>)}
    </div>
  )
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>{t('skip')}</a>
      <header className="topbar">
        <div className="topbar-in">
          <Link to="/" className="brand"><BrandMark />ZIS-math</Link>
          <nav className="nav" aria-label={t('menu')}>{links}</nav>
          <div className="top-end">
            <Link to="/progress" className="me" title={p.profile.name || t('profile')}>
              <Avatar emoji={p.profile.emoji} color={p.profile.color} size={32} />
              {t('xp', { n: p.xp })}
            </Link>
            <ThemeSwitch />
            {lings}
            <button type="button" className="burger" aria-expanded={menu} aria-label={menu ? t('close') : t('menu')} onClick={() => setMenu(!menu)}>
              <svg viewBox="0 0 24 24" aria-hidden><path d={menu ? 'M5 5l14 14M19 5L5 19' : 'M3 7h18M3 12h18M3 17h18'} /></svg>
            </button>
          </div>
        </div>
      </header>
      {menu && (
        <div className="sheet">
          <nav aria-label={t('menu')} onClick={() => setMenu(false)}>{links}</nav>
          <div className="sheet-row">{lings}<ThemeSwitch /></div>
        </div>
      )}
      <main id="main" tabIndex={-1} style={{ outline: 'none' }}><Outlet /></main>
      {pathname !== '/tajriba' && <Footer />}
    </>
  )
}
