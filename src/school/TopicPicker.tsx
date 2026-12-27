import { useMemo, useState } from 'react'
import { useLoad, type Level, type Topic, type TopicCount } from './api'
import { Await, Field } from './ui'

/** Mavzularni tanlash: yonida tasdiqlangan savollar soni (A, B, C) */
export function TopicPicker({ grade, usages, value, onChange }: { grade: number | null; usages: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const load = useLoad<{ topics: Topic[]; counts: TopicCount[] }>('/topics')
  const [g, setG] = useState<number | null>(null)
  const [q, setQ] = useState('')
  const counts = useMemo(() => {
    const m = new Map<string, Record<Level, number>>()
    for (const c of load.data?.counts ?? []) {
      if (c.kind !== 'choice' || c.status !== 'tasdiqlangan' || !usages.includes(c.usage)) continue
      const r = m.get(c.topic_id) ?? { A: 0, B: 0, C: 0 }
      r[c.level] += c.n
      m.set(c.topic_id, r)
    }
    return m
  }, [load.data, usages])
  return (
    <Await of={load} rows={6}>{(d) => {
      const grades = [...new Set(d.topics.map((t) => t.grade))].sort((a, b) => a - b)
      const cur = g ?? (grade && grades.includes(grade) ? grade : 0)
      const list = d.topics.filter((t) => (!cur || t.grade === cur) && t.name.toLowerCase().includes(q.trim().toLowerCase()))
      return (
        <fieldset className="s-picker">
          <legend>Mavzular{value.length > 0 && <span className="muted">, {value.length} ta tanlandi</span>}</legend>
          <div className="s-filters">
            <Field label="Qidirish"><input className="text-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
            <Field label="Sinf"><select className="text-input" value={cur} onChange={(e) => setG(Number(e.target.value))}><option value={0}>Hammasi</option>{grades.map((x) => <option key={x} value={x}>{x}-sinf</option>)}</select></Field>
          </div>
          <div className="s-picks">
            {list.map((t) => {
              const c = counts.get(t.id)
              return (
                <label key={t.id} className={c ? '' : 'is-off'}>
                  <input type="checkbox" checked={value.includes(t.id)} disabled={!c && !value.includes(t.id)} onChange={(e) => onChange(e.target.checked ? [...value, t.id] : value.filter((x) => x !== t.id))} />
                  <span>{t.name}</span><small>{c ? `A ${c.A}, B ${c.B}, C ${c.C}` : 'tasdiqlangan savol yo‘q'}</small>
                </label>
              )
            })}
            {!list.length && <p className="muted">Bunday mavzu topilmadi.</p>}
          </div>
          {value.length > 0 && <p className="small muted">Tanlangan: {d.topics.filter((t) => value.includes(t.id)).map((t) => t.name).join('; ')} <button type="button" className="s-link" onClick={() => onChange([])}>Tanlovni tozalash</button></p>}
        </fieldset>
      )
    }}</Await>
  )
}
