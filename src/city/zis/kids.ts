import * as T from 'three'

/** Kichik odamchalar. Hammasi bitta to‘plamda: nechta bo‘lsa ham olti marta chiziladi. */
export interface Pose {
  x: number
  y: number
  z: number
  /** Yuzi qaragan tomon, radian. */
  turn: number
  size: number
  /** Oyoq qadami, −1…1. */
  step: number
  /** Orqaga (+) yoki oldinga (−) og‘ish. */
  lean?: number
  /** Qo‘l burchagi; berilmasa qadamga qarab tebranadi. */
  arms?: number
}
export interface Look {
  shirt: string
  legs?: string
  hair?: string
  bag?: string
}

export function createKids(looks: Look[]) {
  const group = new T.Group(),
    n = looks.length
  const set = (geo: T.BufferGeometry, per: number, color: (l: Look) => string) => {
    const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.9 }), n * per)
    const c = new T.Color()
    looks.forEach((l, i) => {
      for (let k = 0; k < per; k++) m.setColorAt(i * per + k, c.set(color(l)))
    })
    m.castShadow = true
    m.frustumCulled = false
    group.add(m)
    return m
  }
  const body = set(new T.CylinderGeometry(0.17, 0.23, 0.62, 10), 1, (l) => l.shirt),
    head = set(new T.SphereGeometry(0.2, 14, 10), 1, () => '#e3b58f'),
    hair = set(new T.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(-0.5), 1, (l) => l.hair ?? '#241c18'),
    bag = set(new T.BoxGeometry(0.32, 0.42, 0.17), 1, (l) => l.bag ?? '#f9cc12'),
    legs = set(new T.BoxGeometry(0.14, 0.62, 0.16).translate(0, -0.31, 0), 2, (l) => l.legs ?? '#0f4037'),
    arms = set(new T.BoxGeometry(0.1, 0.52, 0.12).translate(0, -0.26, 0), 2, (l) => l.shirt)
  const base = new T.Matrix4(),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    p = new T.Vector3(),
    s = new T.Vector3()
  const put = (im: T.InstancedMesh, i: number, x: number, y: number, z: number, rx = 0, k = 1) => {
    m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, 0, 0)), s.setScalar(k)).premultiply(base)
    im.setMatrixAt(i, m)
  }
  return {
    group,
    pose(i: number, { x, y, z, turn, size, step, lean = 0, arms: reach }: Pose) {
      const k = Math.max(0.0001, size)
      base.compose(p.set(x, y, z), q.setFromEuler(e.set(-lean, turn, 0, 'YXZ')), s.setScalar(k))
      e.order = 'XYZ'
      put(body, i, 0, 0.95, 0)
      put(head, i, 0, 1.46, 0.02)
      put(hair, i, 0, 1.49, -0.01)
      put(bag, i, 0, 1, -0.27, 0, looks[i].bag === '' ? 0.0001 : 1)
      const w = step * 0.55
      // Oyoqlar tanadan kamroq og‘adi: odam yerga tiralib turadi
      put(legs, i * 2, -0.1, 0.64, 0, w + lean * 0.2)
      put(legs, i * 2 + 1, 0.1, 0.64, 0, -w - lean * 0.6)
      put(arms, i * 2, -0.26, 1.2, 0, reach ?? -w * 0.8)
      put(arms, i * 2 + 1, 0.26, 1.2, 0, reach ?? w * 0.8)
    },
    flush() {
      for (const im of [body, head, hair, bag, legs, arms]) im.instanceMatrix.needsUpdate = true
    },
  }
}
