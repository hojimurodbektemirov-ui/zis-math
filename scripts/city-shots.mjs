// Bosh sahifaning zaxira rasmini 3D sahnadan chizadi (src/city/img/city-*.webp): bo‘sh orol va maktab.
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
const save = (name, url) => writeFileSync(new URL(name, out), Buffer.from(url.split(',')[1], 'base64'))

// Ekranni to‘liq qoplaydi: kompyuter uchun yotiq, telefon uchun tik rasm
for (const [w, h, end] of [[1400, 740, ''], [430, 860, '-phone']]) for (const night of [false, true]) {
  await page.setContent(`<canvas id="c" style="width:${w}px;height:${h}px"></canvas>`)
  const url = await page.evaluate(async (night) => {
    const { createCity } = await import('http://localhost:5199/src/city/scene.ts')
    const c = document.getElementById('c')
    const city = createCity(c, { xp: 0, built: {}, paint: '', night, calm: true, transparent: true, onPick() {}, pins: () => ({ zis: null, ask: null }) })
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
