import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseCard } from '../components/Practice'
import { MasteryChip } from '../components/Mastery'
import { gradeTracks, lessonsOf } from '../content'
import { useLang } from '../lib/i18n'
import { recordBuild, recordPaint, recordTile, useProgress } from '../lib/progress'
import { seeded } from '../lib/rng'
import { instantiate } from '../lib/session'
import { isCalm, useTheme } from '../lib/theme'
import dayStill from './img/city-day.webp'
import dayPhone from './img/city-day-phone.webp'
import nightStill from './img/city-night.webp'
import nightPhone from './img/city-night-phone.webp'
import { gained, nationsOf, nextOf, PAINTS, peopleOf, PLACES, placeOf, requestOf, stageOf, STAGES, STEPS, walletOf, type PlaceId } from './civ'
import { currentGrade } from './level'
import { DuelSpot, LabSpot, SchoolSpot } from './spots'
import './city.css'

export type Open = 'zis' | 'uy' | 'solve' | 'list' | PlaceId
type Scene = ReturnType<typeof import('./scene').createCity>
/** Shu tashrifda shahar oxirgi marta qaysi XP bilan ko‘ringan: darsdan qaytganda o‘sha joydan o‘sib chiqadi. */
let seen: number | null = null

const useNumber = () => {
  const { lang } = useLang()
  const n = (v: number) => String(v).replace(/\B(?=(\d{3})+$)/g, lang === 'en' ? ',' : '\u00a0')
  return { n, people: (v: number) => (v >= 1e6 ? `${String(v / 1e6).replace('.', lang === 'en' ? '.' : ',')}\u00a0${{ uz: 'mln', ru: 'млн', en: 'M' }[lang]}` : n(v)) }
}
const width = (v: number): CSSProperties => ({ '--v': `${Math.max(0, Math.min(1, v)) * 100}%` }) as CSSProperties

