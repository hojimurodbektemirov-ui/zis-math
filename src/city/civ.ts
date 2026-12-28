import type { T } from '../lib/types'

/** Shaharning o‘sish qoidalari. Bosqich, uylar va aholi yig‘ilgan jami XP dan, hamyon esa jami XP dan qurilgan binolar narxi ayirilib chiqadi:
 *  bino qurish XP ni “sarflaydi”, lekin bosqichni orqaga qaytarmaydi. */
export interface Stage { from: number; name: T; people: number; /** Orol radiusi */ r: number }
export const STAGES: Stage[] = [
  { from: 0, name: { uz: 'Qishloq', ru: 'Кишлак', en: 'Village' }, people: 0, r: 38 },
  { from: 2000, name: { uz: 'Shahar', ru: 'Город', en: 'Town' }, people: 5000, r: 50 },
  { from: 10000, name: { uz: 'Katta shahar', ru: 'Большой город', en: 'City' }, people: 1_000_000, r: 64 },
  { from: 25000, name: { uz: 'Poytaxt', ru: 'Столица', en: 'Capital' }, people: 3_000_000, r: 77 },
  { from: 50000, name: { uz: 'Sivilizatsiya', ru: 'Цивилизация', en: 'Civilisation' }, people: 10_000_000, r: 90 },
]
/** Bosqich raqami, 0 dan. */
export const stageOf = (xp: number) => STAGES.reduce((s, x, i) => (xp >= x.from ? i : s), 0)

