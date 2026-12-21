import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { lessonsOf, olympiadTracks } from '../content'
import { useLang } from '../lib/i18n'
import { seeded } from '../lib/rng'
import { instantiate } from '../lib/session'
import { ExerciseCard } from './Practice'

/** Vokzal tablosi kabi aylanuvchi harflar (Scrolltide “LAST TRAIN” g‘oyasi). Har harf o‘z kechikishi bilan “ag‘dariladi”. */
export function SplitFlap({ text, label }: { text: string; label?: string }) {
  return (
    <span className="flap" role="img" aria-label={label ?? text}>
      {[...text].map((ch, i) => (
        <span key={`${text}-${i}`} className="flap-ch" style={{ animationDelay: `${i * 28}ms` }} aria-hidden>
          {ch === ' ' ? '\u00a0' : ch}
        </span>
      ))}
    </span>
  )
}

export interface BoardRow { no: string; code: string; title: string; format: string; to: string }

/** IRN sinovlari va olimpiada mavzulari “jo‘nashlar” tablosi ko‘rinishida. */
export function useBoardRows(): BoardRow[] {
  const { tr, t } = useLang()
  const rows: BoardRow[] = []
  const irn = olympiadTracks.find((x) => x.id === 'irn')!
  const oly = olympiadTracks.find((x) => x.id === 'olympiad')!
  irn.units.forEach((u) => {
    rows.push({
      no: String(rows.length + 1).padStart(2, '0'),
      code: `IRN ${tr(u.title).match(/\d+\s*[–-]\s*\d+/)?.[0] ?? ''}`.trim(),
      title: tr(u.title),
      format: irn.exam ? `${irn.exam.questions} · ${irn.exam.minutes}′ · ${irn.exam.passScore}` : '',
      to: `/exam/irn?unit=${u.id}`,
    })
  })
  lessonsOf(oly).forEach((l) => {
    rows.push({ no: String(rows.length + 1).padStart(2, '0'), code: tr(oly.short).toUpperCase(), title: tr(l.title), format: t('minutes', { n: l.minutes }), to: `/l/${l.id}` })
  })
  return rows
}

