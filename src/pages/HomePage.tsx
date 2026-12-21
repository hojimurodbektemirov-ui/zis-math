import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseCard } from '../components/Practice'
import { DailyCard } from '../components/DailyCard'
import { KeysHero } from '../components/KeysHero'
import { Solid3D } from '../components/Solid3D'
import { MasteryBar } from '../components/Mastery'
import { Poster, TestBoard, useBoardRows } from '../components/Olympiad'
import { SectionHead } from '../components/SectionHead'
import { allTracks, examTracks, gradeTracks, lessonIndex, lessonsOf } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { seeded } from '../lib/rng'
import { instantiate } from '../lib/session'

const heroLessons = ['g2-add-100', 'a7-formulas', 'a8-quadratic', 'ol-modular']

/** Yuguruvchi lenta: platformadagi mavzulardan mashhur formulalar. */
const formulas = ['a² + b² = c²', 'x = (−b ± √D) / 2a', 'sin²α + cos²α = 1', 'eⁱᵖ + 1 = 0', '∑ 1/n² = π²/6', 'logₐ(xy) = logₐx + logₐy', '(a + b)² = a² + 2ab + b²', 'S = πr²', "f′(x) = lim (f(x+h) − f(x)) / h", 'n! = 1·2·3·…·n']

/** HashRouter ishlatilgani uchun “#id” havolalari o‘rniga sahifa ichida silliq aylantiramiz. */
const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export function HomePage() {
  const { t, tr } = useLang()
  const p = useProgress()
  const [n, setN] = useState(0)
  const board = useBoardRows()
  const ex = useMemo(() => {
    const ref = lessonIndex.get(heroLessons[n % heroLessons.length])!
    const rng = seeded(Date.now())
    const src = ref.lesson.practice[0]
    return { ex: instantiate(src, rng), ref }
  }, [n])

  const doneIn = (id: string) => {
    const ls = lessonsOf(allTracks.find((x) => x.id === id)!)
    return { done: ls.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length, total: ls.length }
  }

  return (
    <>
      <Poster
        tag={t('posterTag')}
        title={t('posterTitle')}
        side={
          <div className="hero-try">
            <div className="hero-try-head">
              <span className="mono">{t('heroTry')}</span>
              <Link to={`/l/${ex.ref.lesson.id}`} className="muted small">{tr(ex.ref.track.title)}: {tr(ex.ref.lesson.title)}</Link>
            </div>
            <ExerciseCard key={n} ex={ex.ex} index={0} total={1} onResolved={() => {}} autoFocus={false} />
            <button className="btn btn-quiet btn-small" onClick={() => setN(n + 1)}>{t('newProblem')} <span aria-hidden>↻</span></button>
          </div>
        }
      >
        <p className="poster-lead">{t('posterLead')}</p>
        <div className="poster-tabs" role="group" aria-label={t('navTracks')}>
          <button type="button" className="ptab" onClick={() => scrollToId('grades')}>1–4 · 5–6 · 7–11</button>
          <Link to="/olimpiada" className="ptab ptab-on"><span className="nav-dot" aria-hidden />{t('navOlympiad')} · IRN</Link>
          <button type="button" className="ptab" onClick={() => scrollToId('exams')}>{t('navExams')}</button>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-sun" onClick={() => scrollToId('grades')}>{t('pickGrade')} <span aria-hidden>↓</span></button>
          <Link to="/olimpiada" className="btn btn-quiet">{t('navOlympiad')}</Link>
        </div>
        <span className="poster-foot mono">{t('posterFoot')}</span>
      </Poster>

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
        <SectionHead n={2} title={t('keysTitle')} aside="+ − × ÷ √ π ∫" />
        <KeysHero />
      </section>

      <section className="section">
        <SectionHead n={3} title={t('atlasTag')} aside="10 · 11" />
        <div className="atlas-teaser">
          <Solid3D kind="cylinder" dims={{ a: 0, b: 0, h: 150, r: 70 }} color="#3a6fa8" label={t('atlasTag')} />
          <div>
            <p className="lead">{t('atlasTeaser')}</p>
            <Link to="/atlas" className="btn btn-primary">{t('atlasOpen')} →</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <SectionHead n={4} title={t('olyHome')} aside="IRN · Olimpiada" />
        <div className="oly-teaser">
          <div className="oly-teaser-copy">
            <p className="lead">{t('olyHomeLead')}</p>
            <Link to="/olimpiada" className="btn btn-sun">{t('olyOpen')} →</Link>
          </div>
          <TestBoard rows={board.slice(0, 5)} compact />
        </div>
      </section>

      <section id="exams" className="section">
        <SectionHead n={5} title={t('examsOnly')} aside="MS · SAT · AP" />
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
          <span className="idx mono">06</span>
          <h2>{t('navTeacher')}</h2>
          <p><b>Baxriddin Davlatmurodov</b>: matematika va SAT Math ustozi, SAT Math 800/800. 100 nafar o‘quvchini SAT Math’da 700+ natijaga olib chiqqan.</p>
          <p><b>Zarinabonu Alijonova</b>: 1-toifali matematika o‘qituvchisi, 10 yillik tajriba, xalqaro SAT sertifikati sohibi.</p>
        </div>
        <Link to="/ustoz" className="btn btn-quiet">{t('teachersMore')}</Link>
      </section>
    </>
  )
}
