import * as T from 'three'
import { centerOf, FRONT, LOTS, PAINTS, PLACES, placeOf, requestOf, ROADS_X, ROADS_Z, siteOf, STAGES, stageOf, taken, type Built, type PlaceId } from './civ'
import { createHomes } from './town/homes'
import { box, cyl, mat, prism, texture } from './town/kit'
import { createPlaces, HEIGHT } from './town/places'
import { createCampus } from './zis/campus'
import { createKids } from './zis/kids'
import { createRopeField, createWheel } from './zis/play'

/** Bosh sahifadagi 3D shahar: bo‘sh orolda faqat maktab turadi, qolgan hammasi XP bilan quriladi (qoidalar civ.ts da).
 *  Sahna React’dan mustaqil: holat `opts` va `update` orqali beriladi, tanlov `onPick` bilan qaytadi. */
export type Pick = 'zis' | 'uy' | 'ask' | PlaceId
export type Focus = 'home' | 'all' | 'zis' | 'uy' | 'site' | PlaceId
export interface CityOptions {
  xp: number
  built: Built
  /** Birinchi uyning rangi */
  paint: string
  night: boolean
  calm: boolean
  onPick: (id: Pick) => void
  /** Maktab va xalq so‘rovi belgilari */
  pins: () => { zis: HTMLElement | null; ask: HTMLElement | null }
  transparent?: boolean
  /** Arqon maydoni: musbat bo‘lsa sariq jamoa yutyapti. */
  pull?: number
  /** Charxpalak burchagi (radian); null bo‘lsa o‘zi aylanadi. */
  angle?: number | null
}
interface Road { x: number; z: number; len: number; along: 'x' | 'z' }

/** Bosqichga mos umumiy ko‘rinish: shahar kattalashgani sari kamera uzoqlashadi. */
const VIEW = [
  { z: 29, y: 2, d: 128, el: 0.44 },
  { z: 21, y: 2, d: 164, el: 0.47 },
  { z: 11, y: 4, d: 206, el: 0.48 },
  { z: 1, y: 6, d: 246, el: 0.48 },
  { z: -8, y: 7, d: 284, el: 0.48 },
]
const LANE = 2.6
/** Binoga yaqinlashganda kamera shu burchakdan qaraydi. */
const NEAR_AZ = 0.38

/** Yo‘llar: orol chetida, maktab hovlisida va binolar yerida uziladi. */
export function roadsFor(r: number): Road[] {
  const out: Road[] = []
  const free = (x: number, z: number) => Math.hypot(x, z - centerOf(r)) < r - 3.5 && !taken(x, z, 0.6)
  const run = (along: 'x' | 'z', at: number, a: number, b: number) => {
    let s: number | null = null
    for (let v = a; v <= b + 1; v++) {
      const ok = v <= b && (along === 'x' ? free(v, at) : free(at, v))
      if (ok && s === null) s = v
      if (!ok && s !== null) {
        const len = v - 1 - s
        if (len > 11) out.push(along === 'x' ? { x: s + len / 2, z: at, len, along } : { x: at, z: s + len / 2, len, along })
        s = null
      }
    }
  }
  for (const z of ROADS_Z) run('x', z, -r, r)
  for (const x of ROADS_X) run('z', x, FRONT - 2 * r, FRONT)
  return out
}

