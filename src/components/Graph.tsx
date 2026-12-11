import { useId, useMemo, useState } from 'react'
import type { TheoryBlock } from '../lib/types'
import { MathText } from './MathText'

type GraphBlock = Extract<TheoryBlock, { type: 'graph' }>

/** Kichik interaktiv grafik: slayder bilan parametrni o'zgartirib, funksiya qanday o'zgarishini ko'rish. */
export function Graph({ block }: { block: GraphBlock }) {
  const [a, setA] = useState(block.param?.value ?? 1)
  const id = useId()
  const [x0, x1] = block.xRange ?? [-6, 6]
  const [y0, y1] = block.yRange ?? [-6, 6]
  const W = 360, H = 260
  const sx = (x: number) => ((x - x0) / (x1 - x0)) * W
  const sy = (y: number) => H - ((y - y0) / (y1 - y0)) * H
  const path = useMemo(() => {
    let d = ''
    let pen = false
    for (let i = 0; i <= 400; i++) {
      const x = x0 + ((x1 - x0) * i) / 400
      const y = block.fn(x, a)
      if (!Number.isFinite(y) || y < y0 - 50 || y > y1 + 50) { pen = false; continue }
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`
      pen = true
    }
    return d
  }, [a, block, x0, x1, y0, y1])

  const gridX = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i)
  const gridY = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i)
  return (
    <figure className="graph">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={block.caption}>
        {gridX.map((x) => <line key={'x' + x} x1={sx(x)} x2={sx(x)} y1={0} y2={H} className="grid" />)}
        {gridY.map((y) => <line key={'y' + y} y1={sy(y)} y2={sy(y)} x1={0} x2={W} className="grid" />)}
        <line x1={0} x2={W} y1={sy(0)} y2={sy(0)} className="axis" />
        <line y1={0} y2={H} x1={sx(0)} x2={sx(0)} className="axis" />
        <path d={path} className="curve" />
      </svg>
      <figcaption>
        <MathText text={`$${block.formula(a)}$`} className="graph-formula" />
        {block.param && (
          <label htmlFor={id} className="graph-slider">
            <MathText text={`$${block.param.name} = ${a}$`} />
            <input id={id} type="range" min={block.param.min} max={block.param.max} step={block.param.step} value={a}
              onChange={(e) => setA(Number(e.target.value))} />
          </label>
        )}
        <MathText className="muted" text={block.caption} />
      </figcaption>
    </figure>
  )
}
