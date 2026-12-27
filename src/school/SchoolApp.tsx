import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ThemeSwitch } from '../components/ThemeSwitch'
import { AuditPage, BackupsPage, UsersPage } from './admin'
import { get, isOffline, post, setUnauthorized, type Role, type User } from './api'
import { ContestPlay } from './ContestPlay'
import { ExamRunner } from './ExamRunner'
import { QuestionsPage, TopicsPage } from './head'
import { ImportPage } from './Import'
import { Login, PasswordForm } from './Login'
import { SessionContext, type Session } from './session'
import { ProblemsPage } from './Problems'
import { ContestReview, LecturePage, PracticePage, ResultPage, StudentHome, StudentTopics } from './student'
import { ClassPage, ExamDetail, ExamList, ExamNew } from './teacher'
import { ContestHost, ContestList, ContestNew } from './teacherContest'
import { Act, Dialog, Empty, Loading } from './ui'
import { WeekPage } from './Week'
import './school.css'

const NAV: Record<Role, [string, string][]> = {
  student: [['', 'Bosh sahifa'], ['mavzular', 'Mavzular'], ['masalalar', 'Masalalar']],
  teacher: [['', 'Imtihonlar'], ['musobaqalar', 'Musobaqalar'], ['sinf', 'Sinflar'], ['masalalar', 'Masalalar']],
  head: [['', 'Imtihonlar'], ['musobaqalar', 'Musobaqalar'], ['sinf', 'Sinflar'], ['masalalar', 'Masalalar'], ['savollar', 'Savollar']],
  admin: [['', 'Foydalanuvchilar'], ['zaxira', 'Zaxira nusxalar'], ['jurnal', 'Jurnal']],
}
export const ROLE_NAME: Record<Role, string> = { student: 'O‘quvchi', teacher: 'O‘qituvchi', head: 'Bosh o‘qituvchi', admin: 'Administrator' }
const LAST = 'zis-maktab:oxirgi'

export default function SchoolApp() {
  const [state, setState] = useState<{ user: User | null; inSchool: boolean; phase: 'loading' | 'ready' | 'down' }>({ user: null, inSchool: false, phase: 'loading' })
  const [note, setNote] = useState('')
  const [pw, setPw] = useState(false)
  const { pathname } = useLocation()

  const reload = useCallback(async () => {
    try {
      const r = await get<{ user: User | null; inSchool: boolean }>('/me')
      try { if (r.user) localStorage.setItem(LAST, JSON.stringify(r)); else localStorage.removeItem(LAST) } catch { /* xotirasiz ham ishlaydi */ }
      setState({ user: r.user, inSchool: r.inSchool, phase: 'ready' })
    } catch (e) {
      // Imtihon paytida internetsiz sahifa yangilansa: oxirgi kirgan o‘quvchi davom eta olsin
      const saved = isOffline(e) ? localStorage.getItem(LAST) : null
      setState(saved ? { ...JSON.parse(saved), phase: 'ready' } : { user: null, inSchool: false, phase: 'down' })
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.school = ''
    setUnauthorized(() => { setNote('Kirish muddati tugadi. Qaytadan kiring, saqlangan javoblaringiz joyida.'); setState((s) => ({ ...s, user: null })) })
    void reload()
    return () => { delete document.documentElement.dataset.school; setUnauthorized(() => {}) }
  }, [reload])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  const session = useMemo<Session | null>(() => state.user && {
    user: state.user, inSchool: state.inSchool, reload,
    logout: async () => { try { await post('/logout') } catch { /* aloqa bo‘lmasa ham ekrandan chiqadi */ } localStorage.removeItem(LAST); setNote(''); setState((s) => ({ ...s, user: null })) },
  }, [state.user, state.inSchool, reload])

  const u = state.user
  // Imtihon va umumiy ekran menyusiz, butun oynada ochiladi
  const busy = /\/ekran\/\d+$/.test(pathname) || (u?.role === 'student' && /\/imtihon\/\d+$/.test(pathname))
  if (session && u && busy && !u.mustChange) return (
    <SessionContext value={session}><main id="main" className="school is-full">
      <Routes>
        {u.role === 'student' && <Route path="imtihon/:id" element={<ExamRunner />} />}
        {(u.role === 'teacher' || u.role === 'head') && <Route path="ekran/:id" element={<ContestHost />} />}
        <Route path="*" element={<Navigate to="/maktab" replace />} />
      </Routes>
    </main></SessionContext>
  )
  return (
    <div className="school">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }}>Asosiy qismga o‘tish</a>
      <Top user={u?.mustChange ? null : u} onPassword={() => setPw(true)} onLogout={session?.logout} />
      <main id="main" className="s-page" tabIndex={-1}>
        {state.phase === 'loading' ? <Loading /> : state.phase === 'down' ? (
          <div className="s-center"><div className="s-card s-gate"><h1>Maktab serveri javob bermayapti</h1><p>Imtihon, musobaqa va natijalar maktab serverida ishlaydi. Server ulanmagan yoki tarmoqda uzilish bor.</p><div className="s-actions"><Act kind="primary" run={reload}>Qayta urinish</Act><Link className="btn btn-quiet" to="/">Ochiq mashqlarga o‘tish</Link></div></div></div>
        ) : !session || !u ? <Login note={note} onIn={() => { setNote(''); void reload() }} />
          : u.mustChange ? <div className="s-center"><PasswordForm first onDone={() => void reload()} /></div>
          : <SessionContext value={session}><Pages role={u.role} /></SessionContext>}
      </main>
      {pw && <Dialog title="Parolni almashtirish" onClose={() => setPw(false)}><PasswordForm first={false} onDone={() => setPw(false)} /></Dialog>}
    </div>
  )
}