export type PlaceId = 'dokon' | 'maydon' | 'hammom' | 'bozor' | 'park' | 'teatr' | 'kutubxona' | 'shifoxona' | 'elchixona' | 'port' | 'rasadxona' | 'stadion' | 'minora' | 'kosmodrom'
export interface PlaceInfo { id: PlaceId; stage: number; cost: number; at: [x: number, z: number]; /** Egallagan joyi */ r: number; name: T; /** Xalqning so‘rovi */ ask: T; /** Qurilgandan keyingi gap */ done: T }
/** Ro‘yxat tartibi — xalq so‘raydigan tartib. */
export const PLACES: PlaceInfo[] = [
  { id: 'dokon', stage: 0, cost: 200, at: [30, 33.2], r: 4,
    name: { uz: 'Do‘kon', ru: 'Магазин', en: 'Shop' },
    ask: { uz: 'Non olishga uzoqqa boryapmiz. Bizga do‘kon kerak.', ru: 'За хлебом ходим далеко. Нам нужен магазин.', en: 'We walk far for bread. We need a shop.' },
    done: { uz: 'Endi issiq non yonimizda.', ru: 'Теперь горячий хлеб рядом.', en: 'Fresh bread is just around the corner now.' } },
  { id: 'maydon', stage: 0, cost: 300, at: [-25, 42], r: 7,
    name: { uz: 'Arqon maydoni', ru: 'Поле для каната', en: 'Rope field' },
    ask: { uz: 'Bolalarga o‘ynaydigan joy yo‘q. Arqon tortadigan maydon qurib ber.', ru: 'Детям негде играть. Построй поле, где тянут канат.', en: 'The children have nowhere to play. Build a tug-of-war field.' },
    done: { uz: 'Sinflar shu yerda bellashadi.', ru: 'Здесь соревнуются классы.', en: 'Classes compete here.' } },
  { id: 'hammom', stage: 0, cost: 400, at: [22, 21.8], r: 4.6,
    name: { uz: 'Hammom', ru: 'Баня', en: 'Bathhouse' },
    ask: { uz: 'Ishdan charchab qaytamiz. Issiq hammom bo‘lsa yaxshi edi.', ru: 'Приходим с работы уставшие. Нам бы тёплую баню.', en: 'We come home tired from work. A warm bathhouse would be lovely.' },
    done: { uz: 'Gumbazdan bug‘ chiqyapti, hamma mamnun.', ru: 'Из-под купола идёт пар, все довольны.', en: 'Steam rises from the domes and everyone is happy.' } },
  { id: 'bozor', stage: 0, cost: 500, at: [-26, 22.4], r: 7,
    name: { uz: 'Bozor', ru: 'Базар', en: 'Bazaar' },
    ask: { uz: 'Hosilimiz ko‘p, sotadigan joy yo‘q. Bizga bozor kerak.', ru: 'Урожай большой, а продавать негде. Нам нужен базар.', en: 'The harvest is rich but we have nowhere to sell it. We need a bazaar.' },
    done: { uz: 'Gumbaz ostida savdo qizib ketdi.', ru: 'Под куполом кипит торговля.', en: 'Trade is booming under the dome.' } },
  { id: 'park', stage: 1, cost: 800, at: [41, 27], r: 7.4,
    name: { uz: 'Istirohat bog‘i', ru: 'Парк', en: 'Park' },
    ask: { uz: 'Dam olishga chiqadigan joy bo‘lsin. Charxpalakli park xohlaymiz.', ru: 'Хотим гулять по выходным. Нужен парк с колесом обозрения.', en: 'We want somewhere to relax. How about a park with a big wheel?' },
    done: { uz: 'Charxpalakni o‘zing aylantirib ko‘r.', ru: 'Поверни колесо обозрения сам.', en: 'Turn the big wheel yourself.' } },
  { id: 'shifoxona', stage: 1, cost: 1000, at: [39, 9], r: 5.6,
    name: { uz: 'Shifoxona', ru: 'Больница', en: 'Hospital' },
    ask: { uz: 'Shahar kattalashdi. Kasal bo‘lsak, shifoxona yaqin bo‘lsin.', ru: 'Город вырос. Пусть больница будет рядом.', en: 'The town has grown. We need a hospital nearby.' },
    done: { uz: 'Shifokorlar ishga tushdi.', ru: 'Врачи уже работают.', en: 'The doctors are at work.' } },
  { id: 'kutubxona', stage: 1, cost: 1200, at: [-39, 8], r: 5.6,
    name: { uz: 'Kutubxona', ru: 'Библиотека', en: 'Library' },
    ask: { uz: 'Kitoblarimizni qo‘yadigan joy yo‘q. Kutubxona kerak.', ru: 'Книги негде хранить. Нужна библиотека.', en: 'Our books need a home. Please build a library.' },
    done: { uz: 'Formulalar atlasi shu yerda turadi.', ru: 'Здесь хранится атлас формул.', en: 'The atlas of formulas lives here.' } },
  { id: 'teatr', stage: 1, cost: 1500, at: [-42, 26], r: 7.2,
    name: { uz: 'Teatr', ru: 'Театр', en: 'Theatre' },
    ask: { uz: 'Kechqurun spektaklga borgimiz bor. Teatr quraylik.', ru: 'Вечером хочется на спектакль. Построим театр.', en: 'We would love an evening at the theatre. Let’s build one.' },
    done: { uz: 'Bugun kechqurun premyera.', ru: 'Сегодня вечером премьера.', en: 'Opening night is tonight.' } },
  { id: 'elchixona', stage: 2, cost: 3000, at: [-54, 9], r: 7.6,
    name: { uz: 'Elchixonalar', ru: 'Посольства', en: 'Embassies' },
    ask: { uz: 'Aholi bir millionga yetdi. Boshqa davlatlar elchi yubormoqchi.', ru: 'Нас уже миллион. Другие страны хотят прислать послов.', en: 'There are a million of us. Other countries want to send ambassadors.' },
    done: { uz: 'Diplomatik aloqalar boshlandi.', ru: 'Дипломатические отношения начались.', en: 'Diplomatic relations have begun.' } },
  { id: 'port', stage: 2, cost: 3500, at: [50, 38], r: 6.5,
    name: { uz: 'Port', ru: 'Порт', en: 'Port' },
    ask: { uz: 'Dengiz orqali savdo qilsak bo‘lardi. Port kerak.', ru: 'Можно торговать по морю. Нужен порт.', en: 'We could trade by sea. We need a port.' },
    done: { uz: 'Birinchi kemalar yetib keldi.', ru: 'Пришли первые корабли.', en: 'The first ships have arrived.' } },
  { id: 'rasadxona', stage: 2, cost: 4000, at: [-50, -22], r: 7,
    name: { uz: 'Rasadxona', ru: 'Обсерватория', en: 'Observatory' },
    ask: { uz: 'Ulug‘bek yurtimiz. Yulduzlarni kuzatadigan rasadxona quraylik.', ru: 'Мы земляки Улугбека. Построим обсерваторию.', en: 'This is the land of Ulugh Beg. Let’s build an observatory.' },
    done: { uz: 'Olimpiadachilar shu yerda yig‘iladi.', ru: 'Здесь собираются олимпиадники.', en: 'Olympiad students meet here.' } },
  { id: 'stadion', stage: 3, cost: 6000, at: [55, -14], r: 10.5,
    name: { uz: 'Stadion', ru: 'Стадион', en: 'Stadium' },
    ask: { uz: 'Terma jamoamiz bor, stadionimiz yo‘q.', ru: 'Сборная есть, а стадиона нет.', en: 'We have a national team but no stadium.' },
    done: { uz: 'Tribunalar to‘ldi.', ru: 'Трибуны полны.', en: 'The stands are full.' } },
  { id: 'minora', stage: 3, cost: 8000, at: [0, -42], r: 6,
    name: { uz: 'Teleminora', ru: 'Телебашня', en: 'TV tower' },
    ask: { uz: 'Poytaxt uzoqdan ko‘rinsin. Baland minora kerak.', ru: 'Столицу должно быть видно издалека. Нужна высокая башня.', en: 'A capital should be seen from afar. We need a tall tower.' },
    done: { uz: 'Minora chirog‘i butun orolga ko‘rinadi.', ru: 'Огни башни видны всему острову.', en: 'The whole island can see its lights.' } },
  { id: 'kosmodrom', stage: 4, cost: 15000, at: [-58, -62], r: 10,
    name: { uz: 'Kosmodrom', ru: 'Космодром', en: 'Spaceport' },
    ask: { uz: 'Yerda hamma narsa bor. Endi koinotga chiqamiz.', ru: 'На Земле у нас всё есть. Теперь в космос.', en: 'We have everything on Earth. Now for space.' },
    done: { uz: 'Raketa uchishga tayyor.', ru: 'Ракета готова к старту.', en: 'The rocket is ready to launch.' } },
]
export const placeOf = (id: PlaceId) => PLACES.find((x) => x.id === id)!
export type Built = Record<string, number>

