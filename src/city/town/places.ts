import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { PlaceId } from '../civ'
import { box, cyl, dome, girih, iwan, mat, prism, texture } from './kit'

/** Xalq so‘raydigan binolar. Har biri o‘z markazida, yerdan (y = 0) boshlab, old tomoni +z ga qarab chiziladi. */
/** Koshin naqshi shaklning kattaligiga qarab takrorlanadi. */
const tiled = (g: T.BufferGeometry, u: number, v: number) => {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v)
  return g
}
export function createPlaces() {
  const m = {
    white: mat('#fdfcf7'), cream: mat('#f3d7a8'), sand: mat('#e3b67a'), stone: mat('#d8d2c4'), dark: mat('#2a2f3a'), wood: mat('#9a6234'),
    turq: mat('#12a9ae', { roughness: 0.35 }), lapis: mat('#1c46b0', { roughness: 0.4 }), red: mat('#cf2743', { roughness: 0.55 }), gold: mat('#f2b632', { roughness: 0.35, metalness: 0.25 }),
    leaf: mat('#3f9a47'), grass: mat('#69b04a'), water: mat('#36b6d8', { roughness: 0.15 }), steel: mat('#dfe5ea', { roughness: 0.35, metalness: 0.3 }), grey: mat('#8d9490'),
    glass: mat('#2b5a78', { roughness: 0.2, metalness: 0.2, emissive: '#ffb84a', emissiveIntensity: 0 }),
    lamp: mat('#fff3c0', { emissive: '#ffd36a', emissiveIntensity: 0 }),
    girih: mat('#ffffff', { map: texture(256, 256, girih('#173c9c', '#f7f4ea', '#13a5aa', '#f2b632')), roughness: 0.5 }),
    brick: mat('#ffffff', { map: texture(128, 128, (g, w) => {
      g.fillStyle = '#d9a466'
      g.fillRect(0, 0, w, w)
      for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = ['#c98b4c', '#d39a5b', '#c08146'][(x * 5 + y * 3 + 9) % 3]; g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14) }
    }, 3, 2) }),
  }
  const spin: ((t: number) => void)[] = []
  const add = (g: T.Object3D, geo: T.BufferGeometry, k: keyof typeof m | T.Material, x = 0, y = 0, z = 0) => {
    const e = new T.Mesh(geo, typeof k === 'string' ? m[k] : k)
    e.position.set(x, y, z)
    e.castShadow = e.receiveShadow = true
    g.add(e)
    return e
  }
  const many = (g: T.Object3D, geo: T.BufferGeometry, k: keyof typeof m | T.Material, at: number[][], colors?: string[]) => {
    const e = new T.InstancedMesh(geo, typeof k === 'string' ? m[k] : k, at.length),
      o = new T.Object3D(),
      c = new T.Color()
    at.forEach(([x, y, z, ry = 0, s = 1, sy = s], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, ry, 0)
      o.scale.set(s, sy, s)
      o.updateMatrix()
      e.setMatrixAt(i, o.matrix)
      if (colors) e.setColorAt(i, c.set(colors[i % colors.length]))
    })
    e.castShadow = e.receiveShadow = true
    g.add(e)
    return e
  }
  const span = (n: number, f: (i: number, k: number) => number[]) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0.5))
  const paint = mat('#ffffff')
  const CANOPY = ['#cf2743', '#fdfcf7', '#1c46b0', '#f2b632', '#12a9ae']
  /** Devordagi yozuv: harflar canvas orqali. */
  const board = (g: T.Object3D, text: string, w: number, h: number, bg: string, fg: string, x: number, y: number, z: number) => {
    const map = texture(512, Math.round((512 * h) / w), (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.fillStyle = fg
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      let s = H * 0.72
      do c.font = `900 ${s}px "Rubik Variable", sans-serif`
      while (c.measureText(text).width > W * 0.88 && (s *= 0.94) > 8)
      c.fillText(text, W / 2, H * 0.54)
    })
    add(g, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, fog: false }), x, y, z).castShadow = false
  }

  const make: Record<Exclude<PlaceId, 'maydon'>, (g: T.Group) => void> = {
    dokon(g) {
      add(g, box(6.4, 0.25, 6), 'stone')
      add(g, box(5.6, 3.2, 4), 'cream', 0, 0.25, -0.6)
      add(g, box(5.9, 0.4, 4.3), 'white', 0, 3.45, -0.6)
      add(g, box(2.5, 1.7, 0.1), 'glass', -1.3, 0.8, 1.43)
      add(g, box(1.1, 2.2, 0.12), 'wood', 1.5, 0.25, 1.43)
      board(g, 'DO‘KON', 4.6, 0.75, '#12307e', '#ffd338', 0, 3.42, 1.62)
      // yo‘l-yo‘l soyabon
      const strip = new T.BoxGeometry(0.56, 0.07, 1.5).rotateX(0.35)
      many(g, strip, paint, span(10, (i) => [-2.52 + i * 0.56, 2.72, 2.05]), ['#cf2743', '#ffffff'])
      many(g, box(0.9, 0.55, 0.7), 'wood', [[-2.1, 0.25, 2.3], [-1.1, 0.25, 2.3], [-0.1, 0.25, 2.3]])
      many(g, new T.SphereGeometry(0.16, 8, 6), paint, span(24, (i) => [-2.4 + (i % 4) * 0.2 + Math.floor(i / 8) * 1, 0.86, 2.12 + Math.floor((i % 8) / 4) * 0.28]), ['#e2183d', '#ff8a00', '#ffd33a', '#69b04a', '#e2183d'])
      add(g, cyl(0.5, 0.6, 0.9, 16), 'sand', 2.3, 0.25, 2.2)
      many(g, cyl(0.34, 0.34, 0.12, 16), 'gold', [[2.3, 1.15, 2.2], [2.36, 1.27, 2.16], [2.26, 1.39, 2.24]])
    },
    hammom(g) {
      add(g, cyl(4.5, 4.7, 0.3, 48), 'stone')
      add(g, box(6.6, 2.3, 5.2), 'brick', 0, 0.3, -0.4)
      add(g, box(6.8, 0.25, 5.4), 'sand', 0, 2.6, -0.4)
      add(g, tiled(iwan(2.8, 3.7, 0.7), 2.4, 2.4), 'girih', 0, 0.3, 2.1)
      add(g, box(1.1, 1.9, 0.1), 'wood', 0, 0.3, 2.25)
      add(g, tiled(cyl(1.75, 1.75, 0.5, 32), 10, 1), 'girih', 0, 2.85, -0.5)
      add(g, dome(1.75, 1.8), 'turq', 0, 3.35, -0.5)
      for (const [x, z] of [[-2.3, -1.9], [2.3, -1.9], [-2.3, 0.9], [2.3, 0.9]]) {
        add(g, cyl(0.85, 0.85, 0.25, 24), 'sand', x, 2.85, z)
        add(g, dome(0.85, 0.85), 'turq', x, 3.1, z)
      }
      many(g, box(0.5, 0.6, 5.3), 'glass', [[-2.2, 1.2, -0.4], [2.2, 1.2, -0.4]])
      const steam = many(g, new T.IcosahedronGeometry(1, 1), mat('#ffffff', { transparent: true, opacity: 0.55, depthWrite: false }), span(9, () => [0, 0, 0]))
      steam.castShadow = false
      steam.frustumCulled = false
      const o = new T.Object3D()
      spin.push((t) => {
        for (let i = 0; i < 9; i++) {
          const q = (i / 9 + t / 6) % 1
          o.position.set((i % 3 ? (i % 3 === 1 ? -2.3 : 2.3) : 0) + Math.sin(t + i) * 0.2 * q, 4.4 + q * 4, -0.6 - q)
          o.scale.setScalar((0.2 + q * 0.55) * Math.min(1, (1 - q) * 3))
          o.updateMatrix()
          steam.setMatrixAt(i, o.matrix)
        }
        steam.instanceMatrix.needsUpdate = true
      })
    },
    bozor(g) {
      add(g, box(13.4, 0.25, 9), 'stone')
      // Chorsu uslubidagi katta gumbaz
      add(g, cyl(3.7, 3.7, 1.6, 40), 'brick', 0, 0.25, -1.2)
      add(g, tiled(cyl(3.85, 3.85, 0.7, 40), 22, 1), 'girih', 0, 1.85, -1.2)
      add(g, dome(3.7, 3.4, 20), 'turq', 0, 2.55, -1.2)
      add(g, cyl(0.7, 0.8, 0.5, 16), 'white', 0, 5.8, -1.2)
      add(g, dome(0.7, 0.8), 'gold', 0, 6.3, -1.2)
      add(g, tiled(iwan(2.6, 3.1, 0.6), 2.4, 2.4), 'girih', 0, 0.25, 2.3)
      const stalls = [-5.4, -3.2, 3.2, 5.4].flatMap((x) => [[x, 3], [x, 0.3], ...(Math.abs(x) > 4 ? [[x, -2.4]] : [])])
      many(g, box(1.7, 0.75, 1), 'wood', stalls.map(([x, z]) => [x, 0.25, z]))
      many(g, cyl(0.05, 0.05, 2, 6), 'white', stalls.flatMap(([x, z]) => [[x - 0.85, 0.25, z + 0.6], [x + 0.85, 0.25, z + 0.6], [x - 0.85, 0.25, z - 0.6], [x + 0.85, 0.25, z - 0.6]]))
      many(g, prism([[-0.85, 0], [0.85, 0], [0, 0.6]], 2).rotateY(Math.PI / 2), paint, stalls.map(([x, z]) => [x, 2.2, z]), CANOPY)
      many(g, new T.SphereGeometry(0.17, 8, 6), paint, stalls.flatMap(([x, z]) => span(10, (i) => [x - 0.62 + (i % 5) * 0.31, 1.12, z - 0.18 + Math.floor(i / 5) * 0.36])), ['#e2183d', '#ff8a00', '#69b04a', '#ffd33a', '#8e2a6b', '#ff8a00', '#e2183d'])
      many(g, box(0.7, 0.5, 0.6), 'cream', [[-1.8, 0.25, 3.6], [-1.7, 0.75, 3.6], [1.9, 0.25, 3.7]])
      many(g, new T.SphereGeometry(0.32, 10, 8).scale(1, 0.85, 1), 'leaf', [[2.6, 0.5, 4], [2, 0.5, 4.1], [2.3, 0.95, 4.05]])
    },
    park(g) {
      add(g, cyl(7.2, 7.4, 0.2, 56), 'grass')
      many(g, cyl(0.12, 0.16, 1.5, 6), 'wood', span(9, (i) => [Math.cos(i * 0.62 + 2.7) * 6.2, 0.2, Math.sin(i * 0.62 + 2.7) * 6.2]))
      many(g, new T.IcosahedronGeometry(0.95, 1), 'leaf', span(9, (i) => [Math.cos(i * 0.62 + 2.7) * 6.2, 2.2, Math.sin(i * 0.62 + 2.7) * 6.2, i, 0.9 + (i % 3) * 0.15]))
      many(g, box(1.3, 0.35, 0.45), 'wood', [[-4.6, 0.2, 4.2, 0.6], [4.6, 0.2, 4.2, -0.6]])
    },
    shifoxona(g) {
      add(g, box(10, 0.25, 9), 'stone')
      add(g, box(8.6, 4.2, 4.4), 'white', 0, 0.25, -1.4)
      add(g, box(3.4, 6.2, 4.8), 'white', 0, 0.25, -1.3)
      for (const s of [-1, 1]) for (let y = 0; y < 2; y++) add(g, box(2.2, 0.95, 4.5), 'glass', s * 2.95, 1.1 + y * 1.8, -1.4)
      for (let y = 0; y < 2; y++) add(g, box(2.4, 0.9, 0.1), 'glass', 0, 2.5 + y * 1.4, 1.13)
      add(g, box(8.9, 0.25, 4.7), 'turq', 0, 4.45, -1.4)
      add(g, box(3.7, 0.25, 5.1), 'turq', 0, 6.45, -1.3)
      add(g, box(3.2, 0.2, 1.8), 'turq', 0, 1.95, 1.9)
      add(g, box(1.8, 1.6, 0.1), 'glass', 0, 0.25, 1.14)
      // qizil yarim oy
      const moon = new T.Shape()
      moon.absarc(0, 0, 0.75, 0.75, Math.PI * 2 - 0.75, false)
      moon.absarc(0.3, 0, 0.58, Math.PI * 2 - 1.1, 1.1, true)
      add(g, new T.ExtrudeGeometry(moon, { depth: 0.12, bevelEnabled: false }), 'red', 0, 7.55, -0.6)
      add(g, cyl(0.06, 0.06, 0.6, 6), 'steel', -0.1, 6.6, -0.55)
      // tez yordam
      const car = new T.Group()
      car.position.set(3, 0.25, 2.9)
      g.add(car)
      add(car, box(2.6, 1.15, 1.2), 'white', 0, 0.25)
      add(car, box(2.62, 0.2, 1.22), 'red', 0, 0.7)
      add(car, box(0.5, 0.45, 1.1), 'glass', 1.07, 0.9)
      add(car, box(0.3, 0.16, 0.7), 'lapis', 0.3, 1.4)
      many(car, new T.CylinderGeometry(0.27, 0.27, 1.26, 12).rotateX(Math.PI / 2), 'dark', [[-0.8, 0.27, 0], [0.8, 0.27, 0]])
    },
    kutubxona(g) {
      add(g, box(10, 0.3, 9), 'stone')
      // ustma-ust taxlangan kitoblar
      const books: [number, number, number, 'red' | 'lapis' | 'turq' | 'gold', number][] = [[8.4, 1.7, 6, 'lapis', 0], [7.6, 1.5, 5.6, 'red', 0.09], [8, 1.3, 5.4, 'gold', -0.07], [6.8, 1.5, 5, 'turq', 0.12]]
      let y = 0.3
      for (const [w, h, d, k, a] of books) {
        const b = new T.Group()
        b.position.set(0, y, -0.8)
        b.rotation.y = a
        g.add(b)
        add(b, box(w, 0.2, d), k)
        add(b, box(w, 0.2, d), k, 0, h - 0.2)
        add(b, box(0.24, h, d), k, -w / 2 + 0.12)
        add(b, box(w - 0.5, h - 0.4, d - 0.4), 'white', 0, 0.2)
        many(b, box(0.7, h - 0.75, 0.1), 'glass', span(6, (_, q) => [-w / 2 + 1.1 + q * (w - 2), 0.37, d / 2 - 0.2]))
        y += h
      }
      add(g, box(1.4, 1.5, 0.3), 'wood', 0, 0.3, 2.15)
      many(g, box(2.6, 0.1, 0.4), 'white', [[0, 0.3, 2.5], [0, 0.3, 2.9]])
      const lens = new T.Group()
      lens.position.set(3.7, 0.3, 2.8)
      g.add(lens)
      add(lens, cyl(0.35, 0.5, 0.5, 12), 'stone')
      add(lens, new T.SphereGeometry(0.62, 20, 14), 'lapis', 0, 1.2)
      add(lens, new T.TorusGeometry(0.78, 0.06, 8, 32).rotateX(0.4), 'gold', 0, 1.2)
    },
    teatr(g) {
      add(g, box(13, 0.3, 11), 'stone')
      add(g, box(10.6, 4.8, 7), 'cream', 0, 0.3, -1.4)
      add(g, box(11, 0.35, 7.4), 'white', 0, 5.1, -1.4)
      add(g, box(6.6, 2.4, 4.6), 'cream', 0, 5.4, -2.2)
      add(g, box(6.9, 0.25, 4.9), 'white', 0, 7.8, -2.2)
      for (let i = 0; i < 4; i++) add(g, box(9.4 - i * 0.3, 0.2, 3.2 - i * 0.5), 'white', 0, 0.3 + i * 0.2, 3.1 - i * 0.12)
      many(g, cyl(0.3, 0.36, 3.7, 16), 'white', span(6, (_, q) => [-3.9 + q * 7.8, 1.05, 3]))
      many(g, box(0.95, 0.2, 0.95), 'white', span(6, (_, q) => [-3.9 + q * 7.8, 4.7, 3]))
      add(g, box(9.2, 0.6, 2), 'white', 0, 4.9, 2.6)
      add(g, prism([[-4.7, 0], [4.7, 0], [0, 1.7]], 1.9), 'white', 0, 5.5, 2.6)
      board(g, 'TEATR', 4.6, 0.9, '#fdfcf7', '#8f1d10', 0, 6.05, 3.57)
      many(g, box(1.1, 2.6, 0.12), 'red', [[-2.35, 1.1, 2.12], [0, 1.1, 2.12], [2.35, 1.1, 2.12]])
      for (const s of [-1, 1]) many(g, box(0.12, 2.2, 1), 'glass', span(3, (i) => [s * 5.32, 1.6, -3.6 + i * 2.1]))
      // favvora
      add(g, cyl(1.3, 1.4, 0.4, 28), 'white', -4.6, 0.3, 4.2)
      add(g, cyl(1.1, 1.1, 0.1, 28), 'water', -4.6, 0.65, 4.2)
      add(g, cyl(0.06, 0.2, 1.2, 8), 'water', -4.6, 0.7, 4.2)
    },
    elchixona(g) {
      add(g, box(14, 0.25, 10), 'grass')
      const flags = [['#12a9ae', '#ffffff', '#cf2743'], ['#ffd33a', '#1c46b0', '#ffffff'], ['#ffffff', '#3f9a47', '#f2b632']]
      ;[-4.6, 0, 4.6].forEach((x, i) => {
        add(g, box(3.9, 3.8, 3.8), i === 1 ? 'white' : i ? 'sand' : 'cream', x, 0.25, -1.4)
        add(g, box(4.1, 0.25, 4), 'white', x, 4.05, -1.4)
        if (i === 1) add(g, dome(1.4, 1.5), 'lapis', x, 4.3, -1.4)
        else if (i) add(g, new T.ConeGeometry(3, 1.6, 4).rotateY(Math.PI / 4).translate(0, 0.8, 0), 'red', x, 4.3, -1.4)
        else add(g, prism([[-2.1, 0], [2.1, 0], [0, 1.2]], 4), 'turq', x, 4.3, -1.4)
        many(g, box(0.65, 1, 0.1), 'glass', [[x - 1.2, 2.5, 0.52], [x, 2.5, 0.52], [x + 1.2, 2.5, 0.52], [x - 1.2, 0.9, 0.52], [x + 1.2, 0.9, 0.52]])
        add(g, box(0.85, 1.7, 0.14), 'wood', x, 0.25, 0.52)
        add(g, cyl(0.06, 0.08, 6, 8), 'steel', x + 1.5, 0.25, 2.4)
        const f = new T.Group()
        f.position.set(x + 1.5, 5.15, 2.4)
        g.add(f)
        flags[i].forEach((c, k) => add(f, new T.BoxGeometry(1.6, 0.34, 0.05).translate(0.85, 0, 0), mat(c), 0, 0.8 - k * 0.34))
        spin.push((t) => { f.rotation.y = Math.sin(t * 1.6 + i) * 0.35 - 0.2 })
      })
      many(g, box(0.1, 0.7, 0.1), 'dark', span(28, (i) => [-6.8 + i * 0.504, 0.25, 4.7]))
      add(g, box(13.7, 0.08, 0.08), 'dark', 0, 0.85, 4.7)
    },
    port(g) {
      add(g, box(9, 0.4, 7), 'grey', 0, 0, -1)
      add(g, box(4.4, 2.6, 2.6), 'white', -1.8, 0.4, -2.6)
      add(g, prism([[-1.5, 0], [1.5, 0], [0, 1]], 4.7).rotateY(Math.PI / 2), 'lapis', -1.8, 3, -2.6)
      many(g, box(2, 0.9, 0.9), paint, [[2, 0.4, -3], [2, 0.4, -2], [2, 1.3, -2.6], [-3.2, 0.4, 0.6], [-3.2, 1.3, 0.6], [-1, 0.4, 0.8]], ['#cf2743', '#1c46b0', '#f2b632', '#12a9ae', '#ff8a00', '#3f9a47'])
      // iskala dengizga chiqadi
      add(g, box(3, 0.4, 15), 'wood', 4.4, -0.2, 8)
      many(g, cyl(0.2, 0.2, 2.6, 8), 'wood', span(8, (i) => [i % 2 ? 5.7 : 3.1, -2.4, 6 + Math.floor(i / 2) * 3]))
      // mayoq
      add(g, cyl(0.7, 1, 6.4, 20), 'white', 4.6, 0.2, -2.6)
      many(g, cyl(0.87, 0.93, 0.9, 20), 'red', [[4.6, 1.6, -2.6], [4.6, 3.8, -2.6, 0, 0.88]])
      add(g, cyl(0.55, 0.55, 0.8, 12), 'lamp', 4.6, 6.6, -2.6)
      add(g, dome(0.75, 0.6), 'red', 4.6, 7.4, -2.6)
      // yuk krani
      const crane = new T.Group()
      crane.position.set(0.6, 0.4, 2)
      g.add(crane)
      add(crane, cyl(0.25, 0.35, 5, 8), 'gold')
      add(crane, box(6.4, 0.28, 0.4), 'gold', 1.6, 5)
      add(crane, box(0.05, 2.2, 0.05), 'dark', 4.2, 2.8)
      add(crane, box(1.4, 0.7, 0.8), 'red', 4.2, 2.1)
      spin.push((t) => { crane.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.7 })
    },
    rasadxona(g) {
      add(g, cyl(5.4, 6.6, 2.6, 40), 'grass')
      add(g, cyl(3.9, 4.1, 3.2, 40), 'cream', 0, 2.6)
      add(g, tiled(cyl(3.95, 3.95, 0.8, 40), 23, 1), 'girih', 0, 4.7)
      add(g, cyl(3.5, 3.5, 0.5, 40), 'white', 0, 5.8)
      const top = new T.Group()
      top.position.y = 6.3
      g.add(top)
      add(top, new T.SphereGeometry(3.3, 36, 18, 0.5, Math.PI * 2 - 1, 0, Math.PI / 2), mat('#1c46b0', { side: T.DoubleSide, roughness: 0.35 }))
      const tube = add(top, cyl(0.45, 0.7, 5.4, 18), 'gold', 0, 0.8, 0)
      tube.rotation.z = 0.85
      add(g, box(1.2, 1.9, 0.3), 'wood', 0, 2.6, 4)
      for (let i = 0; i < 7; i++) add(g, box(2, 2.6 - i * 0.37, 0.5), 'white', 0, 0, 4.4 + i * 0.4)
      spin.push((t) => { top.rotation.y = 2.4 + Math.sin(t * 0.12) * 0.8 })
    },
    stadion(g) {
      const ring = new T.Shape()
      ring.absellipse(0, 0, 10, 7.6, 0, Math.PI * 2, false)
      for (let i = 0; i < 5; i++) {
        const s = new T.Shape(),
          h = new T.Path()
        s.absellipse(0, 0, 6.9 + i * 0.6, 4.6 + i * 0.6, 0, Math.PI * 2, false)
        h.absellipse(0, 0, 6.3 + i * 0.6, 4 + i * 0.6, 0, Math.PI * 2, true)
        s.holes.push(h)
        add(g, new T.ExtrudeGeometry(s, { depth: 0.8 + i * 0.75, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2), i % 2 ? 'lapis' : 'white')
      }
      const rim = new T.Shape(),
        rh = new T.Path()
      rim.absellipse(0, 0, 10, 7.7, 0, Math.PI * 2, false)
      rh.absellipse(0, 0, 8.1, 5.8, 0, Math.PI * 2, true)
      rim.holes.push(rh)
      add(g, new T.ExtrudeGeometry(rim, { depth: 0.3, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2), 'steel', 0, 5.6)
      many(g, cyl(0.12, 0.12, 5.6, 6), 'steel', span(20, (i) => [Math.cos((i / 20) * 6.283) * 9.6, 0, Math.sin((i / 20) * 6.283) * 7.3]))
      const field = add(g, cyl(1, 1, 0.12, 48), 'grass')
      field.scale.set(6.3, 1, 4)
      many(g, box(0.1, 0.03, 5.4), 'white', [[0, 0.12, 0], [-4, 0.12, 0, 0, 1], [4, 0.12, 0]])
      add(g, new T.TorusGeometry(1, 0.05, 6, 32).rotateX(Math.PI / 2), 'white', 0, 0.14)
      // tomoshabinlar
      many(g, box(0.28, 0.45, 0.28), paint, span(150, (i) => {
        const row = i % 5,
          a = i * 2.399
        return [Math.cos(a) * (6.6 + row * 0.6), 0.8 + row * 0.75, Math.sin(a) * (4.3 + row * 0.6)]
      }), ['#ffc928', '#e8391f', '#ffffff', '#12a9ae', '#f984b1', '#2eb540', '#1c46b0'])
      for (const [x, z] of [[-9, -6.4], [9, -6.4], [-9, 6.4], [9, 6.4]]) {
        add(g, cyl(0.12, 0.18, 9.5, 8), 'steel', x, 0, z)
        const l = add(g, box(1.7, 1, 0.25), 'lamp', x, 9.2, z)
        l.rotation.y = Math.atan2(-x, -z)
      }
    },
    minora(g) {
      add(g, cyl(5.4, 5.8, 0.4, 40), 'stone')
      add(g, tiled(cyl(2.6, 3.4, 2.4, 24), 15, 2), 'girih', 0, 0.4)
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3
        const leg = add(g, new T.CylinderGeometry(0.32, 0.6, 15, 10), 'steel', Math.sin(a) * 2.9, 7.6, Math.cos(a) * 2.9)
        leg.rotation.set(-Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27)
      }
      add(g, cyl(0.7, 1.1, 25, 20), 'white', 0, 1)
      add(g, cyl(2.4, 1.2, 1.4, 32), 'lapis', 0, 15.6)
      add(g, cyl(2.5, 2.5, 1.1, 32), 'glass', 0, 17)
      add(g, cyl(1.4, 2.5, 0.9, 32), 'steel', 0, 18.1)
      add(g, cyl(1.5, 0.9, 0.8, 24), 'lapis', 0, 23.6)
      add(g, cyl(1.5, 1.5, 0.6, 24), 'glass', 0, 24.4)
      add(g, cyl(0.3, 0.7, 5, 12), 'red', 0, 26)
      add(g, cyl(0.1, 0.24, 6, 8), 'white', 0, 31)
      add(g, new T.SphereGeometry(0.35, 12, 8), 'lamp', 0, 37.1)
    },
    kosmodrom(g) {
      add(g, cyl(9.6, 10, 0.4, 56), 'grey')
      add(g, new T.TorusGeometry(6.6, 0.16, 6, 56).rotateX(Math.PI / 2), 'gold', 0, 0.45)
      const tower = new T.Group()
      tower.position.set(-3.4, 0.4, 0)
      g.add(tower)
      many(tower, box(0.24, 19, 0.24), 'red', [[-0.9, 0, -0.9], [0.9, 0, -0.9], [-0.9, 0, 0.9], [0.9, 0, 0.9]])
      many(tower, box(2.1, 0.18, 2.1), 'red', span(10, (i) => [0, 1.8 + i * 1.85, 0]))
      many(tower, box(2.2, 0.3, 0.5), 'steel', [[1.9, 7, 0], [1.9, 13, 0]])
      const rocket = new T.Group()
      g.add(rocket)
      add(rocket, cyl(1.45, 1.45, 12.5, 32), 'white', 0, 2)
      add(rocket, cyl(1.47, 1.47, 1.2, 32), 'lapis', 0, 10.6)
      add(rocket, cyl(1.47, 1.47, 0.4, 32), 'red', 0, 5)
      const nose = [[1.45, 0], [1.4, 1], [1.15, 2.2], [0.7, 3.4], [0, 4.4]].map(([x, y]) => new T.Vector2(x, y))
      add(rocket, new T.LatheGeometry(nose, 32), 'red', 0, 14.5)
      add(rocket, new T.CylinderGeometry(0.5, 0.5, 0.2, 20).rotateX(Math.PI / 2), 'glass', 0, 12.9, 1.4)
      add(rocket, cyl(0.8, 1.2, 1.3, 24), 'dark', 0, 0.8)
      for (let i = 0; i < 4; i++) {
        const fin = add(rocket, prism([[1.3, 0], [3.1, -1], [3.1, 0.6], [1.3, 3.6]], 0.22), 'red', 0, 2.2)
        fin.rotation.y = (i * Math.PI) / 2 + Math.PI / 4
      }
      const puff = many(g, new T.IcosahedronGeometry(1, 1), mat('#ffffff', { transparent: true, opacity: 0.6, depthWrite: false }), span(10, () => [0, 0, 0]))
      puff.castShadow = false
      const o = new T.Object3D()
      spin.push((t) => {
        for (let i = 0; i < 10; i++) {
          const q = (i / 10 + t / 5) % 1,
            a = i * 2.4
          o.position.set(Math.cos(a) * (1 + q * 4.5), 0.7 + q * 0.9, Math.sin(a) * (1 + q * 4.5))
          o.scale.setScalar(Math.max(0.01, (0.4 + q) * Math.min(1, (1 - q) * 2.4)))
          o.updateMatrix()
          puff.setMatrixAt(i, o.matrix)
        }
        puff.instanceMatrix.needsUpdate = true
      })
      add(g, box(5, 2.4, 3), 'white', 5.6, 0.4, 5.2)
      add(g, box(4.4, 0.9, 0.1), 'glass', 5.6, 1.3, 6.72)
      add(g, dome(1.1, 1), 'steel', 6.8, 2.8, 5.2)
    },
  }
  return {
    make(id: Exclude<PlaceId, 'maydon'>) {
      const g = new T.Group()
      make[id](g)
      // Qimirlamaydigan bo‘laklar material bo‘yicha birlashadi: bino o‘nlab emas, bir necha marta chiziladi
      const by = new Map<T.Material, T.Mesh[]>()
      for (const e of g.children) if (e instanceof T.Mesh && !(e instanceof T.InstancedMesh) && e.castShadow) by.set(e.material as T.Material, [...(by.get(e.material as T.Material) ?? []), e])
      for (const [k, list] of by) {
        if (list.length < 2) continue
        const geo = mergeGeometries(list.map((e) => {
          e.updateMatrix()
          const q = (e.geometry.index ? e.geometry.toNonIndexed() : e.geometry.clone()).applyMatrix4(e.matrix)
          e.geometry.dispose()
          g.remove(e)
          return q
        }))
        add(g, geo, k)
      }
      return g
    },
    update(t: number, night: number) {
      for (const f of spin) f(t)
      m.glass.emissiveIntensity = night * 1.7
      m.lamp.emissiveIntensity = 0.15 + night * 2.4
    },
  }
}
export const HEIGHT: Record<PlaceId, number> = { dokon: 4.6, maydon: 3.4, hammom: 5.4, bozor: 7.2, park: 13.6, shifoxona: 8.6, kutubxona: 6.8, teatr: 8.4, elchixona: 7, port: 8.4, rasadxona: 10.6, stadion: 9.6, minora: 37.5, kosmodrom: 20 }
