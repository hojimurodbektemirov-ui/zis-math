import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'

export function TeacherPage() {
  const { t } = useLang()
  return (
    <article className="teacher">
      <nav className="crumbs"><Link to="/">{t('navHome')}</Link></nav>
      <header className="teacher-head">
        <div className="avatar" aria-hidden>BD</div>
        <div>
          <h1>Baxriddin Davlatmurodov</h1>
          <p className="lead">Matematika va SAT Math ustozi, Zafar International School</p>
        </div>
      </header>
      <dl className="facts">
        <div><dt>Mutaxassisligi</dt><dd>Matematika, fizika va muhandislik</dd></div>
        <div><dt>Ish tajribasi</dt><dd>5 yil — Target International School va Qorako‘l xususiy maktablari</dd></div>
        <div><dt>Sertifikatlar</dt><dd>Matematika — A+, SAT Math — 800/800</dd></div>
      </dl>
      <h2>Natijalar</h2>
      <ul className="results">
        <li><b>100</b> nafar o‘quvchi SAT Math’da 700+ natijaga chiqqan</li>
        <li><b>200+</b> o‘quvchi milliy va xalqaro universitetlarga kirgan</li>
        <li>Matematikani chuqur va tizimli o‘zlashtirishga yo‘naltirilgan ta’lim tizimlari muallifi</li>
      </ul>
      <h2>Platformadagi yondashuv</h2>
      <p>ZIS-math darslari ustozning tizimli usuliga tayanadi: har bir mavzu qisqa qoida, yechilgan misol va bosqichma-bosqich murakkablashadigan mashqlardan iborat. Xato qilingan mavzular “Xatolar ustida ishlash” ro‘yxatiga tushadi, SAT bo‘limida esa vaqtli modul bilan haqiqiy imtihon sharoiti yaratiladi.</p>
      <div className="hero-actions">
        <Link to="/t/sat" className="btn btn-primary">SAT Math</Link>
        <a href="https://t.me/Baxriddin_Math" className="btn btn-quiet" target="_blank" rel="noreferrer">Telegram: @Baxriddin_Math</a>
      </div>
    </article>
  )
}
