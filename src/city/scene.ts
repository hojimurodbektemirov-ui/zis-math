import * as T from 'three'
import { createCampus } from './zis/campus'
import { createRopeField, createWheel } from './zis/play'

/** Bosh sahifadagi 3D shahar. 11 bino = 11 sinf, har bino 3 qavat koshin bilan qoplanadi (0…3).
 *  Sahna React’dan mustaqil: holat `opts` orqali beriladi, tanlov `onPick` bilan qaytadi. */
export interface CityOptions {
  stages: number[]
  /** Kran turadigan bino; −1 bo‘lsa kran yo‘q. */
  now: number
  night: boolean
  calm: boolean
  onPick: (i: Exclude<Place, 'home'>) => void
  /** Avval 11 sinf, keyin SPOTS tartibidagi joylar. */
  pins: () => (HTMLElement | null)[]
  transparent?: boolean
  /** Hovlidagi arqon: musbat bo‘lsa sariq jamoa yutyapti. */
  pull?: number
  /** Charxpalak burchagi (radian); null bo‘lsa o‘zi aylanadi. */
  angle?: number | null
}
type G2 = CanvasRenderingContext2D
type Draw = (g: G2, w: number, h: number) => void
type P2 = [number, number]
type Solid = T.Mesh<T.BufferGeometry, T.Material | T.Material[]>

/** Maktab atrofidagi uch joy: bino, arqon maydoni, tajriba maydoni. */
export type Spot = 'zis' | 'duel' | 'lab'
export const SPOTS: Spot[] = ['zis', 'duel', 'lab']
export type Place = number | 'oly' | 'exam' | 'home' | Spot

