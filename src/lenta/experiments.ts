import type { T } from '../lib/types'
import { tones, type Tone } from '../lib/tone'

/** Tajribalar lentasi. Har tajribada bitta tortiladigan kattalik (p: 0…1), aniq maqsad va chizma bor.
 *  Rasm har kadrda `p` dan qayta chiziladi, shuning uchun animatsiya holati alohida saqlanmaydi. */
export interface Stage {
  /** Son yozuvi: o‘zbek va rus tilida vergul bilan. */
  n: (v: number, digits?: number) => string
  t: (x: T) => string
  calm: boolean
  /** Uchish boshlangan va nishonga tekkan vaqt (faqat to‘p tajribasida). */
  fly: number
  hit: number
  win: () => void
  miss: () => void
}
/** Rasm uchun ajratilgan maydon va butun ekran o‘lchami. */
export interface Area {
  x: number
  y: number
  w: number
  h: number
  W: number
  H: number
}
type G2 = CanvasRenderingContext2D
type Pt = [number, number]

export interface Experiment {
  id: string
  lesson: string
  grade: number
  tone: Tone
  title: T
  /** Rasmda yer chizig‘i butun ekranni kesib o‘tadi: matn undan yuqorida tursin */
  high?: boolean
  task: T
  why: T
  /** Boshlang‘ich holat. */
  start: number
  /** To‘g‘ri javob(lar): yaqinlashganda sirg‘aluvchi tugma shu joyga “yopishadi”. */
  answers: number[]
  /** Tugma bilan yakunlanadigan tajriba (to‘p otish). */
  action?: T
  value: (p: number, s: Pick<Stage, 'n' | 't'>) => string
  ok: (p: number) => boolean
  draw: (g: G2, A: Area, p: number, time: number, s: Stage) => void
}

const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const circ = (g: G2, x: number, y: number, r: number) => {
  g.beginPath()
  g.arc(x, y, Math.max(0, r), 0, TAU)
}
const line = (g: G2, ...p: Pt[]) => {
  g.beginPath()
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
}
const poly = (g: G2, p: Pt[]) => {
  g.beginPath()
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
}
const text = (g: G2, s: string, x: number, y: number, px: number, col: string, al: CanvasTextAlign = 'center', w = 900) => {
  g.font = `${w} ${px}px "Rubik Variable", sans-serif`
  g.fillStyle = col
  g.textAlign = al
  g.textBaseline = 'middle'
  g.fillText(s, x, y)
}
const box = (g: G2, x: number, y: number, w: number, h: number, r: number, col: string) => {
  g.fillStyle = col
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  g.fill()
}
/** Qadamli kattalik: p ni 0…n butun songa aylantiradi. */
const stepOf = (p: number, n: number) => Math.round(clamp(p, 0, 1) * n)
const near = (a: number, b: number, e: number) => Math.abs(a - b) < e

const curve = (p: number) => 0.16 + p * 0.62
const hoop = (p: number) => near(curve(p) * 4.25 * (5 - 4.25), 1.5, 0.2)
const slices = (p: number) => 3 + stepOf(p, 10)
const hillY = (x: number) => 1.55 + 0.95 * Math.sin(x * 1.15 - 0.55) + 0.16 * x
const slope = (x: number) => 1.0925 * Math.cos(x * 1.15 - 0.55) + 0.16
const cubicY = (x: number) => 0.35 + 0.09 * x * x

