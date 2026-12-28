import * as T from 'three'

/** Shahar binolari uchun umumiy materiallar va shakllar. */
export type P2 = [number, number]
export const mat = (color: T.ColorRepresentation, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...o })

/** Buxoro gumbazi: aylanish jismi, xohlasangiz qovurg‘ali. */
export const dome = (r: number, h: number, ribs = 0) => {
  const pts: T.Vector2[] = []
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
export const box = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d).translate(0, h / 2, 0)
export const cyl = (r1: number, r2: number, h: number, n = 28) => new T.CylinderGeometry(r1, r2, h, n).translate(0, h / 2, 0)
export const prism = (pts: P2[], d: number) => {
  const s = new T.Shape()
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
}
/** Peshtoq: ravoqli old devor. */
export const iwan = (w: number, h: number, d: number) => {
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
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5, uv.getY(i) / 5)
  return g
}
type G2 = CanvasRenderingContext2D
export const texture = (w: number, h: number, draw: (g: G2, w: number, h: number) => void, rx = 1, ry = 1) => {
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
  g.fill()
}
/** Girih: sakkiz qirrali yulduzli koshin. */
export const girih = (bg: string, a: string, b: string, c: string) => (g: G2, w: number) => {
  g.fillStyle = bg
  g.fillRect(0, 0, w, w)
  const corners = [[0, 0], [w, 0], [0, w], [w, w]]
  g.fillStyle = a
  for (const [x, y] of corners) star(g, x, y, w * 0.4, w * 0.3)
  star(g, w / 2, w / 2, w * 0.46, w * 0.34)
  g.fillStyle = b
  star(g, w / 2, w / 2, w * 0.3, w * 0.22)
  for (const [x, y] of corners) star(g, x, y, w * 0.22, w * 0.16)
  g.fillStyle = c
  star(g, w / 2, w / 2, w * 0.13, w * 0.09)
}