export function createCity(canvas: HTMLCanvasElement, opts: CityOptions) {
  const one = <V,>(a: V[]) => a[Math.floor(Math.random() * a.length)]
  const stage = [...opts.stages]
  /* ---------- sahna ---------- */
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: opts.transparent })
  R.shadowMap.enabled = true
  R.shadowMap.autoUpdate = false
  R.toneMapping = T.NoToneMapping
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 5, 1400)
  const fog = (scene.fog = new T.Fog(0xd6eff0, 130, 330))
  const hemi = new T.HemisphereLight(0xd8f0ff, 0xd9a970, 1.55),
    sun = new T.DirectionalLight(0xffe9c4, 2.9)
  sun.position.set(-48, 62, 40)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  sun.shadow.radius = 3
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -56, near: 10, far: 190 })
  scene.add(hemi, sun)

  /* ---------- koshin naqshlari ---------- */
  const tex = (w: number, h: number, draw: Draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!, w, h)
    const t = new T.CanvasTexture(c)
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(rx, ry)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  const star = (g: G2, x: number, y: number, r: number, r2: number, n = 8) => {
    g.beginPath()
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n,
        q = i % 2 ? r2 : r
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
    }
    g.closePath()
    g.fill()
  }
  const girih = (bg: string, a: string, b: string, c: string): Draw => (g, w) => {
    g.fillStyle = bg
    g.fillRect(0, 0, w, w)
    g.fillStyle = a
    for (const [x, y] of [
      [0, 0],
      [w, 0],
      [0, w],
      [w, w],
    ])
      star(g, x, y, w * 0.4, w * 0.3)
    star(g, w / 2, w / 2, w * 0.46, w * 0.34)
    g.fillStyle = b
    star(g, w / 2, w / 2, w * 0.3, w * 0.22)
    for (const [x, y] of [
      [0, 0],
      [w, 0],
      [0, w],
      [w, w],
    ])
      star(g, x, y, w * 0.22, w * 0.16)
    g.fillStyle = c
    star(g, w / 2, w / 2, w * 0.13, w * 0.09)
  }
  const zig = (cols: string[]): Draw => (g, w, h) => {
    g.fillStyle = cols[0]
    g.fillRect(0, 0, w, h)
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = cols[1 + (k % (cols.length - 1))]
      g.lineWidth = h * 0.1
      g.beginPath()
      for (let i = -1; i <= 9; i++) g.lineTo((i * w) / 8, h * (0.125 + k * 0.25) + (i % 2 ? -h * 0.07 : h * 0.07))
      g.stroke()
    }
  }
  const arch = (wall: string, hole: string, rim: string): Draw => (g, w, h) => {
    g.fillStyle = wall
    g.fillRect(0, 0, w, h)
    const p = (m: number) => {
      g.beginPath()
      g.moveTo(m, h)
      g.lineTo(m, h * 0.48)
      g.quadraticCurveTo(m, h * 0.26, w / 2, h * 0.14 + m * 0.4)
      g.quadraticCurveTo(w - m, h * 0.26, w - m, h * 0.48)
      g.lineTo(w - m, h)
      g.fill()
    }
    g.fillStyle = rim
    p(w * 0.12)
    g.fillStyle = hole
    p(w * 0.2)
    g.fillStyle = rim
    g.fillRect(0, 0, w, h * 0.05)
  }
  const plasterT = tex(
    128,
    128,
    (g, w) => {
      g.fillStyle = '#d9d2c6'
      g.fillRect(0, 0, w, w)
      for (let y = 0; y < 8; y++)
        for (let x = -1; x < 4; x++) {
          g.fillStyle = one(['#ffffff', '#f6f2ea', '#efeae0'])
          g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14)
        }
    },
    3,
    3,
  )
  const M = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ roughness: 0.8, ...o })
  const mats = {
    sand: M({ color: 0xe9bf84 }),
    sand2: M({ color: 0xf3d7a8 }),
    white: M({ color: 0xfdfcf7 }),
    turq: M({ color: 0x12a9ae, roughness: 0.32 }),
    lapis: M({ color: 0x1c46b0, roughness: 0.38 }),
    sky: M({ color: 0x5fcdd6, roughness: 0.35 }),
    anor: M({ color: 0xcf2743, roughness: 0.5 }),
    gold: M({ color: 0xf2b632, roughness: 0.35, metalness: 0.25 }),
    girih: M({ map: tex(256, 256, girih('#173c9c', '#f7f4ea', '#13a5aa', '#f2b632'), 4, 2), roughness: 0.45 }),
    girih2: M({ map: tex(256, 256, girih('#12a0a6', '#173c9c', '#f7f4ea', '#cf2743'), 3, 3), roughness: 0.45 }),
    zig: M({ map: tex(256, 128, zig(['#f5ecd6', '#173c9c', '#12a0a6']), 4, 3), roughness: 0.5 }),
    spiral: M({
      map: tex(
        256,
        256,
        (g, w) => {
          g.fillStyle = '#f3d7a8'
          g.fillRect(0, 0, w, w)
          g.lineWidth = 22
          for (let k = -1; k < 3; k++) {
            g.strokeStyle = k % 2 ? '#173c9c' : '#12a0a6'
            g.beginPath()
            for (let x = -10; x <= w + 10; x += 6) g.lineTo(x, k * 128 + x * 0.5 + Math.sin((x / w) * Math.PI * 4) * 16)
            g.stroke()
          }
        },
        1,
        3,
      ),
      roughness: 0.5,
    }),
    arc: M({ map: tex(128, 192, arch('#eec68c', '#8a5a33', '#1a9ba2'), 34, 1) }),
    arc2: M({ map: tex(128, 192, arch('#f3d7a8', '#21427f', '#173c9c'), 20, 1) }),
    win: M({ color: 0x23407a, emissive: 0xffb84a, emissiveIntensity: 0 }),
    wood: M({ color: 0x9a6234 }),
    leaf: M({ color: 0x2f8f5b }),
    leaf2: M({ color: 0x4aa866 }),
    wallM: M({ color: 0xe3b67a, side: T.DoubleSide }),
    ground: M({ color: 0xf0cf9a }),
    stone: M({ color: 0xdcb27a }),
    sail: M({ color: 0xffffff, side: T.DoubleSide }),
    sailR: M({ color: 0xcf2743, side: T.DoubleSide }),
    sailB: M({ color: 0x1c46b0, side: T.DoubleSide }),
  }
  /** Qurilmagan qism: o‘sha rangning xira suvog‘i. Bino bitganda qanday bo‘lishi oldindan bilinib turadi. */
  type Mat = keyof typeof mats
  const PALE: Partial<Record<Mat, number>> = { girih: 0x5f7fc4, girih2: 0x4fb3b4, zig: 0x8fa3c4, spiral: 0x9fb9b0, white: 0xf3ead8 }
  const pale = Object.fromEntries(
    (Object.keys(mats) as Mat[]).map((k) => [k, M({ map: plasterT, color: new T.Color(PALE[k] ?? mats[k].color.getHex()).lerp(new T.Color(0xf0cf9a), 0.5) })]),
  ) as Record<Mat, T.MeshStandardMaterial>
  const mesh = (geo: T.BufferGeometry, mat: Mat | T.Material | T.Material[], x = 0, y = 0, z = 0, parent: T.Object3D = scene): Solid => {
    const m = new T.Mesh(geo, typeof mat === 'string' ? mats[mat] : mat)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    parent.add(m)
    return m
  }
  const box = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0)
  const cyl = (r1: number, r2: number, h: number, n = 32, open = false) => new T.CylinderGeometry(r1, r2, h, n, 1, open).translate(0, h / 2, 0)
  /** Buxoro gumbazi: aylanish jismi, xohlasangiz qovurg‘ali. */
  const dome = (r: number, h: number, ribs = 0) => {
    const pts = []
    for (let i = 0; i <= 24; i++) {
      const t = i / 24
      pts.push(new T.Vector2(r * Math.max(0, Math.cos((t * Math.PI) / 2) ** 0.72 * (1 + 0.16 * Math.sin(t * Math.PI))), h * t))
    }
    const g = new T.LatheGeometry(pts, ribs ? ribs * 8 : 40)
    if (ribs) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          k = 1 + 0.07 * Math.abs(Math.sin((Math.atan2(z, x) * ribs) / 2))
        p.setX(i, x * k)
        p.setZ(i, z * k)
      }
      g.computeVertexNormals()
    }
    return g
  }
  const prism = (pts: P2[], d: number) => {
    const s = new T.Shape()
    pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
    return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
  }
  /** Peshtoq: ravoqli old devor. */
  const iwan = (w: number, h: number, d: number) => {
    const s = new T.Shape()
    s.moveTo(-w / 2, 0)
    s.lineTo(-w / 2, h)
    s.lineTo(w / 2, h)
    s.lineTo(w / 2, 0)
    s.lineTo(w * 0.3, 0)
    s.lineTo(w * 0.3, h * 0.48)
    s.quadraticCurveTo(w * 0.28, h * 0.66, 0, h * 0.8)
    s.quadraticCurveTo(-w * 0.28, h * 0.66, -w * 0.3, h * 0.48)
    s.lineTo(-w * 0.3, 0)
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false })
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 10, uv.getY(i) / 6)
    return g
  }

  /* ---------- dengiz va osmon ---------- */
  const uni = { t: { value: 0 }, n: { value: 0 }, f: { value: 150 } }
  const skyM = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: uni,
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float n;float h(vec2 v){return fract(sin(dot(v,vec2(12.98,78.2)))*43758.5);}
  void main(){float y=clamp(p.y*1.9,0.,1.);vec3 d=mix(vec3(.30,.66,.84),vec3(.06,.43,.75),smoothstep(0.,.62,y));vec3 k=mix(vec3(.16,.27,.55),vec3(.02,.05,.18),smoothstep(0.,.6,y));
  vec2 g=floor(vec2(atan(p.z,p.x)*90.,p.y*140.));float s=step(.9965,h(g))*step(-.05,p.y);gl_FragColor=vec4(mix(d,k+s*.8,n),1.);
  #include <colorspace_fragment>
  }`.replace('vec4(mix(d,k+s*.8,n),1.)', 'vec4(pow(mix(d,k+s*.8,n),vec3(2.2)),1.)'),
  })
  scene.add(new T.Mesh(new T.SphereGeometry(1000, 32, 24), skyM))
  const seaM = new T.ShaderMaterial({
    uniforms: uni,
    vertexShader:
      'varying vec3 w;varying float d;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 m=viewMatrix*q;d=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 w;varying float d;uniform float t,n,f;
  float isl(vec2 p,vec2 c,float r){vec2 q=p-c;float a=atan(q.y,q.x);return length(q)-r-sin(a*7.)*.25-sin(a*3.+1.)*.4;}
  void main(){vec2 p=w.xz;float e=min(min(isl(p,vec2(0.),34.5),isl(p,vec2(-33.,-45.),8.6)),isl(p,vec2(-33.,18.),3.6));e=min(e,min(isl(p,vec2(0.,42.8),15.8),min(isl(p,vec2(-21.3,38.),10.),isl(p,vec2(22.6,37.),9.9))));
  vec3 deep=mix(vec3(.02,.36,.66),vec3(.03,.09,.27),n),sh=mix(vec3(.10,.70,.76),vec3(.07,.24,.46),n);
  vec3 c=mix(sh,deep,smoothstep(0.,15.,e));
  float r=sin(p.x*.55+sin(p.y*.4+t)*1.6+t*.7)*sin(p.y*.9+sin(p.x*.3-t*.6)*1.4);c+=smoothstep(.86,.97,r)*.10;
  float fo=smoothstep(.45,.0,abs(e-1.1-sin(t*.9)*.35))+smoothstep(.22,.0,abs(e-2.7-sin(t*.9-.8)*.5))*.6;c=mix(c,vec3(1.),clamp(fo,0.,1.)*mix(.85,.35,n));
  vec3 fg=mix(vec3(.30,.66,.84),vec3(.16,.27,.55),n);c=mix(c,fg,smoothstep(f*1.5,f*4.,d));gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
  #include <colorspace_fragment>
  }`,
  })
  const sea = new T.Mesh(new T.CircleGeometry(900, 48).rotateX(-Math.PI / 2), seaM)
  sea.position.y = -2.4
  scene.add(sea)

  /* ---------- orol, ayvonlar, devor ---------- */
  mesh(cyl(33, 35, 3, 72), 'ground', 0, -3, 0)
  mesh(cyl(14.4, 16, 3, 64), 'ground', 0, -3, 42.8)
  mesh(cyl(8.8, 10.2, 2.9, 56), 'ground', -21.3, -3, 38)
  mesh(cyl(8.7, 10.1, 2.9, 56), 'ground', 22.6, -3, 37)
  mesh(cyl(20.4, 20.4, 4, 72), [mats.arc, mats.ground, mats.ground])
  mesh(cyl(20.9, 20.9, 0.45, 72), 'sand2', 0, 3.7, 0)
  mesh(cyl(10.6, 10.6, 4, 64), [mats.arc2, mats.ground, mats.ground], 0, 4, 0)
  mesh(cyl(11, 11, 0.45, 64), 'sand2', 0, 7.7, 0)
  const inst = (geo: T.BufferGeometry, mat: Mat, list: number[][]) => {
    const m = new T.InstancedMesh(geo, mats[mat], list.length),
      o = new T.Object3D()
    list.forEach(([x, y, z, ry = 0, s = 1, sy = s], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, ry, 0)
      o.scale.set(s, sy, s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.castShadow = m.receiveShadow = true
    scene.add(m)
    return m
  }
  const pol = (r: number, deg: number): P2 => {
    const a = (deg * Math.PI) / 180
    return [Math.sin(a) * r, Math.cos(a) * r]
  }
  {
    // shahar devori: old tomoni maktab hovlisiga ochiladi
    const wall = new T.CylinderGeometry(32.2, 32.4, 2.2, 90, 1, true, 0.4, Math.PI * 2 - 0.8).translate(0, 1.1, 0)
    mesh(wall, 'wallM')
    const mer: number[][] = [],
      tow: number[][] = []
    for (let d = 24; d <= 337; d += 2.2) {
      const [x, z] = pol(32.3, d)
      mer.push([x, 2.1, z, (d * Math.PI) / 180])
    }
    for (let d = 48; d <= 312; d += 24) tow.push([...pol(32.3, d)].flatMap((v, i) => (i ? [0, v] : [v])))
    inst(box(0.7, 0.7, 0.5), 'sand', mer)
    inst(cyl(1.15, 1.45, 3.6, 14), 'sand', tow)
    inst(
      dome(1.15, 1.3),
      'turq',
      tow.map(([x, , z]) => [x, 3.6, z]),
    )
    for (const s of [-1, 1]) {
      mesh(cyl(1.4, 1.7, 6.4, 18), 'zig', s * 13.2, 0, 29.8)
      mesh(dome(1.5, 1.8), 'turq', s * 13.2, 6.4, 29.8)
    }
    for (let i = 0; i < 9; i++) mesh(box(3.4, 4 - i * 0.44, 0.5), 'sand2', 0, 4, 10.7 + i * 0.5)
  }
  {
    // daraxtlar va uylar
    const pop: number[][] = [],
      rou: number[][] = [],
      h: number[][] = [],
      h2: number[][] = []
    let s = 7
    const rr = () => (s = (s * 16807) % 2147483647) / 2147483647
    const busy = [-112, -74, -40, 40, 74, 112]
    for (let d = -178; d < 180; d += 4.6) {
      if (Math.abs(d) < 27) continue
      const near = busy.some((b) => Math.abs(b - d) < 13)
      for (const r of [22.6, 26, 29.6]) {
        if (near && r !== 22.6) continue
        if (near && r === 22.6 && rr() < 0.75) continue
        const [x, z] = pol(r + rr() * 1.2, d + rr() * 2),
          k = rr()
        if (k < 0.34) pop.push([x, 0, z, 0, 0.8 + rr() * 0.5])
        else if (k < 0.5) rou.push([x, 0, z, 0, 0.8 + rr() * 0.5])
        else (k < 0.78 ? h : h2).push([x, 0, z, (d * Math.PI) / 180, 0.85 + rr() * 0.5, 0.7 + rr() * 0.9])
      }
    }
    for (const d of [-150, -128, -106, -4, 106, 128, 150, 172, -172]) {
      const [x, z] = pol(18.8, d + 4)
      pop.push([x, 4, z, 0, 0.9])
    }
    inst(new T.SphereGeometry(0.75, 10, 10).scale(1, 3, 1).translate(0, 2.7, 0), 'leaf', pop)
    inst(cyl(0.14, 0.16, 0.8, 6), 'wood', pop)
    inst(new T.SphereGeometry(1.1, 12, 10).translate(0, 1.7, 0), 'leaf2', rou)
    inst(cyl(0.14, 0.18, 1, 6), 'wood', rou)
    inst(box(2.1, 2, 2), 'sand2', h)
    inst(
      box(2.3, 0.25, 2.2),
      'white',
      h.map((a) => [a[0], 2 * a[5], a[2], a[3], a[4]]),
    )
    inst(
      box(0.45, 0.75, 2.06),
      'win',
      h.map((a) => [a[0], 0.6, a[2], a[3], a[4]]),
    )
    inst(box(1.9, 1.9, 1.9), 'sand', h2)
    inst(
      dome(0.85, 0.95),
      'sky',
      h2.map((a) => [a[0], 1.9 * a[5], a[2], a[3], a[4]]),
    )
    inst(
      box(0.42, 0.8, 1.96),
      'win',
      h2.map((a) => [a[0], 0.4, a[2], a[3], a[4]]),
    )
  }

  /* ---------- 11 bino ---------- */
  const SPOT = [
    [25.8, -112, 0],
    [25.8, -74, 0],
    [25.8, -40, 0],
    [25.8, 40, 0],
    [25.8, 74, 0],
    [25.8, 112, 0],
    [15.6, -92, 4],
    [15.6, -36, 4],
    [15.6, 36, 4],
    [15.6, 92, 4],
    [0, 0, 8],
  ]
  const blds = SPOT.map(([r, d, y], i) => {
    const g = new T.Group()
    const [x, z] = pol(r, d)
    g.position.set(x, y, z)
    g.rotation.y = ((d * Math.PI) / 180) * 0.55
    g.userData = { i, parts: [] }
    g.scale.setScalar(i < 6 ? 1.22 : i < 10 ? 1.12 : 1)
    scene.add(g)
    return g
  })
  /** Bino bo‘lagi: st — qaysi qavatga tegishli, mat — bo‘yalgan, pale — bo‘yalmagan holati. */
  const parts = (g: T.Group) => g.userData.parts as Solid[]
  const P = (g: T.Group, st: number, geo: T.BufferGeometry, mat: Mat, x = 0, y = 0, z = 0) => {
    const m = mesh(geo, mat, x, y, z, g)
    m.userData = { st, mat: m.material, pale: pale[mat] }
    parts(g).push(m)
    return m
  }
  const [b1, b2, b3, b4, b5, b6, b7, b8, b9, b10, b11] = blds
  {
    const c: Mat[] = ['anor', 'gold', 'turq', 'lapis', 'white', 'anor']
    ;[
      [-1.6, 0, 1],
      [0.6, 0, 1],
      [2.3, 0, 3],
      [-0.7, 2, 2],
      [1.4, 2, 2],
      [0.4, 4, 3],
    ].forEach(([x, y, s], i) => (P(b1, s, box(1.96, 1.96, 1.96), c[i], x, y, 0).rotation.y = i * 0.09 - 0.2))
    b1.scale.setScalar(1.3)
  }
  {
    for (const s of [-1, 1]) {
      P(b2, 1, box(2, 6, 2), 'sand2', s * 2.5)
      P(b2, 2, box(2.1, 1.2, 2.1), 'girih2', s * 2.5, 4.2)
      P(b2, 3, dome(1.05, 1.5), 'turq', s * 2.5, 6)
    }
    P(b2, 2, iwan(3.2, 4.8, 1.2), 'girih2', 0, 0, -0.6)
  }
  {
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 4; x++) P(b3, y + 1, iwan(1.7, 1.9, 1.8), (['turq', 'white', 'lapis'] as Mat[])[(x + y) % 3], x * 1.72 - 2.58, y * 1.9, -0.9)
    P(b3, 3, box(7.2, 0.4, 2.2), 'gold', 0, 5.7)
  }
  {
    ;(['turq', 'white', 'lapis', 'anor'] as Mat[]).forEach((c, k) =>
      P(
        b4,
        Math.max(1, k),
        new T.CylinderGeometry(2.4, 2.4, 3 + k * 1.1, 14, 1, false, (k * Math.PI) / 2, Math.PI / 2 - 0.05).translate(0, (3 + k * 1.1) / 2, 0),
        c,
      ),
    )
  }
  {
    for (let i = 0; i < 10; i++) P(b5, 1 + Math.floor(i / 3.4), box(0.68, 0.6 + i * 0.6, 2.6), i % 2 ? 'sky' : 'lapis', i * 0.68 - 3.06)
  }
  {
    P(b6, 1, box(7, 0.8, 3), 'sand2')
    P(
      b6,
      1,
      prism(
        [
          [-0.9, 0],
          [0.9, 0],
          [0, 3.6],
        ],
        1.6,
      ),
      'girih2',
      0,
      0.8,
    )
    P(b6, 2, box(7.4, 0.4, 1.2), 'gold', 0, 4.3)
    P(b6, 3, box(1.9, 1.9, 1.9), 'anor', -2.6, 4.7)
    P(b6, 3, new T.SphereGeometry(1.15, 24, 18), 'turq', 2.6, 5.85)
  }
  {
    P(b7, 1, box(6.4, 1.2, 6.4), 'girih')
    P(b7, 2, new T.ConeGeometry(4.2, 5.4, 4).rotateY(Math.PI / 4).translate(0, 2.7, 0), 'zig', 0, 1.2)
    P(b7, 3, new T.ConeGeometry(1.36, 1.75, 4).rotateY(Math.PI / 4).translate(0, 0.87, 0), 'gold', 0, 4.95)
    P(
      b7,
      3,
      prism(
        [
          [-1.1, 0],
          [1.1, 0],
          [0, 2],
        ],
        0.5,
      ),
      'turq',
      0,
      1.2,
      2.6,
    )
  }
  {
    P(
      b8,
      1,
      prism(
        [
          [-1.8, 0],
          [1.8, 0],
          [-1.8, 2.7],
        ],
        2.4,
      ),
      'anor',
    )
    P(b8, 1, box(2.7, 2.7, 2.4), 'girih2', -3.15)
    const q = P(b8, 3, new T.BoxGeometry(4.5, 4.5, 2.4), 'girih')
    const a = Math.atan2(-2.7, 3.6)
    q.position.set(1.35, 1.35 + 1.8, 0)
    q.position.x = 0 + Math.sin(-a) * 2.25
    q.position.y = 1.35 + Math.cos(a) * 2.25
    q.rotation.z = a
    P(b8, 2, box(3.6, 0.5, 3), 'white', 0, -0.02)
  }
  {
    P(b9, 1, cyl(3, 3, 1, 40), 'sand2')
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6
      P(b9, 1, cyl(0.24, 0.24, 2.8, 10), 'white', Math.cos(a) * 2.6, 1, Math.sin(a) * 2.6)
    }
    P(b9, 2, cyl(3, 3, 0.9, 40), 'girih', 0, 3.8)
    P(b9, 3, dome(2.8, 3.3), 'turq', 0, 4.7)
    P(b9, 3, cyl(0.05, 0.1, 1.1, 8), 'gold', 0, 8)
  }
  {
    P(b10, 1, cyl(1.9, 2.3, 1.2, 8), 'girih2')
    P(b10, 2, cyl(1.05, 1.6, 8.6, 28), 'spiral', 0, 1.2)
    P(b10, 3, cyl(1.7, 1.1, 0.9, 28), 'lapis', 0, 9.8)
    P(b10, 3, cyl(1.1, 1.1, 1, 16), 'white', 0, 10.7)
    P(b10, 3, dome(1.2, 1.7), 'turq', 0, 11.7)
  }
  {
    P(b11, 1, box(10, 3.6, 10), 'sand2')
    for (const a of [0, 1, 2, 3]) {
      const p = P(b11, 1, iwan(5, 5.4, 0.8), 'girih')
      p.rotation.y = (a * Math.PI) / 2
      p.position.set(Math.sin((a * Math.PI) / 2) * 4.7, 0, Math.cos((a * Math.PI) / 2) * 4.7)
    }
    for (const [x, z] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      P(b11, 2, cyl(0.6, 0.8, 9, 16), 'spiral', x * 5, 0, z * 5)
      P(b11, 2, dome(0.75, 1), 'turq', x * 5, 9, z * 5)
    }
    P(b11, 2, cyl(3.5, 3.5, 3, 48), 'girih', 0, 3.6)
    P(b11, 3, dome(3.7, 6, 28), 'turq', 0, 6.6)
    P(b11, 3, cyl(0.07, 0.14, 1.6, 8), 'gold', 0, 12.5)
  }
  const topOf = [8, 9.4, 7.6, 8, 8, 9.4, 8, 8.2, 10, 15.4, 14.4]
  const paint = (i: number) =>
    parts(blds[i]).forEach((m) => {
      m.material = m.userData.st <= stage[i] ? m.userData.mat : m.userData.pale
    })
  stage.forEach((_, i) => paint(i))

  /* qurilish krani va havozalar: hozirgi binoda */
  const crane = new T.Group()
  scene.add(crane)
  mesh(cyl(0.16, 0.22, 12, 6), 'wood', 0, 0, 0, crane)
  const jib = new T.Group()
  jib.position.y = 11.4
  crane.add(jib)
  mesh(new T.BoxGeometry(8, 0.22, 0.22), 'wood', 2.4, 0, 0, jib)
  mesh(new T.BoxGeometry(0.05, 3.6, 0.05), 'white', 5.6, -1.8, 0, jib)
  mesh(new T.BoxGeometry(1, 0.6, 0.7), 'turq', 5.6, -3.7, 0, jib)
  mesh(new T.BoxGeometry(1, 0.8, 0.8), 'sand', -1.3, -0.3, 0, jib)
  const moveCrane = () => {
    crane.visible = opts.now >= 0 && stage[opts.now] < 3
    if (!crane.visible) return
    const [r, d, y] = SPOT[opts.now]
    const [x, z] = pol(r ? r + 0.5 : 7, d - (r ? 17 : 45))
    crane.position.set(x, y, z)
  }

  /* ---------- ZIS maktabi, arqon maydoni va tajriba maydoni ---------- */
  const campus = createCampus()
  const field = createRopeField(),
    wheel = createWheel()
  {
    const k = 0.66
    campus.group.scale.setScalar(k)
    campus.group.position.set(-14.2 * k, 2.1 * k, 41.2)
    // hovliga ko‘tariladigan zina: asosiy darvoza va kirish yo‘lagi oldida
    for (let i = 0; i < 4; i++) mesh(box(13.4, 1.386 - i * 0.345, 0.5), 'sand2', 2.1, 0, 52.2 + i * 0.5)
    field.group.position.set(-21.3, -0.1, 38)
    field.group.rotation.y = 0.12
    wheel.group.position.set(22.6, -0.1, 37)
    wheel.group.rotation.y = 0.3
  }
  const spots: Record<Spot, { g: T.Group; at: [number, number, number] }> = {
    zis: { g: campus.group, at: [-0.4, 12.2, 39.6] },
    duel: { g: field.group, at: [-21.3, -1.6, 47.2] },
    lab: { g: wheel.group, at: [22.6, -1.6, 46.2] },
  }
  for (const id of SPOTS) {
    spots[id].g.userData.i = id
    scene.add(spots[id].g)
  }

  /* rasadxona oroli, bandargoh */
  {
    const g = new T.Group()
    g.position.set(-33, -2.4, -45)
    scene.add(g)
    mesh(cyl(8, 8.8, 2.6, 40), 'ground', 0, 0, 0, g)
    mesh(cyl(5, 5.2, 4.4, 40), 'sand2', 0, 2.6, 0, g)
    mesh(cyl(5.05, 5.05, 1.1, 40), 'girih', 0, 5.6, 0, g)
    mesh(cyl(4.4, 4.4, 0.6, 40), 'white', 0, 7, 0, g)
    mesh(new T.SphereGeometry(4.1, 36, 18, 0.5, Math.PI * 2 - 1, 0, Math.PI / 2), M({ color: 0x1c46b0, side: T.DoubleSide, roughness: 0.35 }), 0, 7.5, 0, g)
    const t = mesh(cyl(0.6, 0.85, 6.6, 18), 'gold', 0, 8.3, 0, g)
    t.rotation.z = 0.85
    t.rotation.y = 0.02
    g.rotation.y = 2.4
    for (let i = 0; i < 14; i++) {
      const k = 35 + i * 0.95,
        q = Math.hypot(33, 45)
      mesh(box(1.1, 0.5, 2), 'sand', (-33 / q) * k, -0.8, (-45 / q) * k).rotation.y = Math.atan2(-45, 33)
    }
  }
  const ships = (
    [
      ['sail', -43, 13],
      ['sailR', -43, 23],
      ['sailB', -36, 31],
    ] as [Mat, number, number][]
  ).map(([sm, x, z], i) => {
    const g = new T.Group()
    g.position.set(x, -2.3, z)
    g.rotation.y = -0.5 + i * 0.5
    scene.add(g)
    const hull = prism(
      [
        [-2.6, 1.5],
        [3, 1.7],
        [2, 0],
        [-1.9, 0],
      ],
      1.7,
    )
    mesh(hull, 'wood', 0, 0, 0, g)
    mesh(new T.BoxGeometry(5, 0.2, 1.9), 'sand2', 0.1, 1.55, 0, g)
    mesh(cyl(0.09, 0.12, 6.4, 8), 'wood', 0, 1.5, 0, g)
    const s = new T.Shape()
    s.moveTo(0, 0)
    s.quadraticCurveTo(3.4, 1.4, 0.1, 5.6)
    s.closePath()
    mesh(new T.ShapeGeometry(s, 16), sm, 0.15, 2.1, 0, g)
    const s2 = new T.Shape()
    s2.moveTo(0, 0)
    s2.lineTo(-2.2, 0.2)
    s2.lineTo(0, 4.4)
    mesh(new T.ShapeGeometry(s2), sm, -0.15, 2.2, 0, g)
    return g
  })
  mesh(box(9, 0.5, 2.2), 'wood', -34, -1.9, 18.6).rotation.y = 0.5
  /* qushlar */
  const birds = [...Array(7)].map((_, i) => {
    const s = new T.BufferGeometry()
    s.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, 1.1, 0.35, 0, 0, 0, 0.25, -1.1, 0.35, 0, 0, 0, -0.25], 3))
    s.computeVertexNormals()
    const m = new T.Mesh(s, new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }))
    m.userData = { a: i * 0.16 + (i % 3) * 0.05, r: 24 + (i % 3) * 2.4, y: 27 + (i % 4) * 1.2 }
    scene.add(m)
    return m
  })

  const lamps = [
    [0, 7, 27, 900],
    [-14, 9, 14, 900],
    [15, 9, 13, 900],
    [0, 15, 10, 700],
    [-27, 6, 6, 600],
    [27, 6, 5, 600],
    [3, 9, 54, 800],
  ].map(([x, y, z, p]) => {
    const l = new T.PointLight(0xffa64d, 0, 30, 2)
    l.position.set(x, y, z)
    l.userData.p = p * 0.55
    scene.add(l)
    return l
  })

  /* ---------- kamera ---------- */
  const HOME = { az: 0.3, el: 0.42, d: 150, x: 0, y: 4, z: 11 }
  let goal = { ...HOME },
    now = opts.calm ? { ...HOME } : { ...HOME, az: -0.75, el: 0.2, d: 210 },
    W = 1,
    H = 1,
    off = { x: 0, y: 0 }
  let open: Exclude<Place, 'home'> | null = null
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
    open !== null ? (phone() ? { x: 0, y: H * 0.31 } : { x: 220, y: 0 }) : phone() ? { x: 0, y: -H * 0.21 } : { x: -W * 0.19, y: H * 0.035 }
  const homeD = () => (phone() ? Math.max(170, 146 / Math.min(1, W / H)) : Math.max(158, (158 * 1.7) / Math.min(W / H, 1.7)) * Math.max(1, 1220 / W))
  const flyTo = (x: number, y: number, z: number, d: number, az: number) => {
    let k = az
    while (k - now.az > Math.PI) k -= 2 * Math.PI
    while (k - now.az < -Math.PI) k += 2 * Math.PI
    goal = { az: k, el: 0.4, d: phone() ? d * 2.1 : d, x, y, z }
  }
  const goHome = () => {
    goal = { ...HOME, d: homeD() }
  }

  /* sudrash va binoni bosish */
  let drag: { x: number; y: number; m: number } | null = null
  const falling: Solid[] = []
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
    // Maktab orqasiga o‘tilsa kamera ko‘tariladi: aks holda shahar ichiga kirib qoladi
    const behind = SPOTS.includes(open as Spot) ? Math.min(1.1, 0.16 + 0.85 * Math.max(0, 1 - Math.cos(goal.az))) : 0.16
    goal.el = Math.min(1.1, Math.max(behind, goal.el + dy * 0.004))
  })
  canvas.addEventListener('pointercancel', () => {
    drag = null
  })
  canvas.addEventListener('pointerup', (e) => {
    if (drag && drag.m < 6) {
      const box = canvas.getBoundingClientRect()
      v2.set(((e.clientX - box.left) / W) * 2 - 1, 1 - ((e.clientY - box.top) / H) * 2)
      ray.setFromCamera(v2, cam)
      const h = ray.intersectObjects([...blds, ...SPOTS.map((id) => spots[id].g)], true)[0]
      let o: T.Object3D | null = h?.object ?? null
      while (o && o.userData.i === undefined) o = o.parent
      if (o) opts.onPick(o.userData.i)
    }
    drag = null
  })

  /* ---------- kadr ---------- */
  let tick = 0,
    slow = 16,
    prev = 0
  let nk = opts.night ? 1 : 0,
    last = 0
  const v = new T.Vector3(),
    day = new T.Color(0xd6eff0),
    nig = new T.Color(0x2c4589),
    sunD = new T.Color(0xffe9c4),
    sunN = new T.Color(0x8fb4ff)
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
    nk += ((opts.night ? 1 : 0) - nk) * k
    uni.n.value = nk
    uni.f.value = now.d
    fog.near = now.d + 25
    fog.far = now.d * 2.5 + 20
    lamps.forEach((l) => {
      l.intensity = nk * l.userData.p
    })
    scene.background = null
    fog.color.lerpColors(day, nig, nk)
    sun.color.lerpColors(sunD, sunN, nk)
    sun.intensity = 2.9 - nk * 1.9
    hemi.intensity = 1.55 - nk * 0.95
    mats.win.emissiveIntensity = nk * 2.2
    mats.arc.emissive.setHex(0xffa040)
    mats.arc.emissiveMap = mats.arc.map
    mats.arc.emissiveIntensity = nk * 0.22
    mats.arc2.emissive.setHex(0xffa040)
    mats.arc2.emissiveIntensity = nk * 0.12
    const t = uni.t.value
    campus.update(t, nk)
    field.update(t, dt, opts.pull ?? 0, opts.calm)
    wheel.update(dt, opts.angle ?? null, opts.calm)
    jib.rotation.y = Math.sin(t * 0.35) * 0.9
    ships.forEach((s, i) => {
      s.position.y = -2.3 + Math.sin(t * 1.1 + i) * 0.14
      s.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.03
    })
    birds.forEach((b, i) => {
      const a = b.userData.a - t * 0.16
      b.position.set(Math.cos(a) * b.userData.r, b.userData.y + Math.sin(t + i) * 0.4, Math.sin(a) * b.userData.r)
      b.rotation.y = -a + Math.PI / 2 + 1.57
      b.scale.y = Math.sin(t * 7 + i) * 1.4
    })
    for (let i = falling.length; i--;) {
      const m = falling[i]
      m.userData.v += 42 * dt
      m.position.y -= m.userData.v * dt
      m.rotation.x += dt * 5
      if (m.position.y < m.userData.end) {
        scene.remove(m)
        m.geometry.dispose()
        falling.splice(i, 1)
      }
    }
    blds.forEach((g) =>
      parts(g).forEach((m) => {
        const p = m.userData.pop
        if (!p) return
        const q = (performance.now() - p) / 420
        if (q >= 1) {
          m.scale.setScalar(1)
          m.userData.pop = 0
        } else if (q > 0) m.scale.setScalar(1 + Math.sin(q * Math.PI) * 0.14)
      }),
    )
    R.shadowMap.needsUpdate = falling.length > 0 || tick++ % (slow > 45 ? 60 : 4) === 0
    R.render(scene, cam)
    /* sust qurilmada piksel zichligini tushiramiz */
    slow = slow * 0.95 + (ms - prev) * 0.05
    prev = ms
    if (slow > 30 && slow < 200 && dpr > 1 && tick > 60) {
      dpr = Math.max(1, dpr - 0.25)
      slow = 16
      tick = 0
      fit()
    }
    opts.pins().forEach((el, i) => {
      if (!el) return
      if (i < 11) {
        const g = blds[i].position
        v.set(g.x, g.y + topOf[i] + 0.4, g.z)
      } else v.fromArray(spots[SPOTS[i - 11]].at)
      v.project(cam)
      let px = ((v.x + 1) / 2) * W
      // Joy nomlari uzun: ekran chetida kesilib qolmasin
      if (i > 10 && open === null) px = Math.max(el.offsetWidth / 2 + 6, Math.min(W - el.offsetWidth / 2 - 6, px))
      el.style.transform = `translate(${px.toFixed(1)}px,${(((1 - v.y) / 2) * H).toFixed(1)}px)`
      el.style.zIndex = String(Math.round((1 - v.z) * 1e5))
    })
  }

  moveCrane()
  fit()
  const size = new ResizeObserver(() => {
    fit()
    if (open === null) goHome()
  })
  size.observe(canvas)
  goHome()
  if (opts.calm) now = { ...goal }
  {
    const o = wantOff()
    off = { ...o }
  }
  let seen = true
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    R.setAnimationLoop(seen ? frame : null)
  })
  io.observe(canvas)

  return {
    /** Kamerani binoga, orolchaga yoki umumiy ko‘rinishga olib boradi. */
    focus(id: Place) {
      if (id === 'home') {
        open = null
        goHome()
        return
      }
      open = id
      if (typeof id === 'number') {
        const g = blds[id].position,
          [r, d] = SPOT[id]
        flyTo(g.x, g.y + topOf[id] * 0.42, g.z, id === 10 ? 62 : 46, r ? ((d * Math.PI) / 180) * 0.8 + 0.12 : 0.5)
      } else if (id === 'zis') flyTo(1, 5, 42, 62, 0.34)
      else if (id === 'duel') flyTo(-21.3, 1.4, 38, 32, 0.12)
      else if (id === 'lab') flyTo(22.6, 6.2, 37, 50, 0.3)
      else if (id === 'oly') flyTo(-33, 3, -45, 62, -0.5)
      else flyTo(-39, 3, 22, 62, 1.15)
    },
    update(next: Partial<CityOptions>) {
      Object.assign(opts, next)
      moveCrane()
    },
    /** To‘g‘ri javob: binoga koshinlar yog‘adi, qavat to‘lsa u bo‘yaladi. */
    tile(i: number, to: number) {
      const base = blds[i].position
      if (!opts.calm)
        for (let k = 0; k < 22; k++) {
          const m = mesh(
            new T.BoxGeometry(0.55, 0.4, 0.4),
            one(['turq', 'lapis', 'white', 'gold']),
            base.x + (Math.random() - 0.5) * 5,
            base.y + topOf[i] + 7 + k * 0.55,
            base.z + (Math.random() - 0.5) * 5,
          )
          m.userData = { v: 0, end: base.y + topOf[i] * 0.55 }
          falling.push(m)
        }
      if (to === stage[i]) return
      stage[i] = to
      setTimeout(
        () => {
          paint(i)
          const t = performance.now()
          parts(blds[i])
            .filter((m) => m.userData.st === to)
            .forEach((m, k) => {
              m.userData.pop = t + k * 45
            })
          moveCrane()
        },
        opts.calm ? 0 : 620,
      )
    },
    /** Rasmga olish skripti uchun (scripts/city-shots.mjs). */
    parts: {
      T,
      scene,
      cam,
      R,
      blds,
      stage,
      paint,
      topOf,
      frame,
      crane,
      jump() {
        now = { ...goal }
        off = wantOff()
        nk = opts.night ? 1 : 0
      },
    },
    dispose() {
      R.setAnimationLoop(null)
      size.disconnect()
      io.disconnect()
      scene.traverse((o) => {
        if (!(o instanceof T.Mesh)) return
        o.geometry.dispose()
        for (const m of [o.material].flat() as T.MeshStandardMaterial[]) {
          m.map?.dispose()
          m.dispose()
        }
      })
      for (const m of [...Object.values(mats), ...Object.values(pale)]) {
        m.map?.dispose()
        m.dispose()
      }
      R.dispose()
    },
  }
}
