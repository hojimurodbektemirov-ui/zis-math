import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { isCalm, useTheme } from '../lib/theme'
import { toneVars } from '../lib/tone'
import type { Experiment } from './experiments'
import './lenta.css'

interface Run { p: number; want: number; fly: number; hit: number; done: boolean; dirty: boolean }
const fresh = (e: Experiment): Run => ({ p: e.start, want: e.start, fly: 0, hit: 0, done: false, dirty: true })

/** Bitta tajriba: rasmni sudrab yoki pastdagi tugma bilan qiymatni o‘zgartirasan, to‘g‘ri joyda qoida ochiladi. */
export function ExperimentView({ exp, onNext, onDone, inLesson, first, tag }: { exp: Experiment; onNext?: () => void; onDone?: () => void; inLesson?: boolean; first?: boolean; tag?: ReactNode }) {
  const { t, tr, lang } = useLang()
  const theme = useTheme()
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const after = useRef<HTMLParagraphElement>(null)
  const run = useRef<Run>(null)
  run.current ??= fresh(exp)
  const [want, setWant] = useState(exp.start)
  const [done, setDone] = useState(false)
  const [missed, setMissed] = useState(false)
  const n = (v: number, d = 1) => { const s = v.toFixed(d).replace('-', '−'); return lang === 'en' ? s : s.replace('.', ',') }
  const value = missed ? t('labMiss') : exp.value(want, { n, t: tr })

  const win = () => {
    const o = run.current!
    if (o.done) return
    o.done = true
    setMissed(false)
    setDone(true)
    onDone?.()
    if (document.activeElement === range.current) requestAnimationFrame(() => after.current?.focus({ preventScroll: true }))
  }
  const change = (v: number, end = false) => {
    const o = run.current!
    if (o.done || o.fly) return
    let w = Math.max(0, Math.min(1, v))
    for (const a of exp.answers) if (Math.abs(w - a) < 0.006) w = a
    o.want = w
    setMissed(false)
    setWant(w)
    if (end && !exp.action && exp.ok(w)) win()
  }
  const reset = () => { run.current = fresh(exp); setWant(exp.start); setDone(false); requestAnimationFrame(() => range.current?.focus({ preventScroll: true })) }

  // Chizish sikli React’dan tashqarida: har kadrda qayta render bo‘lmasin
  const live = useRef({ win, n, tr, setMissed })
  live.current = { win, n, tr, setMissed }
  useEffect(() => {
    const c = canvas.current!, box = root.current!, g = c.getContext('2d')
    if (!g) return
    const calm = isCalm(theme)
    let raf = 0, W = 0, H = 0
    const stage = {
      n: (v: number, d?: number) => live.current.n(v, d),
      t: (x: Parameters<typeof tr>[0]) => live.current.tr(x),
      calm,
      get fly() { return run.current!.fly }, set fly(v) { run.current!.fly = v },
      get hit() { return run.current!.hit }, set hit(v) { run.current!.hit = v },
      win: () => live.current.win(),
      miss: () => live.current.setMissed(true),
    }
    const moves = exp.draw.length > 3
    const frame = (ms: number) => {
      raf = requestAnimationFrame(frame)
      const o = run.current!, w = box.clientWidth, h = box.clientHeight, r = Math.min(devicePixelRatio, 2)
      if (w !== W || h !== H) { W = w; H = h; c.width = Math.round(w * r); c.height = Math.round(h * r); o.dirty = true }
      if (o.p !== o.want) { o.p += (o.want - o.p) * (calm ? 1 : 0.3); if (Math.abs(o.want - o.p) < 0.0005) o.p = o.want; o.dirty = true }
      if (!o.dirty && (!moves || (calm && !o.fly))) return
      o.dirty = false
      const txt = box.querySelector<HTMLElement>('.xp-txt')!, bar = box.querySelector<HTMLElement>('.xp-bar')!
      const phone = W <= 860, low = H - bar.offsetTop
      const top = phone ? txt.offsetTop + txt.offsetHeight + 16 : 40
      const area = phone ? { x: 20, y: top, w: W - 40, h: H - top - low - 20 } : { x: W * 0.37, y: top, w: W * 0.63 - 104, h: H - top - low - 40 }
      g.setTransform(r, 0, 0, r, 0, 0)
      g.clearRect(0, 0, W, H)
      g.lineCap = 'butt'
      exp.draw(g, { ...area, W, H }, o.p, ms, stage)
    }
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { run.current!.dirty = true; raf = requestAnimationFrame(frame) } })
    io.observe(box)
    void document.fonts.load('900 24px "Rubik Variable"', '0π').then(() => { run.current!.dirty = true })
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [exp, theme])
  useEffect(() => { run.current!.dirty = true }, [lang, done])

  const drag = useRef<{ x: number; p: number } | null>(null)
  const H = first ? 'h1' : 'h2'
  return (
    <section ref={root} className={`xp tone${inLesson ? ' xp-lesson' : ''}${done ? ' is-done' : ''}${exp.high ? ' is-high' : ''}`} style={toneVars(exp.tone)} aria-label={tr(exp.title)}>
      <canvas ref={canvas} aria-hidden
        onPointerDown={(e) => { if (e.button) return; drag.current = { x: e.clientX, p: run.current!.want }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => { const d = drag.current; if (d) change(d.p + (e.clientX - d.x) / (root.current!.clientWidth * 0.55)) }}
        onPointerUp={() => { if (drag.current) change(run.current!.want, true); drag.current = null }}
        onPointerCancel={() => { drag.current = null }} />
      <div className="xp-txt">
        {tag && <p className="xp-tag">{tag}</p>}
        <H style={{ '--n': Math.max(...tr(exp.title).split(' ').map((w) => w.length)) } as React.CSSProperties}>{tr(exp.title)}</H>
        <p>{tr(exp.task)}</p>
      </div>
      <div className="xp-bar">
        <output className={missed ? 'xp-val is-long' : 'xp-val'}>{value}</output>
        {done ? (
          <>
            <p className="xp-why" ref={after} tabIndex={-1}>{tr(exp.why)}</p>
            <div className="xp-acts">
              <button type="button" className="xp-quiet" onClick={reset}>{t('labAgain')}</button>
              {!inLesson && <Link className="xp-quiet" to={`/l/${exp.lesson}`}>{t('labToLesson')}</Link>}
              {onNext && <button type="button" className="xp-go" onClick={onNext}>{t('labNext')}</button>}
            </div>
          </>
        ) : (
          <>
            <input ref={range} type="range" min={0} max={1000} value={want * 1000} aria-label={`${t('labSlider')}: ${tr(exp.task)}`} aria-valuetext={value}
              style={{ '--p': `${want * 100}%` } as React.CSSProperties}
              onChange={(e) => change(Number(e.target.value) / 1000)}
              onPointerUp={() => change(run.current!.want, true)}
              onKeyUp={(e) => { if (/Arrow|Page|Home|End/.test(e.key)) change(run.current!.want, true) }} />
            {exp.action && <button type="button" className="xp-go" onClick={() => { const o = run.current!; if (!o.fly) { setMissed(false); o.fly = performance.now() } }}>{tr(exp.action)}</button>}
          </>
        )}
      </div>
    </section>
  )
}
