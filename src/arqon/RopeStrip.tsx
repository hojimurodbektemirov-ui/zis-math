import { useEffect, useRef } from 'react'
import { isCalm, useTheme } from '../lib/theme'
import { createRope, GOAL } from './rope'
import './arqon.css'

interface End { name: string; points: number }

/** Ustoz ekranidagi kichik arqon: ikki yetakchi orasidagi ball farqini ko‘rsatadi. */
export function RopeStrip({ left, right }: { left: End; right: End }) {
  const theme = useTheme()
  const cv = useRef<HTMLCanvasElement>(null)
  const side = useRef<HTMLDivElement>(null)
  const rope = useRef<ReturnType<typeof createRope>>(null)
  const top = Math.max(left.points, right.points, 1)
  const pos = ((right.points - left.points) / top) * GOAL
  useEffect(() => {
    const r = (rope.current = createRope(cv.current!, { calm: isCalm(theme), right: side.current! }))
    return () => r.dispose()
  }, [theme])
  useEffect(() => { rope.current?.set(pos) }, [pos, theme])
  const names = <><p className="is-l">{left.name}<b>{left.points}</b></p><p className="is-r">{right.name}<b>{right.points}</b></p></>
  return (
    <div className="strip" role="img" aria-label={`${left.name}: ${left.points}, ${right.name}: ${right.points}`}>
      <div className="rg-field">{names}</div>
      <div className="rg-field is-r" ref={side}>{names}</div>
      <canvas ref={cv} />
    </div>
  )
}
