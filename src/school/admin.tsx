import { useState } from 'react'
import { post, put, useLoad, type Role } from './api'
import { useSession } from './session'
import { Act, Await, Confirm, Dialog, Empty, Field, Notice, PageHead, Table, useForm, whenText } from './ui'

const ROLE: Record<Role, string> = { student: 'O‘quvchi', teacher: 'O‘qituvchi', head: 'Bosh o‘qituvchi', admin: 'Administrator' }
interface U { id: number; login: string; role: Role; firstName: string; lastName: string; classId: number | null; active: number; mustChange: number; seenAt: number | null; classIds: number[] }
interface C { id: number; grade: number; letter: string; archived: number; students: number }
interface Created { name: string; login: string; password: string }
type Open = { kind: 'user'; u?: U } | { kind: 'bulk' } | { kind: 'class'; c?: C } | { kind: 'reset' } | null
const cname = (c?: C) => (c ? `${c.grade}-${c.letter}` : '')

export function UsersPage() {
  const l = useLoad<{ users: U[]; classes: C[] }>('/admin/users')
  const [filter, setFilter] = useState('')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Open>(null)
  const [slips, setSlips] = useState<Created[] | null>(null)
  const [sel, setSel] = useState<number[]>([])
  return (
    <>
      <PageHead title="Foydalanuvchilar" sub="Bu yerda faqat ism, familiya va sinf saqlanadi.">
        <button type="button" className="btn btn-primary" onClick={() => setOpen({ kind: 'bulk' })}>Sinf ro‘yxatini kiritish</button>
        <button type="button" className="btn btn-quiet" onClick={() => setOpen({ kind: 'user' })}>Bitta odam qo‘shish</button>
      </PageHead>
      <Await of={l} rows={8}>{(d) => {
        const cls = d.classes.filter((c) => !c.archived)
        const find = q.trim().toLowerCase()
        const list = d.users.filter((u) => (!filter || (filter === 'off' ? !u.active : filter === 'staff' ? u.role !== 'student' : String(u.classId) === filter)) && (filter === 'off' || u.active) && `${u.lastName} ${u.firstName} ${u.login}`.toLowerCase().includes(find))
        const picked = sel.filter((id) => list.some((u) => u.id === id))
        return (
          <>
            <section><div className="s-sub"><h2>Sinflar</h2><button type="button" className="btn btn-quiet btn-small" onClick={() => setOpen({ kind: 'class' })}>Sinf qo‘shish</button></div>
              {cls.length ? <ul className="s-chips">{cls.map((c) => <li key={c.id}><button type="button" onClick={() => setOpen({ kind: 'class', c })}>{cname(c)} <small>{c.students} o‘quvchi</small></button></li>)}</ul> : <Empty title="Avval sinf qo‘shing">Keyin sinf ro‘yxatini kiritsangiz, login va parollar o‘zi tuziladi.</Empty>}</section>
            <section>
              <div className="s-filters"><Field label="Ism yoki login"><input className="text-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
                <Field label="Guruh"><select className="text-input" value={filter} onChange={(e) => { setFilter(e.target.value); setSel([]) }}><option value="">Hammasi</option><option value="staff">Xodimlar</option>{cls.map((c) => <option key={c.id} value={c.id}>{cname(c)}</option>)}<option value="off">Kirishi yopilganlar</option></select></Field>
                <button type="button" className="btn btn-quiet" disabled={!picked.length} onClick={() => setOpen({ kind: 'reset' })}>Parolini tiklash{picked.length > 0 && ` (${picked.length})`}</button></div>
              {list.length ? <Table label="Foydalanuvchilar"><thead><tr><th scope="col"><input type="checkbox" aria-label="Hammasini belgilash" checked={picked.length > 0 && picked.length === Math.min(60, list.length)} onChange={(e) => setSel(e.target.checked ? list.slice(0, 60).map((u) => u.id) : [])} /></th><th scope="col">Ism</th><th scope="col">Login</th><th scope="col">Rol</th><th scope="col">Sinf</th><th scope="col">Oxirgi kirish</th></tr></thead>
                <tbody>{list.map((u) => <tr key={u.id}><td><input type="checkbox" aria-label={`${u.lastName} ${u.firstName}ni belgilash`} checked={sel.includes(u.id)} onChange={(e) => setSel(e.target.checked ? [...sel, u.id] : sel.filter((x) => x !== u.id))} /></td><th scope="row"><button type="button" className="s-link" onClick={() => setOpen({ kind: 'user', u })}>{u.lastName} {u.firstName}</button></th><td className="s-login">{u.login}</td><td>{ROLE[u.role]}</td><td>{u.role === 'student' ? cname(d.classes.find((c) => c.id === u.classId)) : u.classIds.map((id) => cname(d.classes.find((c) => c.id === id))).join(', ')}</td><td className="muted">{!u.active ? 'Yopilgan' : u.mustChange ? 'Hali parol almashtirmagan' : u.seenAt ? whenText(u.seenAt) : ''}</td></tr>)}</tbody></Table>
                : <Empty title="Hech kim topilmadi">Boshqa ism bilan qidiring yoki guruhni almashtiring.</Empty>}
            </section>
            {open?.kind === 'user' && <UserDialog u={open.u} classes={cls} onClose={() => setOpen(null)} onDone={async (c) => { setOpen(null); if (c) setSlips(c); await l.reload() }} />}
            {open?.kind === 'bulk' && <BulkDialog classes={cls} onClose={() => setOpen(null)} onDone={async (c) => { setOpen(null); setSlips(c); await l.reload() }} />}
            {open?.kind === 'class' && <ClassDialog c={open.c} onClose={() => setOpen(null)} onDone={async () => { setOpen(null); await l.reload() }} />}
            {open?.kind === 'reset' && <Confirm title={`${picked.length} ta parol tiklansinmi?`} action="Parolni tiklash" onClose={() => setOpen(null)} run={async () => { const r = await post<{ created: Created[] }>('/admin/users/reset', { ids: picked }); setSel([]); setSlips(r.created); await l.reload() }}><p>Eski parol ishlamay qoladi, ochiq kompyuterlardan chiqariladi. Yangi vaqtinchalik parol faqat bir marta ko‘rsatiladi.</p></Confirm>}
          </>
        )
      }}</Await>
      {slips && <Dialog title="Login va vaqtinchalik parollar" wide onClose={() => setSlips(null)}>
        <Notice kind="warn">Parollar faqat hozir ko‘rinadi. Chop eting yoki yozib oling, keyin qirqib o‘quvchilarga tarqating.</Notice>
        <ul className="s-slips">{slips.map((s) => <li key={s.login}><b>{s.name}</b><span>Login: <code>{s.login}</code></span><span>Parol: <code>{s.password}</code></span></li>)}</ul>
        <div className="s-actions"><button type="button" className="btn btn-primary" onClick={() => window.print()}>Chop etish</button><button type="button" className="btn btn-quiet" onClick={() => setSlips(null)}>Yopish</button></div>
      </Dialog>}
    </>
  )
}

