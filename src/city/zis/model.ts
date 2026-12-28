/** Zafar International School binosi va hovlisi. Asl model: egasi bergan “ZIS bino 3D 3.html”; o‘lchamlar shundan aynan olingan.
 *  Metrda, chap old burchak x=0, old devor z=0, kirish +z tomonda. Ko‘cha qismi bu yerda yo‘q: hovli shahar oroliga tutashadi. */

export type ZisMat =
  | 'wall'
  | 'brick'
  | 'band'
  | 'sign'
  | 'roof'
  | 'glass'
  | 'mull'
  | 'frame'
  | 'metal'
  | 'banner'
  | 'leaf'
  | 'trunk'
  | 'court'
  | 'line'
  | 'step'
  | 'pot'
  | 'flat'
  | 'low'
  | 'ground'
  | 'path'
  | 'base'
type P2 = [number, number]
type P3 = [number, number, number]
type Quad = [number, number, number, number]
type Box = [number, number, number, number, number, number]
type Face = P3[]
interface Extra {
  yard?: boolean
  fence?: boolean
  flora?: boolean
  flat?: boolean
  art?: 'sign' | 'banner'
}
export interface Part extends Extra {
  mat: ZisMat
  faces: Face[]
}

const boxF = (...[x0, x1, y0, y1, z0, z1]: Box): Face[] => [
  [
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ],
  [
    [x1, y0, z0],
    [x0, y0, z0],
    [x0, y1, z0],
    [x1, y1, z0],
  ],
  [
    [x0, y0, z0],
    [x0, y0, z1],
    [x0, y1, z1],
    [x0, y1, z0],
  ],
  [
    [x1, y0, z1],
    [x1, y0, z0],
    [x1, y1, z0],
    [x1, y1, z1],
  ],
  [
    [x0, y1, z1],
    [x1, y1, z1],
    [x1, y1, z0],
    [x0, y1, z0],
  ],
  [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y0, z1],
    [x0, y0, z1],
  ],
]
const prismF = (p: P2[], z0: number, z1: number): Face[] => [
  p.map(([x, y]): P3 => [x, y, z1]),
  p.map(([x, y]): P3 => [x, y, z0]).reverse(),
  ...p.map((a, i): Face => {
    const b = p[(i + 1) % p.length]
    return [
      [a[0], a[1], z1],
      [a[0], a[1], z0],
      [b[0], b[1], z0],
      [b[0], b[1], z1],
    ]
  }),
]
/** Daraxt toji: yuqori va pastki uchli ko‘pyoq. */
const ballF = (cx: number, cy: number, cz: number, r: number, h: number, n = 7): Face[] => {
  const lv: P2[] = [
    [-h * 0.38, 0.72],
    [h * 0.05, 1],
    [h * 0.42, 0.62],
  ]
  const P = lv.map(([y, s]) =>
    Array.from({ length: n }, (_, i): P3 => {
      const a = (i / n) * Math.PI * 2
      return [cx + Math.sin(a) * r * s, cy + y, cz + Math.cos(a) * r * s]
    }),
  )
  const f: Face[] = [],
    top: P3 = [cx, cy + h * 0.6, cz],
    bot: P3 = [cx, cy - h * 0.5, cz]
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    f.push([P[0][j], P[0][i], bot], [P[0][i], P[0][j], P[1][j], P[1][i]], [P[1][i], P[1][j], P[2][j], P[2][i]], [P[2][i], P[2][j], top])
  }
  return f
}
/** Bino bilan darvoza orasidagi qo‘shimcha hovli. */
const E = 7
/** Balandlik suratlardagi nisbatga keltirilgan; yarim yerto‘la hisobiga bino ko‘tarilgan. */
const SY = 0.92,
  LIFT = 0.75
export const TREES = [
  [0.6, 12.9, 1.35, 4],
  [6.4, 13.6, 1.2, 3.6],
  [3.4, 8.2, 0.8, 1.8],
  [19, 14.4, 0.7, 1.6],
  [29, 5.5, 1.35, 4],
  [29, -2, 1.45, 4.4],
  [29, -10, 1.45, 4.6],
  [29, -18, 1.45, 4.4],
  [29, -26, 1.45, 4.6],
  [7.7, -20.6, 1.2, 3.6],
]
export const POTS = [
  [7.4, 9.6],
  [18.3, 10.3],
]