export const walletOf = (xp: number, built: Built) => Math.max(0, xp - PLACES.reduce((s, x) => s + (built[x.id] ? x.cost : 0), 0))

/** Bitta uy uchun XP. Birinchi uy bitmaguncha hech kim ko‘chib kelmaydi. */
export const HOUSE = 200
/** Birinchi uyning yo‘li: har 10 XP da uyda bir narsa o‘zgaradi. */
export const STEPS: { at: number; name: T; /** Oldindan aytilishi */ next: T }[] = [
  { at: 10, name: { uz: 'Asos quyildi', ru: 'Залит фундамент', en: 'The foundation is laid' }, next: { uz: 'asos quyiladi', ru: 'появится фундамент', en: 'the foundation is laid' } },
  { at: 50, name: { uz: 'G‘isht devorlar terildi', ru: 'Стены выложены', en: 'The brick walls are up' }, next: { uz: 'g‘isht devorlar bitadi', ru: 'будут готовы стены', en: 'the brick walls go up' } },
  { at: 60, name: { uz: 'Tom yopildi', ru: 'Крыша готова', en: 'The roof is on' }, next: { uz: 'tom yopiladi', ru: 'появится крыша', en: 'the roof goes on' } },
  { at: 80, name: { uz: 'Oddiy uy bitdi', ru: 'Простой дом готов', en: 'A simple house is finished' }, next: { uz: 'oddiy uy bitadi', ru: 'будет готов простой дом', en: 'a simple house is finished' } },
  { at: 100, name: { uz: 'Devorlar bo‘yaldi', ru: 'Стены покрашены', en: 'The walls are painted' }, next: { uz: 'devorlar bo‘yaladi', ru: 'стены покрасят', en: 'the walls get painted' } },
  { at: 160, name: { uz: '2-qavat devorlari terildi', ru: 'Стены второго этажа готовы', en: 'The second-floor walls are up' }, next: { uz: '2-qavat devorlari bitadi', ru: 'вырастет второй этаж', en: 'the second-floor walls go up' } },
  { at: 200, name: { uz: '2 qavatli uy bitdi', ru: 'Двухэтажный дом готов', en: 'The two-storey house is finished' }, next: { uz: '2 qavatli uy bitadi', ru: 'будет готов двухэтажный дом', en: 'the two-storey house is finished' } },
]