/** Bosh sahifadagi shahar. 3D sahna alohida bo‘lakda yuklanadi; u kelguncha (yoki WebGL bo‘lmasa) tayyor rasm turadi. */
export function City() {
  const { t, tr } = useLang()
  const { n, people } = useNumber()
  const p = useProgress()
  const theme = useTheme()
  const { built, paint } = p.city
  const [grade, setGrade] = useState(() => currentGrade(p))
  const started = p.xp > 0 || grade >= 0
  const stage = stageOf(p.xp), next = STAGES[stage + 1], step = nextOf(p.xp)
  const wallet = walletOf(p.xp, built)
  const ask = requestOf(p.xp, built)
  const nations = nationsOf(p.xp, built).length
  const [open, setOpen] = useState<Open | null>(null)
  const [ready, setReady] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene>(null)
  const zisPin = useRef<HTMLButtonElement>(null)
  const askPin = useRef<HTMLButtonElement>(null)
  const back = useRef<HTMLElement | null>(null)
  const first = useRef({ xp: p.xp, built, paint, theme })
  first.current = { xp: p.xp, built, paint, theme }

  const show = (id: Open) => {
    if (open === null) back.current = document.activeElement as HTMLElement | null
    setOpen(id)
    scene.current?.focus(id === 'solve' ? 'site' : id === 'list' ? 'all' : id)
  }
  const hide = () => {
    setOpen(null)
    scene.current?.focus('home')
    requestAnimationFrame(() => (back.current?.isConnected ? back.current : document.getElementById('main'))?.focus({ preventScroll: true }))
  }
  const start = (i: number) => { setGrade(i); show('solve') }
  const pick = useRef(show)
  pick.current = show
  const asked = useRef(ask)
  asked.current = ask

  useEffect(() => {
    let off = false
    void import('./scene').then(({ createCity }) => {
      if (off || !canvas.current) return
      try {
        const f = first.current
        scene.current = createCity(canvas.current, {
          xp: seen ?? f.xp, built: f.built, paint: f.paint, night: f.theme === 'dark', calm: isCalm(f.theme), transparent: true,
          onPick: (id) => { if (id !== 'ask') pick.current(id); else if (asked.current) pick.current(asked.current.id) },
          pins: () => ({ zis: zisPin.current, ask: askPin.current }),
        })
        if (seen !== null && seen !== f.xp) setTimeout(() => scene.current?.update({ xp: first.current.xp }), 1200)
        seen = f.xp
        setReady(true)
      } catch { /* WebGL yo‘q: rasm qoladi, qurish tugmalar orqali ishlayveradi */ }
    }).catch(() => { /* oflayn va kesh bo‘sh: rasm qoladi */ })
    return () => { off = true; scene.current?.dispose(); scene.current = null }
  }, [])
  useEffect(() => { scene.current?.update({ night: theme === 'dark', calm: isCalm(theme) }) }, [theme])
  useEffect(() => { if (scene.current) { seen = p.xp; scene.current.update({ xp: p.xp, built, paint }) } }, [p.xp, built, paint])
  useEffect(() => {
    if (open === null) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') hide() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const place = PLACES.find((x) => x.id === open)
  return (
    <section className={`city${open !== null ? ' is-open' : ''}${ready ? ' is-ready' : ''}${started ? '' : ' is-new'}`} aria-label={t('cityLabel')}>
      <picture>
        <source media="(max-width: 900px)" srcSet={theme === 'dark' ? nightPhone : dayPhone} />
        <img className="city-still" src={theme === 'dark' ? nightStill : dayStill} alt="" />
      </picture>
      <canvas ref={canvas} aria-hidden />
      <div className="city-pins" hidden={!ready}>
        <button type="button" ref={zisPin} className="pin is-zis" onClick={() => show('zis')}><b>{t('spotZis')}</b></button>
        {ask && (
          <button type="button" ref={askPin} key={ask.id} className={`pin is-ask${wallet >= ask.cost ? ' is-ready' : ''}`} onClick={() => show(ask.id)}>
            <span>{t('cityAsk')}</span><b>{tr(ask.name)}</b>
            <i aria-hidden style={width(wallet / ask.cost)} />
            <small>{wallet >= ask.cost ? t('cityBuildFor', { n: n(ask.cost) }) : `${n(wallet)} / ${n(ask.cost)} XP`}</small>
          </button>
        )}
      </div>
      <div className="city-hero">
        <h1>{t('cityTitle')}</h1>
        {started ? (
          <>
            {step && <p>{t('cityNextUp', { n: n(step.at - p.xp), x: tr(step.name) })}</p>}
            <button type="button" className="btn city-cta" onClick={() => show('solve')}>{t('cityBuild')}</button>
          </>
        ) : (
          <>
            <p>{t('cityLead')}</p>
            <div className="city-pick" role="group" aria-labelledby="pick-h">
              <strong id="pick-h">{t('cityStart')}</strong>
              <div>{gradeTracks.map((g, i) => <button key={g.id} type="button" aria-label={t('grade', { n: i + 1 })} onClick={() => start(i)}>{i + 1}</button>)}</div>
            </div>
          </>
        )}
      </div>
      {started && (
        <div className="city-hud">
          <div className="hud-stage">
            <b>{t('cityStage', { n: stage + 1, x: tr(STAGES[stage].name) })}</b>
            <i aria-hidden style={width(next ? (p.xp - STAGES[stage].from) / (next.from - STAGES[stage].from) : 1)} />
            <span>{next ? `${n(p.xp)} / ${n(next.from)} XP` : `${n(p.xp)} XP`}<em>{next ? t('cityStageNext', { x: tr(next.name).toLowerCase() }) : `. ${t('cityStageTop')}`}</em></span>
          </div>
          <dl>
            <div><dt>{t('cityPeople')}</dt><dd>{people(peopleOf(p.xp))}</dd></div>
            <div><dt>{t('cityWallet')}</dt><dd>{n(wallet)} XP</dd></div>
            {nations > 0 && <div className="is-nations"><dt>{t('cityNations')}</dt><dd>{nations}</dd></div>}
          </dl>
          <button type="button" className="hud-list" onClick={() => show('list')}>{t('cityPlaces')}<span>{PLACES.filter((x) => built[x.id]).length} / {PLACES.length}</span></button>
        </div>
      )}
      {open === 'zis' && <Sheet title={t('zisTitle')} onClose={hide}><SchoolSpot built={built} onSolve={() => (grade >= 0 ? show('solve') : null)} onGrade={start} grade={grade} onGo={show} /></Sheet>}
      {open === 'uy' && <Sheet title={t('cityHouse')} onClose={hide}><House onSolve={() => (grade >= 0 ? show('solve') : show('zis'))} /></Sheet>}
      {open === 'solve' && <Solve grade={grade < 0 ? 0 : grade} onGrade={setGrade} onClose={hide} onGo={show} />}
      {open === 'list' && <Sheet title={t('cityPlaces')} onClose={hide}><List onGo={show} /></Sheet>}
      {place && (
        <Sheet key={place.id} title={tr(place.name)} onClose={hide}>
          <Place id={place.id} onSolve={() => (grade >= 0 ? show('solve') : show('zis'))}>
            {place.id === 'maydon' ? <DuelSpot grade={grade >= 0 ? grade : 4} onPull={(pull) => scene.current?.update({ pull })} />
              : place.id === 'park' ? <LabSpot onAngle={(angle) => scene.current?.update({ angle })} /> : null}
          </Place>
        </Sheet>
      )}
    </section>
  )
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLang()
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { head.current?.focus({ preventScroll: true }) }, [])
  return (
    <aside className="city-panel" role="dialog" aria-labelledby="panel-h">
      <button type="button" className="city-x" aria-label={t('close')} onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>
      </button>
      <h2 id="panel-h" ref={head} tabIndex={-1}>{title}</h2>
      {children}
    </aside>
  )
}

/** Birinchi uyning bosqichlari: bitganlari belgilangan. */
function Steps({ xp }: { xp: number }) {
  const { tr } = useLang()
  return <ol className="build">{STEPS.map((s) => <li key={s.at} className={xp >= s.at ? 'on' : ''}><b>{tr(s.name)}</b><span>{s.at} XP</span></li>)}</ol>
}

function Solve({ grade, onGrade, onClose, onGo }: { grade: number; onGrade: (i: number) => void; onClose: () => void; onGo: (id: Open) => void }) {
  const { t, tr } = useLang()
  const { n } = useNumber()
  const p = useProgress()
  const track = gradeTracks[grade]
  const lessons = lessonsOf(track)
  const [round, setRound] = useState(0)
  const [msg, setMsg] = useState<string | null>(null)
  const step = nextOf(p.xp), ask = requestOf(p.xp, p.city.built)
  const rich = ask && walletOf(p.xp, p.city.built) >= ask.cost

  // Masala keyingi o‘zlashtirilmagan darsdan; javobdan keyin progress o‘zgarsa ham savol almashib ketmasin
  const { ex, lesson } = useMemo(() => {
    const open = lessons.filter((l) => (p.lessons[l.id]?.mastery ?? 0) < 2)
    const lesson = (open.length ? open : lessons)[open.length ? 0 : round % lessons.length]
    return { ex: instantiate(lesson.practice[round % lesson.practice.length], seeded(Date.now() + round)), lesson }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grade, round])

  function resolved(_first: boolean, correct: boolean) {
    if (!correct) { setMsg(''); return }
    const g = gained(p.xp, p.xp + 10)
    recordTile(track.id)
    setMsg(g.stage !== undefined ? t('cityStageUp', { n: g.stage + 1, x: tr(STAGES[g.stage].name) }) : g.name ? `${tr(g.name)}.` : t('cityMore'))
  }

  return (
    <Sheet title={t('cityBuild')} onClose={onClose}>
      {step && (
        <div className="goal">
          <i aria-hidden style={width((p.xp - step.from) / (step.at - step.from))} />
          <span>{t('cityNextUp', { n: n(step.at - p.xp), x: tr(step.name) })}</span>
        </div>
      )}
      <div className="city-task" lang={lesson.contentLang}>
        <div className="task-top">
          <p className="small muted">{tr(lesson.title)}</p>
          <label className="grade-of"><span>{t('cityGrade')}</span>
            <select value={grade} onChange={(e) => { onGrade(Number(e.target.value)); setMsg(null); setRound(round + 1) }}>{gradeTracks.map((g, i) => <option key={g.id} value={i}>{i + 1}</option>)}</select>
          </label>
        </div>
        <ExerciseCard key={`${grade}-${round}`} ex={ex} index={0} total={1} autoFocus={false} onResolved={resolved} />
        {msg !== null && (
          <div className="city-next" role="status">
            {msg && <b>{msg}</b>}
            <button type="button" className="btn btn-sun" autoFocus onClick={() => { setMsg(null); setRound(round + 1) }}>{t('next')}</button>
          </div>
        )}
      </div>
      {rich && <button type="button" className="ask-row" onClick={() => onGo(ask.id)}><span>{t('cityAsk')}: <b>{tr(ask.name)}</b></span><em>{t('cityBuildFor', { n: n(ask.cost) })}</em></button>}
      {p.xp < 200 && <Steps xp={p.xp} />}
      <h3>{t('cityLessons', { n: grade + 1 })}</h3>
      <ul className="city-list">
        {lessons.map((l) => <li key={l.id}><Link to={`/l/${l.id}`}><b>{tr(l.title)}</b><MasteryChip level={p.lessons[l.id]?.mastery ?? 0} /></Link></li>)}
      </ul>
      <Link className="btn btn-primary city-more" to={`/t/${track.id}`}>{t('cityAll')}</Link>
    </Sheet>
  )
}

function House({ onSolve }: { onSolve: () => void }) {
  const { t } = useLang()
  const p = useProgress()
  const color = p.city.paint || PAINTS[0]
  return (
    <>
      <Steps xp={p.xp} />
      <h3 id="paint-h">{t('cityPaint')}</h3>
      {p.xp >= 100 ? (
        <div className="paints" role="group" aria-labelledby="paint-h">
          {PAINTS.map((c, i) => <button key={c} type="button" style={{ background: c }} aria-label={`${t('cityPaint')} ${i + 1}`} aria-pressed={c === color} onClick={() => recordPaint(c)} />)}
        </div>
      ) : <p>{t('cityPaintLocked')}</p>}
      <button type="button" className="btn btn-primary city-more" onClick={onSolve}>{t('cityBuild')}</button>
    </>
  )
}

const DOORS: Partial<Record<PlaceId, string>> = { kutubxona: '/atlas', rasadxona: '/olimpiada' }
/** Bino paneli: qurilmagan bo‘lsa xalqning so‘rovi va narxi, qurilgan bo‘lsa ichida nima borligi. */
function Place({ id, onSolve, children }: { id: PlaceId; onSolve: () => void; children?: ReactNode }) {
  const { t, tr } = useLang()
  const { n } = useNumber()
  const p = useProgress()
  const x = placeOf(id), wallet = walletOf(p.xp, p.city.built), left = x.cost - wallet
  if (p.city.built[id]) return (
    <>
      <p role="status">{tr(x.done)}</p>
      {children}
      {id === 'elchixona' && <><p>{t('cityNationsLead')}</p><ul className="nations">{nationsOf(p.xp, p.city.built).map((c) => <li key={tr(c)}>{tr(c)}</li>)}</ul></>}
      {DOORS[id] && <Link className="btn btn-primary city-more" to={DOORS[id]}>{t('cityGo')}</Link>}
      {!children && !DOORS[id] && <button type="button" className="btn btn-primary city-more" onClick={onSolve}>{t('cityBuild')}</button>}
    </>
  )
  return (
    <>
      <blockquote className="quote">{tr(x.ask)}</blockquote>
      <div className="goal">
        <i aria-hidden style={width(wallet / x.cost)} />
        <span>{t('cityHave', { a: n(Math.min(wallet, x.cost)), b: n(x.cost) })}</span>
      </div>
      {left <= 0
        ? <button type="button" className="btn btn-sun city-more" onClick={() => { recordBuild(id); document.getElementById('panel-h')?.focus({ preventScroll: true }) }}>{t('cityBuildFor', { n: n(x.cost) })}</button>
        : <><p>{t('cityNeed', { n: n(left) })}.</p><button type="button" className="btn btn-primary city-more" onClick={onSolve}>{t('cityBuild')}</button></>}
      <p className="small muted">{t('cityPlacesLead')}</p>
    </>
  )
}

function List({ onGo }: { onGo: (id: PlaceId) => void }) {
  const { t, tr } = useLang()
  const { n } = useNumber()
  const p = useProgress()
  const now = stageOf(p.xp), wallet = walletOf(p.xp, p.city.built)
  return (
    <>
      <p>{t('cityPlacesLead')}</p>
      {STAGES.map((s, i) => (
        <section key={s.from} className={i > now ? 'places is-locked' : 'places'}>
          <h3>{tr(s.name)}{i > now && <span>{t('cityLocked', { n: n(s.from) })}</span>}</h3>
          <ul>
            {PLACES.filter((x) => x.stage === i).map((x) => {
              const done = !!p.city.built[x.id]
              return (
                <li key={x.id}>
                  <button type="button" disabled={i > now} onClick={() => onGo(x.id)}>
                    <b>{tr(x.name)}</b>
                    <span className={done ? 'is-done' : i <= now && wallet >= x.cost ? 'is-can' : ''}>{done ? t('cityBuilt') : `${n(x.cost)} XP`}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