export const experiments: Experiment[] = [
  {
    id: 'ball',
    lesson: 'a8-quadratic',
    grade: 8,
    tone: tones.orange,
    title: { uz: 'Halqaga tushir', ru: 'Попади в кольцо', en: 'Sink the shot' },
    task: { uz: 'Egri chiziqni tort, keyin to‘pni ot.', ru: 'Потяни кривую, потом бросай мяч.', en: 'Drag the curve, then throw the ball.' },
    why: {
      uz: 'Parabola halqa nuqtasidan o‘tdi. a katta bo‘lsa, yoy baland va tor.',
      ru: 'Парабола прошла через кольцо. Чем больше a, тем дуга выше и уже.',
      en: 'The parabola went through the hoop. A bigger a makes the arc higher and narrower.',
    },
    start: 0.2,
    answers: [(1.5 / (4.25 * 0.75) - 0.16) / 0.62],
    action: { uz: 'Otish', ru: 'Бросить', en: 'Throw' },
    value: (p, s) => `y = −${s.n(curve(p), 2)}x² + ${s.n(curve(p) * 5, 2)}x`,
    ok: hoop,
    draw(g, A, p, t, s) {
      const u = Math.min(A.w / 5.9, A.h / 4.7),
        ox = A.x + (A.w - u * 5.3) / 2,
        oy = A.y + A.h - u * 0.45,
        a = curve(p),
        X = (x: number) => ox + x * u,
        Y = (y: number) => oy - y * u,
        f = (x: number) => a * x * (5 - x)
      g.fillStyle = '#d94c00'
      g.fillRect(0, oy + u * 0.12, A.W, A.H)
      g.strokeStyle = '#ffb27f'
      g.lineWidth = u * 0.05
      g.beginPath()
      g.ellipse(X(0), oy + u * 0.55, u * 1.3, u * 0.3, 0, 0, TAU)
      g.stroke()
      const hx = X(4.25),
        hy = Y(1.5),
        r = u * 0.36
      g.fillStyle = '#1d0a00'
      g.fillRect(X(5.05), Y(2.7), u * 0.1, u * 2.85)
      g.fillStyle = '#fff'
      g.beginPath()
      g.roundRect(X(4.72), Y(2.75), u * 0.16, u * 1.5, u * 0.06)
      g.fill()
      g.fillStyle = '#1d0a00'
      g.fillRect(X(4.85), Y(2), u * 0.24, u * 0.09)
      g.fillStyle = '#e2183d'
      g.fillRect(hx + r, hy - u * 0.03, u * 0.15, u * 0.07)
      g.strokeStyle = '#fff'
      g.lineWidth = u * 0.025
      const sw = s.hit ? Math.sin(clamp((t - s.hit) / 260, 0, 6.28)) * u * 0.12 : 0
      for (let i = 0; i <= 6; i++) {
        const k = (i / 6) * 2 - 1
        g.beginPath()
        g.moveTo(hx + k * r, hy)
        g.quadraticCurveTo(hx + k * r * 0.8, hy + u * 0.3, hx + k * r * 0.55 + sw, hy + u * 0.55)
        g.stroke()
      }
      for (const q of [0.18, 0.36, 0.54]) line(g, [hx - r * (1 - q * 0.82) + sw * q, hy + u * q], [hx + r * (1 - q * 0.82) + sw * q, hy + u * q])
      g.setLineDash([u * 0.02, u * 0.2])
      g.lineCap = 'round'
      g.lineWidth = u * 0.085
      g.strokeStyle = '#fff'
      g.beginPath()
      for (let x = 0; x <= 4.95; x += 0.05) g.lineTo(X(x), Y(f(x)))
      g.stroke()
      g.setLineDash([])
      let bx = 0,
        by = f(0),
        rot = 0
      if (s.fly) {
        const k = (t - s.fly) / 900
        bx = Math.min(k * 4.25, 5.4)
        const good = hoop(p)
        if (k > 1 && good) {
          bx = 4.25
          by = Math.max(0.12, 1.5 - (k - 1) ** 2 * 5 - (k - 1) * 1.2)
          if (!s.hit) {
            s.hit = t
            s.win()
          }
        } else by = Math.max(0.12, f(Math.min(bx, 5)))
        rot = k * 6
        if (k > 1.7 && !good) {
          s.fly = 0
          s.miss()
        }
      } else by = 0.12
      const x = X(bx),
        y = Y(by),
        q = u * 0.3
      g.save()
      g.translate(x, y)
      g.rotate(rot)
      const gr = g.createRadialGradient(-q * 0.35, -q * 0.4, q * 0.1, 0, 0, q)
      gr.addColorStop(0, '#ffc46b')
      gr.addColorStop(1, '#b63a00')
      g.fillStyle = gr
      circ(g, 0, 0, q)
      g.fill()
      g.strokeStyle = '#1d0a00'
      g.lineWidth = q * 0.09
      g.stroke()
      line(g, [-q, 0], [q, 0])
      line(g, [0, -q], [0, q])
      g.beginPath()
      g.arc(-q * 1.25, 0, q * 0.95, -0.72, 0.72)
      g.stroke()
      g.beginPath()
      g.arc(q * 1.25, 0, q * 0.95, Math.PI - 0.72, Math.PI + 0.72)
      g.stroke()
      g.restore()
      g.strokeStyle = '#e2183d'
      g.lineWidth = u * 0.085
      line(g, [hx - r, hy], [hx + r, hy])
    },
  },
  {
    id: 'water',
    lesson: 'g8-pythagoras',
    grade: 8,
    tone: tones.red,
    title: { uz: 'Suvni quy', ru: 'Перелей воду', en: 'Pour the water' },
    task: {
      uz: 'Ikki kichik idishdagi suv kattasiga sig‘adimi?',
      ru: 'Поместится ли вода из двух малых сосудов в большой?',
      en: 'Does the water from the two small tanks fit in the big one?',
    },
    why: {
      uz: 'Roppa-rosa to‘ldi: 3² + 4² = 5². Katetlar kvadrati birga gipotenuza kvadratiga teng.',
      ru: 'Ровно до краёв: 3² + 4² = 5². Квадраты катетов вместе равны квадрату гипотенузы.',
      en: 'Exactly full: 3² + 4² = 5². The squares on the legs add up to the square on the hypotenuse.',
    },
    start: 0,
    answers: [1],

    value: (p) => `9 + 16 = ${p > 0.985 ? 25 : '?'}`,
    ok: (p) => p > 0.985,
    draw(g, A, p, t, s) {
      const u = Math.min(A.w / 12.6, A.h / 12.4),
        C: Pt = [A.x + A.w / 2 - u * 0.9, A.y + A.h / 2 + u * 1.7],
        P = ([x, y]: Pt): Pt => [C[0] + x * u, C[1] - y * u]
      const sq: Record<'a' | 'b' | 'c', Pt[]> = {
        a: [
          [0, 0],
          [0, 3],
          [-3, 3],
          [-3, 0],
        ],
        b: [
          [0, 0],
          [4, 0],
          [4, -4],
          [0, -4],
        ],
        c: [
          [4, 0],
          [0, 3],
          [3, 7],
          [7, 4],
        ],
      }
      const tank = (pts: Pt[], k: number, lab: string) => {
        const q = pts.map(P)
        g.fillStyle = 'rgba(255,255,255,.2)'
        poly(g, q)
        g.fill()
        g.save()
        poly(g, q)
        g.clip()
        const ys = q.map((a) => a[1]),
          lo = Math.max(...ys),
          hi = Math.min(...ys)
        /* suv sathi: yuza ulushi aniq k bo‘ladigan balandlik */ const area = (lv: number) => {
          const out: Pt[] = []
          q.forEach((a, i) => {
            const b = q[(i + 1) % 4],
              ia = a[1] >= lv,
              ib = b[1] >= lv
            if (ia) out.push(a)
            if (ia !== ib) {
              const m = (lv - a[1]) / (b[1] - a[1])
              out.push([a[0] + (b[0] - a[0]) * m, lv])
            }
          })
          return (
            Math.abs(
              out.reduce((s, a, i) => {
                const b = out[(i + 1) % out.length]
                return s + a[0] * b[1] - b[0] * a[1]
              }, 0),
            ) / 2
          )
        }
        let l = hi,
          h = lo
        const full = area(hi - 1)
        for (let i = 0; i < 18; i++) {
          const m = (l + h) / 2
          if (area(m) > k * full) l = m
          else h = m
        }
        const lv = k <= 0.002 ? lo + 9 : k >= 0.999 ? hi - 9 : (l + h) / 2,
          x0 = Math.min(...q.map((a) => a[0])),
          x1 = Math.max(...q.map((a) => a[0]))
        g.fillStyle = '#1b6dff'
        g.beginPath()
        g.moveTo(x0, lo + 5)
        for (let i = 0; i <= 24; i++) {
          const x = x0 + ((x1 - x0) * i) / 24
          g.lineTo(x, lv + (s.calm ? 0 : Math.sin(i * 0.9 + t / 260) * u * 0.07))
        }
        g.lineTo(x1, lo + 5)
        g.fill()
        g.fillStyle = 'rgba(255,255,255,.28)'
        g.fillRect(x0, lv + u * 0.1, x1 - x0, u * 0.12)
        g.restore()
        g.strokeStyle = '#fff'
        g.lineWidth = u * 0.16
        g.lineJoin = 'round'
        poly(g, q)
        g.stroke()
        const m = q.reduce((s, a) => [s[0] + a[0] / 4, s[1] + a[1] / 4], [0, 0])
        text(g, lab, m[0], m[1], u * 1.15, '#fff')
      }
      const k = clamp(p, 0, 1)
      if (k > 0.01 && k < 0.985) {
        g.strokeStyle = '#1b6dff'
        g.lineCap = 'round'
        g.lineWidth = u * 0.32
        for (const [a, m, b] of [
          [
            [-1.5, 3],
            [-0.2, 6.6],
            [2, 5.4],
          ],
          [
            [4, -2],
            [8.2, -1],
            [6, 3],
          ],
        ]) {
          const [q, w, e] = ([a, m, b] as Pt[]).map(P)
          g.beginPath()
          g.moveTo(...q)
          g.quadraticCurveTo(...w, ...e)
          g.stroke()
          g.save()
          g.strokeStyle = '#a9ccff'
          g.lineWidth = u * 0.1
          g.setLineDash([u * 0.5, u * 0.7])
          g.lineDashOffset = -t / 22
          g.stroke()
          g.restore()
        }
      }
      tank(sq.c, k, '5²')
      tank(sq.a, 1 - k, '3²')
      tank(sq.b, 1 - k, '4²')
      g.fillStyle = '#ffd33a'
      poly(
        g,
        ([
          [0, 0],
          [4, 0],
          [0, 3],
        ] as Pt[]).map(P),
      )
      g.fill()
      g.strokeStyle = '#fff'
      g.stroke()
      g.strokeStyle = '#7a0c1f'
      g.lineWidth = u * 0.09
      line(g, P([0.55, 0]), P([0.55, 0.55]), P([0, 0.55]))
    },
  },
  {
    id: 'ten',
    lesson: 'g1-add-10',
    grade: 1,
    tone: tones.yellow,
    title: { uz: 'Qutini to‘ldir', ru: 'Заполни коробку', en: 'Fill the box' },
    task: {
      uz: '6 ta olma bor. O‘nta bo‘lishi uchun yana nechta kerak?',
      ru: 'Есть 6 яблок. Сколько ещё нужно до десяти?',
      en: 'There are 6 apples. How many more make ten?',
    },
    why: {
      uz: '6 + 4 = 10. O‘nning juftini bilsang, qo‘shish tezlashadi.',
      ru: '6 + 4 = 10. Зная пары десятка, складываешь быстрее.',
      en: '6 + 4 = 10. Knowing the pairs of ten makes adding fast.',
    },
    start: 0,
    answers: [4 / 7],

    value: (p) => `6 + ${stepOf(p, 7)} = ${6 + stepOf(p, 7)}`,
    ok: (p) => stepOf(p, 7) === 4,
    draw(g, A, p) {
      const n = stepOf(p, 7),
        u = Math.min(A.w / 5.9, A.h / 2.9),
        x = A.x + (A.w - u * 5.4) / 2,
        y = A.y + (A.h - u * 2.4) / 2
      box(g, x, y, u * 5.4, u * 2.4, u * 0.3, '#ffffff')
      for (let i = 0; i < 10; i++) {
        const cx = x + u * (0.7 + (i % 5)),
          cy = y + u * (0.7 + Math.floor(i / 5))
        g.fillStyle = '#ffe9a3'
        circ(g, cx, cy, u * 0.4)
        g.fill()
        const mine = i < 6,
          on = mine || i < 6 + n
        if (!on) continue
        g.fillStyle = mine ? '#d3183a' : '#1f8f4d'
        circ(g, cx, cy + u * 0.03, u * 0.36)
        g.fill()
        g.fillStyle = 'rgba(255,255,255,.5)'
        g.beginPath()
        g.ellipse(cx - u * 0.13, cy - u * 0.12, u * 0.09, u * 0.05, -0.7, 0, TAU)
        g.fill()
        g.strokeStyle = '#5b3410'
        g.lineWidth = u * 0.05
        g.lineCap = 'round'
        line(g, [cx, cy - u * 0.3], [cx + u * 0.05, cy - u * 0.45])
        g.fillStyle = '#1f8f4d'
        g.beginPath()
        g.ellipse(cx + u * 0.16, cy - u * 0.4, u * 0.11, u * 0.05, -0.5, 0, TAU)
        g.fill()
      }
      // ortiqcha olmalar qutidan tashqarida qoladi
      for (let i = 0; i < n - 4; i++) {
        const cx = x + u * (3.1 + i * 0.85),
          cy = y + u * 2.78
        g.fillStyle = '#1f8f4d'
        circ(g, cx, cy, u * 0.3)
        g.fill()
      }
    },
  },
  {
    id: 'jump', high: true,
    lesson: 'g2-add-100',
    grade: 2,
    tone: tones.sky,
    title: { uz: '63 ga sakra', ru: 'Допрыгай до 63', en: 'Jump to 63' },
    task: {
      uz: 'Qurbaqa 38 da turibdi. Yo‘lni o‘nliklarga bo‘lib sakra.',
      ru: 'Лягушка стоит на 38. Прыгай десятками.',
      en: 'The frog is on 38. Jump in tens first.',
    },
    why: {
      uz: '38 + 10 + 10 + 5 = 63, demak 38 + 25 = 63. Avval o‘nliklar, keyin birliklar.',
      ru: '38 + 10 + 10 + 5 = 63, значит 38 + 25 = 63. Сначала десятки, потом единицы.',
      en: '38 + 10 + 10 + 5 = 63, so 38 + 25 = 63. Tens first, then ones.',
    },
    start: 0,
    answers: [25 / 40],

    value: (p) => `38 + ${stepOf(p, 40)} = ${38 + stepOf(p, 40)}`,
    ok: (p) => stepOf(p, 40) === 25,
    draw(g, A, p) {
      const v = 38 + stepOf(p, 40),
        u = A.w / 5,
        X = (k: number) => A.x + ((k - 30) / 50) * A.w,
        y = A.y + A.h * 0.7
      g.fillStyle = '#2f9bd6'
      g.fillRect(0, y + u * 0.02, A.W, A.H)
      g.strokeStyle = '#06263a'
      g.lineCap = 'round'
      g.lineWidth = u * 0.035
      line(g, [X(30), y], [X(80), y])
      for (let k = 30; k <= 80; k++) {
        const ten = k % 10 === 0
        g.lineWidth = u * (ten ? 0.03 : 0.012)
        line(g, [X(k), y], [X(k), y + u * (ten ? 0.18 : 0.09)])
        if (ten) text(g, String(k), X(k), y + u * 0.36, u * 0.2, '#06263a')
      }
      const tens = Math.floor((v - 38) / 10),
        stops = [38, ...Array.from({ length: tens }, (_, i) => 48 + i * 10)]
      if (v > stops[stops.length - 1]) stops.push(v)
      g.lineWidth = u * 0.05
      stops.slice(1).forEach((b, i) => {
        const a = stops[i],
          big = b - a === 10,
          h = u * (big ? 0.75 : 0.42)
        g.strokeStyle = big ? '#d3183a' : '#ffffff'
        g.beginPath()
        g.moveTo(X(a), y)
        g.quadraticCurveTo((X(a) + X(b)) / 2, y - h * 2, X(b), y)
        g.stroke()
        if (big || b - a > 2) text(g, `+${b - a}`, (X(a) + X(b)) / 2, y - h - u * 0.16, u * 0.2, '#06263a')
      })
      const fx = X(v),
        r = u * 0.17
      g.fillStyle = '#1f8f4d'
      g.beginPath()
      g.ellipse(fx, y - r * 0.75, r * 1.15, r * 0.8, 0, 0, TAU)
      g.fill()
      for (const k of [-1, 1]) {
        g.fillStyle = '#1f8f4d'
        circ(g, fx + k * r * 0.55, y - r * 1.5, r * 0.42)
        g.fill()
        g.fillStyle = '#fff'
        circ(g, fx + k * r * 0.55, y - r * 1.55, r * 0.28)
        g.fill()
        g.fillStyle = '#06263a'
        circ(g, fx + k * r * 0.5, y - r * 1.55, r * 0.13)
        g.fill()
      }
      g.strokeStyle = '#06263a'
      g.lineWidth = r * 0.12
      g.beginPath()
      g.arc(fx, y - r * 0.8, r * 0.45, 0.3, Math.PI - 0.3)
      g.stroke()
      g.fillStyle = '#d3183a'
      g.beginPath()
      g.moveTo(X(38), y + u * 0.02)
      g.lineTo(X(38) - u * 0.07, y + u * 0.14)
      g.lineTo(X(38) + u * 0.07, y + u * 0.14)
      g.fill()
    },
  },
  {
    id: 'rows',
    lesson: 'g3-mult-6-9',
    grade: 3,
    tone: tones.orange,
    title: { uz: '42 ta koshin ter', ru: 'Выложи 42 плитки', en: 'Lay 42 tiles' },
    task: {
      uz: 'Har qatorda 7 ta koshin. Nechta qator kerak?',
      ru: 'В каждом ряду 7 плиток. Сколько рядов нужно?',
      en: 'Each row has 7 tiles. How many rows do you need?',
    },
    why: {
      uz: '7 × 6 = 42. 7 × 5 = 35 ni bilsang, yana bitta yettilik qo‘shasan.',
      ru: '7 × 6 = 42. Зная 7 × 5 = 35, добавь ещё одну семёрку.',
      en: '7 × 6 = 42. If you know 7 × 5 = 35, add one more seven.',
    },
    start: 0,
    answers: [5 / 8],

    value: (p) => `7 × ${1 + stepOf(p, 8)} = ${7 * (1 + stepOf(p, 8))}`,
    ok: (p) => stepOf(p, 8) === 5,
    draw(g, A, p) {
      const n = 1 + stepOf(p, 8),
        u = Math.min(A.w / 7.6, A.h / 9.6),
        x = A.x + (A.w - u * 7) / 2,
        y = A.y + (A.h - u * 9) / 2
      for (let r = 0; r < 9; r++)
        for (let c = 0; c < 7; c++) {
          const cx = x + c * u,
            cy = y + r * u,
            on = r < n
          box(g, cx + u * 0.06, cy + u * 0.06, u * 0.88, u * 0.88, u * 0.16, on ? '#ffffff' : '#e85a0c')
          if (!on) continue
          g.save()
          g.translate(cx + u / 2, cy + u / 2)
          g.fillStyle = r < 5 ? '#12307e' : '#d3183a'
          for (let k = 0; k < 4; k++) {
            g.rotate(Math.PI / 2)
            g.beginPath()
            g.moveTo(0, 0)
            g.quadraticCurveTo(u * 0.2, -u * 0.1, 0, -u * 0.36)
            g.quadraticCurveTo(-u * 0.2, -u * 0.1, 0, 0)
            g.fill()
          }
          g.restore()
        }
      text(g, String(n * 7), x + u * 7 + u * 0.75, y + n * u - u * 0.5, u * 0.8, '#1d0a00')
    },
  },
  {
    id: 'choc',
    lesson: 'g4-fractions',
    grade: 4,
    tone: tones.pink,
    title: { uz: 'Shokoladdan ¾ ol', ru: 'Возьми ¾ плитки', en: 'Take ¾ of the bar' },
    task: {
      uz: 'Shokolad 12 bo‘lakli. Uning to‘rtdan uchi nechta bo‘lak?',
      ru: 'В плитке 12 долек. Сколько долек в трёх четвертях?',
      en: 'The bar has 12 pieces. How many are three quarters?',
    },
    why: {
      uz: '12 : 4 = 3 bo‘lak bitta chorak. Uchta chorak 9 bo‘lak.',
      ru: '12 : 4 = 3 дольки в четверти. Три четверти это 9 долек.',
      en: '12 ÷ 4 = 3 pieces in a quarter. Three quarters is 9 pieces.',
    },
    start: 0,
    answers: [9 / 12],

    value: (p, s) => s.t({ uz: `${stepOf(p, 12)} / 12 bo‘lak`, ru: `${stepOf(p, 12)} / 12 долек`, en: `${stepOf(p, 12)} / 12 pieces` }),
    ok: (p) => stepOf(p, 12) === 9,
    draw(g, A, p) {
      const n = stepOf(p, 12),
        u = Math.min(A.w / 5.2, A.h / 3.9),
        x = A.x + (A.w - u * 4.6) / 2,
        y = A.y + (A.h - u * 3.4) / 2
      box(g, x - u * 0.12, y - u * 0.12, u * 4.24, u * 3.24, u * 0.2, '#4a200f')
      for (let i = 0; i < 12; i++) {
        const c = Math.floor(i / 3),
          r = i % 3,
          on = i < n,
          cx = x + c * u,
          cy = y + r * u
        box(g, cx + u * 0.05, cy + u * 0.05, u * 0.9, u * 0.9, u * 0.1, on ? '#d3183a' : '#7a3a1c')
        box(g, cx + u * 0.17, cy + u * 0.15, u * 0.66, u * 0.66, u * 0.08, on ? '#ef4562' : '#93492a')
      }
      g.strokeStyle = '#fff'
      g.lineWidth = u * 0.07
      g.setLineDash([u * 0.16, u * 0.14])
      for (let c = 1; c < 4; c++) line(g, [x + c * u, y - u * 0.3], [x + c * u, y + u * 3.3])
      g.setLineDash([])
    },
  },
  {
    id: 'bread',
    lesson: 'g5-fraction-add',
    grade: 5,
    tone: tones.blue,
    title: { uz: 'Nonni teng kes', ru: 'Разрежь лепёшку', en: 'Slice the bread' },
    task: { uz: '¼ va ⅙ bo‘lak qaysi kesishda aniq tushadi?', ru: 'При каком разрезе ¼ и ⅙ попадают точно?', en: 'Which cut lands exactly on ¼ and ⅙?' },
    why: {
      uz: '¼ = 3/12, ⅙ = 2/12. Birga 5/12. Umumiy maxraj 12.',
      ru: '¼ = 3/12, ⅙ = 2/12. Вместе 5/12. Общий знаменатель 12.',
      en: '¼ = 3/12, ⅙ = 2/12. Together 5/12. The common denominator is 12.',
    },
    start: 0,
    answers: [0.9],

    value: (p, s) => s.t({ uz: `${slices(p)} bo‘lak`, ru: `Частей: ${slices(p)}`, en: `${slices(p)} slices` }),
    ok: (p) => slices(p) === 12,
    draw(g, A, p) {
      const n = slices(p),
        r = Math.min(A.w, A.h) * 0.455,
        x = A.x + A.w / 2,
        y = A.y + A.h / 2,
        good = n === 12
      g.fillStyle = '#0f35cf'
      circ(g, x + r * 0.04, y + r * 0.07, r * 1.12)
      g.fill()
      g.fillStyle = '#fff'
      circ(g, x, y, r * 1.1)
      g.fill()
      g.strokeStyle = '#1747ff'
      g.lineWidth = r * 0.02
      circ(g, x, y, r * 1.055)
      g.stroke()
      const b = g.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r)
      b.addColorStop(0, '#f6c878')
      b.addColorStop(0.6, '#e9a64a')
      b.addColorStop(0.72, '#dd8f33')
      b.addColorStop(0.86, '#f0b45c')
      b.addColorStop(1, '#b86a1c')
      g.fillStyle = b
      circ(g, x, y, r)
      g.fill()
      g.fillStyle = 'rgba(140,72,14,.55)'
      for (const [q, m, s] of [
        [0.16, 8, 0.022],
        [0.29, 14, 0.02],
        [0.42, 20, 0.02],
        [0.54, 26, 0.02],
      ])
        for (let i = 0; i < m; i++) {
          circ(g, x + Math.cos((i * TAU) / m) * r * q, y + Math.sin((i * TAU) / m) * r * q, r * s)
          g.fill()
        }
      g.fillStyle = '#fff3d4'
      let seed = 9
      const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 90; i++) {
        const a = rr() * TAU,
          q = (0.64 + rr() * 0.3) * r
        g.save()
        g.translate(x + Math.cos(a) * q, y + Math.sin(a) * q)
        g.rotate(rr() * 6)
        g.beginPath()
        g.ellipse(0, 0, r * 0.017, r * 0.009, 0, 0, TAU)
        g.fill()
        g.restore()
      }
      const a0 = -Math.PI / 2,
        lab: [number, string, string][] = [],
        wedge = (a: number, e: number, c: string, l: string) => {
          lab.push([(a + e) / 2, c, l])
          g.fillStyle = c
          g.beginPath()
          g.moveTo(x, y)
          g.arc(x, y, r, a, e)
          g.closePath()
          g.fill()
        }
      wedge(a0, a0 + TAU / 4, 'rgba(226,24,61,.86)', good ? '3/12' : '¼')
      wedge(a0 + TAU / 4, a0 + TAU / 4 + TAU / 6, 'rgba(0,140,90,.9)', good ? '2/12' : '⅙')
      g.lineCap = 'round'
      for (let i = 0; i < n; i++) {
        const a = a0 + (i * TAU) / n
        g.strokeStyle = '#fff'
        g.lineWidth = r * 0.028
        line(g, [x, y], [x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02])
      }
      for (const [m, c, l] of lab) {
        const lx = x + Math.cos(m) * r * 0.66,
          ly = y + Math.sin(m) * r * 0.66
        g.fillStyle = c.replace(/,[^,]*\)$/, ',1)')
        g.beginPath()
        g.roundRect(lx - r * 0.2, ly - r * 0.13, r * 0.4, r * 0.26, r * 0.08)
        g.fill()
        text(g, l, lx, ly + r * 0.012, r * 0.18, '#fff')
      }
    },
  },
  {
    id: 'frogs',
    lesson: 'g6-gcd-lcm',
    grade: 6,
    tone: tones.yellow,
    title: { uz: 'Qachon uchrashadi?', ru: 'Когда встретятся?', en: 'When do they meet?' },
    task: {
      uz: 'Biri 4 tadan, biri 6 tadan sakraydi. 0 dan keyin birinchi uchrashuvni top.',
      ru: 'Одна прыгает по 4, другая по 6. Найди первую встречу после 0.',
      en: 'One jumps by 4, the other by 6. Find their first meeting after 0.',
    },
    why: {
      uz: 'EKUK (4; 6) = 12. 24 da ham uchrashadi, lekin eng kichigi 12.',
      ru: 'НОК (4; 6) = 12. В 24 тоже встретятся, но наименьшее 12.',
      en: 'LCM (4, 6) = 12. They meet at 24 too, but 12 is the smallest.',
    },
    start: 0,
    answers: [12 / 30],

    value: (p) => String(stepOf(p, 30)),
    ok: (p) => stepOf(p, 30) === 12,
    draw(g, A, p) {
      const v = stepOf(p, 30),
        u = A.w / 30,
        X = (k: number) => A.x + k * u,
        rows: [number, string, number][] = [
          [4, '#d3183a', 0.36],
          [6, '#1747ff', 0.74],
        ],
        R = Math.min(u * 1.3, A.h * 0.07)
      for (const [step, col, at] of rows) {
        const y = A.y + A.h * at
        g.strokeStyle = '#1b1500'
        g.lineWidth = R * 0.14
        g.lineCap = 'round'
        line(g, [X(0), y], [X(30), y])
        for (let k = 0; k <= 30; k += step) {
          g.fillStyle = k <= v ? col : '#fff'
          circ(g, X(k), y, R * 0.36)
          g.fill()
          g.strokeStyle = '#1b1500'
          g.lineWidth = R * 0.1
          g.stroke()
          text(g, String(k), X(k), y + R * 1.05, R * 0.75, '#1b1500', 'center', 700)
        }
        g.strokeStyle = col
        g.lineWidth = R * 0.2
        for (let k = 0; k + step <= v; k += step) {
          g.beginPath()
          g.moveTo(X(k), y - R * 0.4)
          g.quadraticCurveTo(X(k + step / 2), y - R * (1 + step * 0.45), X(k + step), y - R * 0.4)
          g.stroke()
        }
        const at0 = Math.floor(v / step) * step,
          k = (v - at0) / step,
          fx = X(at0 + step * k),
          fy = y - R * 0.5 - Math.sin(k * Math.PI) * R * 1.6
        g.fillStyle = col
        g.beginPath()
        g.ellipse(fx, fy - R * 0.3, R * 0.7, R * 0.5, 0, 0, TAU)
        g.fill()
        for (const q of [-1, 1]) {
          g.fillStyle = '#fff'
          circ(g, fx + q * R * 0.32, fy - R * 0.75, R * 0.24)
          g.fill()
          g.fillStyle = '#1b1500'
          circ(g, fx + q * R * 0.32 + R * 0.06, fy - R * 0.75, R * 0.12)
          g.fill()
        }
      }
      g.strokeStyle = '#1b1500'
      g.lineWidth = R * 0.1
      g.setLineDash([R * 0.3, R * 0.3])
      line(g, [X(v), A.y + A.h * 0.12], [X(v), A.y + A.h * 0.9])
      g.setLineDash([])
    },
  },
  {
    id: 'scale',
    lesson: 'a7-linear',
    grade: 7,
    tone: tones.green,
    title: { uz: 'Tarozini tenglashtir', ru: 'Уравновесь весы', en: 'Balance the scale' },
    task: {
      uz: '2x + 3 = 11. Har bir ko‘k qutida nechta tosh bor?',
      ru: '2x + 3 = 11. Сколько камней в каждой синей коробке?',
      en: '2x + 3 = 11. How many stones are in each blue box?',
    },
    why: {
      uz: 'Ikki tomondan 3 tadan olsak 2x = 8, demak x = 4.',
      ru: 'Убираем по 3 с обеих сторон: 2x = 8, значит x = 4.',
      en: 'Take 3 from both sides: 2x = 8, so x = 4.',
    },
    start: 0,
    answers: [4 / 8],

    value: (p) => `2 · ${stepOf(p, 8)} + 3 = ${2 * stepOf(p, 8) + 3}`,
    ok: (p) => stepOf(p, 8) === 4,
    draw(g, A, p) {
      const x = stepOf(p, 8),
        d = clamp((2 * x + 3 - 11) / 8, -1, 1),
        u = Math.min(A.w / 7.4, A.h / 4.7),
        cx = A.x + A.w / 2,
        by = A.y + A.h - u * 0.3,
        top = by - u * 2.9,
        an = d * -0.2,
        L = u * 2.5
      g.fillStyle = '#073629'
      g.fillRect(0, by, A.W, A.H)
      g.fillStyle = '#ffc800'
      poly(g, [
        [cx - u * 0.75, by],
        [cx + u * 0.75, by],
        [cx + u * 0.1, top],
        [cx - u * 0.1, top],
      ])
      g.fill()
      const ends = [-1, 1].map((k) => [cx + k * L * Math.cos(an), top + k * L * Math.sin(an)] as Pt)
      g.strokeStyle = '#ffffff'
      g.lineCap = 'round'
      g.lineWidth = u * 0.16
      line(g, ends[0], ends[1])
      g.fillStyle = '#ff9ccb'
      circ(g, cx, top, u * 0.2)
      g.fill()
      ends.forEach(([ex, ey], i) => {
        const py = ey + u * 1.55
        g.strokeStyle = '#ff9ccb'
        g.lineWidth = u * 0.045
        line(g, [ex - u * 1.05, py], [ex, ey], [ex + u * 1.05, py])
        g.fillStyle = '#ff9ccb'
        g.beginPath()
        g.moveTo(ex - u * 1.2, py)
        g.lineTo(ex + u * 1.2, py)
        g.quadraticCurveTo(ex, py + u * 0.55, ex - u * 1.2, py)
        g.fill()
        if (i === 0) {
          for (const k of [-0.72, 0]) {
            box(g, ex + k * u - u * 0.32, py - u * 0.72, u * 0.64, u * 0.7, u * 0.12, '#1747ff')
            text(g, 'x', ex + k * u, py - u * 0.36, u * 0.42, '#fff')
          }
          for (let k = 0; k < 3; k++) {
            g.fillStyle = '#ffc800'
            circ(g, ex + u * (0.52 + (k % 2) * 0.32), py - u * (0.17 + Math.floor(k / 2) * 0.32), u * 0.15)
            g.fill()
          }
        } else
          for (let k = 0; k < 11; k++) {
            const r = k < 5 ? 0 : k < 9 ? 1 : 2,
              c = k - [0, 5, 9][r],
              n = [5, 4, 2][r]
            g.fillStyle = '#ffc800'
            circ(g, ex + (c - (n - 1) / 2) * u * 0.34, py - u * (0.17 + r * 0.31), u * 0.155)
            g.fill()
          }
      })
    },
  },
  {
    id: 'tri',
    lesson: 'g7-triangle-angles',
    grade: 7,
    tone: tones.green,
    title: { uz: 'Tepada 90° yasa', ru: 'Сделай 90° вверху', en: 'Make 90° at the top' },
    task: { uz: 'O‘ng burchak 55°. Chap burchakni tort.', ru: 'Правый угол 55°. Тяни левый угол.', en: 'The right angle is 55°. Drag the left one.' },
    why: {
      uz: '35° + 55° + 90° = 180°. Uchburchak burchaklari yig‘indisi doim 180°.',
      ru: '35° + 55° + 90° = 180°. Сумма углов треугольника всегда 180°.',
      en: '35° + 55° + 90° = 180°. The angles of a triangle always add to 180°.',
    },
    start: 0.6,
    answers: [0.15],

    value: (p) => `${20 + stepOf(p, 100)}° + 55° + ${105 - stepOf(p, 100)}° = 180°`,
    ok: (p) => stepOf(p, 100) === 15,
    draw(g, A, p) {
      const a = 20 + stepOf(p, 100),
        b = 55,
        u = Math.min(A.w / 6.4, A.h / 4.4),
        W = u * 4.4
      // C burchak: tomonlar kesishgan nuqta
      const ta = (a * Math.PI) / 180,
        tb = (b * Math.PI) / 180,
        k = (W * Math.sin(tb)) / Math.sin(ta + tb),
        f = Math.min(1, (A.h * 0.8) / Math.max(1, k * Math.sin(ta)))
      const w = W * f,
        x = A.x + (A.w - w) / 2,
        y = A.y + A.h * 0.88,
        P: Pt[] = [
          [x, y],
          [x + w, y],
          [x + k * f * Math.cos(ta), y - k * f * Math.sin(ta)],
        ]
      poly(g, P)
      g.fillStyle = '#ff9ccb'
      g.fill()
      g.strokeStyle = '#fff'
      g.lineJoin = 'round'
      g.lineWidth = u * 0.1
      g.stroke()
      const r = u * 0.62,
        arcs: [Pt, number, number, string][] = [
          [P[0], -ta, 0, '#ffc800'],
          [P[1], Math.PI, Math.PI + tb, '#7fd0ff'],
          [P[2], Math.atan2(P[0][1] - P[2][1], P[0][0] - P[2][0]), 0, '#ff6b1a'],
        ]
      arcs[2][2] = arcs[2][1]
      arcs[2][1] = Math.atan2(P[1][1] - P[2][1], P[1][0] - P[2][0])
      for (const [[cx, cy], s0, s1, col] of arcs) {
        g.fillStyle = col
        g.beginPath()
        g.moveTo(cx, cy)
        g.arc(cx, cy, r, s0, s1)
        g.closePath()
        g.fill()
      }
      text(g, `${a}°`, P[0][0] - u * 0.12, y + u * 0.32, u * 0.34, '#fff')
      text(g, `${b}°`, P[1][0] + u * 0.12, y + u * 0.32, u * 0.34, '#fff')
      const c = 180 - a - b,
        up = P[2][1] - u * 0.32
      text(g, `${c}°`, P[2][0], up, u * 0.38, '#fff')
      if (c === 90) {
        g.strokeStyle = '#073629'
        g.lineWidth = u * 0.05
        const d0 = arcs[2][1],
          d1 = arcs[2][2],
          q = r * 0.5,
          [cx, cy] = P[2]
        line(
          g,
          [cx + Math.cos(d0) * q, cy + Math.sin(d0) * q],
          [cx + Math.cos(d0) * q + Math.cos(d1) * q, cy + Math.sin(d0) * q + Math.sin(d1) * q],
          [cx + Math.cos(d1) * q, cy + Math.sin(d1) * q],
        )
      }
    },
  },
  {
    id: 'wheel', high: true,
    lesson: 'g9-circle',
    grade: 9,
    tone: tones.orange,
    title: { uz: 'Bir marta aylantir', ru: 'Один оборот', en: 'Roll it once' },
    task: {
      uz: 'G‘ildirak bir aylansa, necha diametr yo‘l bosadi?',
      ru: 'Сколько диаметров проедет колесо за один оборот?',
      en: 'How many diameters does the wheel roll in one turn?',
    },
    why: {
      uz: 'To‘liq bir aylanish 3,14 diametr. Shu son π, istalgan g‘ildirakda bir xil.',
      ru: 'Полный оборот это 3,14 диаметра. Это число π, у любого колеса одно и то же.',
      en: 'One full turn is 3.14 diameters. That number is π, the same for every wheel.',
    },
    start: 0.12,
    answers: [Math.PI / 4],

    value: (p, s) => s.t({ uz: `${s.n(p * 4, 2)} diametr`, ru: `Диаметров: ${s.n(p * 4, 2)}`, en: `${s.n(p * 4, 2)} diameters` }),
    ok: (p) => near(p * 4, Math.PI, 0.035),
    draw(g, A, p, _t, s) {
      const u = Math.min(A.w / 5.1, A.h / 2.4),
        r = u / 2,
        ox = A.x + (A.w - u * 5) / 2 + r,
        oy = A.y + A.h * 0.74,
        d = p * 4,
        x = ox + d * u,
        a = d * 2
      g.fillStyle = '#1b1500'
      g.fillRect(0, oy, A.W, u * 0.08)
      g.fillStyle = '#eeb000'
      g.fillRect(0, oy + u * 0.08, A.W, A.H)
      for (let i = 0; i <= 4; i++) {
        g.fillStyle = '#1b1500'
        g.fillRect(ox + i * u - u * 0.025, oy, u * 0.05, u * 0.3)
        text(g, String(i), ox + i * u, oy + u * 0.5, u * 0.3, '#1b1500')
      }
      g.fillStyle = '#d5002f'
      g.fillRect(ox + Math.PI * u - u * 0.025, oy, u * 0.05, u * 0.3)
      if (Math.abs(d - Math.PI) < 0.04) text(g, 'π', ox + Math.PI * u, oy + u * 0.86, u * 0.5, '#d5002f')
      g.strokeStyle = '#d5002f'
      g.lineCap = 'round'
      g.lineWidth = u * 0.1
      line(g, [ox, oy + u * 0.04], [x, oy + u * 0.04])
      g.lineWidth = u * 0.045
      g.setLineDash([1, u * 0.1])
      g.beginPath()
      for (let q = 0; q <= d + 0.001; q += 0.02) g.lineTo(ox + q * u - Math.sin(q * 2) * r, oy - r + Math.cos(q * 2) * r)
      g.stroke()
      g.setLineDash([])
      g.save()
      g.translate(x, oy - r)
      g.rotate(a)
      g.fillStyle = '#1b1500'
      circ(g, 0, 0, r)
      g.fill()
      g.fillStyle = '#fff'
      circ(g, 0, 0, r * 0.84)
      g.fill()
      g.fillStyle = '#0b6cff'
      circ(g, 0, 0, r * 0.76)
      g.fill()
      g.strokeStyle = '#fff'
      g.lineWidth = r * 0.05
      for (let i = 0; i < 9; i++) line(g, [0, 0], [Math.cos((i * TAU) / 9) * r * 0.8, Math.sin((i * TAU) / 9) * r * 0.8])
      g.fillStyle = '#fff'
      circ(g, 0, 0, r * 0.2)
      g.fill()
      g.fillStyle = '#1b1500'
      circ(g, 0, 0, r * 0.09)
      g.fill()
      g.fillStyle = '#d5002f'
      circ(g, 0, r * 0.92, r * 0.15)
      g.fill()
      g.restore()
      g.strokeStyle = '#1b1500'
      g.lineWidth = u * 0.03
      const ty = oy - u * 1.22
      line(g, [x - r, ty], [x + r, ty])
      line(g, [x - r, ty - u * 0.07], [x - r, ty + u * 0.07])
      line(g, [x + r, ty - u * 0.07], [x + r, ty + u * 0.07])
      text(g, s.t({ uz: '1 diametr', ru: '1 диаметр', en: '1 diameter' }), x, ty - u * 0.16, u * 0.16, '#1b1500', 'center', 700)
    },
  },
  {
    id: 'sine',
    lesson: 'a10-trig',
    grade: 10,
    tone: tones.pink,
    title: { uz: 'Kabinani ko‘tar', ru: 'Подними кабинку', en: 'Lift the cabin' },
    task: { uz: 'Balandlik radiusning yarmiga yetsin.', ru: 'Подними её на половину радиуса.', en: 'Raise it to half the radius.' },
    why: {
      uz: 'sin = 0,5. Bu 30° da ham, 150° da ham bo‘ladi. G‘ildirak aylansa, balandlik to‘lqin chizadi.',
      ru: 'sin = 0,5. Так бывает и при 30°, и при 150°. Колесо крутится, а высота рисует волну.',
      en: 'sin = 0.5. That happens at 30° and at 150°. As the wheel turns, the height draws a wave.',
    },
    start: 0.02,
    answers: [30 / 360, 150 / 360],

    value: (p, s) => {
      const d = Math.round(p * 360)
      return `sin ${d}° = ${s.n(Math.sin((d * Math.PI) / 180), 2)}`
    },
    ok: (p) => near(p * 360, 30, 1.6) || near(p * 360, 150, 1.6),
    draw(g, A, p) {
      const ph = A.w < 500,
        r = Math.min(A.w * (ph ? 0.23 : 0.225), A.h * 0.33),
        x = A.x + r * 1.25,
        y = A.y + A.h * 0.47,
        a = p * TAU,
        wx = x + r * 1.6,
        ww = A.x + A.w - wx - r * 0.1
      g.fillStyle = '#f984b1'
      g.fillRect(0, y + r * 1.42, A.W, A.H)
      g.strokeStyle = '#3a0620'
      g.lineWidth = r * 0.07
      g.lineCap = 'round'
      line(g, [x, y], [x - r * 0.55, y + r * 1.42])
      line(g, [x, y], [x + r * 0.55, y + r * 1.42])
      g.strokeStyle = '#d6246e'
      g.lineWidth = r * 0.025
      g.setLineDash([r * 0.06, r * 0.08])
      line(g, [x - r * 1.2, y], [wx + ww, y])
      line(g, [x, y - r / 2], [wx + ww, y - r / 2])
      g.setLineDash([])
      text(g, '½', wx + ww - r * 0.06, y - r * 0.66, r * 0.22, '#d6246e')
      g.strokeStyle = '#fff'
      g.lineWidth = r * 0.1
      circ(g, x, y, r)
      g.stroke()
      g.lineWidth = r * 0.03
      circ(g, x, y, r * 0.82)
      g.stroke()
      const N = 12
      for (let i = 0; i < N; i++) {
        const q = -a + (i * TAU) / N
        line(g, [x, y], [x + Math.cos(q) * r, y + Math.sin(q) * r])
      }
      g.fillStyle = 'rgba(255,211,58,.95)'
      g.beginPath()
      g.moveTo(x, y)
      g.arc(x, y, r * 0.3, 0, -a, true)
      g.fill()
      g.fillStyle = '#3a0620'
      circ(g, x, y, r * 0.09)
      g.fill()
      const col = ['#e2183d', '#1747ff', '#fff', '#ff8a00', '#009a6b', '#ffd33a']
      for (let i = N; i--;) {
        const q = -a + (i * TAU) / N,
          cx = x + Math.cos(q) * r,
          cy = y + Math.sin(q) * r,
          k = i ? 0.11 : 0.19
        g.fillStyle = i ? col[i % 6] : '#e2183d'
        g.strokeStyle = '#3a0620'
        g.lineWidth = r * 0.02
        g.beginPath()
        g.roundRect(cx - r * k, cy - r * k * 0.3, r * k * 2, r * k * 1.7, r * k * 0.5)
        g.fill()
        if (!i) {
          g.fillStyle = '#fff'
          g.beginPath()
          g.roundRect(cx - r * k * 0.65, cy, r * k * 1.3, r * k * 0.7, r * 0.03)
          g.fill()
        }
        line(g, [cx, cy - r * k * 0.3], [cx - r * k, cy + r * k * 0.1])
        line(g, [cx, cy - r * k * 0.3], [cx + r * k, cy + r * k * 0.1])
      }
      const hx = x + Math.cos(a) * r,
        hy = y - Math.sin(a) * r,
        px = wx + ww * p
      g.strokeStyle = '#e2183d'
      g.lineWidth = r * 0.035
      line(g, [hx, hy], [px, hy])
      g.lineWidth = r * 0.05
      line(g, [hx, y], [hx, hy])
      g.strokeStyle = 'rgba(255,255,255,.75)'
      g.lineWidth = r * 0.06
      const w = (e: number) => {
        g.beginPath()
        for (let i = 0; i <= 90; i++) {
          const q = (i / 90) * e
          g.lineTo(wx + ww * q, y - Math.sin(q * TAU) * r)
        }
        g.stroke()
      }
      w(1)
      g.strokeStyle = '#e2183d'
      g.lineWidth = r * 0.09
      w(Math.max(0.002, p))
      g.fillStyle = '#fff'
      circ(g, px, hy, r * 0.1)
      g.fill()
      g.stroke()
      ;[0, 180, 360].forEach((d) =>
        text(g, d + '°', wx + (ww * d) / 360 - (d === 360 ? r * 0.1 : 0), y + r * 1.24, r * (ph ? 0.17 : 0.13), '#3a0620', 'center', 700),
      )
    },
  },
  {
    id: 'fold',
    lesson: 'a10-logarithms',
    grade: 10,
    tone: tones.pink,
    title: { uz: 'Qog‘ozni bukla', ru: 'Сложи бумагу', en: 'Fold the paper' },
    task: { uz: '64 qatlam chiqishi uchun necha marta buklash kerak?', ru: 'Сколько раз сложить, чтобы вышло 64 слоя?', en: 'How many folds give 64 layers?' },
    why: {
      uz: '2⁶ = 64, demak log₂ 64 = 6. Logarifm “necha marta” degan savolga javob.',
      ru: '2⁶ = 64, значит log₂ 64 = 6. Логарифм отвечает на вопрос «сколько раз».',
      en: '2⁶ = 64, so log₂ 64 = 6. A logarithm answers “how many times”.',
    },
    start: 0,
    answers: [6 / 8],

    value: (p) => `log₂ ${2 ** stepOf(p, 8)} = ${stepOf(p, 8)}`,
    ok: (p) => stepOf(p, 8) === 6,
    draw(g, A, p) {
      const n = stepOf(p, 8),
        layers = 2 ** n,
        u = Math.min(A.w / 6, A.h / 4.4),
        cx = A.x + A.w / 2,
        by = A.y + A.h - u * 0.25
      g.fillStyle = '#f984b1'
      g.fillRect(0, by, A.W, A.H)
      // qatlamlar: har buklashda eni yarmi, balandligi ikki baravar
      const w = u * (4.6 - n * 0.36),
        h = Math.min(u * 3.6, u * 0.03 * layers + u * 0.12),
        lh = h / layers
      box(g, cx - w / 2, by - h, w, h, Math.min(h / 2, u * 0.12), '#ffffff')
      g.strokeStyle = '#d6246e'
      g.lineWidth = clamp(lh * 0.22, 0.4, u * 0.03)
      if (layers > 1) for (let i = 1; i < layers; i++) line(g, [cx - w / 2 + u * 0.05, by - i * lh], [cx + w / 2 - u * 0.05, by - i * lh])
      g.fillStyle = '#d3183a'
      for (let i = 0; i < Math.min(layers / 2, 128); i++) {
        const e = i % 2 ? 1 : -1
        g.fillRect(cx + e * (w / 2) - (e > 0 ? u * 0.06 : 0), by - (2 * i + 2) * lh + lh * 0.2, u * 0.06, lh * 1.6)
      }
      text(g, String(layers), cx, by - h - u * 0.42, u * 0.7, '#3a0620')
    },
  },
  {
    id: 'ski',
    lesson: 'a11-derivative',
    grade: 11,
    tone: tones.sky,
    title: { uz: 'Cho‘qqini top', ru: 'Найди вершину', en: 'Find the peak' },
    task: {
      uz: 'Chang‘i tekis turgan joyda hosila nol.',
      ru: 'Где лыжи стоят ровно, производная равна нулю.',
      en: 'Where the skis lie flat, the derivative is zero.',
    },
    why: {
      uz: 'Cho‘qqida urinma yotiq, f′(x) = 0. Eng katta qiymat shunday topiladi.',
      ru: 'На вершине касательная горизонтальна, f′(x) = 0. Так находят максимум.',
      en: 'At the peak the tangent is flat, f′(x) = 0. That is how you find a maximum.',
    },
    start: 0.06,
    answers: [(Math.acos(-0.16 / 1.0925) + 0.55) / 1.15 / 5.6],

    value: (p, s) => `f′(x) = ${s.n(slope(p * 5.6), 2)}`,
    ok: (p) => near(slope(p * 5.6), 0, 0.035) && p < 0.6,
    draw(g, A, p, t, s) {
      const u = Math.min(A.w / 5.6, A.h / 4.1),
        ox = A.x + (A.w - u * 5.6) / 2,
        oy = A.y + A.h - u * 0.3,
        X = (x: number) => ox + x * u,
        Y = (y: number) => oy - y * u,
        x = p * 5.6,
        m = slope(x)
      g.fillStyle = '#fff6c9'
      circ(g, X(4.75), Y(3.75), u * 0.42)
      g.fill()
      g.fillStyle = '#8bd3f8'
      g.beginPath()
      g.moveTo(0, A.H)
      for (let i = 0; i <= 60; i++) {
        const q = (A.W * i) / 60
        g.lineTo(q, Y(1.75 + Math.abs((((q / u) * 0.62 + 0.4) % 2) - 1) * 1.5))
      }
      g.lineTo(A.W, A.H)
      g.fill()
      const hill = (o: number) => {
        g.beginPath()
        g.moveTo(0, A.H + 9)
        for (let q = 0; q <= A.W + 8; q += 8) g.lineTo(q, Y(hillY((q - ox) / u)) + o)
        g.lineTo(A.W + 9, A.H + 9)
        g.closePath()
      }
      g.fillStyle = '#fff'
      hill(0)
      g.fill()
      g.fillStyle = '#dff1fb'
      hill(u * 0.5)
      g.fill()
      g.fillStyle = '#c3e4f7'
      hill(u * 1.15)
      g.fill()
      for (const [q, s] of [
        [0.35, 0.5],
        [0.75, 0.38],
        [2.85, 0.55],
        [3.25, 0.42],
        [5.1, 0.5],
      ]) {
        const b = Y(hillY(q)) + u * 0.28 * s + u * 0.1
        g.fillStyle = '#7a4a24'
        g.fillRect(X(q) - u * 0.03, b - u * 0.1, u * 0.06, u * 0.14)
        for (let i = 0; i < 3; i++) {
          g.fillStyle = ['#0b6b4d', '#0e805c', '#119a6e'][i]
          const w = u * s * (0.52 - i * 0.12),
            h = b - u * s * i * 0.42 - u * 0.08
          poly(g, [
            [X(q) - w, h],
            [X(q) + w, h],
            [X(q), h - u * s * 0.72],
          ])
          g.fill()
        }
      }
      const an = -Math.atan(m),
        sx = X(x),
        sy = Y(hillY(x))
      g.save()
      g.translate(sx, sy)
      g.rotate(an)
      g.lineCap = 'round'
      g.strokeStyle = '#e2183d'
      g.lineWidth = u * 0.045
      line(g, [-u * 1.35, 0], [u * 1.35, 0])
      g.fillStyle = '#e2183d'
      for (const k of [-1, 1]) {
        circ(g, k * u * 1.35, 0, u * 0.06)
        g.fill()
      }
      g.strokeStyle = '#06263a'
      g.lineWidth = u * 0.07
      g.beginPath()
      g.moveTo(-u * 0.42, -u * 0.035)
      g.lineTo(u * 0.4, -u * 0.035)
      g.quadraticCurveTo(u * 0.52, -u * 0.04, u * 0.56, -u * 0.14)
      g.stroke()
      g.rotate(-an * 0.45)
      g.lineWidth = u * 0.13
      g.strokeStyle = '#1747ff'
      line(g, [-u * 0.02, -u * 0.08], [u * 0.12, -u * 0.28], [-u * 0.06, -u * 0.44])
      g.strokeStyle = '#ff6b1a'
      g.lineWidth = u * 0.24
      line(g, [-u * 0.05, -u * 0.5], [u * 0.06, -u * 0.76])
      g.lineWidth = u * 0.09
      line(g, [u * 0.03, -u * 0.72], [u * 0.26, -u * 0.56])
      g.strokeStyle = '#06263a'
      g.lineWidth = u * 0.03
      line(g, [u * 0.28, -u * 0.62], [u * 0.02, -u * 0.06])
      g.fillStyle = '#ffd9b8'
      circ(g, u * 0.13, -u * 0.98, u * 0.15)
      g.fill()
      g.fillStyle = '#e2183d'
      g.beginPath()
      g.arc(u * 0.13, -u * 1.0, u * 0.165, Math.PI * 0.98, TAU * 1.01)
      g.fill()
      circ(g, u * 0.13, -u * 1.19, u * 0.05)
      g.fill()
      g.strokeStyle = '#ffd33a'
      g.lineWidth = u * 0.09
      line(g, [u * 0.04, -u * 0.83], [u * 0.16, -u * 0.83])
      if (!s.calm) line(g, [0, -u * 0.83], [-u * 0.3, -u * (0.84 + Math.sin(t / 130) * 0.04)])
      g.restore()
    },
  },
  {
    id: 'area',
    lesson: 'a11-integral',
    grade: 11,
    tone: tones.sky,
    title: { uz: 'Yuzani to‘ldir', ru: 'Заполни площадь', en: 'Fill the area' },
    task: {
      uz: 'Egri chiziq ostini to‘rtburchaklar bilan to‘ldir. Oq joy yo‘qolguncha ko‘paytir.',
      ru: 'Заполни площадь под кривой прямоугольниками, пока белое почти не исчезнет.',
      en: 'Fill the area under the curve with rectangles until the white is nearly gone.',
    },
    why: {
      uz: 'Bo‘laklar cheksiz ko‘paysa, yig‘indi aniq yuzaga aylanadi. Integral shu.',
      ru: 'Если частей бесконечно много, сумма становится точной площадью. Это и есть интеграл.',
      en: 'With endlessly many strips the sum becomes the exact area. That is the integral.',
    },
    start: 0,
    answers: [1],

    value: (p, s) => s.t({ uz: `${2 + stepOf(p, 28)} ta bo‘lak`, ru: `Частей: ${2 + stepOf(p, 28)}`, en: `${2 + stepOf(p, 28)} strips` }),
    ok: (p) => p > 0.985,
    draw(g, A, p) {
      const n = 2 + stepOf(p, 28),
        u = Math.min(A.w / 6.4, A.h / 4.3),
        ox = A.x + (A.w - u * 6) / 2,
        oy = A.y + A.h - u * 0.35,
        X = (x: number) => ox + x * u,
        Y = (y: number) => oy - y * u,
        dx = 6 / n
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.moveTo(X(0), Y(0))
      for (let x = 0; x <= 6.01; x += 0.1) g.lineTo(X(x), Y(cubicY(x)))
      g.lineTo(X(6), Y(0))
      g.fill()
      for (let i = 0; i < n; i++) {
        const h = cubicY(i * dx)
        g.fillStyle = i % 2 ? '#1747ff' : '#3c66ff'
        g.fillRect(X(i * dx), Y(h), dx * u + 0.5, h * u)
      }
      g.strokeStyle = '#d3183a'
      g.lineWidth = u * 0.09
      g.lineCap = 'round'
      g.beginPath()
      for (let x = 0; x <= 6.01; x += 0.1) g.lineTo(X(x), Y(cubicY(x)))
      g.stroke()
      g.strokeStyle = '#06263a'
      g.lineWidth = u * 0.05
      line(g, [X(-0.1), oy], [X(6.1), oy])
    },
  },
]

export const byLesson = new Map(experiments.map((e) => [e.lesson, e]))