/** Birinchi uy devori uchun ranglar */
export const PAINTS = ['#f6e3c0', '#bfe0dc', '#f7c9b0', '#cfe3a8', '#c7d3f2', '#ffd978']

/** Aholi: birinchi uy bitganda 4 kishi, keyin bosqich chegaralari orasida bir tekis (logarifmik) o‘sadi. */
export function peopleOf(xp: number): number {
  if (xp < 80) return 0
  const marks: [number, number][] = [[80, 4], ...STAGES.slice(1).map((s): [number, number] => [s.from, s.people])]
  const i = marks.findIndex(([x]) => xp < x)
  if (i < 0) return marks[marks.length - 1][1]
  const [x0, y0] = marks[i - 1], [x1, y1] = marks[i]
  const v = Math.exp(Math.log(y0) + ((xp - x0) / (x1 - x0)) * Math.log(y1 / y0))
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1)
  return Math.floor(v / unit + 1e-6) * unit
}

/** Xalq hozir so‘rayotgan bino. Odamlar ko‘chib kelgandan keyin boshlanadi. */
export const requestOf = (xp: number, built: Built) => (xp < 80 ? undefined : PLACES.find((x) => x.stage <= stageOf(xp) && !built[x.id]))

const NATIONS: T[] = [
  { uz: 'Qozog‘iston', ru: 'Казахстан', en: 'Kazakhstan' }, { uz: 'Turkiya', ru: 'Турция', en: 'Türkiye' }, { uz: 'Yaponiya', ru: 'Япония', en: 'Japan' }, { uz: 'Koreya', ru: 'Корея', en: 'Korea' },
  { uz: 'Hindiston', ru: 'Индия', en: 'India' }, { uz: 'Misr', ru: 'Египет', en: 'Egypt' }, { uz: 'Italiya', ru: 'Италия', en: 'Italy' }, { uz: 'Germaniya', ru: 'Германия', en: 'Germany' },
  { uz: 'Fransiya', ru: 'Франция', en: 'France' }, { uz: 'Braziliya', ru: 'Бразилия', en: 'Brazil' }, { uz: 'Kanada', ru: 'Канада', en: 'Canada' }, { uz: 'Avstraliya', ru: 'Австралия', en: 'Australia' },
]
/** Elchixona ochilgandan keyin har 1000 XP da yangi davlat qo‘shiladi. */
export const nationsOf = (xp: number, built: Built) => (built.elchixona ? NATIONS.slice(0, Math.max(3, Math.floor((xp - STAGES[2].from) / 1000))) : [])

/* ---------- uylar xaritasi ---------- */
export type HomeKind = 'uy' | 'kvartal' | 'minora' | 'osmon'
export interface Lot { x: number; z: number; kind: HomeKind; from: number; span: number; seed: number }
/** Orolning old qirg‘og‘i joyida turadi, shahar orqaga va yonlarga kengayadi. */
export const FRONT = 60
export const centerOf = (r: number) => FRONT - r
export const ROADS_Z = [46, 28, 10, -8, -26, -44, -62, -80]
export const ROADS_X = [-70, -45, -16, 16, 45, 70]
const COLS = [0, 8, -8, 22, -22, 30, -30, 38, -38, 52, -52, 62, -62, 77, -77]
/** Maktab hovlisi va binolar uchun ajratilgan yerlar. */
export const taken = (x: number, z: number, pad: number) =>
  (Math.abs(x) < 13 + pad && z > 19.5 - pad && z < 58) || PLACES.some((p) => Math.hypot(x - p.at[0], z - p.at[1]) < p.r + pad)
const inside = (x: number, z: number, r: number) => Math.hypot(x, z - centerOf(r)) < r - 5.5

