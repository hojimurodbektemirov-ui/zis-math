import * as T from 'three'
import { HOUSE, PAINTS, type Lot } from '../civ'

/** Uylar. Hammasi to‘rtta umumiy to‘plamda (g‘isht, oddiy yuza, oyna, tom) chiziladi: shahar nechta uydan iborat bo‘lsa ham chizish soni o‘zgarmaydi.
 *  Har uy `u` (0…1) bo‘yicha noldan quriladi: asos, qator-qator g‘isht, tom, oyna, bo‘yoq, 2-qavat. */
const ROOFS = ['#b5432e', '#2f6f73', '#8a4a2b', '#3d5a80']
const RAW = '#b8623d'
const COURSE = 0.2
const clamp = (v: number) => Math.max(0, Math.min(1, v))

type Pool = 'brick' | 'plain' | 'glass' | 'roof'
const CAP: Record<Pool, number> = { brick: 900, plain: 12000, glass: 2400, roof: 60 }

export function createHomes() {
  const group = new T.Group()
  const unit = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
  const gable = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.5, 0), new T.Vector2(0.5, 0), new T.Vector2(0, 1)]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(Math.PI / 2)
  const varying = (m: T.MeshStandardMaterial, code: string, key: string) => {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(instanceMatrix*vec4(position,1.)).xyz;vN=normal;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN;float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}')
        .replace('#include <color_fragment>', `#include <color_fragment>\n{${code}}`)
    }
    m.customProgramCacheKey = () => key
    return m
  }
  const mats = {
    brick: varying(new T.MeshStandardMaterial({ roughness: 0.9 }),
      `float h=abs(vN.x)>.5?vP.z:vP.x;vec2 q=vec2(h/.46,vP.y/${COURSE.toFixed(2)});q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float w=max(fwidth(q.y),fwidth(h/.46));float fd=1.-smoothstep(.3,.9,w);diffuseColor.rgb*=1.+(h21(floor(q))-.5)*.4*fd;if(abs(vN.y)<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.70,.60),max(smoothstep(.38,.46,f.y),smoothstep(.45,.485,f.x))*.75*fd);`, 'home-brick'),
    plain: new T.MeshStandardMaterial({ roughness: 0.85 }),
    glass: varying(new T.MeshStandardMaterial({ roughness: 0.2, metalness: 0.2, emissive: '#ffb84a', emissiveIntensity: 0 }), 'diffuseColor.rgb*=.9;', 'home-glass'),
    roof: varying(new T.MeshStandardMaterial({ roughness: 0.75 }), 'float q=vP.x/.34;diffuseColor.rgb*=1.-.22*smoothstep(.36,.48,abs(fract(q)-.5))*(1.-smoothstep(.3,.8,fwidth(q)));', 'home-roof'),
  }
  // Kechqurun har uchinchi oyna qorong‘i qolsin
  const base = mats.glass.onBeforeCompile
  mats.glass.onBeforeCompile = (s, r) => {
    base.call(mats.glass, s, r)
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=step(.36,h21(vec2(floor(vP.y/1.75),floor((vP.x+vP.z)/1.2))));')
  }
  const pools = Object.fromEntries(
    (Object.keys(CAP) as Pool[]).map((k) => {
      const m = new T.InstancedMesh(k === 'roof' ? gable : unit, mats[k], CAP[k])
      m.castShadow = k !== 'glass'
      m.receiveShadow = true
      m.frustumCulled = false
      m.count = 0
      m.setColorAt(0, new T.Color())
      group.add(m)
      return [k, m]
    }),
  ) as unknown as Record<Pool, T.InstancedMesh>
  const M = new T.Matrix4(),
    c = new T.Color(),
    q = new T.Quaternion()
  let ox = 0,
    oz = 0
  const put = (k: Pool, x: number, y: number, z: number, w: number, h: number, d: number, col: string) => {
    const m = pools[k]
    if (h <= 0.001 || m.count >= CAP[k]) return
    M.compose(new T.Vector3(ox + x, y, oz + z), q, new T.Vector3(w, h, d))
    m.setMatrixAt(m.count, M)
    m.setColorAt(m.count, c.set(col))
    m.count++
  }

  /** Old va orqa devor oynali-eshikli, yon devorlar bitta oynali. top — hozirgacha terilgan balandlik. */
  const walls = (w: number, d: number, y0: number, h: number, top: number, col: string, brick: boolean, door: boolean) => {
    const k: Pool = brick ? 'brick' : 'plain',
      t = 0.26,
      upTo = y0 + top
    const clip = (x: number, z: number, a: number, b: number, bw: number, bd: number) => put(k, x, a, z, bw, Math.min(b, upTo) - a, bd, col)
    const side = (len: number, at: number, along: 'x' | 'z', holes: [number, number, number, number][]) => {
      const piece = (s0: number, s1: number, a: number, b: number) => {
        const m = (s0 + s1) / 2,
          l = s1 - s0
        if (along === 'x') clip(m, at, a, b, l, t)
        else clip(at, m, a, b, t, l)
      }
      let s = -len / 2
      for (const [h0, h1, a, b] of holes) {
        piece(s, h0, y0, y0 + h)
        piece(h0, h1, y0, y0 + a)
        piece(h0, h1, y0 + b, y0 + h)
        s = h1
      }
      piece(s, len / 2, y0, y0 + h)
    }
    const win = (m: number): [number, number, number, number] => [m - 0.45, m + 0.45, 0.8, 1.9]
    side(w, d / 2 - t / 2, 'x', door ? [win(-1.6), [-0.45, 0.45, 0, 1.9], win(1.6)] : [win(-1.6), win(0), win(1.6)])
    side(w, -d / 2 + t / 2, 'x', [win(-1.3), win(1.3)])
    for (const s of [-1, 1]) side(d - t * 2, s * (w / 2 - t / 2), 'z', [win(0)])
  }
  const windows = (w: number, d: number, y0: number, door: boolean) => {
    const one = (x: number, z: number, across: boolean) => {
      const [a, b] = across ? [0.9, 0.08] : [0.08, 0.9]
      put('glass', x, y0 + 0.8, z, a, 1.1, b, '#2b5a78')
      const f = 0.09,
        s = across ? Math.sign(z) : Math.sign(x)
      if (across) {
        for (const e of [-0.45, 0.45, 0]) put('plain', x + e, y0 + 0.78, z + s * 0.06, e ? f : 0.05, 1.14, 0.1, '#ffffff')
        put('plain', x, y0 + 0.7, z + s * 0.1, 1.15, 0.1, 0.26, '#ffffff')
        put('plain', x, y0 + 1.88, z + s * 0.06, 1.05, 0.1, 0.12, '#ffffff')
      } else {
        for (const e of [-0.45, 0.45, 0]) put('plain', x + s * 0.06, y0 + 0.78, z + e, 0.1, 1.14, e ? f : 0.05, '#ffffff')
        put('plain', x + s * 0.1, y0 + 0.7, z, 0.26, 0.1, 1.15, '#ffffff')
      }
    }
    for (const x of door ? [-1.6, 1.6] : [-1.6, 0, 1.6]) one(x, d / 2 - 0.13, true)
    for (const x of [-1.3, 1.3]) one(x, -d / 2 + 0.13, true)
    for (const s of [-1, 1]) one(s * (w / 2 - 0.13), 0, false)
    if (door) {
      put('plain', 0, y0, d / 2 - 0.13, 0.9, 1.9, 0.1, '#7a4a25')
      put('plain', 0.28, y0 + 0.9, d / 2 - 0.05, 0.08, 0.08, 0.08, '#f2b632')
    }
  }
  const scaffold = (w: number, d: number, h: number) => {
    for (const x of [-w / 2 - 0.5, 0, w / 2 + 0.5]) put('plain', x, 0, d / 2 + 0.75, 0.09, h + 0.9, 0.09, '#c08a4e')
    for (let y = 1.2; y < h + 0.3; y += 1.3) put('plain', 0, y, d / 2 + 0.75, w + 1.4, 0.08, 0.5, '#d9a864')
    // yerda uyulgan g‘ishtlar
    for (let i = 0; i < 3; i++) put('brick', w / 2 + 1.1, i * 0.3, -0.6, 0.9 - i * 0.22, 0.3, 1.5 - i * 0.3, RAW)
  }
  const cottage = (l: Lot, xp: number, paint: string) => {
    const w = 5,
      d = 4.2,
      h = 2.5,
      y = 0.35
    if (xp <= 0) return
    put('plain', 0, 0, 0, w + 0.5, y * clamp(xp / 10), d + 0.5, '#b9b2a4')
    if (xp <= 10) {
      scaffold(w, d, 0.4)
      return
    }
    const course = (v: number) => Math.ceil((v * h) / COURSE) * COURSE
    const two = xp > 100,
      col = xp >= 100 ? paint : RAW
    walls(w, d, y, h, xp >= 50 ? h : Math.min(h, course((xp - 10) / 40)), col, xp < 100, true)
    if (xp >= 80) windows(w, d, y, true)
    const roofAt = two ? y + h * 2 + 0.16 : y + h
    if (two) {
      put('plain', 0, y + h, 0, w + 0.2, 0.16, d + 0.2, '#ffffff')
      const done = xp >= 200
      walls(w, d, y + h + 0.16, h, xp >= 160 ? h : Math.min(h, course((xp - 100) / 60)), done ? paint : RAW, !done, false)
      if (xp >= 180) windows(w, d, y + h + 0.16, false)
      if (done) {
        // ayvon
        put('plain', 0, y + h + 0.05, d / 2 + 0.6, 2.6, 0.14, 1.2, '#ffffff')
        for (const s of [-1, 1]) put('plain', s * 1.2, y, d / 2 + 1.1, 0.14, h + 0.1, 0.14, '#ffffff')
        for (let i = 0; i <= 8; i++) put('plain', -1.24 + i * 0.31, y + h + 0.19, d / 2 + 1.15, 0.05, 0.6, 0.05, '#ffffff')
        put('plain', 0, y + h + 0.79, d / 2 + 1.15, 2.6, 0.07, 0.09, '#ffffff')
      }
    }
    if ((xp >= 60 && !two) || xp >= 170) {
      put('roof', 0, roofAt, 0, w + 0.9, 1.7, d + 0.9, ROOFS[l.seed % 4])
      put('brick', 1.5, roofAt + 0.4, -0.7, 0.55, 1.7, 0.55, RAW)
    }
    if ((xp < 60 && xp > 10) || (two && xp < 180)) scaffold(w, d, two ? h * 2 : h)
    if (xp >= 200) {
      // yo‘lak va past devor
      put('plain', 0, 0, d / 2 + 1.7, 1.1, 0.06, 2, '#e9dcc0')
      for (const s of [-1, 1]) {
        put('plain', s * 1.95, 0, d / 2 + 2.5, 2.4, 0.5, 0.14, '#ffffff')
        put('plain', s * 3.15, 0, d / 2 + 0.6, 0.14, 0.5, 3.9, '#ffffff')
      }
    }
  }
  /** Ko‘p qavatli uy: karkas pastdan yuqoriga ko‘tariladi, eng tepada qurilish davom etadi. */
  const block = (l: Lot, u: number) => {
    if (u <= 0) return
    const s = l.seed,
      sky = l.kind === 'osmon',
      tower = l.kind === 'minora'
    const w = sky ? 6 : tower ? 5.6 : 6.6,
      d = sky ? 5.6 : tower ? 5.2 : 5,
      H = 1.75,
      n = sky ? 15 + (s % 9) : tower ? 8 + (s % 5) : 3 + (s % 3)
    const wall = ['#f7f1e3', '#f3d2a2', '#dcebe8', '#f1c4a6', '#e8e2f2'][s % 5],
      trim = ['#12a9ae', '#1c46b0', '#cf5b2f', '#ffffff'][s % 4],
      glass = ['#2b5a78', '#1f6f7a', '#31508f'][s % 3]
    put('plain', 0, 0, 0, w + 0.7, 0.3, d + 0.7, '#b9b2a4')
    const up = u * (n + 0.6),
      full = Math.min(n, Math.floor(up))
    let W = w,
      D = d
    for (let i = 0; i < full; i++) {
      const y = 0.3 + i * H
      if (sky && (i === Math.floor(n * 0.55) || i === Math.floor(n * 0.8))) {
        W -= 1
        D -= 1
      }
      if (sky || tower) {
        put('plain', 0, y, 0, W - 0.24, H, D - 0.24, wall)
        // lentasimon oynalar
        put('glass', 0, y + 0.45, 0, W - 0.12, sky ? 1.15 : 0.95, D - 0.12, glass)
        const ribs = sky ? 5 : 4
        for (let r = 0; r <= ribs; r++) {
          const x = -W / 2 + 0.06 + ((W - 0.12) * r) / ribs
          put('plain', x, y, 0, 0.16, H, D, r % 2 && !sky ? trim : wall)
        }
        put('plain', 0, y, 0, W + 0.06, 0.2, D + 0.06, i % 4 === 3 ? trim : '#ffffff')
      } else {
        put('plain', 0, y, 0, w, H, d, i ? wall : '#d8c3a0')
        put('plain', 0, y, 0, w + 0.14, 0.12, d + 0.14, '#ffffff')
        for (let r = 0; r < 4; r++) {
          const x = -w / 2 + 0.95 + (r * (w - 1.9)) / 3
          for (const z of [-1, 1]) if (!(z > 0 && !i && r === 1)) put('glass', x, y + 0.5, z * (d / 2 + 0.01), 0.8, 0.95, 0.06, glass)
          if (i && (r + i) % 2) {
            put('plain', x, y + 0.14, d / 2 + 0.34, 1.15, 0.1, 0.68, '#ffffff')
            put('plain', x, y + 0.24, d / 2 + 0.64, 1.15, 0.5, 0.08, trim)
          }
        }
        for (const z of [-1.2, 1.2]) for (const x of [-1, 1]) put('glass', x * (w / 2 + 0.01), y + 0.5, z, 0.06, 0.95, 0.8, glass)
        if (!i) {
          put('plain', -w / 2 + 0.95 + (w - 1.9) / 3, y, d / 2 + 0.02, 0.9, 1.4, 0.08, '#7a4a25')
          put('plain', -w / 2 + 0.95 + (w - 1.9) / 3, y + 1.45, d / 2 + 0.4, 1.4, 0.1, 0.9, trim)
        }
      }
    }
    const y = 0.3 + full * H
    if (full < n) {
      // qurilayotgan qavat: ustunlar va panjaralar
      const q = clamp(up - full)
      for (const x of [-1, 0, 1]) for (const z of [-1, 1]) put('plain', x * (W / 2 - 0.2), y, z * (D / 2 - 0.2), 0.22, H * Math.max(0.15, q), 0.22, '#9a9488')
      put('brick', 0, y, -D / 2 + 0.14, W - 0.4, H * q * 0.9, 0.2, RAW)
      put('brick', -W / 2 + 0.14, y, 0, 0.2, H * q * 0.6, D - 0.4, RAW)
      for (const x of [-W / 2 - 0.35, W / 2 + 0.35]) put('plain', x, 0, D / 2 + 0.4, 0.08, y + 1.2, 0.08, '#c08a4e')
      return
    }
    put('plain', 0, y, 0, W + 0.14, 0.34, D + 0.14, '#ffffff')
    put('plain', 0, y + 0.1, 0, W - 0.3, 0.26, D - 0.3, '#8f8a80')
    if (sky) {
      put('plain', 0, y + 0.3, 0, W * 0.5, 1.4, D * 0.5, trim)
      put('plain', 0, y + 1.7, 0, 0.16, 3.4, 0.16, '#ffffff')
    } else {
      put('plain', W / 4, y + 0.3, -D / 5, 1.5, 0.9, 1.3, trim)
      put('plain', -W / 4, y + 0.3, D / 6, 0.8, 0.5, 0.8, '#d7d3c9')
    }
  }
  return {
    group,
    mats,
    /** Balandligi: kran va belgilar shunga qarab turadi. */
    topOf(l: Lot, xp: number) {
      const got = xp - l.from
      if (l.kind === 'uy') return got < 10 ? 0.6 : got < 100 ? 4.6 : 7.4
      const n = l.kind === 'osmon' ? 15 + (l.seed % 9) : l.kind === 'minora' ? 8 + (l.seed % 5) : 3 + (l.seed % 3)
      return 1.6 + Math.min(n, (got / l.span) * (n + 0.6)) * 1.75
    },
    /** hide — yaqindan ko‘rilayotgan bino oldini to‘sib turgan uylar vaqtincha chizilmaydi. */
    build(lots: Lot[], xp: number, paint: string, hide?: (l: Lot) => boolean) {
      for (const m of Object.values(pools)) m.count = 0
      lots.forEach((l, i) => {
        if (xp <= l.from || hide?.(l)) return
        ox = l.x
        oz = l.z
        if (l.kind === 'uy') cottage(l, Math.min(HOUSE, xp - l.from), i ? PAINTS[l.seed % PAINTS.length] : paint || PAINTS[0])
        else block(l, clamp((xp - l.from) / l.span))
      })
      for (const m of Object.values(pools)) {
        m.instanceMatrix.needsUpdate = true
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
      return Object.fromEntries(Object.entries(pools).map(([k, m]) => [k, m.count]))
    },
  }
}
