import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Lang, T } from './types'

const dict = {
  brand: { uz: 'ZIS-math', ru: 'ZIS-math', en: 'ZIS-math' },
  navHome: { uz: 'Bosh sahifa', ru: 'Главная', en: 'Home' },
  navTracks: { uz: 'Yo‘nalishlar', ru: 'Направления', en: 'Tracks' },
  navProgress: { uz: 'Natijalarim', ru: 'Мои результаты', en: 'My progress' },
  navTeacher: { uz: 'Ustozlar', ru: 'Учителя', en: 'Teachers' },
  teachersMore: { uz: 'Ustozlar haqida', ru: 'Об учителях', en: 'About the teachers' },
  heroTitle: {
    uz: 'Matematikani tushunib o‘rganing',
    ru: 'Понимайте математику, а не зубрите',
    en: 'Learn math by understanding it',
  },
  heroLead: {
    uz: '1–11-sinf matematika, algebra va geometriya, olimpiada, IRN, Milliy sertifikat, SAT va AP. Har bir darsda qisqa nazariya, yechilgan misol va cheksiz mashq.',
    ru: 'Математика, алгебра и геометрия 1–11 классов, олимпиады, IRN, Национальный сертификат, SAT и AP. В каждом уроке — краткая теория, разобранный пример и бесконечная практика.',
    en: 'Grades 1–11 math, algebra and geometry, olympiads, IRN, National Certificate, SAT and AP. Every lesson has short theory, a worked example and endless practice.',
  },
  heroTry: { uz: 'Hoziroq yechib ko‘ring', ru: 'Решите прямо сейчас', en: 'Try one right now' },
  newProblem: { uz: 'Boshqa misol', ru: 'Другой пример', en: 'Another one' },
  grades: { uz: 'Sinflar bo‘yicha', ru: 'По классам', en: 'By grade' },
  exams: { uz: 'Imtihon va olimpiadaga tayyorgarlik', ru: 'Подготовка к экзаменам и олимпиадам', en: 'Exam and olympiad prep' },
  navOlympiad: { uz: 'Olimpiada', ru: 'Олимпиада', en: 'Olympiad' },
  navGrades: { uz: 'Sinflar', ru: 'Классы', en: 'Grades' },
  navExams: { uz: 'Imtihonlar', ru: 'Экзамены', en: 'Exams' },
  startFree: { uz: 'Bepul boshlash', ru: 'Начать бесплатно', en: 'Start free' },
  posterTag: { uz: 'N° 01 · 1–11-sinf · Olimpiada · SAT · AP', ru: 'N° 01 · 1–11 классы · Олимпиада · SAT · AP', en: 'N° 01 · Grades 1–11 · Olympiad · SAT · AP' },
  posterTitle: { uz: 'Masala sendan qo‘rqsin.', ru: 'Пусть задачи боятся тебя.', en: 'Make problems fear you.' },
  posterLead: {
    uz: 'Har bir darsda qisqa nazariya, yechilgan misol va cheksiz mashq. Maslahatlar bittadan ochiladi, yechim har doim qadamma-qadam.',
    ru: 'В каждом уроке — краткая теория, разобранный пример и бесконечная практика. Подсказки открываются по одной, решение всегда пошаговое.',
    en: 'Every lesson has short theory, a worked example and endless practice. Hints open one at a time, and every solution is step by step.',
  },
  posterFoot: { uz: 'Nazariya · Misol · Cheksiz mashq', ru: 'Теория · Пример · Бесконечная практика', en: 'Theory · Example · Endless practice' },
  olyHome: { uz: 'Olimpiada', ru: 'Олимпиада', en: 'Olympiad' },
  olyHomeLead: {
    uz: 'IRN Respublika olimpiadasi va tuman, viloyat, respublika bosqichlari uchun fikrlash masalalari bitta bo‘limda.',
    ru: 'Республиканская олимпиада IRN и задачи на мышление для районного, областного и республиканского этапов в одном разделе.',
    en: 'The IRN Republic olympiad and thinking problems for district, regional and national rounds, in one place.',
  },
  olyOpen: { uz: 'Olimpiada bo‘limiga o‘tish', ru: 'Перейти в раздел олимпиады', en: 'Open the olympiad section' },
  olyTitle: { uz: 'Olimpiada', ru: 'Олимпиада', en: 'Olympiad' },
  olyLead: {
    uz: 'Formulani yodlash emas, fikrlash. Invariant, Dirixle prinsipi, qoldiqlar va kombinatorika, hamda IRN formatidagi sinovlar.',
    ru: 'Не зубрёжка формул, а мышление. Инварианты, принцип Дирихле, остатки и комбинаторика, а также пробные тесты в формате IRN.',
    en: 'Thinking, not memorising formulas. Invariants, pigeonhole, remainders and counting, plus mock tests in the IRN format.',
  },
  board: { uz: 'Sinovlar tablosi', ru: 'Табло тестов', en: 'Test board' },
  boardNo: { uz: 'N°', ru: '№', en: 'No.' },
  boardTest: { uz: 'Sinov', ru: 'Тест', en: 'Test' },
  boardFormat: { uz: 'Format', ru: 'Формат', en: 'Format' },
  boardGo: { uz: 'Boshlash', ru: 'Начать', en: 'Start' },
  dailyOly: { uz: 'Kun masalasi', ru: 'Задача дня', en: 'Problem of the day' },
  dailyOlyNote: { uz: 'Har kuni yangi olimpiada masalasi. Ertaga boshqasi chiqadi.', ru: 'Каждый день новая олимпиадная задача. Завтра будет другая.', en: 'A new olympiad problem every day. Tomorrow brings another.' },
  path: { uz: 'Bosqichlar yo‘li', ru: 'Путь по этапам', en: 'The path' },
  pathState: { uz: 'Fan olimpiadasi', ru: 'Предметная олимпиада', en: 'Subject olympiad' },
  pathIrn: { uz: 'IRN Respublika olimpiadasi', ru: 'Республиканская олимпиада IRN', en: 'IRN Republic olympiad' },
  stSchool: { uz: 'Maktab', ru: 'Школа', en: 'School' },
  stDistrict: { uz: 'Tuman', ru: 'Район', en: 'District' },
  stRegion: { uz: 'Viloyat', ru: 'Область', en: 'Region' },
  stRepublic: { uz: 'Respublika', ru: 'Республика', en: 'National' },
  stIrn1: { uz: '1-bosqich: 20 ta test, 60 daqiqa, o‘tish 70 ball', ru: '1-й этап: 20 тестов, 60 мин, проход 70 баллов', en: 'Round 1: 20 questions, 60 min, pass mark 70' },
  stIrn2: { uz: 'Superfinal: 20 ta test va 5 ta ochiq masala', ru: 'Суперфинал: 20 тестов и 5 открытых задач', en: 'Superfinal: 20 questions and 5 open problems' },
  topics: { uz: 'Mavzular', ru: 'Темы', en: 'Topics' },
  examsOnly: { uz: 'Imtihonlarga tayyorgarlik', ru: 'Подготовка к экзаменам', en: 'Exam prep' },
  grade: { uz: '{n}-sinf', ru: '{n} класс', en: 'Grade {n}' },
  lessons: { uz: '{n} ta dars', ru: 'уроков: {n}', en: '{n} lessons' },
  minutes: { uz: '{n} daqiqa', ru: '{n} мин', en: '{n} min' },
  startLesson: { uz: 'Darsni boshlash', ru: 'Начать урок', en: 'Start lesson' },
  continue: { uz: 'Davom etish', ru: 'Продолжить', en: 'Continue' },
  theory: { uz: 'Nazariya', ru: 'Теория', en: 'Theory' },
  practice: { uz: 'Mashq', ru: 'Практика', en: 'Practice' },
  example: { uz: 'Yechilgan misol', ru: 'Разобранный пример', en: 'Worked example' },
  showSteps: { uz: 'Yechimni ko‘rsatish', ru: 'Показать решение', en: 'Show solution' },
  check: { uz: 'Tekshirish', ru: 'Проверить', en: 'Check' },
  next: { uz: 'Keyingi masala', ru: 'Следующая задача', en: 'Next problem' },
  finish: { uz: 'Natijani ko‘rish', ru: 'Посмотреть результат', en: 'See result' },
  hint: { uz: 'Maslahat olish', ru: 'Подсказка', en: 'Get a hint' },
  moreHint: { uz: 'Yana maslahat', ru: 'Ещё подсказка', en: 'Another hint' },
  correct: { uz: 'To‘g‘ri!', ru: 'Верно!', en: 'Correct!' },
  wrong: { uz: 'Hali emas. Yechimni ko‘rib chiqing va keyingisida qayta urinib ko‘ring.', ru: 'Пока нет. Посмотрите решение и попробуйте следующую.', en: 'Not yet. Review the solution and try the next one.' },
  tryAgain: { uz: 'Hali emas. Yana bir bor urinib ko‘ring.', ru: 'Пока нет. Попробуйте ещё раз.', en: 'Not yet. Give it one more try.' },
  yourAnswer: { uz: 'Javobingiz', ru: 'Ваш ответ', en: 'Your answer' },
  answerHint: { uz: 'Son, kasr (3/4) yoki o‘nli kasr (2,5) kiriting', ru: 'Число, дробь (3/4) или десятичная (2,5)', en: 'A number, fraction (3/4) or decimal (2.5)' },
  problemOf: { uz: '{i}-masala / {n}', ru: 'Задача {i} из {n}', en: 'Problem {i} of {n}' },
  sessionDone: { uz: 'Mashg‘ulot yakunlandi', ru: 'Тренировка завершена', en: 'Session complete' },
  score: { uz: '{c} / {n} to‘g‘ri', ru: 'Верно: {c} из {n}', en: '{c} of {n} correct' },
  again: { uz: 'Yana mashq qilish', ru: 'Ещё раз', en: 'Practice again' },
  backToTrack: { uz: 'Yo‘nalishga qaytish', ru: 'Назад к курсу', en: 'Back to track' },
  mastery0: { uz: 'Boshlanmagan', ru: 'Не начато', en: 'Not started' },
  mastery1: { uz: 'Tanishildi', ru: 'Знаком', en: 'Familiar' },
  mastery2: { uz: 'Ko‘nikma', ru: 'Освоено', en: 'Proficient' },
  mastery3: { uz: 'O‘zlashtirildi', ru: 'Мастер', en: 'Mastered' },
  masteryRule: {
    uz: '80% dan yuqori natija ko‘nikma beradi. Ketma-ket ikki marta 100% — o‘zlashtirildi.',
    ru: 'Результат выше 80% — «Освоено». Дважды подряд 100% — «Мастер».',
    en: 'Score 80%+ to reach Proficient. Score 100% twice in a row to master it.',
  },
  xp: { uz: '{n} XP', ru: '{n} XP', en: '{n} XP' },
  streak: { uz: '{n} kun ketma-ket', ru: '{n} дн. подряд', en: '{n}-day streak' },
  mockTest: { uz: 'Sinov imtihonini boshlash', ru: 'Начать пробный экзамен', en: 'Start mock exam' },
  mockFormat: { uz: '{q} ta savol, {m} daqiqa, o‘tish bali {p}', ru: '{q} вопросов, {m} мин, проходной балл {p}', en: '{q} questions, {m} min, pass mark {p}' },
  timeLeft: { uz: 'Qolgan vaqt', ru: 'Осталось', en: 'Time left' },
  submitExam: { uz: 'Imtihonni yakunlash', ru: 'Завершить экзамен', en: 'Finish exam' },
  examResult: { uz: 'Imtihon natijasi', ru: 'Результат экзамена', en: 'Exam result' },
  passed: { uz: 'O‘tish balidan oshdingiz', ru: 'Проходной балл набран', en: 'You passed the mark' },
  notPassed: { uz: 'O‘tish baliga {n} ball yetmadi', ru: 'До проходного балла не хватило {n}', en: '{n} points short of the pass mark' },
  review: { uz: 'Xatolar ustida ishlash', ru: 'Работа над ошибками', en: 'Review mistakes' },
  reviewEmpty: { uz: 'Hozircha xato yo‘q. Biror darsni mashq qiling — xato qilingan mavzular shu yerda yig‘iladi.', ru: 'Ошибок пока нет. Решайте уроки — темы с ошибками появятся здесь.', en: 'No mistakes yet. Practice a lesson and topics you miss will collect here.' },
  progressEmpty: { uz: 'Siz hali birorta dars boshlamagansiz. Sinfingizni tanlab, birinchi darsdan boshlang.', ru: 'Вы ещё не начали ни одного урока. Выберите класс и начните с первого.', en: 'You haven’t started a lesson yet. Pick your grade and start with the first one.' },
  pickGrade: { uz: 'Sinfni tanlash', ru: 'Выбрать класс', en: 'Pick a grade' },
  resetProgress: { uz: 'Natijalarni o‘chirish', ru: 'Сбросить прогресс', en: 'Reset progress' },
  resetConfirm: { uz: 'Barcha natijalar shu qurilmadan o‘chiriladi. Davom etasizmi?', ru: 'Весь прогресс на этом устройстве будет удалён. Продолжить?', en: 'All progress on this device will be deleted. Continue?' },
  notFound: { uz: 'Bu sahifa topilmadi.', ru: 'Страница не найдена.', en: 'Page not found.' },
  savedLocally: { uz: 'Natijalar shu brauzerda saqlanadi.', ru: 'Прогресс сохраняется в этом браузере.', en: 'Progress is saved in this browser.' },
  contentEn: { uz: 'Bu bo‘lim materiallari imtihon tilida — ingliz tilida.', ru: 'Материалы раздела на языке экзамена — английском.', en: 'This section is in English, the language of the exam.' },
  lessonsDone: { uz: '{d} / {n} dars o‘zlashtirildi', ru: 'Освоено {d} из {n}', en: '{d} of {n} lessons proficient' },
  nextLesson: { uz: 'Keyingi dars', ru: 'Следующий урок', en: 'Next lesson' },
  themeLabel: { uz: 'Ko‘rinish rejimi', ru: 'Режим отображения', en: 'Display mode' },
  themeLight: { uz: 'Oddiy rejim', ru: 'Обычный режим', en: 'Light mode' },
  themeEye: { uz: 'Ko‘zni asrash rejimi', ru: 'Режим защиты глаз', en: 'Eye-care mode' },
  themeDark: { uz: 'Qorong‘i rejim', ru: 'Тёмный режим', en: 'Dark mode' },
  partners: { uz: 'Hamkorlar', ru: 'Партнёры', en: 'Partners' },
  rights: { uz: 'Barcha huquqlar himoyalangan.', ru: 'Все права защищены.', en: 'All rights reserved.' },
  developedBy: { uz: 'Ishlab chiqdi', ru: 'Разработано', en: 'Developed by' },
  dailyTitle: { uz: 'Kunlik mukofot', ru: 'Ежедневная награда', en: 'Daily reward' },
  dailyClaim: { uz: '+{n} XP olish', ru: 'Получить +{n} XP', en: 'Claim +{n} XP' },
  dailyClaimed: { uz: 'Bugungi +{n} XP olindi. Ertaga: +{m} XP.', ru: 'Сегодня получено +{n} XP. Завтра: +{m} XP.', en: 'Today’s +{n} XP claimed. Tomorrow: +{m} XP.' },
  dailyRule: { uz: 'Har kuni kiring: 1-kun 10 XP, 2-kun 20 XP … 30-kun 300 XP. Bir kun o‘tkazib yuborilsa, yo‘l boshidan boshlanadi.', ru: 'Заходите каждый день: 1-й день 10 XP, 2-й 20 XP … 30-й 300 XP. Пропуск дня начинает путь заново.', en: 'Come back daily: day 1 is 10 XP, day 2 is 20 XP … day 30 is 300 XP. Missing a day restarts the path.' },
  projector: { uz: 'Sinfda ko‘rsatish', ru: 'Показать классу', en: 'Show to class' },
  projectorClose: { uz: 'Yopish (Esc)', ru: 'Закрыть (Esc)', en: 'Close (Esc)' },
  profile: { uz: 'Profil', ru: 'Профиль', en: 'Profile' },
  profileName: { uz: 'Ism va familiya', ru: 'Имя и фамилия', en: 'Full name' },
  profileNameHint: { uz: 'Sertifikatga shu ism yoziladi.', ru: 'Это имя будет в сертификате.', en: 'This name goes on your certificate.' },
  profileAvatar: { uz: 'Avatar', ru: 'Аватар', en: 'Avatar' },
  certificate: { uz: 'Sertifikat', ru: 'Сертификат', en: 'Certificate' },
  certGet: { uz: 'Sertifikatni ochish', ru: 'Открыть сертификат', en: 'Open certificate' },
  certLocked: { uz: 'Barcha darslarni “Ko‘nikma” darajasiga yetkazing — sertifikat ochiladi.', ru: 'Доведите все уроки до уровня «Освоено», чтобы открыть сертификат.', en: 'Bring every lesson to Proficient to unlock the certificate.' },
  certBody: { uz: 'quyidagi yo‘nalishning barcha darslarini muvaffaqiyatli o‘zlashtirdi:', ru: 'успешно освоил(а) все уроки направления:', en: 'has successfully completed every lesson of:' },
  certPrint: { uz: 'Chop etish yoki PDF saqlash', ru: 'Печать или PDF', en: 'Print or save as PDF' },
  certNote: { uz: 'Sertifikat shu qurilmadagi natijalar asosida tuziladi.', ru: 'Сертификат формируется по результатам на этом устройстве.', en: 'Generated from the results saved on this device.' },
  certNeedName: { uz: 'Avval profilda ismingizni yozing.', ru: 'Сначала укажите имя в профиле.', en: 'Add your name in your profile first.' },
  footer: { uz: 'Zafar International School uchun yaratilgan o‘quv platformasi', ru: 'Учебная платформа для Zafar International School', en: 'A learning platform for Zafar International School' },
} as const

export type Key = keyof typeof dict

interface Ctx { lang: Lang; setLang: (l: Lang) => void }
const LangCtx = createContext<Ctx>({ lang: 'uz', setLang: () => {} })

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('zis-math:lang') as Lang) || 'uz')
  useEffect(() => {
    localStorage.setItem('zis-math:lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  return <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>
}

export function useLang() {
  const { lang, setLang } = useContext(LangCtx)
  const t = (k: Key, vars?: Record<string, string | number>) => {
    let s: string = dict[k][lang]
    if (vars) for (const [n, v] of Object.entries(vars)) s = s.replace(`{${n}}`, String(v))
    return s
  }
  const tr = (x: T) => (typeof x === 'string' ? x : x[lang] ?? x.uz)
  return { lang, setLang, t, tr }
}
