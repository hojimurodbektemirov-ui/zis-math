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
    <>
      <nav className="crumbs"><Link to="/">{t('navHome')}</Link></nav>
      <header className="atlas-head">
        <span className="mono">N° 03 · {t('atlasTag')}</span>
        <h1>{t('atlasTitle')} <i>{t('atlasItalic')}</i></h1>
      </header>
      <div className="atlas">
        <nav className="atlas-list" aria-label={t('atlasSolids')}>
          <span className="mono">{t('atlasSolids')} · {atlas.length}</span>
          {atlas.map((x, k) => (
            <button key={x.id} type="button" aria-pressed={k === i} className="atlas-item" onClick={() => setI(k)}>
              <span className="atlas-swatch" style={{ background: x.color }} aria-hidden />
              <span><b>{tr(x.name)}</b><small>{tr(x.grade)}</small></span>
            </button>
          ))}
        </nav>
        <div className="atlas-stage">
          <p className="atlas-note" aria-hidden>{t('atlasNote')}</p>
          <Solid3D key={s.id} kind={s.id} dims={dims} color={s.color} label={tr(s.name)} />
          <div className="atlas-sliders">
            {s.params.map((x) => (
              <label key={x.key} className="atlas-slider">
                <span className="mono">{x.label} = {p[x.key]}</span>
                <input type="range" min={x.min} max={x.max} step={1} value={p[x.key]}
                  onChange={(e) => setVals((v) => ({ ...v, [s.id]: { ...v[s.id], [x.key]: Number(e.target.value) } }))} />
              </label>
            ))}
          </div>
        </div>
        <aside className="atlas-info" aria-live="polite">
          <span className="mono atlas-kicker">● {t('atlasPicked')}</span>
          <h2>{tr(s.name)}</h2>
          <p className="atlas-tag">{tr(s.tag)}</p>
          <p className="small">{tr(s.desc)}</p>
          <span className="mono muted">{t('atlasFormulas')}</span>
          <dl className="atlas-facts">
            {s.values.map((v) => (
              <div key={v.tex}>
                <dt>{tr(v.label)}<MathText text={`$${v.tex}$`} /></dt>
                <dd>{fmt(v.value(p), lang)}</dd>
              </div>
            ))}
          </dl>
          {lesson && <Link to={`/l/${lesson.lesson.id}`} className="btn btn-primary">{t('atlasPractice')}: {tr(lesson.lesson.title)}</Link>}
        </aside>
      </div>
    </>
  )
}