function UserDialog({ u, classes, onClose, onDone }: { u?: U; classes: C[]; onClose: () => void; onDone: (c?: Created[]) => Promise<void> }) {
  const me = useSession().user
  const [v, set] = useState({ role: u?.role ?? ('student' as Role), lastName: u?.lastName ?? '', firstName: u?.firstName ?? '', login: '', classId: u?.classId ?? classes[0]?.id ?? 0, classIds: u?.classIds ?? [], active: u ? !!u.active : true })
  const f = useForm(async () => { if (u) { await put(`/admin/users/${u.id}`, v); await onDone() } else await onDone((await post<{ created: Created[] }>('/admin/users', v)).created) })
  return (
    <Dialog title={u ? `${u.lastName} ${u.firstName}` : 'Odam qo‘shish'} onClose={onClose}>
      <form className="s-form" onSubmit={f.onSubmit} noValidate>
        {!u && <Field label="Rol"><select className="text-input" value={v.role} onChange={(e) => set({ ...v, role: e.target.value as Role })}>{Object.entries(ROLE).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>}
        <Field label="Familiya"><input className="text-input" maxLength={60} value={v.lastName} onChange={(e) => set({ ...v, lastName: e.target.value })} /></Field>
        <Field label="Ism"><input className="text-input" maxLength={60} value={v.firstName} onChange={(e) => set({ ...v, firstName: e.target.value })} /></Field>
        {!u && <Field label="Login" hint="Bo‘sh qoldirsangiz, familiyadan tuziladi"><input className="text-input" autoCapitalize="none" spellCheck={false} value={v.login} onChange={(e) => set({ ...v, login: e.target.value })} /></Field>}
        {v.role === 'student' && <Field label="Sinf"><select className="text-input" value={v.classId} onChange={(e) => set({ ...v, classId: Number(e.target.value) })}>{classes.map((c) => <option key={c.id} value={c.id}>{cname(c)}</option>)}</select></Field>}
        {v.role === 'teacher' && <fieldset className="s-checks"><legend>Qaysi sinflarni ko‘radi</legend>{classes.map((c) => <label key={c.id}><input type="checkbox" checked={v.classIds.includes(c.id)} onChange={(e) => set({ ...v, classIds: e.target.checked ? [...v.classIds, c.id] : v.classIds.filter((x) => x !== c.id) })} />{cname(c)}</label>)}</fieldset>}
        {u && u.id !== me.id && <label className="s-check"><input type="checkbox" checked={v.active} onChange={(e) => set({ ...v, active: e.target.checked })} />Tizimga kira oladi</label>}
        {f.error && <Notice kind="bad">{f.error}</Notice>}
        <div className="s-actions"><button className="btn btn-primary" disabled={f.busy}>{u ? 'O‘zgarishlarni saqlash' : 'Qo‘shish'}</button></div>
      </form>
    </Dialog>
  )
}

function BulkDialog({ classes, onClose, onDone }: { classes: C[]; onClose: () => void; onDone: (c: Created[]) => Promise<void> }) {
  const [classId, setClass] = useState(classes[0]?.id ?? 0)
  const [names, setNames] = useState('')
  const f = useForm(async () => onDone((await post<{ created: Created[] }>('/admin/users/bulk', { classId, names })).created))
  const n = names.split('\n').filter((x) => x.trim()).length
  return (
    <Dialog title="Sinf ro‘yxatini kiritish" onClose={onClose}>
      {!classes.length ? <Empty title="Avval sinf qo‘shing" /> : (
        <form className="s-form" onSubmit={f.onSubmit} noValidate>
          <Field label="Sinf"><select className="text-input" value={classId} onChange={(e) => setClass(Number(e.target.value))}>{classes.map((c) => <option key={c.id} value={c.id}>{cname(c)}</option>)}</select></Field>
          <Field label="O‘quvchilar" hint="Har qatorga bittadan: familiya, keyin ism. Exceldan nusxalab qo‘yish mumkin."><textarea className="text-input" rows={10} value={names} onChange={(e) => setNames(e.target.value.replace(/\t/g, ' '))} /></Field>
          {f.error && <Notice kind="bad">{f.error}</Notice>}
          <button className="btn btn-primary" disabled={f.busy || !n}>{n ? `${n} o‘quvchini qo‘shish` : 'Qo‘shish'}</button>
        </form>
      )}
    </Dialog>
  )
}

function ClassDialog({ c, onClose, onDone }: { c?: C; onClose: () => void; onDone: () => Promise<void> }) {
  const [v, set] = useState({ grade: c?.grade ?? 7, letter: c?.letter ?? 'A', archived: false })
  const f = useForm(async () => { if (c) await put(`/admin/classes/${c.id}`, v); else await post('/admin/classes', v); await onDone() })
  return (
    <Dialog title={c ? `${cname(c)} sinf` : 'Sinf qo‘shish'} onClose={onClose}>
      <form className="s-form" onSubmit={f.onSubmit} noValidate>
        <Field label="Sinf"><select className="text-input" value={v.grade} onChange={(e) => set({ ...v, grade: Number(e.target.value) })}>{[5, 6, 7, 8, 9, 10, 11].map((g) => <option key={g}>{g}</option>)}</select></Field>
        <Field label="Harfi"><input className="text-input" maxLength={3} value={v.letter} onChange={(e) => set({ ...v, letter: e.target.value })} /></Field>
        {c && <label className="s-check"><input type="checkbox" checked={v.archived} onChange={(e) => set({ ...v, archived: e.target.checked })} />Arxivga olish (natijalar saqlanib qoladi)</label>}
        {f.error && <Notice kind="bad">{f.error}</Notice>}
        <button className="btn btn-primary" disabled={f.busy}>{c ? 'O‘zgarishlarni saqlash' : 'Sinf qo‘shish'}</button>
      </form>
    </Dialog>
  )
}

export function BackupsPage() {
  const l = useLoad<{ backups: { name: string; size: number; at: number }[] }>('/admin/backups')
  const { reload } = useSession()
  const [ask, setAsk] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null)
  return (
    <>
      <PageHead title="Zaxira nusxalar" sub="Har kecha o‘zi olinadi va 30 kun saqlanadi. Haftada bir marta nusxani boshqa kompyuterga ham yuklab oling."><Act kind="primary" run={async () => { try { await post('/admin/backups'); setMsg({ kind: 'ok', text: 'Nusxa olindi va butunligi tekshirildi.' }); await l.reload() } catch (e) { setMsg({ kind: 'bad', text: (e as Error).message }) } }}>Hozir nusxa olish</Act></PageHead>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <Await of={l}>{(d) => d.backups.length ? <Table label="Zaxira nusxalar"><thead><tr><th scope="col">Olingan vaqti</th><th scope="col">Fayl</th><th scope="col" className="s-r">Hajmi</th><th scope="col">Amallar</th></tr></thead><tbody>{d.backups.map((b) => <tr key={b.name}><th scope="row">{whenText(b.at)}</th><td className="s-login">{b.name}</td><td className="s-r">{(b.size / 1e6).toFixed(1).replace('.', ',')} MB</td><td><div className="s-actions"><a className="btn btn-quiet btn-small" href={`/api/admin/backups/${b.name}`} download>Yuklab olish</a><button type="button" className="btn btn-quiet btn-small" onClick={() => setAsk(b.name)}>Shundan tiklash</button></div></td></tr>)}</tbody></Table> : <Empty title="Hali nusxa olinmagan">Birinchisi bugun kechasi olinadi yoki hozir o‘zingiz oling.</Empty>}</Await>
      {ask && <Confirm title="Baza shu nusxadan tiklansinmi?" action="Tiklash" danger onClose={() => setAsk(null)} run={async () => { await post(`/admin/backups/${ask}/restore`); await reload() }}><p>{ask} olingandan keyin kiritilgan natija va o‘zgarishlar ekrandan yo‘qoladi. Hozirgi holat alohida “-oldin” nusxasida saqlanadi. Hamma, siz ham, qaytadan kirasiz.</p></Confirm>}
    </>
  )
}

