import { useEffect, useState } from 'react'
import { useLang } from '../lib/i18n'

/** Scrolltide “Astera”: sochilgan yulduzlar asta-sekin funksiya grafigiga yig‘iladi. */
const FNS: { tex: string; f: (x: number) => number }[] = [
  { tex: 'y = ½x + 1', f: (x) => x / 2 + 0.4 },
  { tex: 'y = x²', f: (x) => (x * x) / 3 - 1.4 },
  { tex: 'y = √x', f: (x) => (x < 0 ? NaN : Math.sqrt(x) * 1.1 - 1) },
  { tex: 'y = sin x', f: (x) => Math.sin(x * 1.3) * 1.3 },
  { tex: 'y = eˣ', f: (x) => Math.exp(x * 0.7) / 3 - 1.4 },
]
const N = 150
const order = [...Array(N).keys()]

export function StarGraph({ start = 0 }: { start?: number }) {
  const { t } = useLang()
  const [m, setM] = useState<number>(-1)
  useEffect(() => {
    const id = setTimeout(() => setM(start % FNS.length), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700)
    return () => clearTimeout(id)
  }, [start])
  const pos = (i: number): [number, number] => {
    if (m < 0) { const a = i * 2.39996, r = 4 + 44 * Math.sqrt(i / N); return [50 + r * Math.cos(a), 50 + r * Math.sin(a) * 0.8] }
    const u = -3.4 + (6.8 * i) / (N - 1)
    let v = FNS[m].f(u)
    if (!Number.isFinite(v)) v = -1 - ((i * 37) % 9) / 30
    v = Math.max(-2.2, Math.min(2.2, v))
    return [50 + u * 13.5, 52 - v * 18 + (((i * 53) % 5) - 2) * 0.4]
  }
  return (
    <div className="stars" aria-hidden={m < 0}>
      {order.map((i) => {
        const [x, y] = pos(i)
        return <span key={i} className={`star${i % 11 === 0 ? ' star-gold' : ''}`} style={{ left: `${x}%`, top: `${y}%`, transitionDelay: `${(i % 30) * 12}ms` }} />
      })}
      {m >= 0 && (
        <button type="button" className="stars-btn mono" onClick={() => setM((m + 1) % FNS.length)}>
          {FNS[m].tex} · {t('starsNext')} ↻
        </button>
      )}
    </div>
  )
}
