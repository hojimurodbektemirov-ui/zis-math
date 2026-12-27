import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { lessonIndex } from '../content'
import { useLang, type Key } from '../lib/i18n'
import { isCalm, useTheme } from '../lib/theme'
import { ask, levels, type Asked } from './questions'
import { createRope, GOAL } from './rope'
import './arqon.css'

type Phase = 'idle' | 'play' | 'wait' | 'end'
type Side = 'l' | 'r'
const HARD: { id: string; key: Key; sec: number; hit: number }[] = [
  { id: 'e', key: 'duelEasy', sec: 12, hit: 0.55 },
  { id: 'm', key: 'duelMid', sec: 8, hit: 0.72 },
  { id: 'h', key: 'duelTough', sec: 5, hit: 0.88 },
]
const KEYS: Record<Side, string> = { l: '1234', r: '7890' }
interface Pick { v: number; side: Side }

/** Arqon tortish. Yakka: kompyuterga qarshi. Jamoaviy: bitta ekranda (doska) ikki tomon, birinchi to‘g‘ri javob tortadi. */
export function Duel() {
  const { t, tr } = useLang()
  const theme = useTheme()
  const canvas = useRef<HTMLCanvasElement>(null)
  const right = useRef<HTMLDivElement>(null)
  const clock = useRef<HTMLElement>(null)
  const rope = useRef<ReturnType<typeof createRope>>(null)
  const [teams, setTeams] = useState(false)
  const [level, setLevel] = useState('5–6')
  const [hard, setHard] = useState('m')
  const [phase, setPhase] = useState<Phase>('idle')
  const [now, setNow] = useState<Asked | null>(null)
  const [score, setScore] = useState({ l: 0, r: 0 })
  const [picked, setPicked] = useState<Pick[]>([])
  const [miss, setMiss] = useState<string[]>([])
  const foe = useRef({ at: 0, len: 1 })
  const timer = useRef(0)
  const goRef = useRef<HTMLButtonElement>(null)
  const pos = score.r - score.l
  const h = HARD.find((x) => x.id === hard)!

  const deal = useCallback(() => {
    setNow((old) => ask(level, Math.random, old ? JSON.stringify(old.text) : undefined))
    setPicked([])
    foe.current = { at: 0, len: h.sec * (0.75 + Math.random() * 0.5) * 1000 }
    setPhase('play')
  }, [level, h])
  const start = () => { clearTimeout(timer.current); setScore({ l: 0, r: 0 }); setMiss([]); deal() }
  const stop = () => { clearTimeout(timer.current); setPhase('idle'); setScore({ l: 0, r: 0 }); setNow(null) }

  const pull = (side: Side | null, wait = 800) => {
    setPhase('wait')
    const next = { ...score }
    if (side) next[side]++
    setScore(next)
    const over = Math.abs(next.r - next.l) >= GOAL
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => (over ? setPhase('end') : deal()), wait)
  }
  const answer = (v: number, side: Side) => {
    if (phase !== 'play' || !now || picked.some((x) => x.side === side)) return
    const ok = v === now.answer, all = [...picked, { v, side }]
    setPicked(all)
    if (!ok) setMiss((m) => [...m, now.lesson])
    if (!teams) pull(ok ? 'l' : 'r', ok ? 800 : 1300)
    else if (ok) pull(side)
    else if (all.length === 2) pull(null, 1300)
  }

  const live = useRef({ phase, teams, answer, now, foe: () => {} })
  live.current = {
    phase, teams, answer, now,
    foe: () => { if (Math.random() < h.hit) { setMiss((m) => [...m, now!.lesson]); pull('r', 1300) } else deal() },
  }
  useEffect(() => {
    const r = (rope.current = createRope(canvas.current!, {
      calm: isCalm(theme), right: right.current!, tense: () => live.current.phase !== 'end',
      onFrame: (ms) => {
        const o = live.current
        if (o.phase !== 'play' || o.teams) return
        foe.current.at ||= ms
        const k = (ms - foe.current.at) / foe.current.len
        if (clock.current) clock.current.style.transform = `scaleX(${Math.max(0, 1 - k)})`
        if (k >= 1) { foe.current.at = ms + 1e9; o.foe() }
      },
    }))
    return () => r.dispose()
  }, [theme])
  useEffect(() => { rope.current?.set(pos) }, [pos, theme])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (phase === 'end') goRef.current?.focus({ preventScroll: true }) }, [phase])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const o = live.current
      if (o.phase !== 'play' || e.repeat || (e.target as HTMLElement).closest('input')) return
      for (const side of ['l', 'r'] as const) {
        const i = KEYS[side].indexOf(e.key)
        if (i >= 0 && (side === 'l' || o.teams)) o.answer(o.now!.options[i], side)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  const say = phase === 'idle' ? t('duelTitle') : phase === 'end'
    ? t(teams ? (pos < 0 ? 'duelLeftWin' : 'duelRightWin') : pos < 0 ? 'duelWin' : 'duelLose')
    : tr(now!.text)
  const face = (
    <>
      <p className="rg-say" style={{ '--n': Math.max(5, say.length) } as React.CSSProperties}>{say}</p>
      {phase !== 'idle' && (['l', 'r'] as const).map((s) => (
        <p key={s} className={`rg-who is-${s}`}>{t(teams ? (s === 'l' ? 'duelLeft' : 'duelRight') : s === 'l' ? 'duelYou' : 'duelCpu')}<b>{score[s]}</b></p>
      ))}
    </>
  )
  const seg = (label: string, items: [string, string][], on: string, set: (v: string) => void): ReactNode => (
    <div className="rg-pick" role="group" aria-label={label}>
      {items.map(([id, name]) => <button key={id} type="button" aria-pressed={id === on} onClick={() => set(id)}>{name}</button>)}
    </div>
  )
  const options = (side: Side) => {
    const mine = picked.find((x) => x.side === side), show = phase === 'wait'
    return (
      <div className="rg-ans" role="group" aria-label={teams ? t(side === 'l' ? 'duelLeft' : 'duelRight') : t('yourAnswer')}>
        {now!.options.map((v) => (
          <button key={v} type="button" disabled={phase !== 'play' || !!mine} onClick={() => answer(v, side)}
            className={show && v === now!.answer ? 'is-ok' : mine?.v === v ? 'is-no' : ''}>{String(v).replace('-', '−')}</button>
        ))}
      </div>
    )
  }
  const weak = [...new Set(miss)].slice(0, 3).map((id) => lessonIndex.get(id)!).filter(Boolean)

  return (
    <section className={`ring is-${phase}${teams ? ' is-teams' : ''}`} aria-label={t('navDuel')}>
      <div className="rg-field is-l">{face}</div>
      <div className="rg-field is-r" ref={right} aria-hidden>{face}</div>
      <canvas ref={canvas} aria-hidden />
      <div className="rg-ctl">
        {phase === 'idle' && (
          <>
            <p className="rg-lead">{t(teams ? 'duelLead2' : 'duelLead')}{teams && <span className="rg-keys"> {t('duelKeys')}</span>}</p>
            <div className="rg-set">
              {seg(t('duelMode'), [['1', t('duelSolo')], ['2', t('duelTeams')]], teams ? '2' : '1', (v) => setTeams(v === '2'))}
              {seg(t('duelLevel'), levels.map((l) => [l.id, l.id]), level, setLevel)}
              {!teams && seg(t('duelHard'), HARD.map((x) => [x.id, t(x.key)]), hard, setHard)}
            </div>
            <button type="button" className="rg-go" onClick={start}>{t('duelStart')}</button>
          </>
        )}
        {(phase === 'play' || phase === 'wait') && (
          <>
            <div className="rg-sides">{options('l')}{teams && options('r')}</div>
            {!teams && <div className="rg-clock"><i ref={clock} /></div>}
          </>
        )}
        {phase === 'end' && (
          <>
            {weak.length > 0
              ? <p className="rg-lead">{t('duelPractice')} {weak.map((w, i) => <span key={w.lesson.id}>{i > 0 && ', '}<Link to={`/l/${w.lesson.id}`}>{tr(w.lesson.title)}</Link></span>)}</p>
              : <p className="rg-lead">{t('duelClean')}</p>}
            <div className="rg-set">
              <button type="button" className="rg-go" ref={goRef} onClick={start}>{t('duelAgain')}</button>
              <div className="rg-pick"><button type="button" onClick={stop}>{t('duelBack')}</button></div>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
