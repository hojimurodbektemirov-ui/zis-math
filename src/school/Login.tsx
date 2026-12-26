import { useState } from 'react'
import { post, type User } from './api'
import { Field, Notice, useForm, usePageTitle } from './ui'

export function Login({ onIn, note }: { onIn: (u: User) => void; note?: string }) {
  usePageTitle('Kirish')
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const f = useForm(async () => {
    if (!login.trim() || !password) throw new Error('Login va parolni yozing.')
    onIn((await post<{ user: User }>('/login', { login: login.trim(), password })).user)
  })
  return (
    <div className="s-center">
      <form className="s-card s-gate" onSubmit={f.onSubmit} noValidate>
        <h1>Maktab platformasiga kirish</h1>
        <p className="muted">Login va parolni maktab beradi. Parol esingizdan chiqqan bo‘lsa, administratorga ayting.</p>
        {note && !f.error && <Notice>{note}</Notice>}
        {f.error && <Notice kind="bad">{f.error}</Notice>}
        <Field label="Login"><input className="text-input" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus value={login} onChange={(e) => setLogin(e.target.value)} /></Field>
        <Field label="Parol"><input className="text-input" type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <button className="btn btn-primary" disabled={f.busy}>Kirish</button>
      </form>
    </div>
  )
}

export function PasswordForm({ first, onDone }: { first: boolean; onDone: () => void }) {
  usePageTitle('Parolni almashtirish')
  const [v, set] = useState({ old: '', next: '', again: '' })
  const f = useForm(async () => {
    if (v.next.length < 8) throw new Error('Yangi parol kamida 8 ta belgidan iborat bo‘lsin.')
    if (v.next !== v.again) throw new Error('Yangi parol ikki joyda bir xil emas. Qaytadan yozing.')
    await post('/password', { old: v.old, next: v.next })
    onDone()
  })
  const input = (k: keyof typeof v, ac: string) => <input className="text-input" type="password" autoComplete={ac} value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} />
  return (
    <form className={first ? 's-card s-gate' : 's-form'} onSubmit={f.onSubmit} noValidate>
      {first && <><h1>Yangi parol o‘ylab toping</h1><p className="muted">Maktab bergan parol vaqtinchalik. O‘zingizniki bilan almashtiring va uni hech kimga aytmang.</p></>}
      {f.error && <Notice kind="bad">{f.error}</Notice>}
      <Field label={first ? 'Maktab bergan parol' : 'Hozirgi parol'}>{input('old', 'current-password')}</Field>
      <Field label="Yangi parol" hint="Kamida 8 ta belgi">{input('next', 'new-password')}</Field>
      <Field label="Yangi parol, yana bir marta">{input('again', 'new-password')}</Field>
      <button className="btn btn-primary" disabled={f.busy}>Parolni saqlash</button>
    </form>
  )
}
