import * as T from 'three'
import { createKids, type Look } from './kids'

const M = (color: string, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.7, ...o })
const add = (g: T.Object3D, geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
  const e = new T.Mesh(geo, m)
  e.position.set(x, y, z)
  e.castShadow = e.receiveShadow = true
  g.add(e)
  return e
}

/** Maktab oldidagi maysazorda ikki sinf arqon tortadi. `pull` musbat bo‘lsa chap (sariq) jamoa yutyapti. */
export function createRopeField() {
  const group = new T.Group()
  add(group, new T.CylinderGeometry(7.4, 7.6, 0.35, 56).translate(0, 0.17, 0), M('#f3d7a8'))
  const lawn = M('#69b04a')
  add(group, new T.CylinderGeometry(6.9, 6.9, 0.1, 56).translate(0, 0.38, 0), lawn)
  const line = M('#ffffff')
  add(group, new T.BoxGeometry(0.16, 0.04, 5.4), line, 0, 0.45, 0)
  for (const s of [-1, 1]) add(group, new T.BoxGeometry(0.1, 0.04, 3.4), line, s * 1.7, 0.45, 0)
  const A = ['#ffc928', '#ffffff', '#7fd0ff', '#ffc928'],
    B = ['#e8391f', '#ffffff', '#ffc928', '#e8391f']
  const looks: Look[] = [
    ...A.map((shirt) => ({ shirt, bag: '', legs: '#12307e' })),
    ...B.map((shirt, i) => ({ shirt, bag: '', legs: '#8f1d10', hair: i % 2 ? '#5b3a22' : '#241c18' })),
    // tomoshabinlar
    ...['#2eb540', '#ffffff', '#e8486a', '#1c46b0'].map((shirt) => ({ shirt, bag: '' })),
  ]
  const kids = createKids(looks)
  group.add(kids.group)
  const rope = new T.Group()
  group.add(rope)
  const cord = M('#f2dcae')
  add(rope, new T.CylinderGeometry(0.07, 0.07, 11.6, 8).rotateZ(Math.PI / 2), cord)
  const flag = add(rope, new T.ConeGeometry(0.34, 0.9, 4).rotateX(Math.PI).translate(0, -0.45, 0), M('#e23d28'))
  flag.scale.z = 0.25
  for (const s of [-1, 1]) add(rope, new T.TorusGeometry(0.16, 0.07, 8, 16).rotateY(Math.PI / 2), cord, s * 5.8)
  const S = 1.12
  let x = 0,
    vx = 0
  return {
    group,
    update(t: number, dt: number, pull: number, calm: boolean) {
      const want = -pull * 1.15
      if (calm) x = want
      else {
        // Prujina: turtki kelganda ikkala jamoa bir siljib, keyin joyiga o‘tiradi
        vx += ((want - x) * 34 - vx * 6.5) * dt
        x += vx * dt
      }
      const tug = calm ? 0 : Math.sin(t * 2.4) * 0.12 + Math.sin(t * 5.9) * 0.04,
        dx = x + tug
      rope.position.set(dx, 0.43 + S * 0.98, 0)
      flag.rotation.x = calm ? 0 : Math.sin(t * 3) * 0.12
      const walk = Math.min(1, Math.abs(vx) * 0.5)
      for (let i = 0; i < 8; i++) {
        const left = i < 4,
          s = left ? -1 : 1,
          k = i % 4,
          won = pull ? (left ? pull > 0 : pull < 0) : false
        kids.pose(i, {
          x: dx + s * (1.35 + k * 1.22), y: 0.43, z: (k % 2 ? 0.2 : -0.2), turn: (-s * Math.PI) / 2, size: S,
          step: 0.45 + Math.sin(t * 7 + i) * walk * 0.6, lean: 0.3 + (won ? 0.12 : 0) - s * tug * 0.5, arms: -1.45,
        })
      }
      for (let i = 0; i < 4; i++) {
        const a = -0.75 + i * 0.5,
          hop = calm ? 0 : Math.abs(Math.sin(t * 3.4 + i * 1.3)) * 0.22
        kids.pose(8 + i, { x: Math.sin(a) * 5.4, y: 0.43 + hop, z: -Math.cos(a) * 4.6, turn: -a, size: 1, step: 0, arms: calm ? 0 : -2.7 })
      }
      kids.flush()
    },
  }
}