/** Baland binolar maktab orqasida turadi, old tomonni to‘smaydi. */
const DEEP: Record<HomeKind, number> = { uy: 60, kvartal: 36, minora: 16, osmon: 6 }
const PLAN: { kind: HomeKind; n: number; span: number; r: number }[] = [
  { kind: 'uy', n: 10, span: HOUSE, r: 0 }, { kind: 'kvartal', n: 16, span: 500, r: 1 }, { kind: 'minora', n: 15, span: 1000, r: 2 }, { kind: 'osmon', n: 20, span: 1250, r: 3 }, { kind: 'osmon', n: 12, span: 2500, r: 4 },
]
export const LOTS: Lot[] = (() => {
  const cells: { x: number; z: number; seed: number }[] = []
  ROADS_Z.forEach((road, i) => {
    for (const s of [-5.2, 5.2]) COLS.forEach((x, j) => {
      const z = road + s
      if (!taken(x, z, 3.1) && !(Math.abs(x) < 14 && z > 10)) cells.push({ x, z, seed: ((i * 31 + j * 17 + (s > 0 ? 7 : 0)) * 7919) % 1000 })
    })
  })
  const out: Lot[] = []
  PLAN.forEach(({ kind, n, span, r }, st) => {
    const R = STAGES[r].r
    const free = cells.filter((c) => c.z < DEEP[kind] && inside(c.x, c.z, R) && !out.some((o) => o.x === c.x && o.z === c.z))
      // Birinchi uy maktabning o‘ng yonida, kameraga eng yaqin; keyingilari maktabdan uzoqlashib boradi
      .sort((a, b) => Math.hypot(a.x - 14, a.z - 42) + (a.seed % 9) - (Math.hypot(b.x - 14, b.z - 42) + (b.seed % 9)))
    free.slice(0, n).forEach((c, i) => out.push({ ...c, kind, from: STAGES[st].from + i * span, span }))
  })
  return out
})()
/** Hozir qurilayotgan (yoki oxirgi bitgan) uy. */
export const siteOf = (xp: number) => LOTS.reduce((s, l, i) => (xp >= l.from ? i : s), 0)

const HOME_DONE: Record<HomeKind, T> = {
  uy: { uz: 'Yana bitta uy bitdi', ru: 'Построен ещё один дом', en: 'Another house is finished' },
  kvartal: { uz: 'Ko‘p qavatli uy bitdi', ru: 'Построен многоэтажный дом', en: 'An apartment block is finished' },
  minora: { uz: 'Baland bino bitdi', ru: 'Построено высотное здание', en: 'A high-rise is finished' },
  osmon: { uz: 'Osmono‘par bino bitdi', ru: 'Построен небоскрёб', en: 'A skyscraper is finished' },
}
const HOME_NEXT: Record<HomeKind, T> = {
  uy: { uz: 'yana bitta uy bitadi', ru: 'будет готов ещё один дом', en: 'another house is finished' },
  kvartal: { uz: 'ko‘p qavatli uy bitadi', ru: 'будет готов многоэтажный дом', en: 'an apartment block is finished' },
  minora: { uz: 'baland bino bitadi', ru: 'будет готово высотное здание', en: 'a high-rise is finished' },
  osmon: { uz: 'osmono‘par bino bitadi', ru: 'будет готов небоскрёб', en: 'a skyscraper is finished' },
}
/** Qurilishdagi keyingi natija: birinchi uyda har qadam, keyin har bir bino. */
export function nextOf(xp: number): { from: number; at: number; name: T } | undefined {
  const i = STEPS.findIndex((s) => xp < s.at)
  if (i >= 0) return { from: STEPS[i - 1]?.at ?? 0, at: STEPS[i].at, name: STEPS[i].next }
  const l = LOTS.filter((x) => xp >= x.from && xp < x.from + x.span).at(-1) ?? LOTS.find((x) => xp < x.from)
  return l && { from: l.from, at: l.from + l.span, name: HOME_NEXT[l.kind] }
}
/** XP a dan b ga o‘tganda nima qurildi (eng muhimi). */
export function gained(a: number, b: number): { stage?: number; name?: T } {
  if (stageOf(b) > stageOf(a)) return { stage: stageOf(b) }
  const step = STEPS.filter((s) => a < s.at && b >= s.at).at(-1)
  if (step) return { name: step.name }
  const l = LOTS.filter((x) => a < x.from + x.span && b >= x.from + x.span).at(-1)
  return l ? { name: HOME_DONE[l.kind] } : {}
}
