import type { Figure } from '../lib/types'

const ink = 'var(--ink)'
const accent = 'var(--leaf)'

export function FigureView({ fig }: { fig: Figure }) {
  switch (fig.type) {
    case 'rect': {
      const max = Math.max(fig.w, fig.h)
      const W = 40 + (fig.w / max) * 180
      const H = 20 + (fig.h / max) * 110
      return (
        <svg className="figure" viewBox={`0 0 ${W + 70} ${H + 50}`} role="img" aria-label={`To‘g‘ri to‘rtburchak ${fig.w} va ${fig.h}`}>
          <rect x="35" y="15" width={W} height={H} fill="var(--leaf-wash)" stroke={ink} strokeWidth="2" />
          <text x={35 + W / 2} y={H + 40} textAnchor="middle">{fig.w}{fig.unit ? ` ${fig.unit}` : ''}</text>
          <text x={W + 45} y={15 + H / 2} dominantBaseline="middle">{fig.h}{fig.unit ? ` ${fig.unit}` : ''}</text>
        </svg>
      )
    }
    case 'right-triangle':
      return (
        <svg className="figure" viewBox="0 0 260 170" role="img" aria-label="To‘g‘ri burchakli uchburchak">
          <polygon points="30,140 220,140 30,20" fill="var(--leaf-wash)" stroke={ink} strokeWidth="2" />
          <polyline points="30,124 46,124 46,140" fill="none" stroke={ink} strokeWidth="1.5" />
          <text x="125" y="162" textAnchor="middle">{fig.b}</text>
          <text x="14" y="84" textAnchor="middle">{fig.a}</text>
          <text x="138" y="70" textAnchor="middle" fill={accent} fontWeight="700">{fig.c}</text>
        </svg>
      )
    case 'triangle-angles':
      return (
        <svg className="figure" viewBox="0 0 260 170" role="img" aria-label="Uchburchak burchaklari">
          <polygon points="20,145 240,145 95,20" fill="var(--leaf-wash)" stroke={ink} strokeWidth="2" />
          <text x="48" y="136">{fmtAngle(fig.A)}</text>
          <text x="198" y="136">{fmtAngle(fig.B)}</text>
          <text x="95" y="50" textAnchor="middle">{fmtAngle(fig.C)}</text>
        </svg>
      )
    case 'circle':
      return (
        <svg className="figure" viewBox="0 0 200 170" role="img" aria-label="Aylana">
          <circle cx="100" cy="85" r="70" fill="var(--leaf-wash)" stroke={ink} strokeWidth="2" />
          <line x1="100" y1="85" x2="170" y2="85" stroke={accent} strokeWidth="2" />
          <circle cx="100" cy="85" r="3" fill={ink} />
          <text x="135" y="77" textAnchor="middle">{fig.label ?? 'r'} = {fig.r}</text>
        </svg>
      )
    case 'number-line': {
      const span = fig.to - fig.from
      const X = (v: number) => 20 + ((v - fig.from) / span) * 300
      const ticks = Array.from({ length: span + 1 }, (_, i) => fig.from + i)
      return (
        <svg className="figure" viewBox="0 0 340 70" role="img" aria-label="Son o‘qi">
          <line x1="10" y1="30" x2="330" y2="30" stroke={ink} strokeWidth="2" />
          {ticks.map((v) => (
            <g key={v}>
              <line x1={X(v)} x2={X(v)} y1="24" y2="36" stroke={ink} />
              {span <= 20 && <text x={X(v)} y="56" textAnchor="middle" fontSize="12">{v}</text>}
            </g>
          ))}
          {fig.marks.map((m) => (
            <circle key={m} cx={X(m)} cy="30" r="6" fill={accent} />
          ))}
        </svg>
      )
    }
  }
}

const fmtAngle = (v: number | string) => (typeof v === 'number' ? `${v}°` : v)
