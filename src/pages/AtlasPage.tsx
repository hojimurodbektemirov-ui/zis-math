import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MathText } from '../components/MathText'
import { Solid3D } from '../components/Solid3D'
import { lessonIndex } from '../content'
import { atlas } from '../content/atlas'
import { useLang } from '../lib/i18n'

/** Sonni o‘zbekcha ko‘rinishda chiqaradi: vergul bilan, ko‘pi bilan 2 xona. */
const fmt = (n: number, lang: string) => {
  const s = String(Math.round(n * 100) / 100)
  return lang === 'en' ? s : s.replace('.', ',')
}

/** Geometriya atlasi (Scrolltide “Fabrica” anatomiya atlasidan ilhomlangan, Desmos/GeoGebra kabi jonli o‘lchamlar bilan). */
export function AtlasPage() {
  const { t, tr, lang } = useLang()
  const [i, setI] = useState(0)
  const s = atlas[i]
  const [vals, setVals] = useState<Record<string, Record<string, number>>>({})
  const p = useMemo(() => ({ ...Object.fromEntries(s.params.map((x) => [x.key, x.value])), ...vals[s.id] }), [s, vals])
  const unit = 26
  const dims = { a: (p.a ?? 4) * unit, b: (p.b ?? 4) * unit, h: (p.h ?? 4) * unit, r: (p.r ?? 3) * unit }
  if (s.id === 'prism') dims.a = (p.a ?? 3) * unit * 0.9
  const lesson = lessonIndex.get(s.lesson)

  return (
    <div className="wrap sec" style={{ paddingTop: 40 }}>
      <h1>{t('atlasTitle')}</h1>
      <p className="lead" style={{ marginTop: 16 }}>{t('atlasNote')}</p>
      <div className="atlas-tabs" role="group" aria-label={t('atlasSolids')}>
        {atlas.map((x, k) => <button key={x.id} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{tr(x.name)}</button>)}
      </div>
      <div className="atlas">
        <div className="atlas-stage">
          <Solid3D key={s.id} kind={s.id} dims={dims} color={s.color} label={tr(s.name)} />
          {s.params.map((x) => (
            <label key={x.key} className="atlas-slider">
              <span>{x.label} = {p[x.key]}</span>
              <input type="range" min={x.min} max={x.max} step={1} value={p[x.key]}
                onChange={(e) => setVals((v) => ({ ...v, [s.id]: { ...v[s.id], [x.key]: Number(e.target.value) } }))} />
            </label>
          ))}
        </div>
        <section className="atlas-info" aria-live="polite">
          <h2>{tr(s.name)}</h2>
          <p>{tr(s.desc)}</p>
          <dl className="atlas-facts">
            {s.values.map((v) => (
              <div key={v.tex}>
                <dt><span>{tr(v.label)}</span><MathText text={`$${v.tex}$`} /></dt>
                <dd>{fmt(v.value(p), lang)}</dd>
              </div>
            ))}
          </dl>
          {lesson && <Link to={`/l/${lesson.lesson.id}`} className="btn btn-primary">{t('atlasPractice')}: {tr(lesson.lesson.title)}</Link>}
        </section>
      </div>
    </div>
  )
}