export function AuditPage() {
  const [page, setPage] = useState(1)
  const l = useLoad<{ page: number; pages: number; rows: { id: number; at: number; action: string; detail: string; who: string | null }[] }>(`/admin/audit?page=${page}`)
  return (
    <>
      <PageHead title="Jurnal" sub="Kim, qachon va nimani o‘zgartirgani. Ball o‘zgarishlari sababi bilan yoziladi." />
      <Await of={l} rows={8}>{(d) => <><Table label="Jurnal"><thead><tr><th scope="col">Vaqti</th><th scope="col">Kim</th><th scope="col">Bo‘lim</th><th scope="col">Nima bo‘ldi</th></tr></thead><tbody>{d.rows.map((r) => <tr key={r.id}><td>{whenText(r.at)}</td><td>{r.who ?? 'Tizim'}</td><td>{r.action}</td><td className="s-wide">{r.detail}</td></tr>)}</tbody></Table>
        <nav className="s-pages" aria-label="Sahifalar"><button type="button" className="btn btn-quiet btn-small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Yangiroq</button><span>{d.page} / {d.pages}</span><button type="button" className="btn btn-quiet btn-small" disabled={page >= d.pages} onClick={() => setPage(page + 1)}>Eskiroq</button></nav></>}</Await>
    </>
  )
}
