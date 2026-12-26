import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, get, isOffline, post } from './api'
import { dropSaved, ExamSync, loadSaved, merge, type ExamData, type ExamItem } from './offline'
import { useUser } from './session'
import { Act, clock, Confirm, LETTERS, Notice, Options, QuestionBody, usePageTitle } from './ui'

type Gate = { kind: 'loading' } | { kind: 'takeover' } | { kind: 'error'; message: string } | { kind: 'moved' } | { kind: 'run' }

export function ExamRunner() {
  const examId = Number(useParams().id)
  const user = useUser()
  const nav = useNavigate()
  const [gate, setGate] = useState<Gate>({ kind: 'loading' })
  const sync = useRef<ExamSync | null>(null)
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  usePageTitle('Oylik imtihon')

  const toResult = useCallback((attemptId: number) => { sync.current?.clear(); dropSaved(localStorage, user.id, examId); nav(`/maktab/natija/${attemptId}`, { replace: true }) }, [examId, nav, user.id])

  const onFail = useCallback((e: unknown) => {
    const x = e as ApiError
    if (x.code === 'other_device') { sync.current?.stop(); setGate({ kind: 'moved' }) }
    else if (x.code === 'submitted') toResult(Number(x.data.attemptId))
    else if (x.status !== 401) { sync.current?.stop(); setGate({ kind: 'error', message: x.message }) }
  }, [toResult])

  const begin = useCallback((data: ExamData, queue: ReturnType<typeof merge>['queue'], offset: number) => {
    sync.current?.stop()
    const id = data.attempt.id
    sync.current = new ExamSync({ user: user.id, box: localStorage, saved: { data, queue }, offset, onChange: redraw, onFail, send: (changes) => api('PUT', `/attempts/${id}/answers`, { changes }, 8000) })
    setGate({ kind: 'run' })
    void sync.current.flush()
  }, [onFail, user.id])

  const enter = useCallback(async (takeover = false) => {
    const saved = loadSaved(localStorage, user.id, examId)
    try {
      const d = await post<ExamData>(`/exams/${examId}/enter`, { takeover })
      const m = merge(d, saved?.data.attempt.id === d.attempt.id ? saved.queue : [])
      begin(m.data, m.queue, d.attempt.now - Date.now())
    } catch (e) {
      const x = e as ApiError
      if (x.code === 'confirm_takeover') setGate({ kind: 'takeover' })
      else if (x.code === 'submitted') toResult(Number(x.data.attemptId))
      // Internet yo‘q, lekin savollar shu kompyuterda bor: to‘xtamasdan davom etadi
      else if (isOffline(e) && saved) begin(saved.data, saved.queue, 0)
      else setGate({ kind: 'error', message: x.message })
    }
  }, [begin, examId, toResult, user.id])

  const started = useRef(false)
  useEffect(() => {
    if (!started.current) { started.current = true; void enter() }
    const online = () => void sync.current?.flush()
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [enter])
  useEffect(() => () => sync.current?.stop(), [])

  if (gate.kind === 'loading') return <div className="s-center"><p className="muted" role="status">Savollar ochilmoqda</p></div>
  if (gate.kind === 'takeover') return (
    <div className="s-center"><div className="s-card s-gate">
      <h1>Imtihon boshqa kompyuterda ochilgan</h1>
      <p>Shu yerda davom etsangiz, javoblaringiz va qolgan vaqtingiz saqlanadi. Oldingi kompyuterda esa yozib bo‘lmay qoladi.</p>
      <div className="s-actions"><Act kind="primary" run={() => enter(true)}>Shu kompyuterda davom etish</Act><Act run={() => nav('/maktab')}>Bosh sahifaga qaytish</Act></div>
    </div></div>
  )
  if (gate.kind === 'moved') return (
    <div className="s-center"><div className="s-card s-gate"><h1>Imtihon boshqa kompyuterda davom etmoqda</h1><p>Bu kompyuterdan endi javob yozib bo‘lmaydi. Agar u yerda siz o‘tirmagan bo‘lsangiz, darhol o‘qituvchiga ayting.</p></div></div>
  )
  if (gate.kind === 'error') return (
    <div className="s-center"><div className="s-card s-gate"><h1>Imtihon ochilmadi</h1><p>{gate.message}</p><div className="s-actions"><Act kind="primary" run={() => enter()}>Qayta urinish</Act><Act run={() => nav('/maktab')}>Bosh sahifaga qaytish</Act></div></div></div>
  )
  return <Running sync={sync.current!} onFail={onFail} toResult={toResult} />
}

function Running({ sync, onFail, toResult }: { sync: ExamSync; onFail: (e: unknown) => void; toResult: (id: number) => void }) {
  const { exam, attempt } = sync.data
  const items = sync.data.items
  const [pos, setPos] = useState(() => items.find((i) => i.answer === null)?.pos ?? 1)
  const [left, setLeft] = useState(() => attempt.endsAt - sync.now())
  const [ask, setAsk] = useState(false)
  const item = items.find((i) => i.pos === pos)!
  const over = left <= 0
  const head = useRef<HTMLHeadingElement>(null)

  useEffect(() => { const t = setInterval(() => setLeft(sync.data.attempt.endsAt - sync.now()), 250); return () => clearInterval(t) }, [sync])

  // Aloqa va vaqt: qo‘shimcha vaqt berilsa, soat o‘zi yangilanadi
  useEffect(() => {
    let live = true
    const beat = async () => {
      try {
        const p = await get<{ status: string; endsAt: number; now: number }>(`/attempts/${attempt.id}/ping`)
        if (!live) return
        sync.setClock(p.now, p.endsAt)
        if (p.status === 'submitted') { await sync.drain(5000); if (live) toResult(attempt.id) }
      } catch (e) { if (live && !isOffline(e)) onFail(e) }
    }
    const t = setInterval(beat, over ? 1500 : 15_000)
    if (over) void sync.flush()
    return () => { live = false; clearInterval(t) }
  }, [attempt.id, onFail, over, sync, toResult])

  // Boshqa oynaga o‘tish faqat qayd qilinadi
  useEffect(() => {
    let away = 0
    const out = () => { away ||= Date.now() }
    const back = () => {
      if (!away) return
      const seconds = Math.round((Date.now() - away) / 1000)
      away = 0
      post(`/attempts/${attempt.id}/blur`, { seconds }).catch(() => {})
    }
    const vis = () => (document.hidden ? out() : back())
    window.addEventListener('blur', out); window.addEventListener('focus', back); document.addEventListener('visibilitychange', vis)
    return () => { window.removeEventListener('blur', out); window.removeEventListener('focus', back); document.removeEventListener('visibilitychange', vis) }
  }, [attempt.id])

  const go = useCallback((p: number) => { setPos(Math.min(items.length, Math.max(1, p))); head.current?.focus({ preventScroll: true }) }, [items.length])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (ask || over || e.ctrlKey || e.metaKey || e.altKey) return
      const i = LETTERS.indexOf(e.key.toUpperCase())
      if (i >= 0) sync.set(pos, { answer: i })
      else if (e.key === 'ArrowRight') go(pos + 1)
      else if (e.key === 'ArrowLeft') go(pos - 1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [ask, go, over, pos, sync])

  const empty = items.filter((i) => i.answer === null)
  const flagged = items.filter((i) => i.flagged)
  const submit = async () => {
    if (!(await sync.drain(6000))) throw new Error('Internet yo‘q, shuning uchun ish hali topshirilmadi. Javoblaringiz shu kompyuterda turibdi. Aloqa tiklangach, yana bosing.')
    await post(`/attempts/${attempt.id}/submit`)
    toResult(attempt.id)
  }
  const saveText = sync.state === 'saved' ? 'Javoblar saqlandi' : sync.state === 'saving' ? 'Saqlanmoqda' : 'Aloqa yo‘q, javoblar shu kompyuterda'

  return (
    <div className="s-exam">
      <header className="s-exam-bar">
        <strong>{exam.title}</strong>
        <span className={`s-sync is-${sync.state}`} role="status">{saveText}</span>
        <span className={`s-timer ${left < 5 * 60_000 ? 'is-late' : ''}`} role="timer" aria-label={`Qolgan vaqt ${clock(left)}`}>{clock(left)}</span>
        <button type="button" className="btn btn-primary btn-small" disabled={over} onClick={() => setAsk(true)}>Ishni topshirish</button>
      </header>


      <div className="s-exam-grid">
        <div className="s-exam-left">
        <section className="s-card s-exam-q" aria-labelledby="qh">
          <div className="s-exam-qhead">
            <h1 id="qh" ref={head} tabIndex={-1}>{pos}-savol</h1>
            <button type="button" className="s-flag" aria-pressed={item.flagged} disabled={over} onClick={() => sync.set(pos, { flagged: !item.flagged })}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M3.5 14V2.5h8l-1.8 3 1.8 3h-8" fill={item.flagged ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></svg>
              Keyin ko‘raman
            </button>
          </div>
          <QuestionBody q={item} image={`/api/attempts/${attempt.id}/items/${pos}/image`} />
          <Options q={item} value={item.answer} disabled={over} onPick={(i) => sync.set(pos, { answer: item.answer === i ? null : i })} />
          <div className="s-exam-nav">
            <button type="button" className="btn btn-quiet" disabled={pos === 1} onClick={() => go(pos - 1)}>Oldingi</button>
            <button type="button" className="btn btn-quiet" disabled={pos === items.length} onClick={() => go(pos + 1)}>Keyingi</button>
          </div>
        </section>
        {/* Ogohlantirish savol ostida: tepada chiqsa, variantlar surilib, noto‘g‘risi bosilib ketishi mumkin */}
        {sync.state === 'offline' && !over && <Notice kind="warn">Internet uzildi. Ishlashda davom eting: javoblar shu kompyuterda saqlanyapti va aloqa tiklangach o‘zi yuboriladi. Sahifani yopmang.</Notice>}
        {over && <Notice kind="warn">{sync.state === 'offline' ? 'Vaqt tugadi. Javoblaringiz shu kompyuterda saqlangan, aloqa tiklangach o‘zi yuboriladi. Sahifani yopmang va o‘qituvchini chaqiring.' : 'Vaqt tugadi. Ishingiz topshirilmoqda.'}</Notice>}
        </div>
        <Sheet items={items} pos={pos} go={go} />
      </div>

      {ask && (
        <Confirm title="Ishni topshirasizmi?" action="Topshirish" onClose={() => setAsk(false)} run={submit}>
          <p>Topshirgandan keyin javoblarni o‘zgartirib bo‘lmaydi. Qolgan vaqt: {clock(left)}.</p>
          {empty.length > 0 && <p><b>{empty.length} ta savolga javob berilmagan:</b> {empty.map((i) => i.pos).join(', ')}. Xato javob uchun ball olib tashlanmaydi.</p>}
          {flagged.length > 0 && <p>“Keyin ko‘raman” belgisi qolgan savollar: {flagged.map((i) => i.pos).join(', ')}.</p>}
        </Confirm>
      )}
    </div>
  )
}

/** Javoblar varaqasi: qog‘oz blankadagi kabi, bo‘yalgan doira — berilgan javob */
function Sheet({ items, pos, go }: { items: ExamItem[]; pos: number; go: (p: number) => void }) {
  const done = useMemo(() => items.filter((i) => i.answer !== null).length, [items])
  return (
    <aside className="s-card s-sheet" aria-label="Javoblar varaqasi">
      <h2>Javoblar varaqasi</h2>
      <p className="muted small">{items.length} tadan {done} tasiga javob berildi</p>
      <ol style={{ gridTemplateRows: `repeat(${Math.ceil(items.length / 2)}, auto)` }}>
        {items.map((i) => (
          <li key={i.pos}>
            <button type="button" aria-current={i.pos === pos ? 'true' : undefined} className={i.flagged ? 'is-flagged' : ''} onClick={() => go(i.pos)}
              aria-label={`${i.pos}-savol, ${i.answer === null ? 'javob yo‘q' : `javob ${LETTERS[i.answer]}`}${i.flagged ? ', keyin ko‘raman' : ''}`}>
              <b>{i.pos}</b>{LETTERS.map((l, k) => <i key={l} className={i.answer === k ? 'is-on' : ''}>{l}</i>)}
            </button>
          </li>
        ))}
      </ol>
      <p className="muted small">Klaviatura: A, B, C, D javobni belgilaydi, chap va o‘ng tugma savolni almashtiradi.</p>
    </aside>
  )
}
