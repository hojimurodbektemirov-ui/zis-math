import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export type SolidKind = 'cube' | 'box' | 'prism' | 'pyramid' | 'cylinder' | 'cone' | 'sphere'

/** Jism o‘lchamlari piksellarda: a, b — asos tomonlari, h — balandlik, r — radius. */
export interface SolidDims { a: number; b: number; h: number; r: number }

const face = (w: number, h: number, transform: string, extra: CSSProperties = {}): CSSProperties => ({
  position: 'absolute', left: '50%', top: '50%', width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform, ...extra,
})

/** Yon yoq (uchburchak): pastki qirrasi asosda turadi va ichkariga og‘adi — piramida va konus uchun. */
const slant = (w: number, l: number, H: number, rotY: number, apothem: number, tilt: number, extra: CSSProperties = {}): CSSProperties => ({
  position: 'absolute', left: '50%', top: '50%', width: w, height: l, marginLeft: -w / 2, marginTop: H / 2 - l,
  transformOrigin: '50% 100%', transform: `rotateY(${rotY}deg) translateZ(${apothem}px) rotateX(${tilt}rad)`,
  clipPath: 'polygon(50% 0, 100% 100%, 0 100%)', ...extra,
})

function ring(n: number, r: number, h: number, poly: boolean): ReactNode[] {
  const w = 2 * r * Math.sin(Math.PI / n) + (poly ? 0 : 0.6)
  const ap = r * Math.cos(Math.PI / n)
  const out: ReactNode[] = []
  for (let i = 0; i < n; i++) {
    const shade = 0.55 + 0.45 * Math.abs(Math.cos((i / n) * Math.PI * 2 + 0.6))
    out.push(<div key={i} className={`s3d-face${poly ? '' : ' s3d-smooth'}`} style={face(w, h, `rotateY(${(i * 360) / n}deg) translateZ(${ap}px)`, { filter: `brightness(${shade})` })} />)
  }
  return out
}

function capPoly(n: number) {
  return `polygon(${Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    return `${(50 + 50 * Math.cos(a)).toFixed(2)}% ${(50 + 50 * Math.sin(a)).toFixed(2)}%`
  }).join(',')})`
}

