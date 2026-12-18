import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseCard } from '../components/Practice'
import { DailyCard } from '../components/DailyCard'
import { MasteryBar } from '../components/Mastery'
import { SectionHead } from '../components/SectionHead'
import { examTracks, gradeTracks, lessonIndex, lessonsOf } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { seeded } from '../lib/rng'
import { instantiate } from '../lib/session'

const heroLessons = ['g2-add-100', 'a7-formulas', 'a8-quadratic', 'ol-modular']

/** Yuguruvchi lenta: platformadagi mavzulardan mashhur formulalar. */
const formulas = ['a² + b² = c²', 'x = (−b ± √D) / 2a', 'sin²α + cos²α = 1', 'eⁱᵖ + 1 = 0', '∑ 1/n² = π²/6', 'logₐ(xy) = logₐx + logₐy', '(a + b)² = a² + 2ab + b²', 'S = πr²', "f′(x) = lim (f(x+h) − f(x)) / h", 'n! = 1·2·3·…·n']

/** Sarlavhaning oxirgi so‘zi oltin “marker” bilan ajratiladi — har uch tilda ham ishlaydi. */
function HeroTitle({ text }: { text: string }) {
  const i = text.lastIndexOf(' ')
  if (i < 0) return <h1 className="hero-title">{text}</h1>
  return <h1 className="hero-title">{text.slice(0, i)} <mark>{text.slice(i + 1)}</mark></h1>
}

export function HomePage() {
  const { t, tr } = useLang()
  const p = useProgress()
  const [n, setN] = useState(0)
  const ex = useMemo(() => {
    const ref = lessonIndex.get(heroLessons[n % heroLessons.length])!
    const rng = seeded(Date.now())
    const src = ref.lesson.practice[0]
    return { ex: instantiate(src, rng), ref }
  }, [n])

  const doneIn = (id: string) => {
    const tr0 = gradeTracks.concat(examTracks).find((x) => x.id === id)!
    const ls = lessonsOf(tr0)
    return { done: ls.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length, total: ls.length }
  }

  return (
    <>
      <section className="hero">
        <div className="hero-meta mono" aria-hidden>
          <span>N° 01 / ZIS-math</span>
          <span>41.31° N · 69.24° E · Toshkent</span>
          <span>1–11 · IRN · SAT · AP</span>
        </div>
        <div className="hero-grid">
          <div className="hero-copy">
            <HeroTitle text={t('heroTitle')} />
            <p className="lead">{t('heroLead')}</p>
            <div className="hero-actions">
              <a href="#grades" className="btn btn-primary">{t('pickGrade')} <span aria-hidden>↓</span></a>
              <Link to="/t/sat" className="btn btn-quiet">SAT Math</Link>
              <Link to="/t/irn" className="btn btn-quiet">IRN</Link>
            </div>
          </div>
          <div className="hero-try">
            <div className="hero-try-head">
              <span className="mono">{t('heroTry')}</span>
              <Link to={`/l/${ex.ref.lesson.id}`} className="muted small">{tr(ex.ref.track.title)}: {tr(ex.ref.lesson.title)}</Link>
            </div>
            <ExerciseCard key={n} ex={ex.ex} index={0} total={1} onResolved={() => {}} autoFocus={false} />
            <button className="btn btn-quiet btn-small" onClick={() => setN(n + 1)}>{t('newProblem')} <span aria-hidden>↻</span></button>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden>
        <div className="marquee-track">
          {formulas.concat(formulas).map((f, i) => <span key={i}>{f}</span>)}
        </div>
      </div>

      <DailyCard />

      <section id="grades" className="section">
        <SectionHead n={1} title={t('grades')} aside="1 → 11" />
        <ol className="grade-grid">
          {gradeTracks.map((g) => {
            const d = doneIn(g.id)
            return (
              <li key={g.id}>
                <Link to={`/t/${g.id}`} className={`grade-tile grade-${g.group}`}>
                  <span className="grade-num">{String(g.grade).padStart(2, '0')}</span>
                  <span className="grade-label">{t('grade', { n: g.grade! })}</span>
                  <span className="grade-desc">{tr(g.description)}</span>
                  <MasteryBar done={d.done} total={d.total} />
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="section">
        <SectionHead n={2} title={t('exams')} />
        <ul className="exam-list">
          {examTracks.map((x) => {
            const d = doneIn(x.id)
            return (
              <li key={x.id}>
                <Link to={`/t/${x.id}`} className="exam-row">
                  <span className="exam-badge">{tr(x.short)}</span>
                  <span className="exam-main">
                    <strong>{tr(x.title)}</strong>
                    <span className="muted">{tr(x.description)}</span>
                  </span>
                  <span className="exam-meta">
                    {x.exam && <span className="small">{t('mockFormat', { q: x.exam.questions, m: x.exam.minutes, p: x.exam.passScore })}</span>}
                    <span className="small muted">{t('lessonsDone', { d: d.done, n: d.total })}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="section teacher-teaser">
        <div>
          <span className="idx mono">03</span>
          <h2>{t('navTeacher')}</h2>
          <p><b>Baxriddin Davlatmurodov</b>: matematika va SAT Math ustozi, SAT Math 800/800. 100 nafar o‘quvchini SAT Math’da 700+ natijaga olib chiqqan.</p>
          <p><b>Zarinabonu Alijonova</b>: 1-toifali matematika o‘qituvchisi, 10 yillik tajriba, xalqaro SAT sertifikati sohibi.</p>
        </div>
        <Link to="/ustoz" className="btn btn-quiet">{t('teachersMore')}</Link>
      </section>
    </>
  )
}