export function TestBoard({ rows, compact = false }: { rows: BoardRow[]; compact?: boolean }) {
  const { t } = useLang()
  return (
    <div className={`board${compact ? ' board-compact' : ''}`}>
      <div className="board-head mono" aria-hidden>
        <span>{t('boardNo')}</span><span>{t('boardTest')}</span><span className="board-fmt">{t('boardFormat')}</span><span />
      </div>
      <ol className="board-rows">
        {rows.map((r) => (
          <li key={r.no}>
            <Link to={r.to} className="board-row">
              <span className="board-no mono">{r.no}</span>
              <span className="board-main"><SplitFlap text={r.code} /><span className="board-title">{r.title}</span></span>
              <span className="board-fmt mono">{r.format}</span>
              <span className="board-go mono"><span className="board-go-t">{t('boardGo')} </span>→</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** AoPS va Brilliant’dagi “kun masalasi”: sana bo‘yicha tanlanadi, hamma o‘quvchida bir xil. */
export function DailyProblem() {
  const { t, tr } = useLang()
  const { ex, ref, label } = useMemo(() => {
    const d = new Date()
    const day = d.getFullYear() * 1000 + Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 864e5)
    const pool = olympiadTracks.flatMap((tr0) => lessonsOf(tr0).map((lesson) => ({ lesson, track: tr0 })))
    const rng = seeded(day)
    const ref = pool[Math.floor(rng() * pool.length)]
    const src = ref.lesson.practice[Math.floor(rng() * ref.lesson.practice.length)]
    return { ex: instantiate(src, rng), ref, label: d.toLocaleDateString() }
  }, [])
  return (
    <section id="daily" className="daily-oly" aria-labelledby="daily-oly-h">
      <div className="daily-oly-head">
        <span className="mono">{label}</span>
        <h2 id="daily-oly-h">{t('dailyOly')}</h2>
        <p className="muted small">{t('dailyOlyNote')}</p>
        <Link to={`/l/${ref.lesson.id}`} className="small">{tr(ref.track.short)}: {tr(ref.lesson.title)} →</Link>
      </div>
      <ExerciseCard ex={ex} index={0} total={1} onResolved={() => {}} autoFocus={false} />
    </section>
  )
}

/** Plakat sarlavha bloki: qorong‘i fon, chapda bordo diagonal, ulkan ixcham sarlavha. */
export function Poster({ tag, title, children, side, size = 'xl' }: { tag: string; title: string; children?: ReactNode; side?: ReactNode; art?: ReactNode; size?: 'xl' | 'md' }) {
  return (
    <section className={`poster poster-${size}`}>
      <PaperWaves />
      <div className="poster-inner">
        <div className="poster-copy">
          <span className="poster-tag mono">{tag}</span>
          <h1 className={`poster-title poster-title-${size}`}>{title}</h1>
          {children}
        </div>
        {side && <div className="poster-side">{side}</div>}
      </div>
    </section>
  )
}

/** “Qog‘oz to‘lqinlari”: qatlam-qatlam kesilgan qog‘oz to‘lqinlar, har biri o‘z tezligida suzadi.
 *  Har bir yo‘l ikki marta takrorlangan (0…2400), shuning uchun −50% siljish uzluksiz aylanadi. */
const waveLayers = [
  { c: 'var(--w1)', y: 70, a: 26, d: 46 },
  { c: 'var(--w2)', y: 112, a: 30, d: 38 },
  { c: 'var(--w3)', y: 152, a: 24, d: 30 },
  { c: 'var(--w4)', y: 190, a: 20, d: 24 },
  { c: 'var(--w5)', y: 226, a: 14, d: 18 },
]
function wavePath(y: number, a: number, phase: number) {
  let d = `M0 ${y}`
  for (let x = 0; x < 2400; x += 300) {
    const s = (x / 300 + phase) % 2 === 0 ? -a : a
    d += ` C${x + 100} ${y + s} ${x + 200} ${y + s} ${x + 300} ${y}`
  }
  return d + ' L2400 260 L0 260 Z'
}
export function PaperWaves() {
  return (
    <svg className="paper-waves" viewBox="0 0 1200 260" preserveAspectRatio="none" aria-hidden>
      <defs>
        <filter id="paper-shadow" x="-5%" y="-30%" width="110%" height="160%">
          <feDropShadow dx="0" dy="-5" stdDeviation="5" floodColor="#3b1a10" floodOpacity="0.22" />
        </filter>
      </defs>
      {waveLayers.map((l, i) => (
        <path key={i} className={`pw pw-${i + 1}`} d={wavePath(l.y, l.a, i)} fill={l.c} filter="url(#paper-shadow)" style={{ animationDuration: `${l.d}s` }} />
      ))}
    </svg>
  )
}

export function Pencil() {
  return (
    <svg className="poster-pencil" viewBox="0 0 120 440" aria-hidden>
      <rect x="30" y="40" width="60" height="300" rx="6" fill="#f2b630" />
      <rect x="30" y="40" width="20" height="300" fill="#d79b1c" />
      <rect x="30" y="18" width="60" height="30" rx="6" fill="#f4efe6" />
      <rect x="30" y="44" width="60" height="10" fill="#8a8178" />
      <polygon points="30,340 90,340 60,420" fill="#e8d4b0" />
      <polygon points="50,390 70,390 60,420" fill="#151316" />
    </svg>
  )
}

/** Olimpiada belgisi: medal (ikkinchi plakat sahifasi uchun). */
export function Medal() {
  return (
    <svg className="poster-pencil poster-medal" viewBox="0 0 160 300" aria-hidden>
      <polygon points="40,0 75,0 95,120 60,120" fill="#a3164a" />
      <polygon points="85,0 120,0 100,120 65,120" fill="#c2185b" />
      <circle cx="80" cy="190" r="74" fill="#f2b630" />
      <circle cx="80" cy="190" r="56" fill="none" stroke="#151316" strokeWidth="6" />
      <text x="80" y="214" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize="64" fill="#151316">∑</text>
    </svg>
  )
}