function faces(kind: SolidKind, d: SolidDims): ReactNode {
  const { a, b, h, r } = d
  switch (kind) {
    case 'cube':
    case 'box': {
      const x = a, z = kind === 'cube' ? a : b, y = kind === 'cube' ? a : h
      return [
        face(x, y, `translateZ(${z / 2}px)`), face(x, y, `rotateY(180deg) translateZ(${z / 2}px)`, { filter: 'brightness(.7)' }),
        face(z, y, `rotateY(90deg) translateZ(${x / 2}px)`, { filter: 'brightness(.85)' }), face(z, y, `rotateY(-90deg) translateZ(${x / 2}px)`, { filter: 'brightness(.8)' }),
        face(x, z, `rotateX(90deg) translateZ(${y / 2}px)`, { filter: 'brightness(1.12)' }), face(x, z, `rotateX(-90deg) translateZ(${y / 2}px)`, { filter: 'brightness(.6)' }),
      ].map((s, i) => <div key={i} className="s3d-face" style={s} />)
    }
    case 'prism': {
      const R = a
      return [
        ...ring(6, R, h, true),
        <div key="t" className="s3d-face s3d-cap" style={face(2 * R, 2 * R, `translateY(${-h / 2}px) rotateX(90deg)`, { clipPath: capPoly(6) })} />,
        <div key="b" className="s3d-face s3d-cap" style={face(2 * R, 2 * R, `translateY(${h / 2}px) rotateX(90deg)`, { clipPath: capPoly(6), filter: 'brightness(.6)' })} />,
      ]
    }
    case 'pyramid': {
      const ap = a / 2, l = Math.hypot(h, ap), tilt = Math.atan(ap / h)
      return [
        ...[0, 90, 180, 270].map((ry, i) => <div key={i} className="s3d-face" style={slant(a, l, h, ry, ap, tilt, { filter: `brightness(${[1, 0.85, 0.7, 0.8][i]})` })} />),
        <div key="b" className="s3d-face" style={face(a, a, `translateY(${h / 2}px) rotateX(90deg)`, { filter: 'brightness(.6)' })} />,
      ]
    }
    case 'cylinder':
      return [
        ...ring(28, r, h, false),
        <div key="t" className="s3d-face s3d-cap" style={face(2 * r, 2 * r, `translateY(${-h / 2}px) rotateX(90deg)`, { borderRadius: '50%' })} />,
        <div key="b" className="s3d-face s3d-cap" style={face(2 * r, 2 * r, `translateY(${h / 2}px) rotateX(90deg)`, { borderRadius: '50%', filter: 'brightness(.6)' })} />,
      ]
    case 'cone': {
      const n = 28, w = 2 * r * Math.sin(Math.PI / n) + 0.6, ap = r * Math.cos(Math.PI / n), l = Math.hypot(h, ap), tilt = Math.atan(ap / h)
      return [
        ...Array.from({ length: n }, (_, i) => <div key={i} className="s3d-face s3d-smooth" style={slant(w, l, h, (i * 360) / n, ap, tilt, { filter: `brightness(${0.55 + 0.45 * Math.abs(Math.cos((i / n) * Math.PI * 2 + 0.6))})` })} />),
        <div key="b" className="s3d-face s3d-cap" style={face(2 * r, 2 * r, `translateY(${h / 2}px) rotateX(90deg)`, { borderRadius: '50%', filter: 'brightness(.6)' })} />,
      ]
    }
    case 'sphere':
      return [
        <div key="e" className="s3d-ring" style={face(2 * r, 2 * r, 'rotateX(90deg)')} />,
        <div key="m" className="s3d-ring" style={face(2 * r, 2 * r, 'rotateY(0deg)')} />,
        <div key="m2" className="s3d-ring" style={face(2 * r, 2 * r, 'rotateY(90deg)')} />,
      ]
  }
}

/** CSS 3D’da chizilgan jism (Scrolltide “Fabrica” atlasidagi kabi): o‘zi sekin aylanadi,
 *  sichqoncha yoki barmoq bilan suriladi, klaviaturada ← → ↑ ↓ bilan buriladi. */
export function Solid3D({ kind, dims, color, label }: { kind: SolidKind; dims: SolidDims; color: string; label: string }) {
  const [rot, setRot] = useState({ x: -22, y: 30 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const idle = useRef(0)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (mq.matches || document.documentElement.dataset.theme === 'eye') return
    let raf = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - last); last = now
      if (!drag.current && now > idle.current) setRot((r) => ({ ...r, y: r.y + dt * 0.018 }))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const sphere = kind === 'sphere'
  return (
    <div className="s3d" role="img" aria-label={label} tabIndex={0} style={{ ['--solid' as string]: color }}
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture?.(e.pointerId) }}
      onPointerMove={(e) => {
        if (!drag.current) return
        const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y
        drag.current = { x: e.clientX, y: e.clientY }
        setRot((r) => ({ x: Math.max(-80, Math.min(80, r.x - dy * 0.5)), y: r.y + dx * 0.5 }))
      }}
      onPointerUp={() => { drag.current = null; idle.current = performance.now() + 2500 }}
      onPointerCancel={() => { drag.current = null }}
      onKeyDown={(e) => {
        const k: Record<string, [number, number]> = { ArrowLeft: [0, -12], ArrowRight: [0, 12], ArrowUp: [12, 0], ArrowDown: [-12, 0] }
        const v = k[e.key]
        if (!v) return
        e.preventDefault(); idle.current = performance.now() + 4000
        setRot((r) => ({ x: Math.max(-80, Math.min(80, r.x + v[0])), y: r.y + v[1] }))
      }}>
      {sphere && <div className="s3d-ball" style={{ width: 2 * dims.r, height: 2 * dims.r }} />}
      <div className="s3d-obj" style={{ transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}>{faces(kind, dims)}</div>
      <div className="s3d-shadow" aria-hidden />
    </div>
  )
}
