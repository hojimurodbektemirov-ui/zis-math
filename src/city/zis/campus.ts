import * as T from 'three'
import { bannerArt, signArt, type ArtItem } from './art'
import { createKids, type Look } from './kids'
import { buildZis, panelAt, POTS, TREES, type ZisMat } from './model'

/** Asl fayldagi “asl” palitra. */
const COLOR: Record<ZisMat, string> = {
  wall: '#f7f6f2', brick: '#7b3027', band: '#f6c21c', sign: '#f9cc12', roof: '#24292b', glass: '#223240', mull: '#0d141a', frame: '#ffffff', metal: '#23292a',
  banner: '#0f4037', leaf: '#3f9a47', trunk: '#5b4636', court: '#2eb540', line: '#ffffff', step: '#b9beba', pot: '#8a5a3c', flat: '#4a5452', low: '#6b7673',
  ground: '#a9cf7c', path: '#f4f2ec', base: '#8d9490',
}
const INK: Record<string, string> = { ink: '#ffffff', onBanner: '#ffffff', motif: '#2eb540', band: '#f6c21c' }

/** Yuzalar naqshi: g‘isht choklari, tom to‘lqini, plitka. Uzoqdan qaralganda o‘zi so‘nadi, shuning uchun miltillamaydi. */
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}`
const SKIN: Partial<Record<ZisMat, string>> = {
  brick:
    'float h=abs(vN.x)>.5?vP.z:vP.x;vec2 q=vec2(h/.52,vP.y/.17);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float w=max(fwidth(vP.y/.17),fwidth(h/.52));float ln=max(smoothstep(.40,.47,f.y),smoothstep(.465,.49,f.x)),fd=1.-smoothstep(.25,.8,w);diffuseColor.rgb*=1.+(h21(floor(q))-.5)*.28*fd;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+.05,ln*.55*fd);',
  wall: 'diffuseColor.rgb*=.96+.05*vn(vP.xy*.9+vP.zy*.9);diffuseColor.rgb*=1.-.1*(1.-smoothstep(0.,1.1,vP.y));',
  roof: 'float h=abs(vN.x)>.05?vP.z:vP.x;float w=fwidth(h/.45);diffuseColor.rgb*=1.-.22*smoothstep(.42,.49,abs(fract(h/.45)-.5))*(1.-smoothstep(.25,.7,w));diffuseColor.rgb*=.95+.25*vn(vP.xz*1.3);',
  path: 'vec2 g=abs(fract(vP.xz/1.2)-.5);float e=max(g.x,g.y),w=fwidth(vP.x/1.2)+fwidth(vP.z/1.2);diffuseColor.rgb*=1.-.16*smoothstep(.485-w,.49,e)*(1.-smoothstep(.1,.5,w));',
  ground: 'if(vN.y>.5)diffuseColor.rgb*=.86+.22*vn(vP.xz*.5)+.1*vn(vP.xz*2.6);else diffuseColor.rgb=vec3(.79,.56,.32);',
  // Kechqurun hamma deraza baravar yonmaydi: yorug‘ligi har oynaning rangida saqlangan
  glass: 'diffuseColor.rgb*=.75+.5*vColor.r;',
}

const triangulate = (faces: number[][][], out: number[]) => {
  for (const f of faces) for (let i = 1; i < f.length - 1; i++) out.push(...f[0], ...f[i], ...f[i + 1])
}
const rnd = (() => {
  let s = 1234
  return () => (s = (s * 16807) % 2147483647) / 2147483647
})()

/** Maktab binosi, hovlisi va hovlidagi harakat. O‘lchov birligi metr, masshtabni shahar beradi. */
export function createCampus() {
  const group = new T.Group(),
    mats = {} as Record<ZisMat, T.MeshStandardMaterial>
  const by = new Map<ZisMat, { v: number[]; lit: number[] }>()
  for (const p of buildZis()) {
    if (p.flora) continue
    let a = by.get(p.mat)
    if (!a) by.set(p.mat, (a = { v: [], lit: [] }))
    const from = a.v.length
    triangulate(p.faces, a.v)
    if (p.mat === 'glass') {
      const [x, y, z] = p.faces[0][0]
      // Bitta xonaning ikki tabaqasi birga yonsin
      const room = Math.abs(Math.sin(Math.round(x / 1.7) * 12.9 + Math.round(y / 3.2) * 78.2 + Math.round(z / 1.7) * 37.7) * 43758.5) % 1
      for (let i = from; i < a.v.length; i++) a.lit.push(room)
    }
  }
  for (const [k, a] of by) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(a.v, 3))
    if (a.lit.length) g.setAttribute('color', new T.Float32BufferAttribute(a.lit, 3))
    g.computeVertexNormals()
    const glass = k === 'glass'
    const m = (mats[k] = new T.MeshStandardMaterial({ color: COLOR[k], roughness: glass ? 0.18 : 0.85, metalness: glass ? 0.25 : 0 }))
    if (glass || k === 'sign' || k === 'band') m.emissive.set(glass ? '#ffb84a' : '#f9cc12')
    m.emissiveIntensity = 0
    if (glass) m.vertexColors = true
    const skin = SKIN[k]
    if (skin) {
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN=normal;')
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vN;\n${NOISE}`)
          .replace('#include <color_fragment>', glass ? `{${skin}}` : `#include <color_fragment>\n{${skin}}`)
          .replace('#include <emissivemap_fragment>', glass ? 'totalEmissiveRadiance*=.05+1.5*smoothstep(.25,.45,vColor.r)*(.55+.6*vColor.r);' : '#include <emissivemap_fragment>')
      }
      m.customProgramCacheKey = () => `zis-${k}`
    }
    const mesh = new T.Mesh(g, m)
    mesh.castShadow = !['ground', 'line', 'glass', 'mull', 'path'].includes(k)
    mesh.receiveShadow = true
    group.add(mesh)
  }

  /* ---------- peshlavha va banner ---------- */
  const panel = (kind: 'sign' | 'banner', items: ArtItem[], px: number) => {
    const a = panelAt[kind],
      c = document.createElement('canvas')
    c.width = Math.round(a.w * px)
    c.height = Math.round(a.h * px)
    const g = c.getContext('2d')!
    for (const [color, m, d] of items) {
      g.setTransform(px, 0, 0, px, 0, 0)
      g.transform(...(m as [number, number, number, number, number, number]))
      g.fillStyle = INK[color] ?? color
      g.fill(new Path2D(d))
    }
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const mat = new T.MeshBasicMaterial({ map, transparent: true, fog: false })
    const mesh = new T.Mesh(new T.PlaneGeometry(a.w, a.h), mat)
    mesh.position.set(a.x + a.w / 2, a.y - a.h / 2, a.z + 0.03)
    group.add(mesh)
    return mat
  }
  const sign = panel('sign', signArt, 160),
    banner = panel('banner', bannerArt, 110)

  /* ---------- daraxtlar, gultuvaklar, gullar ---------- */
  const o = new T.Object3D(),
    c = new T.Color()
  const many = (geo: T.BufferGeometry, mat: T.MeshStandardMaterialParameters, list: { at: number[]; rot?: number[]; s: number[]; col?: string }[]) => {
    const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.85, ...mat }), list.length)
    list.forEach((l, i) => {
      o.position.fromArray(l.at)
      o.rotation.set(l.rot?.[0] ?? 0, l.rot?.[1] ?? 0, l.rot?.[2] ?? 0)
      o.scale.fromArray(l.s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, c.set(l.col ?? '#ffffff'))
    })
    m.castShadow = m.receiveShadow = true
    group.add(m)
    return m
  }
  const leaf = new T.BufferGeometry()
  {
    const v: number[] = []
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        t = 0.5 + 0.5 * Math.sin(i * 9.1),
        y = ((i % 3) - 1) * 0.12
      const at = (u: number, w: number, h: number) => v.push(Math.cos(a) * u - Math.sin(a) * w, y + h + t * u * 0.55, Math.sin(a) * u + Math.cos(a) * w)
      for (const w of [0.12, -0.12]) {
        at(0.03, 0, 0)
        at(0.17, w, 0.03)
        at(0.34, 0, 0)
      }
    }
    leaf.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    leaf.computeVertexNormals()
  }
  {
    const greens = ['#3e8a36', '#4f9a3c', '#66a846', '#357a34', '#7ab650']
    const leaves: Parameters<typeof many>[2] = [],
      cores: Parameters<typeof many>[2] = [],
      trunks: Parameters<typeof many>[2] = []
    for (const [x, z, r, h] of TREES) {
      const tall = h > 2.5,
        base = tall ? h * 0.42 : 0.2,
        cy = base + h * 0.42
      trunks.push({ at: [x, 0, z], s: [1, base + h * 0.3, 1], col: '#5a4635' })
      cores.push({ at: [x, cy, z], s: [r * 0.78, h * 0.36, r * 0.78], col: '#2f6f2e' })
      for (let i = 0, n = tall ? 330 : 130; i < n; i++) {
        const a = rnd() * 6.283,
          v = Math.acos(2 * rnd() - 1),
          q = (0.62 + 0.45 * Math.sqrt(rnd())) * (1 + 0.16 * Math.sin(a * 3 + x) * Math.sin(v * 4))
        leaves.push({
          at: [x + Math.sin(v) * Math.cos(a) * r * q, Math.max(0.12, cy + Math.cos(v) * h * 0.44 * q), z + Math.sin(v) * Math.sin(a) * r * q],
          rot: [rnd() * 2 - 1, rnd() * 6.28, rnd() * 2 - 1], s: Array(3).fill(1.1 + rnd() * 0.8), col: greens[Math.floor(rnd() * 5)],
        })
      }
    }
    for (const [x, z] of POTS)
      for (let i = 0; i < 90; i++) {
        const a = rnd() * 6.28,
          q = Math.sqrt(rnd())
        leaves.push({ at: [x + Math.cos(a) * q * 0.7, 0.72 + (1 - q * q) * 0.55 * rnd(), z + Math.sin(a) * q * 0.7], rot: [rnd() - 0.5, rnd() * 6, rnd() - 0.5], s: [0.9, 0.9, 0.9], col: greens[i % 5] })
      }
    many(leaf, { side: T.DoubleSide }, leaves).castShadow = false
    many(new T.IcosahedronGeometry(1, 2), {}, cores)
    many(new T.CylinderGeometry(0.09, 0.16, 1, 8).translate(0, 0.5, 0), {}, trunks)
    // gulzorlar: panjara bo‘ylab va daraxtlar tagida
    const petals = ['#ffffff', '#f9cc12', '#e8486a', '#b56fd6', '#ff8a3c'],
      flowers: Parameters<typeof many>[2] = []
    for (const [x0, x1, z0, z1, n] of [[-2, 8.2, 14.4, 15.5, 90], [17.4, 21, 14.6, 15.5, 34], [27.2, 30.4, -29, 2.6, 110], [-0.4, 4.6, 4.6, 6.2, 40], [6, 10.2, -22.8, -19, 40]])
      for (let i = 0; i < n; i++) flowers.push({ at: [x0 + rnd() * (x1 - x0), 0.2 + rnd() * 0.14, z0 + rnd() * (z1 - z0)], rot: [rnd() - 0.5, 0, rnd() - 0.5], s: [0.13, 0.07, 0.13], col: petals[i % 5] })
    many(new T.IcosahedronGeometry(1, 0), {}, flowers)
  }

  /* ---------- tutun ---------- */
  const puffs = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshStandardMaterial({ color: '#e7eeec', transparent: true, opacity: 0.62, depthWrite: false, roughness: 1 }), 12)
  puffs.frustumCulled = false
  group.add(puffs)

  /* ---------- darvozadan kirib, darsdan chiqayotgan bolalar ---------- */
  const IN = [[21.6, -2.1, 21.2], [22.85, -2.1, 20], [22.85, 0.05, 16.2], [22.85, 0.05, 10.8], [14.4, 0.03, 5.2], [14.2, 0.03, 4.05], [14.2, 1.35, 2.4], [14.2, 1.35, 0.2]],
    OUT = [[15.2, 1.35, 0.2], [15.2, 1.35, 2.4], [15.2, 0.03, 4.05], [16.2, 0.03, 6.4], [24.75, 0.05, 10.8], [24.75, 0.05, 16.2], [24.75, -2.1, 20], [27, -2.1, 21.2]]
  const roads = [IN, OUT].map((P) => {
    const at = [0]
    for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]))
    return { P, at, len: at[at.length - 1] }
  })
  const N = 12
  const looks: Look[] = Array.from({ length: N }, (_, i) => ({ shirt: i % 3 ? '#ffffff' : '#0f4037', bag: i % 2 ? '#2eb540' : '#f9cc12' }))
  const kids = createKids(looks)
  group.add(kids.group)
  const turn = looks.map(() => NaN)
  const walk = (t: number) => {
    for (let i = 0; i < N; i++) {
      const { P, at, len } = roads[i % 2],
        speed = 1.45 + (i % 3) * 0.06,
        d = (t * speed + ((i >> 1) + (i % 2) * 0.5) * (len / (N / 2))) % len
      let j = 1
      while (at[j] < d && j < at.length - 1) j++
      const a = P[j - 1],
        b = P[j],
        q = (d - at[j - 1]) / (at[j] - at[j - 1])
      const want = Math.atan2(b[0] - a[0], b[2] - a[2])
      if (Number.isNaN(turn[i])) turn[i] = want
      turn[i] += Math.atan2(Math.sin(want - turn[i]), Math.cos(want - turn[i])) * 0.14
      kids.pose(i, {
        x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q, z: a[2] + (b[2] - a[2]) * q, turn: turn[i],
        size: (1.15 + (i % 4) * 0.07) * Math.min(1, Math.min(d, len - d) / 0.6), step: Math.sin(d * 4.1 + i),
      })
    }
    kids.flush()
  }

  const day = new T.Color('#f9cc12'),
    dark = new T.Color('#5a4a10'),
    ink = new T.Color('#0f4037'),
    glow = new T.Color('#fff1b8'),
    white = new T.Color('#ffffff'),
    dim = new T.Color('#9fb0c4')
  return {
    group,
    /** t — soniya, k — kecha ulushi (0…1). */
    update(t: number, k: number) {
      mats.glass.emissiveIntensity = k * 1.9
      mats.band.emissiveIntensity = k * 0.16
      mats.sign.color.lerpColors(day, dark, k)
      sign.color.lerpColors(ink, glow, k)
      banner.color.lerpColors(white, dim, k)
      ;(puffs.material as T.MeshStandardMaterial).color.setRGB(0.8 - k * 0.5, 0.86 - k * 0.5, 0.85 - k * 0.42)
      for (let i = 0; i < 12; i++) {
        const q = (i / 12 + t / 9) % 1,
          s = (0.3 + q * 1.3) * Math.min(1, (1 - q) * 3)
        o.position.set(0.975 + q * q * 4 + Math.sin(t * 0.7 + i * 1.7) * 0.25 * q, 8.3 + q * 7.5, -21.02 - q * 1.6)
        o.rotation.set(i, i * 2, 0)
        o.scale.setScalar(Math.max(0.001, s))
        o.updateMatrix()
        puffs.setMatrixAt(i, o.matrix)
      }
      puffs.instanceMatrix.needsUpdate = true
      walk(t)
    },
  }
}
