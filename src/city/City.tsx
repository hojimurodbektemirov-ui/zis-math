import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseCard } from '../components/Practice'
import { MasteryChip } from '../components/Mastery'
import { examTracks, gradeTracks, lessonsOf, olympiadTracks, trackById } from '../content'
import { useLang, type Key } from '../lib/i18n'
import { recordTile, useProgress } from '../lib/progress'
import { seeded } from '../lib/rng'
import { instantiate } from '../lib/session'
import { isCalm, useTheme } from '../lib/theme'
import { toneOf, toneVars } from '../lib/tone'
import type { Track } from '../lib/types'
import dayStill from './img/city-day.webp'
import dayPhone from './img/city-day-phone.webp'
import nightStill from './img/city-night.webp'
import nightPhone from './img/city-night-phone.webp'
import { currentGrade, floorOf, FULL, PER_FLOOR, tilesOf } from './level'
import type { Place, Spot } from './scene'
import { DuelSpot, LabSpot, SchoolSpot } from './spots'
import './city.css'

type Open = Exclude<Place, 'home'>
const places: { id: Spot; name: Key }[] = [{ id: 'zis', name: 'spotZis' }, { id: 'duel', name: 'spotDuel' }, { id: 'lab', name: 'spotLab' }]
type Scene = ReturnType<typeof import('./scene').createCity>

