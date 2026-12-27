/** Arqon, jamoalar va ekranni ikkiga bo‘luvchi chegara. React’dan mustaqil: holat `set`, turtki `pull` orqali beriladi. */
export const GOAL = 5
type G2 = CanvasRenderingContext2D
type Shape = 't' | 's' | 'c' | 'h' | 'p'
type P2 = [number, number]

const PTS: Record<Exclude<Shape, 'c'>, P2[]> = {
  t: [[-0.62, 0], [0.62, 0], [0, -1.12]],
  s: [[-0.48, 0], [0.48, 0], [0.48, -0.96], [-0.48, -0.96]],
  h: Array.from({ length: 6 }, (_, i): P2 => [Math.cos((i * Math.PI) / 3 + 0.52) * 0.56, Math.sin((i * Math.PI) / 3 + 0.52) * 0.56 - 0.5]),
  p: [[-0.62, 0], [0.34, 0], [0.62, -0.86], [-0.34, -0.86]],
}
function shape(g: G2, k: Shape, s: number) {
  g.beginPath()
  if (k === 'c') g.arc(0, -s * 0.5, s * 0.52, 0, 7)
  else {
    const q = PTS[k].map(([a, b]): P2 => [a * s, b * s])
    g.moveTo((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2)
    for (let i = 1; i <= q.length; i++) {
      const a = q[i % q.length], b = q[(i + 1) % q.length]
      g.arcTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, s * 0.1)
    }
    g.closePath()
  }
  g.fill()
}

interface Man { x: number; y: number; s: number; k: Shape; col: string; line: string; dir: 1 | -1; lean: number; step: number; rope: number; mood: number; moving: number }
/** Bitta o‘yinchi. dir: −1 chapga, 1 o‘ngga tortadi. */
function man(g: G2, { x, y, s, k, col, line, dir, lean, step, rope, mood, moving }: Man) {
  const a = dir * (0.24 + lean), hx = x + Math.sin(a) * s * 0.1, hy = y - s * 0.42
  g.save()
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = line
  g.lineWidth = s * 0.1
  for (const q of [0, 1]) {
    const f = Math.sin(step + q * Math.PI) * s * 0.1, fx = x - dir * (q ? 0.5 : 0.1) * s + f
    const lift = Math.max(0, Math.cos(step + q * Math.PI)) * s * 0.06 * moving
    g.beginPath()
    g.moveTo(hx - dir * s * 0.1 + (q ? -1 : 1) * dir * s * 0.08, hy - s * 0.04)
    g.quadraticCurveTo((hx + fx) / 2 + dir * s * 0.08, (hy + y) / 2 - s * 0.02, fx, y - lift)
    g.lineTo(fx - dir * s * 0.14, y - lift)
    g.stroke()
  }
  g.translate(hx, hy)
  g.rotate(a)
  g.fillStyle = col
  shape(g, k, s)
  const ey = -s * (k === 't' ? 0.5 : 0.68), ex = -dir * s * 0.13
  for (const q of [-1, 1]) {
    g.fillStyle = '#fff'
    g.beginPath(); g.arc(ex + q * s * 0.13, ey, s * 0.1, 0, 7); g.fill()
    g.fillStyle = '#10231d'
    g.beginPath(); g.arc(ex + q * s * 0.13 - dir * s * 0.035, ey + s * 0.01, s * 0.05, 0, 7); g.fill()
  }
  g.strokeStyle = '#10231d'
  g.lineWidth = s * 0.045
  g.beginPath()
  if (mood > 0) g.arc(ex, ey + s * 0.15, s * 0.09, 0.15, Math.PI - 0.15)
  else { g.moveTo(ex - s * 0.07, ey + s * 0.2); g.lineTo(ex + s * 0.07, ey + s * 0.2) }
  g.stroke()
  g.restore()
  g.save()
  g.lineCap = 'round'
  g.strokeStyle = line
  g.lineWidth = s * 0.09
  const sx = hx + Math.sin(a) * s * 0.36 - dir * s * 0.1, sy = hy - s * 0.36
  for (const q of [0.34, 0.58]) { g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx - dir * s * 0.2, rope + s * 0.16, x - dir * s * q, rope); g.stroke() }
  g.restore()
}

export interface RopeOptions { calm: boolean; /** Chegaradan o‘ngdagi qatlam */ right: HTMLElement; tense?: () => boolean; onFrame?: (ms: number) => void }