function Top({ user, onPassword, onLogout }: { user: User | null; onPassword?: () => void; onLogout?: () => Promise<void> }) {
  return (
    <header className="s-top">
      <div className="s-top-in">
        <Link to="/maktab" className="s-brand"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden><rect width="32" height="32" rx="8" fill="var(--leaf)" /><path d="M9 11h14M16 7v8M9 24l14-6" stroke="#fff" strokeWidth="2.6" strokeLinecap="square" /></svg>ZIS Matematika</Link>
        {user && <nav className="s-nav" aria-label="Asosiy">{NAV[user.role].map(([to, t]) => <NavLink key={to} to={`/maktab${to && `/${to}`}`} end={!to}>{t}</NavLink>)}</nav>}
        <div className="s-top-end">
          <ThemeSwitch />
          {user ? (
            <details className="s-menu"><summary>{user.lastName} {user.firstName[0]}.<small>{user.className ?? ROLE_NAME[user.role]}</small></summary>
              <div>{onPassword && <button type="button" onClick={onPassword}>Parolni almashtirish</button>}<Link to="/">Ochiq mashqlar</Link><button type="button" onClick={() => void onLogout?.()}>Chiqish</button></div>
            </details>
          ) : <Link to="/" className="s-link">Ochiq mashqlar</Link>}
        </div>
      </div>
    </header>
  )
}

function Pages({ role }: { role: Role }) {
  const none = <Route path="*" element={<Empty title="Bunday sahifa yo‘q"><Link to="/maktab">Bosh sahifaga qaytish</Link></Empty>} />
  if (role === 'student') return (
    <Routes>
      <Route index element={<StudentHome />} />
      <Route path="mavzular" element={<StudentTopics />} />
      <Route path="mavzu/:id" element={<LecturePage />} />
      <Route path="masalalar" element={<ProblemsPage />} />
      <Route path="mashq/:id" element={<PracticePage />} />
      <Route path="natija/:id" element={<ResultPage />} />
      <Route path="musobaqa/:id" element={<ContestPlay />} />
      <Route path="musobaqa/:id/xatolar" element={<ContestReview />} />
      {none}
    </Routes>
  )
  if (role === 'admin') return (
    <Routes>
      <Route index element={<UsersPage />} />
      <Route path="zaxira" element={<BackupsPage />} />
      <Route path="jurnal" element={<AuditPage />} />
      {none}
    </Routes>
  )
  return (
    <Routes>
      <Route index element={<ExamList />} />
      <Route path="yangi-imtihon" element={<ExamNew />} />
      <Route path="imtihon/:id" element={<ExamDetail />} />
      <Route path="musobaqalar" element={<ContestList />} />
      <Route path="yangi-musobaqa" element={<ContestNew />} />
      <Route path="sinf" element={<ClassPage />} />
      <Route path="masalalar" element={<ProblemsPage />} />
      <Route path="hafta" element={<WeekPage />} />
      <Route path="mavzu/:id" element={<LecturePage />} />
      {role === 'head' && <><Route path="savollar" element={<QuestionsPage />} /><Route path="savollar/yuklash" element={<ImportPage />} /><Route path="savollar/mavzular" element={<TopicsPage />} /></>}
      {none}
    </Routes>
  )
}
