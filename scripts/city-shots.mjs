// 3D shahardan rasmlar chizadi: 11 bino × 4 holat va bosh sahifaning zaxira rasmi (src/city/img).
// Shahar ko‘rinishi (src/city/scene.ts) o‘zgarsa qayta ishga tushiring:
//   npx vite --port 5199 &   keyin   node scripts/city-shots.mjs
// Playwright loyihaga kirmaydi, alohida o‘rnatilgan bo‘lishi kerak.
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)('playwright')
const out = new URL('../src/city/img/', import.meta.url)
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 })
await page.goto('http://localhost:5199/theme.js')
await page.setContent('<canvas id="c" style="width:720px;height:720px"></canvas>')
const save = (name, url) => writeFileSync(new URL(name, out), Buffer.from(url.split(',')[1], 'base64'))

const shots = await page.evaluate(async () => {
  const { createCity } = await import('http://localhost:5199/src/city/scene.ts')
  const c = document.getElementById('c')
  const make = (stages, night) => createCity(c, { stages, now: -1, night, calm: true, transparent: true, onPick() {}, pins: () => [] })
  const res = {}
  const city = make(Array(11).fill(0), false)
  const { T, scene, R, blds, paint, stage } = city.parts
  R.setAnimationLoop(null)
  R.setPixelRatio(1)
  R.setSize(720, 720, false)
  R.shadowMap.enabled = false
  scene.fog.near = 1e4
  scene.fog.far = 2e4
  const keep = new Set(blds)
  for (const o of scene.children) if (!o.isLight) o.visible = false
  const cam = new T.PerspectiveCamera(24, 1, 1, 900)
  for (let i = 0; i < 11; i++) {
    for (const b of keep) b.visible = b === blds[i]
    // Hamma holat bir xil masshtabda chiqsin: ramka to‘liq bitgan binodan olinadi
    stage[i] = 3
    paint(i)
    const box = new T.Box3().setFromObject(blds[i]), mid = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3())
    const az = blds[i].rotation.y + 0.5, el = 0.24
    const reach = Math.max(size.y * 1.06, Math.hypot(size.x, size.z) * 0.98), d = reach / 2 / Math.tan((12 * Math.PI) / 180) + Math.hypot(size.x, size.z) * 0.3
    cam.position.set(mid.x + Math.sin(az) * Math.cos(el) * d, mid.y + Math.sin(el) * d, mid.z + Math.cos(az) * Math.cos(el) * d)
    cam.lookAt(mid)
    for (let s = 0; s < 4; s++) {
      stage[i] = s
      paint(i)
      R.render(scene, cam)
      res[`b${i + 1}-${s}.webp`] = c.toDataURL('image/webp', 0.86)
    }
  }
  city.dispose()
  return res
})
for (const [name, url] of Object.entries(shots)) save(name, url)

// Ekranni to‘liq qoplaydi: kompyuter uchun yotiq, telefon uchun tik rasm
for (const [w, h, end] of [[1400, 740, ''], [430, 860, '-phone']]) for (const night of [false, true]) {
  await page.setContent(`<canvas id="c" style="width:${w}px;height:${h}px"></canvas>`)
  const url = await page.evaluate(async (night) => {
    const { createCity } = await import('http://localhost:5199/src/city/scene.ts')
    const c = document.getElementById('c')
    const city = createCity(c, { stages: Array(11).fill(1), now: -1, night, calm: true, transparent: true, onPick() {}, pins: () => [] })
    city.parts.R.setAnimationLoop(null)
    if (c.clientWidth < 900) { city.parts.R.setPixelRatio(1.75); city.parts.R.setSize(c.clientWidth, c.clientHeight, false) }
    city.parts.jump()
    city.parts.frame(16)
    const url = c.toDataURL('image/webp', 0.8)
    city.dispose()
    return url
  }, night)
  save(`city-${night ? 'night' : 'day'}${end}.webp`, url)
}
await browser.close()