/** Bosh sahifadagi shahar. 3D sahna alohida bo‘lakda yuklanadi; u kelguncha (yoki WebGL bo‘lmasa) tayyor rasm turadi. */
export function City() {
  const { t } = useLang()
  const p = useProgress()
  const theme = useTheme()
  const tiles = gradeTracks.map((g) => tilesOf(p, g))
  const now = currentGrade(p)
  const stages = tiles.map(floorOf)
  const started = now >= 0 || tiles.some(Boolean)
  const [open, setOpen] = useState<Open | null>(null)
  const [ready, setReady] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene>(null)
  const pins = useRef<(HTMLButtonElement | null)[]>([])
  const back = useRef<HTMLElement | null>(null)
  const first = useRef({ stages, now, theme })
  first.current = { stages, now, theme }

  const show = (id: Open) => {
    if (open === null) back.current = document.activeElement as HTMLElement | null
    setOpen(id)
    scene.current?.focus(id)
  }
  const hide = () => {
    setOpen(null)
    scene.current?.focus('home')
    requestAnimationFrame(() => (back.current?.isConnected ? back.current : document.getElementById('main'))?.focus({ preventScroll: true }))
  }
  const pick = useRef(show)
  pick.current = show

  useEffect(() => {
    let off = false
    void import('./scene').then(({ createCity }) => {
      if (off || !canvas.current) return
      try {
        const f = first.current
        scene.current = createCity(canvas.current, {
          stages: f.stages, now: f.now, night: f.theme === 'dark', calm: isCalm(f.theme), transparent: true,
          onPick: (i) => pick.current(i), pins: () => pins.current,
        })
        setReady(true)
      } catch { /* WebGL yo‘q: rasm qoladi, sinflar tugmalar orqali ochiladi */ }
    }).catch(() => { /* oflayn va kesh bo‘sh: rasm qoladi */ })
    return () => { off = true; scene.current?.dispose(); scene.current = null }
  }, [])
  useEffect(() => { scene.current?.update({ night: theme === 'dark', calm: isCalm(theme), now }) }, [theme, now])
  useEffect(() => {
    if (open === null) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') hide() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  return (
    <section className={`city${open !== null ? ' is-open' : ''}${ready ? ' is-ready' : ''}${started ? '' : ' is-new'}`} aria-label={t('cityLabel')}>
      <picture>
        <source media="(max-width: 900px)" srcSet={theme === 'dark' ? nightPhone : dayPhone} />
        <img className="city-still" src={theme === 'dark' ? nightStill : dayStill} alt="" />
      </picture>
      <canvas ref={canvas} aria-hidden />
      <div className="city-pins" hidden={!ready}>
        {gradeTracks.map((g, i) => (
          <button key={g.id} type="button" ref={(el) => { pins.current[i] = el }} aria-label={t('grade', { n: i + 1 })} aria-pressed={open === i} tabIndex={-1}
            className={`pin${i === now ? ' is-now' : tiles[i] ? '' : ' is-raw'}`} onClick={() => show(i)}><b>{i + 1}</b></button>
        ))}
        {places.map(({ id, name }, i) => (
          <button key={id} type="button" ref={(el) => { pins.current[11 + i] = el }} aria-pressed={open === id}
            className={`pin is-spot is-${id}`} onClick={() => show(id)}><b>{t(name)}</b></button>
        ))}
      </div>
      <div className="city-hero">
        <h1>{t('cityTitle')}</h1>
        <p>{t('cityLead')}</p>
        {started ? (
          <button type="button" className="btn city-cta" onClick={() => show(now >= 0 ? now : 10)}>{t('cityContinue', { n: (now >= 0 ? now : 10) + 1 })}</button>
        ) : (
          <div className="city-pick" role="group" aria-labelledby="pick-h">
            <strong id="pick-h">{t('cityStart')}</strong>
            <div>{gradeTracks.map((g, i) => <button key={g.id} type="button" aria-label={t('grade', { n: i + 1 })} onClick={() => show(i)}>{i + 1}</button>)}</div>
          </div>
        )}
      </div>
      {started && (
        <nav className="city-rail" aria-label={t('cityPlaces')}>
          {gradeTracks.map((g, i) => (
            <button key={g.id} type="button" onClick={() => show(i)} title={t('cityTiles', { n: tiles[i] })}>
              {t('grade', { n: i + 1 })}
              <i aria-hidden>{[1, 2, 3].map((k) => <span key={k} style={{ '--v': `${Math.max(0, Math.min(1, (tiles[i] - (k - 1) * PER_FLOOR) / PER_FLOOR)) * 100}%` } as CSSProperties} />)}</i>
            </button>
          ))}
          <button type="button" className="is-place" onClick={() => show('oly')}>{t('navOlympiad')}</button>
          <button type="button" className="is-place" onClick={() => show('exam')}>{t('navExams')}</button>
        </nav>
      )}
      {(open === 'zis' || open === 'duel' || open === 'lab') && (
        <Sheet key={open} title={t(open === 'zis' ? 'zisTitle' : open === 'duel' ? 'duelHome' : 'labTitle')} onClose={hide}>
          {open === 'zis' && <SchoolSpot grade={now >= 0 ? now : null} onGo={show} />}
          {open === 'duel' && <DuelSpot grade={now >= 0 ? now : 4} onPull={(pull) => scene.current?.update({ pull })} />}
          {open === 'lab' && <LabSpot onAngle={(angle) => scene.current?.update({ angle })} />}
        </Sheet>
      )}
      {open !== null && open !== 'zis' && open !== 'duel' && open !== 'lab' && <Panel key={open} id={open} onClose={hide} onTile={(i, floor) => scene.current?.tile(i, floor)} />}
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

function Panel({ id, onClose, onTile }: { id: Exclude<Open, Spot>; onClose: () => void; onTile: (i: number, floor: number) => void }) {
  const { t, tr } = useLang()
  const p = useProgress()
  const isGrade = typeof id === 'number'
  const track: Track = isGrade ? gradeTracks[id] : id === 'oly' ? olympiadTracks[0] : trackById('ms')!
  const more = id === 'oly' ? olympiadTracks : id === 'exam' ? examTracks : null
  const lessons = lessonsOf(track)
  const tiles = isGrade ? tilesOf(p, track) : 0
  const [round, setRound] = useState(0)
  const [msg, setMsg] = useState<string | null>(null)

  // Masala keyingi o‘zlashtirilmagan darsdan; javobdan keyin progress o‘zgarsa ham savol almashib ketmasin
  const { ex, lesson } = useMemo(() => {
    const open = lessons.filter((l) => (p.lessons[l.id]?.mastery ?? 0) < 2)
    const lesson = (open.length ? open : lessons)[open.length ? 0 : round % lessons.length]
    const src = lesson.practice[round % lesson.practice.length]
    return { ex: instantiate(src, seeded(Date.now() + round)), lesson }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, round])

  function resolved(_first: boolean, correct: boolean) {
    if (!correct) { setMsg(''); return }
    if (!isGrade) { recordTile(track.id); setMsg(''); return }
    const next = Math.min(FULL, tiles + 1)
    recordTile(track.id)
    onTile(id, floorOf(next))
    setMsg(tiles >= FULL ? '' : next === FULL ? t('cityAllUp') : next % PER_FLOOR === 0 ? t('cityFloorUp') : t('cityTileUp'))
  }

  return (
    <Sheet title={isGrade ? t('grade', { n: id + 1 }) : t(id === 'oly' ? 'navOlympiad' : 'navExams')} onClose={onClose}>
      {isGrade && (
        <div className="tile-row">
          <ol aria-hidden>{Array.from({ length: FULL }, (_, i) => <li key={i} className={i < tiles ? 'on' : ''} />)}</ol>
          <span>{t('cityTiles', { n: tiles })}</span>
        </div>
      )}
      <div className="city-task" lang={lesson.contentLang}>
        <p className="small muted">{isGrade && tiles < FULL ? t('cityTask') : isGrade ? t('cityTaskDone') : tr(track.short)}. {tr(lesson.title)}</p>
        <ExerciseCard key={round} ex={ex} index={0} total={1} autoFocus={false} onResolved={resolved} />
        {msg !== null && (
          <div className="city-next" role="status">
            {msg && <b>{msg}</b>}
            <button type="button" className="btn btn-sun" autoFocus onClick={() => { setMsg(null); setRound(round + 1) }}>{t('next')}</button>
          </div>
        )}
      </div>
      <h3>{more ? t('navTracks') : t('cityLessons')}</h3>
      <ul className="city-list">
        {more
          ? more.map((x) => <li key={x.id}><Link to={x.id === 'olympiad' ? '/olimpiada' : `/t/${x.id}`}><b>{tr(x.title)}</b><span>{t('lessons', { n: lessonsOf(x).length })}</span></Link></li>)
          : lessons.map((l) => <li key={l.id}><Link to={`/l/${l.id}`}><b>{tr(l.title)}</b><MasteryChip level={p.lessons[l.id]?.mastery ?? 0} /></Link></li>)}
      </ul>
      {isGrade && <Link className="btn btn-fg tone city-more" style={toneVars(toneOf(track))} to={`/t/${track.id}`}>{t('cityAll')}</Link>}
    </Sheet>
  )
}
