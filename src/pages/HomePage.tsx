import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { City } from '../city/City'
import { currentGrade } from '../city/level'
import { DailyCard } from '../components/DailyCard'
import { examTracks, lessonsOf, olympiadTracks } from '../content'
import { ExperimentView } from '../lenta/Experiment'
import { experiments } from '../lenta/experiments'
import { RopeBand } from '../arqon/RopeBand'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { toneOf, toneVars } from '../lib/tone'
import '../arqon/arqon.css'

export function HomePage() {
  const { t, tr } = useLang()
  const p = useProgress()
  // Tajriba o‘quvchining sinfiga mos; yangi mehmonga to‘p otish chiqadi
  const exp = useMemo(() => { const g = currentGrade(p) + 1; return experiments.find((e) => e.grade === g) ?? experiments[0] }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <City />

      <section className="lab-band" aria-labelledby="lab-h">
        <div className="wrap sec">
          <div className="lab-foot">
            <div>
              <h2 id="lab-h">{t('labTitle')}</h2>
              <p className="lead" style={{ marginTop: 12 }}>{t('labLead')}</p>
            </div>
            <Link to="/tajriba" className="btn btn-primary">{t('labAll')}</Link>
          </div>
        </div>
        <ExperimentView exp={exp} tag={t('grade', { n: exp.grade })} inLesson />
      </section>

      <RopeBand />

      <section className="wrap sec" aria-labelledby="exams-h">
        <div className="sec-top"><h2 id="exams-h">{t('exams')}</h2></div>
        <ul className="rows is-big">
          {[...olympiadTracks, ...examTracks].map((x) => (
            <li key={x.id}>
              <Link to={`/t/${x.id}`} style={toneVars(toneOf(x))}>
                <b>{tr(x.title)}</b>
                <span className="mid">{x.exam ? t('mockFormat', { q: x.exam.questions, m: x.exam.minutes, p: x.exam.passScore }) : tr(x.description)}</span>
                <span className="end">{t('lessons', { n: lessonsOf(x).length })}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="wrap" style={{ paddingBottom: 72 }}><DailyCard /></div>

      <section className="teacher tone" style={{ '--bg': 'var(--leaf-wash)', '--fg': 'var(--ink)' } as React.CSSProperties} aria-labelledby="t-h">
        <div className="wrap">
          <header>
            <h2 id="t-h">{t('navTeacher')}</h2>
            <Link to="/ustoz" className="btn btn-quiet" style={{ justifySelf: 'start' }}>{t('teachersMore')}</Link>
          </header>
          <dl className="facts">
            <div><dt>SAT Math 800/800</dt><dd>Baxriddin Davlatmurodov</dd></div>
            <div><dt>{tr({ uz: '1-toifali o‘qituvchi, 10 yillik tajriba', ru: 'Учитель 1-й категории, 10 лет опыта', en: 'First-category teacher, 10 years of experience' })}</dt><dd>Zarinabonu Alijonova</dd></div>
          </dl>
        </div>
      </section>
    </>
  )
}
