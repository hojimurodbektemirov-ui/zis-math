import { Link } from 'react-router-dom'
import { toneVars, tones } from '../lib/tone'
import { useLang } from '../lib/i18n'

export function TeacherPage() {
  const { t } = useLang()
  return (
    <>
      <header className="wrap head"><h1>{t('navTeacher')}</h1></header>
      <section className="teacher tone" style={toneVars(tones.lapis)} aria-labelledby="t-bd">
        <div className="wrap">
        <header>
            <h2 id="t-bd">Baxriddin Davlatmurodov</h2>
            <p className="lead">Matematika va SAT Math ustozi, Zafar International School</p>
        </header>
        <div className="body">
        <dl className="facts">
          <div><dt>Mutaxassisligi</dt><dd>Matematika, fizika va muhandislik</dd></div>
          <div><dt>Ish tajribasi</dt><dd>5 yil: Target International School va Qorako‘l xususiy maktablari</dd></div>
          <div><dt>Sertifikatlar</dt><dd>Matematika: A+, SAT Math: 800/800</dd></div>
        </dl>
        <h3>Natijalar</h3>
        <ul>
          <li><b>100</b> nafar o‘quvchi SAT Math’da 700+ natijaga chiqqan</li>
          <li><b>200+</b> o‘quvchi milliy va xalqaro universitetlarga kirgan</li>
          <li>Matematikani chuqur va tizimli o‘zlashtirishga yo‘naltirilgan ta’lim tizimlari muallifi</li>
        </ul>
        <div className="acts">
          <Link to="/t/sat" className="btn btn-fg">SAT Math</Link>
          <a href="https://t.me/Baxriddin_Math" className="btn btn-line" target="_blank" rel="noreferrer">Telegram: @Baxriddin_Math</a>
        </div>
        </div>
        </div>
      </section>

      <section className="teacher tone" style={toneVars(tones.yellow)} aria-labelledby="t-za">
        <div className="wrap">
        <header>
            <h2 id="t-za">Zarinabonu Alijonova</h2>
            <p className="lead">Matematika fani o‘qituvchisi, Zafar International School</p>
        </header>
        <div className="body">
        <dl className="facts">
          <div><dt>Ma’lumoti</dt><dd>Oliy ma’lumotli matematika o‘qituvchisi, 1-toifali o‘qituvchi</dd></div>
          <div><dt>Ish tajribasi</dt><dd>10 yil: Baliqchi Agrosanoat kasb-hunar kolleji, G‘uzor tumani 57-maktab va Dehqonobod tumani 73-maktab</dd></div>
          <div><dt>Sertifikatlar</dt><dd>Xalqaro SAT sertifikati</dd></div>
          <div><dt>Yo‘nalishlari</dt><dd>Algebra, geometriya, milliy va xalqaro sertifikatlar, SAT</dd></div>
        </dl>
        <h3>Uslubi</h3>
        <ul>
          <li>Murakkab va mantiqiy masalalarni sodda tushuntirish</li>
          <li>O‘quvchilarning mantiqiy fikrlashini rivojlantirish</li>
          <li>Individual yondashuv asosida natijaga erishish</li>
        </ul>
        <div className="acts">
          <Link to="/t/ms" className="btn btn-fg">Milliy sertifikat</Link>
          <Link to="/t/sat" className="btn btn-line">SAT Math</Link>
        </div>
        </div>
        </div>
      </section>

      <section className="wrap sec" style={{ display: 'grid', gap: 16 }}>
        <h2>Platformadagi yondashuv</h2>
        <p className="lead" style={{ maxWidth: '72ch' }}>ZIS-math darslari ustozlarning tizimli usuliga tayanadi: har bir mavzu qisqa qoida, yechilgan misol va bosqichma-bosqich murakkablashadigan mashqlardan iborat. Xato qilingan mavzular “Xatolar ustida ishlash” ro‘yxatiga tushadi, SAT bo‘limida esa vaqtli modul bilan haqiqiy imtihon sharoiti yaratiladi.</p>
      </section>
    </>
  )
}