/** Tajriba maydonidagi charxpalak. Burchak berilsa qizil kabina shu yerda to‘xtaydi va balandligi ko‘rinadi. */
export function createWheel() {
  const group = new T.Group(),
    r = 5,
    y = 7.2
  add(group, new T.CylinderGeometry(7, 7.2, 0.35, 56).translate(0, 0.17, 0), M('#f3d7a8'))
  add(group, new T.CylinderGeometry(6.4, 6.4, 0.08, 56).translate(0, 0.38, 0), M('#f984b1'))
  const steel = M('#ffffff', { roughness: 0.4 }),
    dark = M('#3a0620', { roughness: 0.5 })
  // tayanch: old va orqada ikkitadan oyoq
  const legGeo = new T.CylinderGeometry(0.13, 0.17, Math.hypot(y, 2.9), 10)
  for (const z of [-1.05, 1.05])
    for (const s of [-1, 1]) add(group, legGeo, dark, s * 1.45, y / 2 + 0.2, z).rotation.z = s * Math.atan2(2.9, y)
  add(group, new T.CylinderGeometry(0.34, 0.34, 2.6, 20).rotateX(Math.PI / 2), M('#ffc928', { roughness: 0.4 }), 0, y, 0)
  const spin = new T.Group()
  spin.position.y = y
  group.add(spin)
  for (const z of [-0.55, 0.55]) {
    add(spin, new T.TorusGeometry(r, 0.12, 8, 72), steel, 0, 0, z)
    add(spin, new T.TorusGeometry(r * 0.72, 0.05, 6, 60), steel, 0, 0, z)
  }
  const N = 12,
    o = new T.Object3D(),
    c = new T.Color()
  const spokes = new T.InstancedMesh(new T.BoxGeometry(r, 0.07, 0.07).translate(r / 2, 0, 0), steel, N * 2)
  for (let i = 0; i < N * 2; i++) {
    o.position.set(0, 0, i < N ? -0.55 : 0.55)
    o.rotation.set(0, 0, (i * Math.PI * 2) / N)
    o.updateMatrix()
    spokes.setMatrixAt(i, o.matrix)
  }
  spokes.castShadow = true
  spin.add(spokes)
  const cabin = (geo: T.BufferGeometry, col: (i: number) => string) => {
    const m = new T.InstancedMesh(geo, M('#ffffff', { roughness: 0.45 }), N)
    for (let i = 0; i < N; i++) m.setColorAt(i, c.set(col(i)))
    m.castShadow = true
    m.frustumCulled = false
    group.add(m)
    return m
  }
  const palette = ['#e2183d', '#1c46b0', '#ffffff', '#ff8a00', '#12a9ae', '#ffd33a']
  const pods = [
    cabin(new T.CylinderGeometry(0.72, 0.56, 0.62, 14).translate(0, -0.95, 0), (i) => palette[i % 6]),
    cabin(new T.ConeGeometry(0.8, 0.42, 14).translate(0, -0.02, 0), (i) => (i ? palette[(i + 1) % 6] : '#e2183d')),
    cabin(new T.CylinderGeometry(0.05, 0.05, 0.9, 6).translate(0, -0.45, 0), () => '#3a0620'),
  ]
  // o‘lchov: markazdan o‘tgan chiziq va kabinagacha bo‘lgan balandlik
  const gauge = new T.Group()
  gauge.position.set(0, y, 1.5)
  group.add(gauge)
  const tall = new T.MeshBasicMaterial({ color: '#0b1f56' }),
    white = new T.MeshBasicMaterial({ color: '#ffffff' })
  const dash = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.1, 0.1), white, 14)
  for (let i = 0; i < 14; i++) dash.setMatrixAt(i, o.matrix.makeTranslation(-5.85 + i * 0.9, 0, 0))
  gauge.add(dash)
  const bar = new T.Mesh(new T.BoxGeometry(0.2, 1, 0.12).translate(0, 0.5, 0), tall),
    arm = new T.Mesh(new T.BoxGeometry(1, 0.12, 0.12).translate(0.5, 0, 0), new T.MeshBasicMaterial({ color: '#ffc928' }))
  gauge.add(bar, arm)
  let a = 0.4
  return {
    group,
    /** want: null — o‘zi sekin aylanadi; son — shu burchakka boradi (radian). */
    update(dt: number, want: number | null, calm: boolean) {
      if (want === null) a += calm ? 0 : dt * 0.16
      else {
        a = Math.atan2(Math.sin(a), Math.cos(a))
        if (a < -0.3) a += Math.PI * 2
        a += (want - a) * (calm ? 1 : 1 - Math.exp(-dt * 9))
      }
      spin.rotation.z = a
      for (let i = 0; i < N; i++) {
        const q = a + (i * Math.PI * 2) / N
        o.position.set(Math.cos(q) * r, y + Math.sin(q) * r, 0)
        o.rotation.set(0, 0, 0)
        o.scale.setScalar(i ? 1 : 1.3)
        o.updateMatrix()
        for (const m of pods) m.setMatrixAt(i, o.matrix)
      }
      o.scale.setScalar(1)
      for (const m of pods) m.instanceMatrix.needsUpdate = true
      gauge.visible = want !== null
      const h = Math.sin(a) * r
      bar.position.x = Math.cos(a) * r
      bar.scale.y = Math.sign(h || 1) * Math.max(0.02, Math.abs(h))
      arm.rotation.z = a
      arm.scale.x = r
    },
  }
}
