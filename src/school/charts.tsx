import { useState } from 'react'
import { dateText, monthShort, Table, tone } from './ui'

export interface TopicMapData { topics: { id: string; name: string }[]; rows: { userId: number; name: string; total: number | null; cells: ({ ok: number; n: number; pct: number } | null)[] }[]; average: (number | null)[] }

/** Mavzular xaritasi: rang yonida har doim foiz yozilgan */
export function TopicMap({ d }: { d: TopicMapData }) {
  return (
    <>
      <p className="s-legend"><i className="is-good" />80% va yuqori<i className="is-mid" />50–79%<i className="is-low" />50% dan past</p>
      <Table label="Mavzular xaritasi">
        <thead><tr><th scope="col">O‘quvchi</th><th scope="col" className="s-c">Jami</th>{d.topics.map((t) => <th key={t.id} scope="col" className="s-c s-topic">{t.name}</th>)}</tr></thead>
        <tbody>{d.rows.map((r) => (
          <tr key={r.userId}><th scope="row">{r.name}</th><td className="s-c"><b>{r.total === null ? '' : `${r.total}%`}</b></td>
            {r.cells.map((c, i) => <td key={i} className={c ? `s-c s-heat is-${tone(c.pct)}` : 's-c'} title={c ? `${r.name}, ${d.topics[i].name}: ${c.n} tadan ${c.ok} tasi to‘g‘ri` : undefined}>{c ? `${c.pct}%` : ''}</td>)}</tr>
        ))}</tbody>
        <tfoot><tr><th scope="row">Sinf o‘rtachasi</th><td />{d.average.map((a, i) => <td key={i} className={a === null ? 's-c' : `s-c s-heat is-${tone(a)}`}>{a === null ? '' : `${a}%`}</td>)}</tr></tfoot>
      </Table>
    </>
  )
}

export interface GrowthData { exams: { id: number; title: string; at: number; total: number }[]; students: { userId: number; name: string; points: (number | null)[] }[]; average: (number | null)[] }

/** O‘sish grafigi: sinf o‘rtachasi va xohlasa bitta o‘quvchi */
export function Growth({ d }: { d: GrowthData }) {
  const [who, setWho] = useState(0)
  const [hover, setHover] = useState<number | null>(null)
  const person = d.students.find((s) => s.userId === who)
  const W = 760, H = 260, L = 40, R = 130, T = 16, B = 34
  const n = d.exams.length
  const x = (i: number) => (n === 1 ? L + (W - L - R) / 2 : L + ((W - L - R) * i) / (n - 1))
  const y = (v: number) => T + (H - T - B) * (1 - v / 100)
  const path = (v: (number | null)[]) => { let pen = false; return v.map((p, i) => { if (p === null) return ''; const s = `${pen ? 'L' : 'M'}${x(i)} ${y(p)}`; pen = true; return s }).join('') }
  const lines = [{ name: 'Sinf o‘rtachasi', cls: 'is-class', v: d.average }, ...(person ? [{ name: person.name, cls: 'is-person', v: person.points }] : [])]
  const lastOf = (v: (number | null)[]) => { for (let i = v.length - 1; i >= 0; i--) if (v[i] !== null) return i; return -1 }
  const ends = lines.map((l) => { const i = lastOf(l.v); return i < 0 ? null : y(l.v[i]!) })
  // Ikki yozuv ustma-ust tushmasin
  if (ends.length === 2 && ends[0] !== null && ends[1] !== null && Math.abs(ends[0] - ends[1]) < 18) { const up = ends[1] <= ends[0]; ends[0] += up ? 9 : -9; ends[1] += up ? -9 : 9 }
  const step = Math.max(1, Math.ceil(n / 8))
  return (
    <div className="s-growth">
      <label className="s-field s-inline"><span className="s-label">O‘quvchi bilan solishtirish</span>
        <select className="text-input" value={who} onChange={(e) => setWho(Number(e.target.value))}><option value={0}>Faqat sinf</option>{d.students.map((s) => <option key={s.userId} value={s.userId}>{s.name}</option>)}</select></label>
      <div className="s-chart">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Oylik imtihonlardagi o‘rtacha foiz: ${d.average.map((a, i) => `${dateText(d.exams[i].at)} ${a ?? 'natija yo‘q'}`).join(', ')}`} onPointerLeave={() => setHover(null)}>
          {[0, 50, 80, 100].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="s-grid" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}%</text></g>)}
          {d.exams.map((e, i) => (i % step === 0 || i === n - 1) && <text key={e.id} x={x(i)} y={H - 10} textAnchor="middle">{monthShort(e.at)}</text>)}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="s-cross" />}
          {lines.map((l, k) => { const i = lastOf(l.v); return <g key={l.cls} className={l.cls}><path d={path(l.v)} />{l.v.map((p, j) => p !== null && <circle key={j} cx={x(j)} cy={y(p)} r={hover === j ? 6 : 4.5} />)}{i >= 0 && <text x={x(i) + 12} y={ends[k]! + 4} className="s-end">{l.name.length > 16 ? `${l.name.slice(0, 15)}…` : l.name}</text>}</g> })}
          {d.exams.map((e, i) => <rect key={e.id} x={x(i) - (W - L - R) / Math.max(2, 2 * (n - 1))} width={(W - L - R) / Math.max(1, n - 1)} y={0} height={H} fill="transparent" onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />)}
        </svg>
        {hover !== null && <div className="s-tip" style={{ left: `${Math.min(80, Math.max(16, (x(hover) / W) * 100))}%` }}><b>{d.exams[hover].title}</b><span>{dateText(d.exams[hover].at)}</span>{lines.map((l) => <span key={l.cls}>{l.name}: <b>{l.v[hover] === null ? 'qatnashmagan' : `${l.v[hover]}%`}</b></span>)}</div>}
      </div>
      <details className="s-more"><summary>Jadval ko‘rinishi</summary>
        <Table label="O‘sish jadvali"><thead><tr><th scope="col">O‘quvchi</th>{d.exams.map((e) => <th key={e.id} scope="col" className="s-c">{monthShort(e.at)}</th>)}</tr></thead>
          <tbody>{d.students.map((s) => <tr key={s.userId}><th scope="row">{s.name}</th>{s.points.map((p, i) => <td key={i} className="s-c">{p === null ? '' : `${p}%`}</td>)}</tr>)}</tbody>
          <tfoot><tr><th scope="row">Sinf o‘rtachasi</th>{d.average.map((p, i) => <td key={i} className="s-c"><b>{p === null ? '' : `${p}%`}</b></td>)}</tr></tfoot></Table>
      </details>
    </div>
  )
}
