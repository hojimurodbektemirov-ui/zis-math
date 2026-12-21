import { Link } from 'react-router-dom'
import { Medal, Poster } from '../components/Olympiad'
import { useLang } from '../lib/i18n'

export function TeacherPage() {
  const { t } = useLang()
  return (
    <>
      <Poster size="md" tag="Zafar International School · Matematika" title={t('navTeacher')} art={<Medal />}
        side={<div className="poster-avatars" aria-hidden><span className="avatar">BD</span><span className="avatar">ZA</span></div>}>
        <p className="poster-lead">SAT Math 800/800 · 100 nafar o‘quvchi 700+ · 10 yillik tajriba</p>
      </Poster>
    <article className="teacher">

      <section className="teacher-card" id="baxriddin" aria-labelledby="t-bd">
        <header className="teacher-head">
          <div className="avatar" aria-hidden>BD</div>
          <div>
            <h2 id="t-bd">Baxriddin Davlatmurodov</h2>
            <p className="lead">Matematika va SAT Math ustozi, Zafar International School</p>
          </div>
        </header>
        <dl className="facts">
          <div><dt>Mutaxassisligi</dt><dd>Matematika, fizika va muhandislik</dd></div>
          <div><dt>Ish tajribasi</dt><dd>5 yil — Target International School va Qorako‘l xususiy maktablari</dd></div>
          <div><dt>Sertifikatlar</dt><dd>Matematika — A+, SAT Math — 800/800</dd></div>
        </dl>
        <h3>Natijalar</h3>
        <ul className="results">
          <li><b>100</b> nafar o‘quvchi SAT Math’da 700+ natijaga chiqqan</li>
          <li><b>200+</b> o‘quvchi milliy va xalqaro universitetlarga kirgan</li>
          <li>Matematikani chuqur va tizimli o‘zlashtirishga yo‘naltirilgan ta’lim tizimlari muallifi</li>
        </ul>
        <div className="hero-actions">
          <Link to="/t/sat" className="btn btn-primary">SAT Math</Link>
          <a href="https://t.me/Baxriddin_Math" className="btn btn-quiet" target="_blank" rel="noreferrer">Telegram: @Baxriddin_Math</a>
        </div>
      </section>

      <section className="teacher-card" id="zarinabonu" aria-labelledby="t-za">
        <header className="teacher-head">
          <div className="avatar" aria-hidden>ZA</div>
          <div>
            <h2 id="t-za">Zarinabonu Alijonova</h2>
            <p className="lead">Matematika fani o‘qituvchisi, Zafar International School</p>
          </div>
        </header>
        <dl className="facts">
          <div><dt>Ma’lumoti</dt><dd>Oliy ma’lumotli matematika o‘qituvchisi, 1-toifali o‘qituvchi</dd></div>
          <div><dt>Ish tajribasi</dt><dd>10 yil — Baliqchi Agrosanoat kasb-hunar kolleji, G‘uzor tumani 57-maktab va Dehqonobod tumani 73-maktab</dd></div>
          <div><dt>Sertifikatlar</dt><dd>Xalqaro SAT sertifikati</dd></div>
          <div><dt>Yo‘nalishlari</dt><dd>Algebra, geometriya, milliy va xalqaro sertifikatlar, SAT</dd></div>
        </dl>
        <h3>Uslubi</h3>
        <ul className="results">
          <li>Murakkab va mantiqiy masalalarni sodda tushuntirish</li>
          <li>O‘quvchilarning mantiqiy fikrlashini rivojlantirish</li>
          <li>Individual yondashuv asosida natijaga erishish</li>
        </ul>
        <div className="hero-actions">
          <Link to="/t/ms" className="btn btn-primary">Milliy sertifikat</Link>
          <Link to="/t/sat" className="btn btn-quiet">SAT Math</Link>
        </div>
      </section>

      <h2>Platformadagi yondashuv</h2>
      <p>ZIS-math darslari ustozlarning tizimli usuliga tayanadi: har bir mavzu qisqa qoida, yechilgan misol va bosqichma-bosqich murakkablashadigan mashqlardan iborat. Xato qilingan mavzular “Xatolar ustida ishlash” ro‘yxatiga tushadi, SAT bo‘limida esa vaqtli modul bilan haqiqiy imtihon sharoiti yaratiladi.</p>
    </article>
    </>
  )
}