export function createRope(cv: HTMLCanvasElement, opts: RopeOptions) {
  const g = cv.getContext('2d')!
  let W = 1, H = 1, pos = 0, kick = 0, x = 0, vx = 0, bend = 0, vb = 0, last = 0, raf = 0
  const fit = () => {
    W = cv.clientWidth || 1
    H = cv.clientHeight || 1
    const r = Math.min(devicePixelRatio, 2)
    cv.width = W * r
    cv.height = H * r
    g.setTransform(r, 0, 0, r, 0, 0)
  }
  const edge = (y: number) => W / 2 - x + Math.sin((y / H) * Math.PI * 1.9 + 0.5) * W * 0.035 - bend * Math.exp(-((y / H - 0.74) ** 2) / 0.018)
  const draw = (ms: number) => {
    const dt = Math.min(0.033, (ms - last) / 1000 || 0.016)
    last = ms
    const step = Math.min(W * 0.075, 110), target = pos * step
    if (kick) { vx += kick * step * 3.4; vb += kick * 520; kick = 0 }
    if (opts.calm) { x = target; bend = 0 }
    else {
      vx += ((target - x) * 46 - vx * 9) * dt
      x += vx * dt
      const tug = opts.tense?.() === false ? 0 : Math.sin(ms / 420) * 6 + Math.sin(ms / 170) * 2.4
      vb += ((tug - bend) * 120 - vb * 9) * dt
      bend += vb * dt
    }
    let p = `M${W + 2} -2L`
    for (let i = 0; i <= 40; i++) { const y = (H * i) / 40; p += `${edge(y).toFixed(1)} ${y.toFixed(1)} ` }
    opts.right.style.clipPath = `path("${p}L${W + 2} ${H + 2}Z")`

    g.clearRect(0, 0, W, H)
    const ph = W < 760, s = Math.min(H * 0.15, W * (ph ? 0.13 : 0.082)), gy = H * 0.885, ry = gy - s * 0.82
    // Yutayotgan jamoa arqonni o‘ziga tortadi, uning rangi esa raqib tomonga kengayadi
    const c = W / 2 + x * 0.72 + (pos ? bend : -bend), gap = s * (ph ? 1.12 : 1.5), lead = s * (ph ? 1.35 : 1.9), n = ph ? 2 : 3
    const L = c - lead - gap * (n - 0.3), R = c + lead + gap * (n - 0.3)
    g.strokeStyle = '#ffc928'
    g.lineWidth = Math.max(6, s * 0.1)
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(L - s, gy - 4)
    g.quadraticCurveTo(L - s * 0.6, ry + 6, L, ry)
    g.lineTo(c, ry + Math.abs(bend) * 0.12)
    g.lineTo(R, ry)
    g.quadraticCurveTo(R + s * 0.6, ry + 6, R + s, gy - 4)
    g.stroke()
    const st = x * 0.06 + (opts.calm ? 0 : Math.sin(ms / 420) * 0.3), le = Math.max(-0.12, Math.min(0.25, -bend * 0.006)), moving = Math.min(1, Math.abs(vx) / 40)
    const A: [Shape, string][] = [['t', '#ffc928'], ['s', '#fff'], ['c', '#7fd0ff']], B: [Shape, string][] = [['c', '#e8391f'], ['h', '#fff'], ['p', '#ffc928']]
    for (let i = n; i--; ) {
      man(g, { x: c - lead - gap * i, y: gy, s, k: A[i][0], col: A[i][1], line: '#fff', dir: -1, lean: le + i * 0.02, step: st + i, rope: ry, mood: pos <= 0 ? 1 : -1, moving })
      man(g, { x: c + lead + gap * i, y: gy, s, k: B[i][0], col: B[i][1], line: '#e8391f', dir: 1, lean: -le + i * 0.02, step: st + i + 2, rope: ry, mood: pos >= 0 ? 1 : -1, moving })
    }
    g.fillStyle = '#e23d28'
    poly(g, [[c - s * 0.09, ry - s * 0.05], [c + s * 0.09, ry - s * 0.05], [c + s * 0.16, ry + s * 0.5], [c, ry + s * 0.36], [c - s * 0.16, ry + s * 0.5]])
    opts.onFrame?.(ms)
  }
  const loop = (ms: number) => { raf = requestAnimationFrame(loop); draw(ms) }
  const size = new ResizeObserver(() => { fit(); draw(last) })
  size.observe(cv)
  const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(loop) })
  io.observe(cv)
  fit()
  return {
    /** Arqon holati: −5 chap jamoa g‘alabasi, +5 o‘ng jamoa g‘alabasi. */
    set(v: number) { const n = Math.max(-GOAL, Math.min(GOAL, v)); if (n !== pos) kick = Math.sign(n - pos); pos = n },
    dispose() { cancelAnimationFrame(raf); size.disconnect(); io.disconnect() },
  }
}
function poly(g: G2, p: P2[]) { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.fill() }
