import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { MathText } from '../components/MathText'
import type { ApiError, Question } from './api'

/* ---------- sana va son ---------- */
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const p2 = (n: number) => String(n).padStart(2, '0')
export const timeText = (t: number) => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}` }
export const dateText = (t: number) => { const d = new Date(t); const y = d.getFullYear() === new Date().getFullYear() ? '' : ` ${d.getFullYear()}`; return `${d.getDate()}-${MONTHS[d.getMonth()]}${y}` }
export const whenText = (t: number) => `${dateText(t)}, ${timeText(t)}`
export const monthShort = (t: number) => { const d = new Date(t); return `${d.getDate()}-${MONTHS[d.getMonth()].slice(0, 3)}` }
export const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); const h = Math.floor(s / 3600); return `${h ? `${h}:` : ''}${h ? p2(Math.floor((s % 3600) / 60)) : Math.floor(s / 60)}:${p2(s % 60)}` }
/** <input type="datetime-local"> qiymati */
export const localInput = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}` }
export const num1 = (n: number) => n.toFixed(1).replace('.', ',')
export const tone = (pct: number) => (pct >= 80 ? 'good' : pct >= 50 ? 'mid' : 'low')
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

/* ---------- sahifa qismlari ---------- */
export function usePageTitle(title: string) { useEffect(() => { document.title = `${title} | ZIS Matematika` }, [title]) }

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  usePageTitle(title)
  return (
    <header className="s-head">
      <div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
      {children && <div className="s-actions">{children}</div>}
    </header>
  )
}
export function Notice({ kind = 'info', children }: { kind?: 'info' | 'bad' | 'ok' | 'warn'; children: ReactNode }) {
  return <div className={`s-notice is-${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>{children}</div>
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="s-empty"><strong>{title}</strong>{children && <div className="muted">{children}</div>}</div>
}
/** Yuklanish: birinchi 300 ms hech narsa ko‘rsatilmaydi — tez javobda miltillash bo‘lmaydi */
export function Loading({ rows = 4 }: { rows?: number }) {
  return <div className="s-skel" role="status" aria-label="Yuklanmoqda">{Array.from({ length: rows }, (_, i) => <span key={i} />)}</div>
}
export function Await<T>({ of, children, rows }: { of: { data: T | null; error: ApiError | null; reload: () => void }; children: (d: T) => ReactNode; rows?: number }) {
  if (of.data) return <>{of.error && <Notice kind="warn">{of.error.message} Ekranda oxirgi ma’lumot turibdi.</Notice>}{children(of.data)}</>
  if (of.error) return <Notice kind="bad">{of.error.message} <button type="button" className="s-link" onClick={of.reload}>Qayta yuklash</button></Notice>
  return <Loading rows={rows} />
}

/** Tugma: bosilgandan javob kelguncha qayta bosilmaydi */
export function Act({ run, children, kind = 'quiet', small, disabled, className = '' }: { run: () => Promise<unknown> | void; children: ReactNode; kind?: 'primary' | 'quiet' | 'danger' | 'link'; small?: boolean; disabled?: boolean; className?: string }) {
  const [busy, setBusy] = useState(false)
  const live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  const cls = kind === 'link' ? 's-link' : `btn ${kind === 'danger' ? 'btn-quiet s-danger' : `btn-${kind}`} ${small ? 'btn-small' : ''}`
  return (
    <button type="button" className={`${cls} ${className}`} disabled={busy || disabled} aria-busy={busy} onClick={async () => {
      setBusy(true)
      try { await run() } finally { if (live.current) setBusy(false) }
    }}>{children}</button>
  )
}

export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="s-field">
      <span className="s-label">{label}</span>
      {children}
      {error ? <span className="s-err" role="alert">{error}</span> : hint && <span className="s-hint">{hint}</span>}
    </label>
  )
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); return () => d?.close() }, [])
  return (
    <dialog ref={ref} className={wide ? 's-dialog is-wide' : 's-dialog'} aria-labelledby="s-dialog-title" onCancel={(e) => { e.preventDefault(); onClose() }}>
      <div className="s-dialog-head"><h2 id="s-dialog-title">{title}</h2><button type="button" className="s-x" aria-label="Yopish" onClick={onClose}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></button></div>
      {children}
    </dialog>
  )
}
/** Ortga qaytmaydigan amaldan oldin: tugmada amalning o‘zi yoziladi */
export function Confirm({ title, action, danger, children, onClose, run }: { title: string; action: string; danger?: boolean; children?: ReactNode; onClose: () => void; run: () => Promise<unknown> }) {
  const [err, setErr] = useState('')
  return (
    <Dialog title={title} onClose={onClose}>
      {children}
      {err && <Notice kind="bad">{err}</Notice>}
      <div className="s-actions s-end">
        <button type="button" className="btn btn-quiet" onClick={onClose}>Bekor qilish</button>
        <Act kind={danger ? 'danger' : 'primary'} run={async () => { try { await run(); onClose() } catch (e) { setErr((e as Error).message) } }}>{action}</Act>
      </div>
    </Dialog>
  )
}
export function useForm(run: () => Promise<unknown>) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try { await run() } catch (x) { setError((x as Error).message) } finally { setBusy(false) }
  }
  return { error, busy, onSubmit, setError }
}
export function Tabs<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: [T, string][]; label: string }) {
  return <div className="s-tabs" role="group" aria-label={label}>{items.map(([v, t]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{t}</button>)}</div>
}
export const Table = ({ children, label }: { children: ReactNode; label: string }) => <div className="s-table" role="region" aria-label={label} tabIndex={0}><table>{children}</table></div>

/* ---------- savol ---------- */
export function QuestionBody({ q, image }: { q: Pick<Question, 'body' | 'image'>; image: string }) {
  return (
    <>
      <MathText as="div" className="s-q-body" text={q.body} />
      {q.image && <img className="s-q-img" src={image} alt="Savolga tegishli chizma" />}
    </>
  )
}
/** Tekshirilgan savol: to‘g‘ri javob, o‘quvchi javobi va yechim. Rangdan tashqari yozuv bilan ham ko‘rsatiladi. */
export function Reviewed({ q, image, no }: { q: Question; image: string; no?: number }) {
  const state = q.answer === null || q.answer === undefined ? 'none' : q.answer === q.correct ? 'ok' : 'bad'
  return (
    <article className="s-card s-review">
      <div className="s-review-head"><b>{no ?? q.pos}-savol</b><span className={`s-tag is-${state === 'ok' ? 'good' : state === 'bad' ? 'low' : 'none'}`}>{state === 'ok' ? 'To‘g‘ri' : state === 'bad' ? 'Xato' : 'Javob berilmagan'}</span>{q.topic && <span className="muted small">{q.topic}</span>}</div>
      <QuestionBody q={q} image={image} />
      {q.open ? <TypedResult q={q} /> : <ul className="s-opts is-static">
        {q.options.map((o, i) => (
          <li key={i} className={i === q.correct ? 'is-ok' : i === q.answer ? 'is-bad' : ''}>
            <span className="s-letter">{LETTERS[i]}</span><MathText text={o} />
            {i === q.correct ? <em>to‘g‘ri javob</em> : i === q.answer ? <em>sizning javobingiz</em> : null}
          </li>
        ))}
      </ul>}
      {q.solution && <details className="s-solution" open={state !== 'ok'}><summary>Yechim</summary><MathText as="div" text={q.solution} /></details>}
    </article>
  )
}
/** Yozma javob natijasi: o‘quvchi yozgani va kitobdagi javob */
export function TypedResult({ q }: { q: Pick<Question, 'typed' | 'key' | 'answer' | 'correct'> }) {
  return (
    <dl className="s-typed">
      {q.typed && <div className={q.answer === q.correct ? 'is-ok' : 'is-bad'}><dt>Sizning javobingiz</dt><dd>{q.typed}</dd></div>}
      <div className="is-ok"><dt>To‘g‘ri javob</dt><dd><MathText text={q.key ?? ''} /></dd></div>
    </dl>
  )
}
export function Options({ q, value, onPick, disabled, correct }: { q: Pick<Question, 'options'>; value: number | null | undefined; onPick: (i: number) => void; disabled?: boolean; correct?: number }) {
  return (
    <div className="s-opts" role="group" aria-label="Javob variantlari">
      {q.options.map((o, i) => (
        <button key={i} type="button" aria-pressed={value === i} disabled={disabled} className={correct === undefined ? '' : i === correct ? 'is-ok' : i === value ? 'is-bad' : ''} onClick={() => onPick(i)}>
          <span className="s-letter">{LETTERS[i]}</span><MathText text={o} />
          {correct !== undefined && i === correct && <em>to‘g‘ri javob</em>}
        </button>
      ))}
    </div>
  )
}
export const LevelTag = ({ level }: { level: string }) => <span className="s-level" title={{ A: 'Oson', B: 'O‘rta', C: 'Qiyin' }[level]}>{level}</span>