export function buildZis(): Part[] {
  /* O'lchamlar yuqoridan planga mos: 1 plan pikseli = 0.0734 m, old devor z=0, chap burchak x=0 */
  let up = 0,
    far = 1e9
  // far: shu z dan oldindagi nuqtalar E metr oldinga suriladi
  const parts: Part[] = []
  const add = (mat: ZisMat, faces: Face[], o?: Extra) => {
    parts.push({ mat, faces: faces.map((f) => f.map(([x, y, z]): P3 => [x, up && y > 0 ? y * SY + up : y, z > far ? z + E : z])), ...o })
  }

  const box = (m: ZisMat, a: number, b: number, c: number, d: number, e: number, f: number, o?: Extra) => add(m, boxF(a, b, c, d, e, f), o)
  const pr = (m: ZisMat, p: P2[], z0: number, z1: number, o?: Extra) => add(m, prismF(p, z0, z1), o)
  const many = (m: ZisMat, list: Box[], o?: Extra) =>
    add(
      m,
      list.flatMap((l) => boxF(...l)),
      o,
    )
  const prX = (p: P2[], x0: number, x1: number) => prismF(p, x0, x1).map((f) => f.map(([x, y, z]): P3 => [z, y, -x])) // p: [-z, y], x bo'ylab cho'ziladi
  const win = (x0: number, x1: number, y0: number, y1: number, z = 0, dark = false) => {
    const k = 0.13
    if (dark) box('mull', x0 - 0.09, x1 + 0.09, y0 - 0.09, y1 + 0.09, z + 0.02, z + 0.1)
    else box('frame', x0 - k, x1 + k, y0 - k, y1 + k, z + 0.02, z + 0.1)
    const c = (x0 + x1) / 2
    many('glass', [
      [x0, c - 0.045, y0, y1, z + 0.1, z + 0.12],
      [c + 0.045, x1, y0, y1, z + 0.1, z + 0.12],
    ])
    if (!dark) box('mull', c - 0.045, c + 0.045, y0, y1, z + 0.1, z + 0.12)
  }
  /* qolgan tomonlarning oynalari: w — chap, e — o'ng, b — orqa devor */
  const wins = (side: 'w' | 'e' | 'b', at: number, list: Quad[], o?: Extra) => {
    const k = 0.13,
      F: Box[] = [],
      A: Box[] = []
    for (const [a, b, y0, y1] of list) {
      if (side === 'b') {
        F.push([a - k, b + k, y0 - k, y1 + k, at - 0.1, at - 0.02])
        A.push([a, b, y0, y1, at - 0.12, at - 0.1])
      } else {
        const s = side === 'w' ? -1 : 1,
          r = (p: number, q: number): P2 => (s < 0 ? [at - q, at - p] : [at + p, at + q])
        F.push([...r(0.02, 0.1), y0 - k, y1 + k, a - k, b + k])
        A.push([...r(0.1, 0.12), y0, y1, a, b])
      }
    }
    many('frame', F, o)
    many('glass', A, o)
  }
  const D = -8.9,
    Y = { yard: true }

  /* hovli */
  far = 9
  for (const a of [
    [-2.7, -2.22, -30.4, 9.3],
    [-0.5, 31.1, -30.4, 9.3],
    [-2.22, -0.5, -30.4, -8.95],
    [-2.22, -0.5, -3.7, 9.3],
  ])
    box('ground', a[0], a[1], -2.2, 0, a[2], a[3], Y)
  box('base', -2.22, -0.5, -2.2, -2, -8.95, -3.7, Y) // -1 qavatga tushadigan chuqurlik
  box('path', 8.9, 16.5, 0, 0.03, 4.2, 9.2, Y)
  far = 4.3
  box('path', 16.5, 21.2, 0, 0.03, 4.4, 6.6, Y)
  far = 9

  far = 1e9
  /* basketbol maydonchasi */
  {
    const a = 0.35,
      b = 14.45,
      c = -16.85,
      d = -9.3,
      m = (a + b) / 2,
      k = (c + d) / 2,
      l = (x0: number, x1: number, z0: number, z1: number): Face => [
        [x0, 0.058, z1],
        [x1, 0.058, z1],
        [x1, 0.058, z0],
        [x0, 0.058, z0],
      ],
      w = 0.09
    box('court', a, b, 0, 0.055, c, d, Y)
    const f = [
      l(a + 0.3, b - 0.3, d - 0.3 - w, d - 0.3),
      l(a + 0.3, b - 0.3, c + 0.3, c + 0.3 + w),
      l(a + 0.3, a + 0.3 + w, c + 0.3, d - 0.3),
      l(b - 0.3 - w, b - 0.3, c + 0.3, d - 0.3),
      l(m - w / 2, m + w / 2, c + 0.3, d - 0.3),
    ]
    const ring = (x: number, z: number, r: number, t0: number, t1: number) => {
      const n = 20
      for (let i = 0; i < n; i++) {
        const p = t0 + ((t1 - t0) * i) / n,
          q = t0 + ((t1 - t0) * (i + 1)) / n,
          P = (t: number, r: number): P3 => [x + Math.cos(t) * r, 0.058, z - Math.sin(t) * r]
        f.push([P(p, r - w), P(p, r), P(q, r), P(q, r - w)])
      }
    }
    const h = Math.PI / 2
    ring(m, k, 1.1, 0, 4 * h)
    for (const s of [1, -1]) {
      const e = s > 0 ? a + 0.3 : b - 0.3,
        g = e + s * 3.2
      f.push(l(Math.min(e, g), Math.max(e, g), k + 0.95, k + 0.95 + w), l(Math.min(e, g), Math.max(e, g), k - 0.95 - w, k - 0.95), l(g - w / 2, g + w / 2, k - 0.95, k + 0.95))
      ring(g, k, 0.95, s > 0 ? -h : h, s > 0 ? h : 3 * h)
      ring(e + s * 0.6, k, 3.1, s > 0 ? -h : h, s > 0 ? h : 3 * h)
      const X = (p: number, q: number): P2 => (s > 0 ? [a + p, a + q] : [b - q, b - p])
      many(
        'metal',
        [
          [...X(0.05, 0.17), 0.06, 3.1, k - 0.06, k + 0.06],
          [...X(0.17, 0.75), 2.95, 3.05, k - 0.05, k + 0.05],
        ],
        Y,
      )
      box('frame', ...X(0.76, 0.83), 2.7, 3.8, k - 0.9, k + 0.9, Y)
      many(
        'band',
        [
          [...X(0.84, 1.3), 2.93, 2.98, k - 0.25, k - 0.2],
          [...X(0.84, 1.3), 2.93, 2.98, k + 0.2, k + 0.25],
          [...X(1.25, 1.3), 2.93, 2.98, k - 0.2, k + 0.2],
        ],
        Y,
      )
    }
    add('line', f, { flat: true, ...Y })
  }

  /* orqa blok: sport zal, faollar zali, oshxona */
  up = LIFT
  box('wall', 10.8, 25.1, 0, 11.95, -27.6, -17.2)
  /* sport zal va burilgan qanot ustida bitta yaxlit tom: o'quv bino tomidan pastda, uning soyaboni ostiga kiradi */
  box('flat', 14.5, 25.4, 11.95, 12.2, -27.9, D - 0.35)
  box('flat', 10.5, 14.5, 11.95, 12.2, -27.9, -16.9)
  {
    const r: Quad[] = []
    for (let z = -26.7; z < -18; z += 1.75) r.push([z, z + 1.15, 7.4, 11.2], [z, z + 1.15, 4.15, 5.7])
    wins(
      'w',
      10.8,
      r.filter((q) => q[0] > -24),
    )
    wins('e', 25.1, r)
    const q: Quad[] = []
    for (let x = 11.7; x < 24.4; x += 1.85) q.push([x, x + 1.2, 7.4, 11.2], [x, x + 1.2, 4.15, 5.7], [x, x + 1.2, 0.95, 2.45])
    wins('b', -27.6, q)
    wins(
      'e',
      25.1,
      r.filter((a) => a[2] > 7).map((a) => [a[0], a[1], 0.95, 2.45]),
    )
  }
  up = 0
  /* qozonxona, qo'shimcha hojatxonalar, ovqat tayyorlash qismi */
  box('wall', 0, 4.4, 0, 3.7, -23.6, -17.2)
  box('low', -0.2, 4.6, 3.7, 3.95, -23.55, -17)
  box('metal', 0.7, 1.25, 3.95, 8.2, -21.3, -20.75)
  wins('w', 0, [
    [-22.6, -21.6, 1.4, 2.6],
    [-20.4, -19.4, 1.4, 2.6],
  ])
  wins('e', 4.4, [[-21.2, -19.6, 0.05, 2.6]])
  box('wall', 0, 5.5, 0, 3.2, -27.6, -23.6)
  box('low', -0.2, 5.5, 3.2, 3.45, -27.8, -23.6)
  wins('w', 0, [
    [-26.6, -26, 1.9, 2.6],
    [-25, -24.4, 1.9, 2.6],
  ])
  wins('b', -27.6, [
    [0.8, 1.4, 1.9, 2.6],
    [2.4, 3, 1.9, 2.6],
    [4, 4.6, 1.9, 2.6],
  ])
  box('wall', 5.5, 10.8, 0, 3.4, -27.6, -24.3)
  box('low', 5.5, 10.5, 3.4, 3.65, -27.8, -24.1)
  win(6.3, 7.5, 1.1, 2.5, -24.3)
  win(8.6, 9.6, 0.08, 2.5, -24.3)
  wins('b', -27.6, [
    [6.3, 7.5, 1.1, 2.5],
    [8.6, 9.8, 1.1, 2.5],
  ])

  /* o'quv binoning orqaga burilgan qismi (L shakl) */
  up = LIFT
  box('wall', 14.8, 25.1, 0, 11.95, -17.2, D)
  const fl = [0.95, 4.15, 7.25],
    fl4 = [...fl, 10.2],
    low = (L: P2[]) => L.map(([a, b]): Quad => [a, b, 0.35, 0.95]) // low: -1 qavatning kalta derazalari
  wins(
    'w',
    14.8,
    fl4.flatMap((y) => [-16.2, -14.2, -12.2, -10.4].map((z): Quad => [z, z + 1, y, y + 1.4])),
  )
  wins(
    'e',
    25.1,
    fl4.flatMap((y) => [-16.2, -14.2, -12.2, -10.4].map((z): Quad => [z, z + 1, y, y + 1.4])),
  )

  /* chap qanot */
  box('brick', 0, 3.8, 0, 9, D, 0)
  box('wall', 3.8, 12, 0, 9, D, 0)

  const cx = [1.1, 2.8, 4.9, 6.85] // har qavatda: g'ishtda 2 ta, oq devorda 3 ta
  for (const [y, h] of [
    [0.95, 1.5],
    [4.15, 1.6],
    [7.25, 1.5],
  ])
    cx.forEach((c, i) => win(c - 0.5, c + 0.5, y, y + h, 0, i > 1))
  win(8.4, 9.4, 0.95, 2.45, 0, true)
  win(8.4, 9.4, 3.3, 5.75, 0, true)
  win(8.4, 9.4, 6.5, 8.75, 0, true)
  const fire: Quad[] = [
    [-3.35, -2.5, 0.16, 2.1],
    [-8.45, -7.6, 3.32, 5.25],
    [-3.35, -2.5, 6.5, 8.45],
  ]
  fl.forEach((y, i) => wins('w', 0, [...[-6.6, -4.9, -1.5].map((z): Quad => [z, z + 1, y, y + 1.45]), fire[i]]))
  wins(
    'b',
    D,
    fl.flatMap((y) => [0.9, 3.2, 5.5, 7.8, 10.1, 12.4].map((x): Quad => [x, x + 1.2, y, y + 1.45])),
  )
  const slab = (m: ZisMat, y0: number, y1: number, e: number) => {
    box(m, -0.5, 12, y0, y1, 0.02, 1.5 + e)
    box(m, -0.5, -0.02, y0, y1, D, 0.02)
  }
  slab('band', 2.75, 3.15, 0)
  slab('band', 5.95, 6.35, 0)
  slab('wall', 9, 9.4, 0.15)
  for (const y of [3.15, 6.35]) {
    const r: Box[] = [
      [-0.46, 11.95, y + 0.95, y + 1.02, 1.4, 1.46],
      [-0.46, 11.95, y + 0.08, y + 0.13, 1.4, 1.46],
    ]
    for (let x = -0.46; x < 11.95; x += 0.31) r.push([x, x + 0.05, y, y + 0.95, 1.4, 1.45])
    many('metal', r)
    const s: Box[] = [[-0.46, -0.4, y + 0.95, y + 1.02, 0.05, 1.4]]
    for (let z = 0.1; z < 1.35; z += 0.31) s.push([-0.46, -0.41, y, y + 0.95, z, z + 0.05])
    many('metal', s)
    many('metal', [
      [3.8, 3.87, y, y + 2.65, 1.28, 1.35],
      [7.9, 7.97, y, y + 2.65, 1.28, 1.35],
    ])
  }
  /* -1 qavat: birinchi qavat derazalari ostidagi kalta derazalar */
  up = 0
  ;[...cx, 8.9].forEach((c, i) => win(c - 0.45, c + 0.45, 0.35, 0.95, 0, i > 1))
  wins(
    'w',
    0,
    low([
      [-6.6, -5.6],
      [-4.9, -3.9],
      [-1.5, -0.5],
    ]),
  )
  wins('b', D, low([0.9, 3.2, 5.5, 7.8, 10.1, 12.4].map((x): P2 => [x, x + 1.2])))
  wins('w', 14.8, low([-16.2, -14.2, -12.2, -10.4].map((z): P2 => [z, z + 1])))
  wins('e', 25.1, low([-16.2, -14.2, -12.2, -10.4].map((z): P2 => [z, z + 1])))
  /* yong'in zinasi: -1 qavatdan 4-qavatgacha */
  {
    const X0 = -2.15,
      X1 = -0.95,
      flight = (z0: number, z1: number, y0: number, y1: number, o?: Extra, bare = false) => {
        const n = Math.max(3, Math.round(Math.abs(y1 - y0) * 4.2)),
          f: Face[] = [],
          t: Face[] = []
        for (let i = 0; i < n; i++) {
          const z = z0 + ((z1 - z0) * i) / n,
            q = z0 + ((z1 - z0) * (i + 1)) / n,
            y = y0 + ((y1 - y0) * (i + 1)) / n
          f.push(...boxF(X0 + 0.08, X1, y - 0.07, y, Math.min(z, q), Math.max(z, q)))
        }
        const bar = (h: number, w: number, x: number) => {
          const a: P2[] = [
            [-z0, y0 + h],
            [-z1, y1 + h],
            [-z1, y1 + h + w],
            [-z0, y0 + h + w],
          ]
          t.push(...prX(z0 > z1 ? a : [a[1], a[0], a[3], a[2]], x, x + 0.07))
        }
        bar(-0.1, 0.2, X0)
        if (!bare) bar(0.95, 0.07, X0)
        if (!bare)
          for (let i = 0; i <= 5; i++) {
            const z = z0 + ((z1 - z0) * i) / 5,
              y = y0 + ((y1 - y0) * i) / 5
            t.push(...boxF(X0, X0 + 0.05, y, y + 0.97, z - 0.03, z + 0.03))
          }
        add('metal', f, o)
        add('metal', t, o)
      }
    const A = [-8.85, -7.55],
      B = [-3.65, -2.3],
      L = [0.75, 3.65, 6.59, 9.4]
    box('glass', -0.56, -0.52, -2, -0.05, -8.5, -7.7, Y)
    flight(-7.5, -4.943, -2, -0.12, Y, true)
    flight(-4.644, -3.76, 0.1, 0.75, Y)
    flight(-3.7, -7.5, L[0], L[1])
    flight(-7.5, -3.7, L[1], L[2])
    flight(-3.7, -7.5, L[2], L[3])
    L.forEach((y, i) => {
      const [a, b] = i % 2 ? A : B,
        e = i === 3 ? -0.92 : i ? -0.52 : -0.14,
        o = i % 2 ? a : b - 0.06
      box('metal', X0, e, y - 0.1, y, a, b)
      many('metal', [[X0, X0 + 0.06, y + 0.95, y + 1.02, a, b], ...[a, (a + b) / 2, b - 0.06].map((z): Box => [X0, X0 + 0.06, y, y + 0.95, z, z + 0.05])])
      if (i) many('metal', [[X0 + 0.06, e, y + 0.95, y + 1.02, o, o + 0.06], ...[-1.7, -1.25].map((x): Box => [x, x + 0.05, y, y + 0.95, o, o + 0.05])])
      const low = i > 1 ? L[i - 2] + 1.02 : 0
      box('metal', X0, X0 + 0.09, low, y - 0.1, i % 2 ? a : b - 0.09, i % 2 ? a + 0.09 : b)
    })
    for (let i = 0; i < 4; i++) box('metal', X0 + 0.08, X1, 0, 0.6 - i * 0.15, -2.3 + i * 0.28, -2.02 + i * 0.28)
  }
  up = LIFT
  /* tom qavati: g'ishtli va oq uchburchak */
  pr(
    'brick',
    [
      [0, 9.4],
      [3.9, 9.4],
      [3.9, 12.9],
      [0, 10],
    ],
    D + 0.2,
    0,
  )
  pr(
    'wall',
    [
      [3.9, 9.4],
      [8.4, 9.4],
      [8.4, 11],
      [3.9, 12.9],
    ],
    D + 0.2,
    0,
  )
  pr(
    'frame',
    [
      [0.55, 9.75],
      [3.62, 9.75],
      [3.62, 12.15],
      [0.55, 9.95],
    ],
    0.02,
    0.1,
  )
  pr(
    'glass',
    [
      [1.15, 9.98],
      [3.38, 9.98],
      [3.38, 11.7],
      [1.15, 10.12],
    ],
    0.1,
    0.13,
  )
  pr(
    'glass',
    [
      [4.6, 9.95],
      [7.5, 9.95],
      [7.5, 10.85],
      [4.6, 12.05],
    ],
    0.02,
    0.08,
  )
  many('mull', [
    [2.2, 2.26, 9.98, 10.8, 0.13, 0.15],
    [2.85, 2.91, 9.98, 11.25, 0.13, 0.15],
  ])
  many('mull', [
    [5.5, 5.56, 9.95, 11.6, 0.08, 0.1],
    [6.5, 6.56, 9.95, 11.2, 0.08, 0.1],
  ])
  wins('b', D + 0.2, [
    [2.5, 3.5, 9.8, 11.3],
    [4.5, 5.5, 9.8, 11.3],
    [6.3, 7.3, 9.8, 10.8],
  ])
  pr(
    'roof',
    [
      [-0.75, 9.44],
      [3.9, 12.9],
      [3.9, 13.22],
      [-0.75, 9.76],
    ],
    D - 0.3,
    0.7,
  )
  pr(
    'roof',
    [
      [3.9, 12.9],
      [8.95, 10.77],
      [8.95, 11.09],
      [3.9, 13.22],
    ],
    D - 0.3,
    0.7,
  )
  /* 4-qavat (tomosti): yong'in zinasiga chiqish eshigi */
  {
    pr(
      'brick',
      [
        [-0.8, 9.72],
        [2.13, 11.9],
        [-0.8, 11.9],
      ],
      -8.85,
      -7.3,
    )
    box('brick', -0.86, -0.8, 9.3, 11.9, -8.85, -7.3)
    box('glass', -0.9, -0.86, 9.42, 11.4, -8.5, -7.65)
    box('roof', -1.05, 2.3, 11.9, 12.05, -9, -7.15)
  }
  box('wall', 8.4, 12, 9.4, 10.35, D + 0.2, 0)
  box('roof', 8.95, 12, 10.35, 11.05, D - 0.3, 0.7)

  /* suratlardagi mayda detallar: konditsionerlar, tomdagi kichik uchburchak, kulrang sokol */
  for (const [x, y] of [
    [1.76, 4.95],
    [5.68, 5.1],
    [1.76, 1.75],
    [7.6, 1.9],
  ]) {
    box('frame', x, x + 0.46, y, y + 0.42, 0.12, 0.42)
    box('base', x + 0.07, x + 0.33, y + 0.08, y + 0.34, 0.42, 0.44)
  }
  pr(
    'roof',
    [
      [9.5, 11.05],
      [10.5, 11.05],
      [10, 11.75],
    ],
    -3.4,
    -1.2,
  )
  up = 0
  box('base', 0, 11.4, 0, 0.2, 0.02, 0.06)
  up = LIFT
  /* o'rta qism */
  box('wall', 12, 18.6, 0, 6, D, 0)
  box('wall', 17, 18.6, 6, 10.4, D, 0)
  box('roof', 17, 18.6, 10.4, 11.05, D, 0.01)
  const top = (x: number) => 13.9 - (x - 12) * 0.34
  pr(
    'wall',
    [
      [12, 6],
      [17, 6],
      [17, top(17)],
      [12, top(12)],
    ],
    D,
    2,
  )
  pr(
    'glass',
    [
      [12.5, 6],
      [16.5, 6],
      [16.5, top(16.5) - 0.5],
      [12.5, top(12.5) - 0.5],
    ],
    2,
    2.05,
  )
  {
    const m: Box[] = []
    for (let x = 13.15; x < 16.4; x += 0.67) m.push([x, x + 0.045, 6, top(x) - 0.52, 2.05, 2.08])
    for (const y of [7.1, 8.3, 9.5, 10.7, 11.7]) m.push([12.5, 16.5, y, y + 0.045, 2.05, 2.08])
    many('mull', m)
  }
  box('band', 15.35, 15.85, 6, 10.4, 2.08, 2.7)
  box('band', 15.85, 16.5, 9.9, 10.4, 2.08, 2.7)
  pr(
    'wall',
    [
      [12, 6],
      [12.5, 6],
      [12.5, top(12.5)],
      [12, top(12)],
    ],
    2,
    3,
  )
  pr(
    'wall',
    [
      [16.5, 6],
      [17, 6],
      [17, top(17)],
      [16.5, top(16.5)],
    ],
    2,
    3,
  )
  pr(
    'wall',
    [
      [12.5, top(12.5) - 0.5],
      [16.5, top(16.5) - 0.5],
      [16.5, top(16.5)],
      [12.5, top(12.5)],
    ],
    2,
    3,
  )
  pr(
    'roof',
    [
      [11.75, top(11.75)],
      [17.25, top(17.25)],
      [17.25, top(17.25) + 0.2],
      [11.75, top(11.75) + 0.2],
    ],
    D - 0.3,
    3.2,
  )
  box('band', 17, 19.3, 6, 9.9, 0.02, 2)
  box('glass', 17, 19.3, 6, 9.9, 2, 2.05)
  many('mull', [...[17.7, 18.5].map((x): Box => [x, x + 0.045, 6, 9.9, 2.05, 2.08]), ...[7.1, 8.3].map((y): Box => [17, 19.3, y, y + 0.045, 2.05, 2.08])])
  box('band', 19.3, 19.8, 6, 10.4, 0.02, 2.1)
  box('band', 17, 19.3, 9.9, 10.4, 0.02, 2.1)
  box('band', 19.3, 19.8, 6, 10.4, 2.1, 2.7)
  box('band', 17, 19.3, 9.9, 10.4, 2.1, 2.7)

  /* o'ng blok */
  const rt = (x: number) => 12.4 + (x - 18.6) * 0.296
  pr(
    'wall',
    [
      [18.6, 0],
      [24, 0],
      [24, rt(24)],
      [18.6, rt(18.6)],
    ],
    D,
    0,
  )
  pr(
    'brick',
    [
      [24, 0],
      [25.1, 0],
      [25.1, rt(25.1)],
      [24, rt(24)],
    ],
    D,
    0,
  )
  pr(
    'roof',
    [
      [18.1, rt(18.1)],
      [25.8, rt(25.8)],
      [25.8, rt(25.8) + 0.32],
      [18.1, rt(18.1) + 0.32],
    ],
    D - 0.4,
    0.9,
  )
  box('base', 19.9, 25.1, 0, 0.6, 0.02, 0.08)
  win(17.7, 18.9, 0.95, 2.45, 0, true)
  box('metal', 21.75, 22.05, 11, 11.3, 0.02, 0.3)
  box('banner', 20.6, 23.3, 2.5, 9.9, 0.02, 0.16, { art: 'banner' })
  for (const y of [2.75, 5.95]) {
    box('brick', 25.12, 27, y, y + 0.4, -8, -1)
    const r: Box[] = [[26.9, 26.96, y + 1.35, y + 1.42, -8, -1]]
    for (let z = -8; z < -1; z += 0.45) r.push([26.9, 26.95, y + 0.4, y + 1.35, z, z + 0.05])
    many('metal', r)
    const q: Box[] = [[25.12, 26.9, y + 1.35, y + 1.42, -1.06, -1]]
    for (let x = 25.3; x < 26.85; x += 0.31) q.push([x, x + 0.05, y + 0.4, y + 1.35, -1.05, -1])
    many('metal', q)
  }
  box('wall', 25.12, 27.2, 9.4, 9.8, -8.2, -0.8)
  for (const y of [3.2, 6.4])
    wins('e', 25.1, [
      [-7.2, -5.2, y + 0.05, y + 2.3],
      [-3.9, -2.6, y + 0.05, y + 2.3],
    ])
  for (const y of [3.2, 6.4])
    add('metal', [
      ...prismF(
        [
          [25.2, y],
          [25.29, y],
          [26.78, y + 2.55],
          [26.69, y + 2.55],
        ],
        -0.98,
        -0.94,
      ),
      ...prismF(
        [
          [26.69, y],
          [26.78, y],
          [25.29, y + 2.55],
          [25.2, y + 2.55],
        ],
        -0.94,
        -0.9,
      ),
    ])
  for (const z of [-1.4, -4.6, -7.8])
    many('metal', [
      [26.7, 26.82, 0, 2.75, z, z + 0.12],
      [26.7, 26.82, 3.15, 5.95, z, z + 0.12],
      [26.7, 26.82, 6.35, 9.4, z, z + 0.12],
    ])

  /* kirish: zina, eshik, aravalar uchun yo'lak */
  up = 0
  box('step', 11.6, 19.8, 0, 1.35, 0.1, 2.4)
  for (let i = 0; i < 8; i++) box('step', 11.6, 19.8, 0, 1.2 - i * 0.15, 2.4 + i * 0.2, 2.6 + i * 0.2)
  pr(
    'step',
    [
      [5.4, 0],
      [11.6, 0],
      [11.6, 1.35],
    ],
    0.95,
    2.4,
  )
  for (const z of [0.97, 2.32]) {
    const f: Face[] = [],
      k = 0.2195
    for (const h of [0.5, 0.92])
      f.push(
        ...prismF(
          [
            [5.4, h],
            [11.5, h + 6.1 * k],
            [11.5, h + 6.1 * k + 0.07],
            [5.4, h + 0.07],
          ],
          z,
          z + 0.06,
        ),
      )
    for (let i = 0; i <= 6; i++) {
      const x = 5.4 + i * 1.01
      f.push(...boxF(x, x + 0.06, (x - 5.4) * k, (x - 5.4) * k + 0.95, z, z + 0.06))
    }
    add('band', f)
  }
  up = LIFT
  box('glass', 12.9, 16.2, 0.67, 2.95, 0.02, 0.08)
  many('mull', [13.7, 14.5, 15.3].map((x): Box => [x, x + 0.06, 0.67, 2.95, 0.08, 0.1]).concat([[12.9, 16.2, 2.4, 2.45, 0.08, 0.1]]))

  box('wall', 11.75, 12.4, 0.6, 3.5, 1.6, 2.05)
  box('wall', 16.7, 17.3, 0.6, 3.5, 1.6, 2.05)
  box('sign', 10.7, 20.4, 3.5, 6, 2.1, 4.4, { art: 'sign' })
  add(
    'sign',
    prX(
      [
        [-4.4, 3.5],
        [-2.1, 3.5],
        [-2.1, 2.85],
      ],
      20.08,
      20.4,
    ),
  ) // peshtaxta ostidagi qiya qirra
  {
    const s: Box[] = [
      [9.1, 16.2, 3.05, 3.2, 4.75, 4.87],
      [9.1, 16.2, 3.05, 3.2, 7.4, 7.52],
      [9.1, 9.22, 3.05, 3.2, 4.87, 7.4],
      [16.08, 16.2, 3.05, 3.2, 4.87, 7.4],
    ]
    for (let x = 9.8; x < 16; x += 0.7) s.push([x, x + 0.08, 3.07, 3.18, 4.87, 7.4])
    many('metal', s)
  }
  many('metal', [
    [9.2, 9.34, 0, 3.05, 7.38, 7.5],
    [15.96, 16.1, 0, 3.05, 7.38, 7.5],
  ])

  up = 0
  far = 3.5
  /* kirish va qo'riqlash qismi: ikki turniket, qorovulxona */
  {
    const h = (x: number) => 3 + (x - 21.2) * 0.13
    box('step', 21.2, 25.6, 0, 0.05, 4, 8.9, Y)
    for (const x of [22.1, 24]) {
      box('frame', x, x + 0.34, 0.05, 1.1, 5.7, 7, Y)
      box('band', x, x + 0.34, 1.1, 1.18, 5.7, 7, Y)
      many(
        'metal',
        [
          [x + 0.34, x + 1.15, 0.86, 0.93, 6.3, 6.37],
          [x + 0.34, x + 0.95, 0.5, 0.56, 6.3, 6.37],
        ],
        Y,
      )
    }
    many('wall', [[21.25, 21.55, 0.05, h(21.4), 8.5, 8.8]], Y)
    many('wall', [[21.25, 21.55, 0.05, h(21.4), 4.1, 4.4]], Y)
    pr(
      'wall',
      [
        [25.6, 0],
        [30.8, 0],
        [30.8, h(30.8)],
        [25.6, h(25.6)],
      ],
      4,
      8.9,
      Y,
    )
    for (const a of [26.4, 28.7]) win2(a, a + 1.4, 1.1, 2.6)
    wins('e', 30.8, [[5.6, 7.2, 1.1, 2.6]], Y)
    wins('b', 4, [[27.4, 28.4, 0.08, 2.4]], Y)
    wins('w', 25.6, [[5.7, 7.1, 1.1, 2.4]], Y)
    pr(
      'low',
      [
        [20.8, h(20.8)],
        [31.05, h(31.05)],
        [31.05, h(31.05) + 0.22],
        [20.8, h(20.8) + 0.22],
      ],
      3.6,
      9.25,
      Y,
    )
    function win2(x0: number, x1: number, y0: number, y1: number) {
      box('frame', x0 - 0.13, x1 + 0.13, y0 - 0.13, y1 + 0.13, 8.92, 9, Y)
      box('glass', x0, x1, y0, y1, 9, 9.02, Y)
    }
  }

  far = 1e9
  /* daraxtlar */
  for (const [x, z, r, h] of TREES) {
    const t = h > 2.5 ? h * 0.42 : 0.2
    box('trunk', x - 0.13, x + 0.13, 0, t, z - 0.13, z + 0.13, { flora: true, ...Y })
    add('leaf', ballF(x, t + h * 0.42, z, r, h * 0.84), { flora: true, ...Y })
  }

  /* kirish oldidagi dumaloq gultuvaklar */
  for (const [x, z] of POTS) {
    const ring = (y: number, q: number) =>
        Array.from({ length: 10 }, (_, i): P3 => {
          const a = (i / 10) * Math.PI * 2
          return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]
        }),
      A = ring(0, 0.55),
      B = ring(0.62, 0.85)
    add('pot', [...A.map((p, i) => [p, A[(i + 1) % 10], B[(i + 1) % 10], B[i]]), B, A.slice().reverse()], Y)
    add('leaf', ballF(x, 0.95, z, 0.62, 0.62), { flora: true, ...Y })
  }

  /* panjara va ikki qanotli mashina darvozasi */
  const F = { fence: true },
    H = 1.9,
    run = (a: number, b: number, at: number, ax: boolean, gap: number) => {
      const n = Math.max(1, Math.round((b - a) / 5)),
        q = (p0: number, p1: number, y0: number, y1: number, t: number): Box => (ax ? [at - t / 2, at + t / 2, y0, y1, p0, p1] : [p0, p1, y0, y1, at - t / 2, at + t / 2])
      for (let i = 0; i < n; i++) {
        const p = a + ((b - a) * i) / n + 0.09,
          e = a + ((b - a) * (i + 1)) / n - 0.09,
          r = [q(p, e, 0.3, 0.37, 0.05), q(p, e, H - 0.25, H - 0.18, 0.05)]
        for (let x = p + gap / 2; x < e - 0.05; x += gap) r.push(q(x, x + 0.05, 0.12, H, 0.045))
        many('metal', r, F)
      }
      for (let i = 0; i <= n; i++) {
        const x = a + ((b - a) * i) / n
        many('metal', [q(x - 0.08, x + 0.08, 0, H + 0.2, 0.16)], F)
      }
    }
  run(-2.35, 8.5, 8.9 + E, false, 0.36)
  run(16.9, 21.05, 8.9 + E, false, 0.36)
  run(-30, 8.7 + E, -2.35, true, 0.6)
  run(-30, 3.4 + E, 30.8, true, 0.6)
  run(-2.15, 30.6, -30.1, false, 0.6)
  far = 8
  for (const x of [8.7, 16.7]) box('wall', x - 0.18, x + 0.18, 0, 2.75, 8.72, 9.08, F)
  for (const [a, b] of [
    [8.95, 12.66],
    [12.74, 16.45],
  ]) {
    const r: Box[] = [
      [a, b, 0.15, 0.27, 8.85, 8.95],
      [a, b, 2.25, 2.37, 8.85, 8.95],
      [a, b, 0.95, 1.03, 8.87, 8.93],
      [a, a + 0.12, 0.27, 2.25, 8.85, 8.95],
      [b - 0.12, b, 0.27, 2.25, 8.85, 8.95],
    ]
    for (let x = a + 0.3; x < b - 0.2; x += 0.27) r.push([x, x + 0.055, 0.27, 2.62, 8.87, 8.93])
    many('metal', r, F)
  }
  return parts
}

/** Yozuvlar joyi: panelning chap yuqori burchagi va o‘lchami, metrda. */
export const panelAt = {
  sign: { x: 10.7, y: 6 * SY + LIFT, z: 4.405, w: 9.7, h: 2.5 * SY },
  banner: { x: 20.6, y: 9.9 * SY + LIFT, z: 0.165, w: 2.7, h: 7.4 * SY },
}
