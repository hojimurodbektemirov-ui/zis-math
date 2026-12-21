import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseCard } from '../components/Practice'
import { DailyCard } from '../components/DailyCard'
import { MasteryBar } from '../components/Mastery'
import { TestBoard, useBoardRows } from '../components/Olympiad'
import { SectionHead } from '../components/SectionHead'
import { allTracks, examTracks, gradeTracks, lessonIndex, lessonsOf } from '../content'
import { useLang } from '../lib/i18n'
import { useProgress } from '../lib/progress'
import { seeded } from '../lib/rng'
import { instantiate } from '../lib/session'

/** Bosh sahifadagi suzuvchi geometrik shakllar (bezak). */
function Shapes() {
  return (
    <div className="shapes" aria-hidden>
      <svg className="sh sh-1" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" /></svg>
      <svg className="sh sh-2" viewBox="0 0 100 100"><polygon points="50,6 96,90 4,90" /></svg>
      <svg className="sh sh-3" viewBox="0 0 100 100"><rect x="8" y="8" width="84" height="84" rx="18" /></svg>
      <svg className="sh sh-4" viewBox="0 0 100 100"><path d="M10 50h80M50 10v80" /></svg>
    </div>
  )
}

const heroLessons = ['g2-add-100', 'a7-formulas', 'a8-quadratic', 'ol-modular']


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
      <section className="hero">
        <Shapes />
        <div className="hero-copy">
          <span className="hero-badge">{t('posterTag').replace(/^N° 01 · /, '')}</span>
          <h1 className="hero-title">{t('heroTitle')}</h1>
          <p className="lead">{t('heroLead')}</p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary btn-big" onClick={() => scrollToId('grades')}>{t('pickGrade')}</button>
            <Link to="/olimpiada" className="btn btn-quiet btn-big">{t('navOlympiad')}</Link>
          </div>
          <ul className="hero-links" aria-label={t('navTracks')}>
            <li><button type="button" onClick={() => scrollToId('grades')}>1–4</button></li>
            <li><button type="button" onClick={() => scrollToId('grades')}>5–6</button></li>
            <li><button type="button" onClick={() => scrollToId('grades')}>7–11</button></li>
            <li><Link to="/olimpiada">IRN</Link></li>
            <li><button type="button" onClick={() => scrollToId('exams')}>SAT · AP</button></li>
          </ul>
        </div>
        <div className="hero-try">
          <div className="hero-try-head">
            <span className="hero-try-label">{t('heroTry')}</span>
            <Link to={`/l/${ex.ref.lesson.id}`} className="muted small">{tr(ex.ref.track.title)}: {tr(ex.ref.lesson.title)}</Link>
          </div>
          <ExerciseCard key={n} ex={ex.ex} index={0} total={1} onResolved={() => {}} autoFocus={false} />
          <button className="btn btn-quiet btn-small" onClick={() => setN(n + 1)}>{t('newProblem')} <span aria-hidden>↻</span></button>
        </div>
      </section>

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
        <SectionHead n={2} title={t('olyHome')} aside="IRN · Olimpiada" />
        <div className="oly-teaser">
          <div className="oly-teaser-copy">
            <p className="lead">{t('olyHomeLead')}</p>
            <Link to="/olimpiada" className="btn btn-sun">{t('olyOpen')} →</Link>
          </div>
          <TestBoard rows={board.slice(0, 5)} compact />
        </div>
      </section>

      <section id="exams" className="section">
        <SectionHead n={3} title={t('examsOnly')} aside="MS · SAT · AP" />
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
          <h2>{t('navTeacher')}</h2>
          <p><b>Baxriddin Davlatmurodov</b>: matematika va SAT Math ustozi, SAT Math 800/800. 100 nafar o‘quvchini SAT Math’da 700+ natijaga olib chiqqan.</p>
          <p><b>Zarinabonu Alijonova</b>: 1-toifali matematika o‘qituvchisi, 10 yillik tajriba, xalqaro SAT sertifikati sohibi.</p>
        </div>
        <Link to="/ustoz" className="btn btn-quiet">{t('teachersMore')}</Link>
      </section>
    </>
  )
}