export function createCity(canvas: HTMLCanvasElement, opts: CityOptions) {
  /* ---------- sahna ---------- */
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: opts.transparent })
  R.shadowMap.enabled = true
  R.shadowMap.autoUpdate = false
  R.toneMapping = T.NoToneMapping
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 5, 1600)
  const fog = (scene.fog = new T.Fog(0xd6eff0, 130, 330))
  const hemi = new T.HemisphereLight(0xd8f0ff, 0xb9b070, 1.6),
    sun = new T.DirectionalLight(0xffe9c4, 2.9)
  const sunDir = new T.Vector3(-0.55, 0.68, 0.48).normalize()
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  sun.shadow.radius = 3
  scene.add(hemi, sun, sun.target)

  const m = {
    sand: mat('#f0d49c'), step: mat('#f3d7a8'), wood: mat('#9a6234'), rope: mat('#fdfcf7'), soil: mat('#c79a63'), stone: mat('#b8b4a8'), white: mat('#fdfcf7'), tint: mat('#ffffff'),
    grass: mat('#ffffff', { map: texture(512, 512, (g, w) => {
      g.fillStyle = '#86bf55'
      g.fillRect(0, 0, w, w)
      let s = 11
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 900; i++) {
        g.fillStyle = ['rgba(108,170,66,.22)', 'rgba(158,205,98,.2)', 'rgba(188,205,104,.16)', 'rgba(92,156,74,.18)'][i % 4]
        g.beginPath()
        g.ellipse(rnd() * w, rnd() * w, 6 + rnd() * 34, 4 + rnd() * 16, rnd() * 3, 0, 7)
        g.fill()
      }
    }) }),
    lamp: mat('#fff3c0', { emissive: '#ffd36a', emissiveIntensity: 0 }),
  }
  const mesh = (geo: T.BufferGeometry, k: T.Material, x = 0, y = 0, z = 0, parent: T.Object3D = scene) => {
    const e = new T.Mesh(geo, k)
    e.position.set(x, y, z)
    e.castShadow = e.receiveShadow = true
    parent.add(e)
    return e
  }
  /** Qayta to‘ldiriladigan to‘plam: daraxtlar, yo‘llar, mashinalar. */
  const O = new T.Object3D(),
    C = new T.Color()
  const pool = (geo: T.BufferGeometry, k: T.Material, cap: number, shadow = true) => {
    const e = new T.InstancedMesh(geo, k, cap)
    e.castShadow = shadow
    e.receiveShadow = true
    e.frustumCulled = false
    e.count = 0
    // Rang to‘plami boshidan bor bo‘lsin: keyin qo‘shilsa, bo‘laklar qora chiqib qoladi
    e.setColorAt(0, C.set('#ffffff'))
    scene.add(e)
    return {
      mesh: e,
      reset() { e.count = 0 },
      add(x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx, color?: string) {
        if (e.count >= cap) return
        O.position.set(x, y, z)
        O.rotation.set(0, ry, 0)
        O.scale.set(sx, sy, sz)
        O.updateMatrix()
        e.setMatrixAt(e.count, O.matrix)
        if (color) e.setColorAt(e.count, C.set(color))
        e.count++
      },
      done() {
        e.instanceMatrix.needsUpdate = true
        if (e.instanceColor) e.instanceColor.needsUpdate = true
      },
    }
  }

  /* ---------- dengiz va osmon ---------- */
  const uni = { t: { value: 0 }, n: { value: 0 }, f: { value: 150 }, r: { value: 38 } }
  const skyM = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: uni,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float n;float h(vec2 v){return fract(sin(dot(v,vec2(12.98,78.2)))*43758.5);}
  void main(){float y=clamp(p.y*1.9,0.,1.);vec3 d=mix(vec3(.30,.66,.84),vec3(.06,.43,.75),smoothstep(0.,.62,y));vec3 k=mix(vec3(.16,.27,.55),vec3(.02,.05,.18),smoothstep(0.,.6,y));
  vec2 g=floor(vec2(atan(p.z,p.x)*90.,p.y*140.));float s=step(.9965,h(g))*step(-.05,p.y);gl_FragColor=vec4(pow(mix(d,k+s*.8,n),vec3(2.2)),1.);
  #include <colorspace_fragment>
  }`,
  })
  scene.add(new T.Mesh(new T.SphereGeometry(1000, 32, 24), skyM))
  const seaM = new T.ShaderMaterial({
    uniforms: uni,
    vertexShader: 'varying vec3 w;varying float d;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 m=viewMatrix*q;d=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 w;varying float d;uniform float t,n,f,r;
  void main(){vec2 p=w.xz;vec2 q=p-vec2(0.,${FRONT}.-r);float a=atan(q.y,q.x);float e=length(q)-r-3.6-sin(a*7.)*.25-sin(a*3.+1.)*.4;
  vec3 deep=mix(vec3(.02,.36,.66),vec3(.03,.09,.27),n),sh=mix(vec3(.10,.70,.76),vec3(.07,.24,.46),n);
  vec3 c=mix(sh,deep,smoothstep(0.,17.,e));
  float k=sin(p.x*.55+sin(p.y*.4+t)*1.6+t*.7)*sin(p.y*.9+sin(p.x*.3-t*.6)*1.4);c+=smoothstep(.86,.97,k)*.10;
  float fo=smoothstep(.45,.0,abs(e-1.1-sin(t*.9)*.35))+smoothstep(.22,.0,abs(e-2.7-sin(t*.9-.8)*.5))*.6;c=mix(c,vec3(1.),clamp(fo,0.,1.)*mix(.85,.35,n));
  vec3 fg=mix(vec3(.30,.66,.84),vec3(.16,.27,.55),n);c=mix(c,fg,smoothstep(f*1.5,f*4.,d));gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
  #include <colorspace_fragment>
  }`,
  })
  mesh(new T.CircleGeometry(980, 48).rotateX(-Math.PI / 2), seaM, 0, -2).receiveShadow = false

  /* ---------- orol: radiusi bosqich bilan o‘sadi ---------- */
  const sand = mesh(new T.CylinderGeometry(1, 1, 1, 96), m.sand),
    lawn = mesh(new T.CylinderGeometry(1, 1, 1, 96), m.grass)
  lawn.castShadow = sand.castShadow = false
  const shore = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 96, 1, true), m.sand)
  shore.receiveShadow = true
  scene.add(shore)
  const land = (r: number) => {
    const z = centerOf(r)
    // qum pastroqda, uning ustida maysazor
    sand.scale.set(r + 2.2, 2.4, r + 2.2)
    sand.position.set(0, -1.55, z)
    shore.scale.set(r + 3.6, 1, r + 3.6)
    shore.position.set(0, -2.1, z)
    lawn.scale.set(r, 0.7, r)
    lawn.position.set(0, -0.35, z)
    m.grass.map!.repeat.setScalar(r / 26)
    uni.r.value = r
  }

  /* ---------- maktab ---------- */
  const campus = createCampus()
  {
    const k = 0.66
    campus.group.scale.setScalar(k)
    campus.group.position.set(-14.2 * k, 2.1 * k, 41.2)
    campus.group.userData.i = 'zis'
    scene.add(campus.group)
    for (let i = 0; i < 4; i++) mesh(box(13.4, 1.386 - i * 0.345, 0.5), m.step, 2.1, 0, 52.2 + i * 0.5)
  }

  /* ---------- uylar, yo‘llar, daraxtlar ---------- */
  const homes = createHomes()
  scene.add(homes.group)
  const road = pool(new T.BoxGeometry(1, 0.08, 1), m.tint, 160, false),
    dash = pool(new T.BoxGeometry(1, 0.02, 1), m.tint, 700, false),
    trunk = pool(cyl(0.13, 0.18, 1.1, 6), m.wood, 420),
    round = pool(new T.IcosahedronGeometry(1.15, 1).translate(0, 1.9, 0), m.tint, 260),
    pine = pool(new T.ConeGeometry(1, 3.4, 8).translate(0, 2.5, 0), m.tint, 260),
    bush = pool(new T.IcosahedronGeometry(0.5, 0).translate(0, 0.25, 0), m.tint, 260),
    post = pool(cyl(0.06, 0.09, 2.7, 6), m.stone, 260, false),
    bulb = pool(new T.SphereGeometry(0.22, 8, 6), m.lamp, 260, false),
    car = pool(new T.BoxGeometry(2, 0.55, 1).translate(0, 0.55, 0), m.tint, 40),
    cabin = pool(new T.BoxGeometry(1.1, 0.42, 0.86).translate(-0.1, 1.02, 0), mat('#23384d', { roughness: 0.3 }), 40, false)
  const SPOTS = (() => {
    let s = 7
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
    const out: { x: number; z: number; k: number; size: number; hue: number }[] = []
    for (let z = FRONT - 178; z < FRONT; z += 5.2) for (let x = -90; x < 90; x += 5.2) out.push({ x: x + rnd() * 4.4, z: z + rnd() * 4.4, k: rnd(), size: 0.75 + rnd() * 0.6, hue: Math.floor(rnd() * 3) })
    return out
  })()
  let roads: Road[] = []
  const isOpen = () => target >= 80
  /** Yo‘l, daraxt va chiroqlarni joriy bosqich va binolarga moslab qayta teradi. */
  const layout = (r: number) => {
    const st = stageOf(shown),
      city = st > 0,
      wide = city ? LANE + 0.8 : LANE - 0.5
    roads = isOpen() ? roadsFor(r) : []
    for (const p of [road, dash, trunk, round, pine, bush, post, bulb]) p.reset()
    for (const { x, z, len, along } of roads) {
      const h = along === 'x' ? 0.02 : 0.012
      if (city) road.add(x, h, z, along === 'x' ? 0 : Math.PI / 2, len + 0.9, 1, wide + 1.1, '#d9d5ca')
      road.add(x, h + 0.03, z, along === 'x' ? 0 : Math.PI / 2, len, 1, wide, city ? '#5b636d' : '#d8b27a')
      if (city) for (let s = -len / 2 + 1; s < len / 2; s += 3) dash.add(along === 'x' ? x + s : x, h + 0.08, along === 'x' ? z : z + s, along === 'x' ? 0 : Math.PI / 2, 1.2, 1, 0.12, '#ffffff')
      if (city) for (let s = -len / 2 + 2; s < len / 2; s += 11) {
        const px = along === 'x' ? x + s : x + wide / 2 + 0.35,
          pz = along === 'x' ? z + wide / 2 + 0.35 : z + s
        post.add(px, 0, pz)
        bulb.add(px, 2.75, pz)
      }
    }
    const ask = requestOf(target, opts.built)
    for (const p of SPOTS) {
      const near = Math.hypot(p.x, p.z - centerOf(r))
      if (near > r - 1.6 || (Math.abs(p.x) < 13.5 && p.z > 19 && p.z < 58)) continue
      if (roads.some((q) => (q.along === 'x' ? Math.abs(p.x - q.x) < q.len / 2 + 1 && Math.abs(p.z - q.z) < wide / 2 + 1.5 : Math.abs(p.z - q.z) < q.len / 2 + 1 && Math.abs(p.x - q.x) < wide / 2 + 1.5))) continue
      if (LOTS.some((l, i) => (target > l.from || (!i && !target)) && Math.abs(p.x - l.x) < 4.8 && Math.abs(p.z - l.z) < 5)) continue
      if (PLACES.some((q) => (opts.built[q.id] || q === ask) && Math.hypot(p.x - q.at[0], p.z - q.at[1]) < q.r + 1.4)) continue
      // Birinchi uyning oldi ochiq tursin
      if (Math.abs(p.x - 22) < 6 && p.z > 40) continue
      const g = [['#4f9e45', '#66b04c', '#3f8f4a'], ['#2f7d4c', '#3b8a4b', '#2c6f52']]
      if (p.k < 0.4) {
        round.add(p.x, 0, p.z, p.k * 9, p.size, p.size, p.size, g[0][p.hue])
        trunk.add(p.x, 0, p.z, 0, p.size)
      } else if (p.k < 0.68) {
        pine.add(p.x, 0, p.z, 0, p.size, p.size * 1.1, p.size, g[1][p.hue])
        trunk.add(p.x, 0, p.z, 0, p.size)
      } else if (p.k < 0.9) bush.add(p.x, 0, p.z, p.k * 20, p.size, p.size * 0.8, p.size, ['#7fbe50', '#f5b83d', '#ee7f9c'][p.hue])
    }
    for (const p of [road, dash, trunk, round, pine, bush, post, bulb]) p.done()
  }

  /* ---------- xalq so‘ragan binolar ---------- */
  const places = createPlaces()
  const field = createRopeField(),
    wheel = createWheel()
  const up = new Map<PlaceId, { g: T.Group; pop: number }>()
  const raise = (id: PlaceId, pop: number) => {
    if (up.has(id)) return
    const at = placeOf(id).at
    const g = id === 'maydon' ? field.group : places.make(id)
    if (id === 'park') g.add(wheel.group)
    g.position.set(at[0], 0, at[1])
    g.userData.i = id
    scene.add(g)
    up.set(id, { g, pop })
  }
  /* so‘ralgan bino o‘rni: qoziqlar, arqon va qo‘l silkitayotgan odamlar */
  const plot = new T.Group()
  plot.userData.i = 'ask'
  scene.add(plot)
  const soil = mesh(cyl(1, 1, 0.1, 40), m.soil, 0, 0, 0, plot),
    stakes = Array.from({ length: 10 }, () => mesh(cyl(0.09, 0.11, 1.1, 6), m.wood, 0, 0, 0, plot)),
    cord = mesh(new T.TorusGeometry(1, 0.012, 4, 10), m.rope, 0, 0.9, 0, plot)
  cord.rotation.x = Math.PI / 2
  const sign = new T.Group()
  plot.add(sign)
  mesh(cyl(0.1, 0.12, 2.6, 6), m.wood, 0, 0, 0, sign)
  mesh(box(2.4, 1.3, 0.14), m.white, 0, 1.6, 0.08, sign)
  mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, fog: false, map: texture(128, 128, (g, w) => {
    // bolg‘a belgisi
    g.translate(w / 2, w / 2)
    g.rotate(-0.7)
    g.fillStyle = '#12307e'
    g.fillRect(-7, -30, 14, 78)
    g.fillRect(-34, -48, 68, 26)
  }) }), 0, 2.25, 0.17, sign).castShadow = false

  /* ---------- odamlar, mashinalar ---------- */
  const SHIRTS = ['#ffc928', '#e8391f', '#1c46b0', '#2eb540', '#ffffff', '#f984b1', '#12a9ae', '#8a5ad0']
  const ASKERS = 5,
    WALKERS = 26
  const crowd = createKids(Array.from({ length: ASKERS + WALKERS }, (_, i) => ({ shirt: SHIRTS[(i * 3) % 8], legs: ['#12307e', '#4a3326', '#333b4a'][i % 3], hair: ['#241c18', '#5b3a22', '#3a2a20'][i % 3], bag: i % 3 ? '' : SHIRTS[(i * 5 + 1) % 8] })))
  scene.add(crowd.group)
  const CARS = ['#e8391f', '#ffffff', '#ffc928', '#1c46b0', '#12a9ae', '#3b4350']
  const along = (q: Road, s: number, side: number) => (q.along === 'x' ? { x: q.x + s, z: q.z + side, turn: Math.PI / 2 } : { x: q.x + side, z: q.z + s, turn: 0 })
  const traffic = (t: number) => {
    const st = stageOf(shown),
      ask = up.size < PLACES.length ? asked : undefined
    for (let i = 0; i < ASKERS; i++) {
      const p = ask && placeOf(ask)
      if (!p) {
        crowd.pose(i, { x: 0, y: -50, z: 0, turn: 0, size: 0, step: 0 })
        continue
      }
      // Sakrab, navbat bilan qo‘l ko‘taradi
      const a = (i - 2) * 0.34,
        hop = opts.calm ? 0 : Math.max(0, Math.sin(t * 4 + i * 1.7)) * 0.28
      crowd.pose(i, { x: p.at[0] + Math.sin(a) * (p.r + 0.5), y: hop, z: p.at[1] + Math.cos(a) * (p.r + 0.5), turn: a * 0.5, size: 1.5, step: 0, arms: i % 2 ? -2.8 : Math.sin(t * 6 + i) * 0.3 - 2.4 })
    }
    const list = roads.filter((q) => q.len > 9),
      n = list.length && target >= 80 ? [8, 16, 22, 26, 26][st] : 0
    for (let i = 0; i < WALKERS; i++) {
      if (i >= n) {
        crowd.pose(ASKERS + i, { x: 0, y: -50, z: 0, turn: 0, size: 0, step: 0 })
        continue
      }
      const q = list[(i * 7) % list.length],
        L = q.len - 3,
        s = (t * (0.9 + (i % 4) * 0.16) + i * 13.7) % (L * 2),
        go = s < L ? 1 : -1,
        w = along(q, (go > 0 ? s : L * 2 - s) - L / 2, (i % 2 ? 1 : -1) * (st ? 2.05 : 0.45))
      crowd.pose(ASKERS + i, { x: w.x, y: 0.06, z: w.z, turn: w.turn + (go > 0 ? 0 : Math.PI), size: 1.35, step: Math.sin(t * 6 + i) * 0.7 })
    }
    crowd.flush()
    car.reset()
    cabin.reset()
    if (st && list.length) for (let i = 0; i < [0, 9, 18, 28, 36][st]; i++) {
      const q = list[(i * 5 + 2) % list.length],
        go = i % 2 ? 1 : -1,
        s = ((t * (3 + (i % 3)) + i * 17.3) % q.len) * go - (go * q.len) / 2,
        w = along(q, s, go * (q.along === 'x' ? 0.85 : -0.85)),
        ry = w.turn - Math.PI / 2 + (go > 0 ? 0 : Math.PI),
        k = 0.86 * Math.min(1, (q.len / 2 - Math.abs(s)) / 1.6)
      if (k <= 0) continue
      car.add(w.x, 0, w.z, ry, k, k, k, CARS[i % 6])
      cabin.add(w.x, 0, w.z, ry, k)
    }
    car.done()
    cabin.done()
  }

  /* ---------- kran, kemalar, qushlar, sharlar ---------- */
  const crane = new T.Group()
  scene.add(crane)
  const mast = mesh(cyl(0.2, 0.26, 1, 6), mat('#f2b632'), 0, 0, 0, crane)
  const jib = new T.Group()
  crane.add(jib)
  mesh(new T.BoxGeometry(9.5, 0.26, 0.3), mat('#f2b632'), 2.6, 0, 0, jib)
  mesh(new T.BoxGeometry(0.05, 2.6, 0.05), m.stone, 6, -1.3, 0, jib)
  mesh(new T.BoxGeometry(1.3, 0.6, 0.8), mat('#b8623d'), 6, -2.8, 0, jib)
  mesh(new T.BoxGeometry(1.1, 0.9, 0.9), m.stone, -1.6, -0.3, 0, jib)
  const ships = [['#ffffff', -1], ['#cf2743', 0], ['#1c46b0', 1]].map(([color, i]) => {
    const g = new T.Group()
    scene.add(g)
    mesh(prism([[-2.6, 1.5], [3, 1.7], [2, 0], [-1.9, 0]], 1.7), m.wood, 0, 0, 0, g)
    mesh(new T.BoxGeometry(5, 0.2, 1.9), m.step, 0.1, 1.55, 0, g)
    mesh(cyl(0.09, 0.12, 6.4, 8), m.wood, 0, 1.5, 0, g)
    const sail = mat(color as string, { side: T.DoubleSide }),
      s = new T.Shape(),
      s2 = new T.Shape()
    s.moveTo(0, 0)
    s.quadraticCurveTo(3.4, 1.4, 0.1, 5.6)
    s.closePath()
    s2.moveTo(0, 0)
    s2.lineTo(-2.2, 0.2)
    s2.lineTo(0, 4.4)
    mesh(new T.ShapeGeometry(s, 16), sail, 0.15, 2.1, 0, g)
    mesh(new T.ShapeGeometry(s2), sail, -0.15, 2.2, 0, g)
    g.userData.k = i
    return g
  })
  const birds = Array.from({ length: 7 }, (_, i) => {
    const s = new T.BufferGeometry()
    s.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, 1.1, 0.35, 0, 0, 0, 0.25, -1.1, 0.35, 0, 0, 0, -0.25], 3))
    s.computeVertexNormals()
    const e = new T.Mesh(s, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }))
    e.userData = { a: i * 0.16 + (i % 3) * 0.05, r: 22 + (i % 3) * 2.4, y: 20 + (i % 4) * 1.2 }
    scene.add(e)
    return e
  })
  const balloons = [['#cf2743', '#ffd33a'], ['#1c46b0', '#ffffff']].map(([a, b], i) => {
    const g = new T.Group()
    const map = texture(128, 8, (c, w, h) => {
      for (let k = 0; k < 8; k++) {
        c.fillStyle = k % 2 ? a : b
        c.fillRect((k * w) / 8, 0, w / 8, h)
      }
    })
    mesh(new T.LatheGeometry([[0, -3.6], [0.7, -3.4], [2, -1.6], [2.9, 0.4], [2.6, 2], [1.4, 3], [0, 3.3]].map(([x, y]) => new T.Vector2(x, y)), 32), mat('#ffffff', { map, side: T.DoubleSide }), 0, 0, 0, g)
    mesh(new T.BoxGeometry(1, 0.8, 1), m.wood, 0, -5.2, 0, g)
    for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) mesh(new T.BoxGeometry(0.04, 1.6, 0.04), m.wood, x, -4.2, z, g)
    g.userData.k = i
    scene.add(g)
    return g
  })
  const lamps = [[3, 7, 54, 420], [22, 6, 34, 300], [0, 14, 4, 700]].map(([x, y, z, p]) => {
    const l = new T.PointLight(0xffa64d, 0, 42, 2)
    l.position.set(x, y, z)
    l.userData.p = p
    scene.add(l)
    return l
  })

  /* ---------- bayram qog‘ozlari va tushayotgan g‘ishtlar ---------- */
  const bits = pool(new T.BoxGeometry(1, 1, 1), m.tint, 160)
  let flying: { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; flat: number; end: number; color: string; spin: number }[] = []
  const shower = (x: number, y: number, z: number, n: number, spread: number, brick: boolean) => {
    if (opts.calm) return
    const one = <V,>(a: V[]) => a[Math.floor(Math.random() * a.length)],
      j = () => (Math.random() - 0.5) * 2
    for (let i = 0; i < n; i++)
      flying.push(brick
        ? { x: x + j() * spread, y: y + 6 + i * 0.5, z: z + j() * spread, vx: 0, vy: 0, vz: 0, s: 0.5, flat: 0.5, end: y, color: one(['#b8623d', '#c9744b', '#a65432']), spin: 1 }
        : { x, y, z, vx: j() * spread, vy: 9 + Math.random() * 9, vz: j() * spread, s: 0.42, flat: 0.14, end: 0, color: one(['#ffc928', '#e8391f', '#1c46b0', '#2eb540', '#ffffff', '#f984b1']), spin: 6 })
    flying = flying.slice(-160)
  }
  const fly = (dt: number) => {
    if (!flying.length && !bits.mesh.count) return
    bits.reset()
    flying = flying.filter((b) => b.y > b.end)
    for (const b of flying) {
      b.vy -= (b.spin > 1 ? 11 : 26) * dt
      if (b.spin > 1) b.vy = Math.max(-5, b.vy)
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.z += b.vz * dt
      bits.add(b.x, b.y, b.z, b.y * b.spin * 0.3, b.s, b.s * b.flat, b.s * 0.6, b.color)
    }
    bits.done()
  }

  /* ---------- holat ---------- */
  let target = opts.xp,
    shown = opts.xp,
    drawn = -1,
    asked: PlaceId | undefined,
    r = STAGES[stageOf(shown)].r,
    laid = ''
  const site = () => LOTS[siteOf(shown)]
  const refresh = () => {
    // Bosqich o‘sayotganda yo‘l va daraxtlar orol kengaygach chiqadi
    const st = stageOf(shown),
      ask = requestOf(target, opts.built)?.id,
      key = [st, isOpen(), LOTS.filter((l) => target > l.from).length, Object.keys(opts.built).length, ask].join()
    if (key !== laid && Math.abs(r - STAGES[st].r) < 0.6) {
      laid = key
      layout(STAGES[st].r)
    }
    asked = ask
    plot.visible = !!ask
    if (ask) {
      const p = placeOf(ask),
        q = p.r * 0.86
      plot.position.set(p.at[0], 0, p.at[1])
      soil.scale.set(q, 1, q)
      stakes.forEach((s, i) => s.position.set(Math.cos((i / 10) * 6.283) * q, 0, Math.sin((i / 10) * 6.283) * q))
      cord.scale.set(q, q, 1)
    }
    const l = site(),
      got = shown - l.from
    crane.visible = l.kind !== 'uy' && got > 0 && got < l.span
    if (crane.visible) {
      const h = homes.topOf(l, shown) + 5
      crane.position.set(l.x + 4.4, 0, l.z - 2.6)
      mast.scale.y = h
      jib.position.y = h - 0.4
    }
    const port = !!opts.built.port,
      p = placeOf('port').at
    ships.forEach((g, i) => {
      g.visible = port || !i
      if (port) g.position.set(p[0] + [14, 17, 9.5][i], -1.7, p[1] + [7, 15, 23][i])
      else g.position.set(-r * 0.3, -1.7, centerOf(r) - r - 15)
      g.rotation.y = port ? 1.2 + i * 0.6 : 0.5
    })
  }
  const redraw = () => {
    if (drawn === shown) return
    drawn = shown
    // Bino yaqindan ko‘rilganda uning oldini to‘sgan uylar olib turiladi
    const p = open !== null && PLACES.find((q) => q.id === open)
    homes.build(LOTS, shown, opts.paint || PAINTS[0], p ? (l) => {
      const x = l.x - p.at[0],
        z = l.z - p.at[1],
        a = NEAR_AZ
      return x * Math.sin(a) + z * Math.cos(a) > 0 && Math.abs(x * Math.cos(a) - z * Math.sin(a)) < p.r + 5
    } : undefined)
  }

  /* ---------- kamera ---------- */
  const HOME = { az: 0.32, el: 0.44, d: 150, x: 0, y: 2, z: 26 }
  let goal = { ...HOME },
    now = { ...HOME },
    W = 1,
    H = 1,
    off = { x: 0, y: 0 }
  let open: Exclude<Focus, 'home'> | null = null
  let dpr = Math.min(devicePixelRatio, 1.75)
  const phone = () => W <= 900
  const fit = () => {
    W = canvas.clientWidth || 1
    H = canvas.clientHeight || 1
    R.setPixelRatio(dpr)
    R.setSize(W, H, false)
    cam.aspect = W / H
    cam.updateProjectionMatrix()
  }
  const wantOff = () =>
    open !== null ? (phone() ? { x: 0, y: H * 0.31 } : { x: 220, y: 0 }) : phone() ? { x: 0, y: -H * (target ? 0.08 : 0.24) } : { x: -W * 0.17, y: H * 0.02 }
  const flyTo = (x: number, y: number, z: number, d: number, az: number, el = 0.4) => {
    let k = az
    while (k - now.az > Math.PI) k -= 2 * Math.PI
    while (k - now.az < -Math.PI) k += 2 * Math.PI
    goal = { az: k, el, d: phone() ? d * 2.1 : d, x, y, z }
  }
  const goHome = () => {
    const v = VIEW[stageOf(target)]
    const far = phone() ? 0.95 / Math.min(1, W / H) : (1.7 / Math.min(W / H, 1.7)) * Math.max(1, 1220 / W)
    goal = { ...HOME, y: v.y, z: v.z, el: v.el, d: v.d * far }
  }
  const aim = () => {
    if (open === null || open === 'all') goHome()
    else if (open === 'zis') flyTo(1, 5, 42, 62, 0.34)
    else if (open === 'site' || open === 'uy') {
      const l = open === 'uy' ? LOTS[0] : LOTS[siteOf(target)],
        h = homes.topOf(l, target)
      flyTo(l.x, Math.max(2.2, h * 0.45), l.z, 34 + h * 1.5, 0.42, 0.34)
    } else {
      const p = placeOf(open),
        h = HEIGHT[open]
      flyTo(p.at[0], opts.built[open] ? h * 0.42 : 1.5, p.at[1], 22 + p.r * 2.6 + h * 1.15, open === 'maydon' ? 0.05 : NEAR_AZ, 0.52)
    }
  }

  /* sudrash va bosish */
  let drag: { x: number; y: number; m: number } | null = null
  const ray = new T.Raycaster(),
    v2 = new T.Vector2()
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, m: 0 }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    drag.m += Math.abs(dx) + Math.abs(dy)
    drag.x = e.clientX
    drag.y = e.clientY
    goal.az -= dx * 0.006
    // Orqa tomondan qaralganda kamera ko‘tariladi: aks holda qo‘shni binolar ichiga kirib qoladi
    const low = open === null ? 0.2 : Math.min(1, 0.2 + 0.6 * Math.max(0, 1 - Math.cos(goal.az)))
    goal.el = Math.min(1.15, Math.max(low, goal.el + dy * 0.004))
  })
  canvas.addEventListener('pointercancel', () => {
    drag = null
  })
  canvas.addEventListener('pointerup', (e) => {
    if (drag && drag.m < 6) {
      const b = canvas.getBoundingClientRect()
      v2.set(((e.clientX - b.left) / W) * 2 - 1, 1 - ((e.clientY - b.top) / H) * 2)
      ray.setFromCamera(v2, cam)
      const hit = ray.intersectObjects([campus.group, ...[...up.values()].map((p) => p.g), ...(plot.visible ? [plot] : [])], true)[0]
      let o: T.Object3D | null = hit?.object ?? null
      while (o && o.userData.i === undefined) o = o.parent
      if (o) opts.onPick(o.userData.i)
      else {
        // Uylar bitta to‘plamda, shuning uchun bosilgan joy yerdagi nuqta bo‘yicha topiladi
        const q = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -1.6), new T.Vector3())
        if (q && LOTS.some((l) => l.kind === 'uy' && shown > l.from && Math.abs(q.x - l.x) < 3.4 && Math.abs(q.z - l.z) < 3.2)) opts.onPick('uy')
      }
    }
    drag = null
  })

  /* ---------- kadr ---------- */
  let tick = 0,
    slow = 16,
    prev = 0,
    nk = opts.night ? 1 : 0,
    last = 0
  const v = new T.Vector3(),
    day = new T.Color(0xd6eff0),
    nig = new T.Color(0x2c4589),
    sunD = new T.Color(0xffe9c4),
    sunN = new T.Color(0x8fb4ff)
  const pin = (el: HTMLElement | null, x: number, y: number, z: number) => {
    if (!el) return
    v.set(x, y, z).project(cam)
    const w = el.offsetWidth / 2 + 8,
      px = Math.max(w, Math.min(W - w, ((v.x + 1) / 2) * W)),
      py = Math.max(el.offsetHeight + 4, Math.min(H - (target ? (phone() ? 150 : 112) : 8), ((1 - v.y) / 2) * H))
    el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`
  }
  const frame = (ms: number) => {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016)
    last = ms
    const k = opts.calm ? 1 : 1 - Math.exp(-dt * 3.2)
    for (const q of Object.keys(now) as (keyof typeof now)[]) now[q] += (goal[q] - now[q]) * k
    const o = wantOff()
    off.x += (o.x - off.x) * k
    off.y += (o.y - off.y) * k
    cam.setViewOffset(W, H, off.x, off.y, W, H)
    cam.position.set(now.x + Math.sin(now.az) * Math.cos(now.el) * now.d, now.y + Math.sin(now.el) * now.d, now.z + Math.cos(now.az) * Math.cos(now.el) * now.d)
    cam.lookAt(now.x, now.y, now.z)
    cam.updateMatrixWorld()
    if (!opts.calm) uni.t.value += dt
    const t = uni.t.value
    nk += ((opts.night ? 1 : 0) - nk) * k
    uni.n.value = nk
    uni.f.value = now.d
    fog.near = now.d + 60
    fog.far = now.d * 2.6 + 90
    fog.color.lerpColors(day, nig, nk)
    sun.color.lerpColors(sunD, sunN, nk)
    sun.intensity = 2.9 - nk * 1.9
    hemi.intensity = 1.6 - nk * 0.98
    for (const l of lamps) l.intensity = nk * l.userData.p
    m.lamp.emissiveIntensity = nk * 2.4
    homes.mats.glass.emissiveIntensity = nk * 1.5

    // XP asta-sekin yetib boradi: g‘ishtlar shu tezlikda teriladi
    if (shown !== target) {
      const step = Math.max(dt * 9, Math.abs(target - shown) * k * 0.7)
      shown = opts.calm || Math.abs(target - shown) <= step ? target : shown + Math.sign(target - shown) * step
      refresh()
    }
    const want = STAGES[stageOf(shown)].r
    if (r !== want) {
      r = opts.calm || Math.abs(want - r) < 0.05 ? want : r + (want - r) * k * 0.6
      land(r)
      refresh()
    }
    redraw()
    for (const p of up.values()) {
      const q = p.pop ? Math.min(1, (ms - p.pop) / 900) : 1
      p.g.visible = q > 0
      if (q <= 0) continue
      const e = 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2
      p.g.scale.set(Math.max(0.01, e), Math.max(0.01, e * Math.min(1, 0.4 + q)), Math.max(0.01, e))
      if (q === 1) p.pop = 0
    }
    fly(dt)

    campus.update(t, nk)
    if (up.has('maydon')) field.update(t, dt, opts.pull ?? 0, opts.calm)
    if (up.has('park')) wheel.update(dt, opts.angle ?? null, opts.calm)
    if (up.size) places.update(opts.calm ? 1.3 : t, nk)
    traffic(opts.calm ? 4 : t)
    if (!opts.calm) jib.rotation.y = Math.sin(t * 0.4) * 1.1
    ships.forEach((g, i) => {
      if (opts.calm) return
      g.position.y = -1.7 + Math.sin(t * 1.1 + i * 2) * 0.12
      g.rotation.z = Math.sin(t * 0.9 + i) * 0.04
    })
    birds.forEach((b) => {
      const a = t * 0.22 + b.userData.a
      b.position.set(Math.cos(a) * b.userData.r, b.userData.y, 24 + Math.sin(a) * b.userData.r)
      b.rotation.set(0, -a - Math.PI / 2, 0)
      b.scale.set(1, 1 + Math.sin(t * 7 + b.userData.a * 30) * 1.6, 1)
    })
    balloons.forEach((g, i) => {
      g.visible = stageOf(shown) >= 2
      const a = t * 0.03 + i * 2.6 + 0.9
      g.position.set(Math.cos(a) * r * 0.75, 31 + i * 6 + Math.sin(t * 0.5 + i) * 1.2, centerOf(r) + Math.sin(a) * r * 0.6)
      g.rotation.y = a
    })

    if (tick++ % 4 === 0) {
      // Soya xaritasi ko‘rinib turgan joyga moslanadi: yaqindan aniq, uzoqdan butun orol
      const s = Math.round(Math.max(26, Math.min(r + 14, now.d * 0.5)) / 6) * 6,
        c = sun.shadow.camera
      sun.target.position.set(Math.round(now.x), 0, Math.round(now.z))
      sun.position.copy(sun.target.position).addScaledVector(sunDir, 130)
      if (c.right !== s) {
        Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 10, far: 270 })
        c.updateProjectionMatrix()
      }
      R.shadowMap.needsUpdate = true
    }
    R.render(scene, cam)
    // Sekin qurilmada piksel zichligini pasaytiramiz
    if (prev) {
      slow += (Math.min(100, ms - prev) - slow) * 0.05
      if (tick > 90 && slow > 30 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.375)
        slow = 16
        tick = 0
        fit()
      }
    }
    prev = ms
    if (open === null) {
      const el = opts.pins()
      pin(el.zis, -0.4, 12.4, 39.6)
      if (asked) pin(el.ask, placeOf(asked).at[0], 5, placeOf(asked).at[1])
    }
  }

  const put = () => {
    for (const id of Object.keys(opts.built)) if (PLACES.some((p) => p.id === id)) raise(id as PlaceId, 0)
  }
  put()
  land(r)
  refresh()
  fit()
  const size = new ResizeObserver(() => {
    fit()
    if (open === null) goHome()
  })
  size.observe(canvas)
  goHome()
  now = opts.calm ? { ...goal } : { ...goal, az: -0.5, el: 0.24, d: goal.d * 1.35 }
  off = { ...wantOff() }
  const io = new IntersectionObserver(([e]) => R.setAnimationLoop(e.isIntersecting ? frame : null))
  io.observe(canvas)

  return {
    /** Kamerani maktabga, qurilishga, binoga yoki umumiy ko‘rinishga olib boradi. */
    focus(id: Focus) {
      open = id === 'home' ? null : id
      drawn = -1
      aim()
    },
    update(next: Partial<CityOptions>) {
      const was = { xp: target, built: opts.built, paint: opts.paint, stage: stageOf(target) }
      Object.assign(opts, next)
      if (opts.paint !== was.paint) drawn = -1
      if (opts.xp !== was.xp) {
        target = opts.xp
        const l = LOTS[siteOf(target)]
        if (target > was.xp) shower(l.x, homes.topOf(l, target), l.z, 16, 1.8, true)
        if (stageOf(target) > was.stage) for (const x of [-14, 0, 14]) shower(x, 12, 40, 50, 9, false)
        if (open === null || open === 'site' || open === 'all') aim()
      }
      if (opts.built !== was.built) {
        for (const id of Object.keys(opts.built) as PlaceId[]) if (!was.built[id] && PLACES.some((p) => p.id === id)) {
          const at = placeOf(id).at
          raise(id, opts.calm ? 0 : performance.now() + 250)
          shower(at[0], HEIGHT[id] * 0.6, at[1], 60, 8, false)
        }
        if (open !== null && open !== 'site') aim()
      }
      refresh()
    },
    /** Rasmga olish skripti va sinov uchun (scripts/city-shots.mjs). */
    parts: {
      T, scene, cam, R, frame,
      jump() {
        now = { ...goal }
        off = wantOff()
        nk = opts.night ? 1 : 0
        shown = target
        r = STAGES[stageOf(shown)].r
        land(r)
        refresh()
      },
    },
    dispose() {
      R.setAnimationLoop(null)
      size.disconnect()
      io.disconnect()
      scene.traverse((e) => {
        if (!(e instanceof T.Mesh)) return
        e.geometry.dispose()
        for (const k of [e.material].flat() as T.MeshStandardMaterial[]) {
          k.map?.dispose()
          k.dispose()
        }
      })
      R.dispose()
    },
  }
}
