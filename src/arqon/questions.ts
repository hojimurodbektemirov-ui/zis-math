import type { Rng, T } from '../lib/types'
import { int, pick, shuffle } from '../lib/rng'

/** Arqon tortish uchun tez savollar: og‘zaki yechiladi, javobi bitta butun son. Har biri o‘z darsiga bog‘langan. */
export interface Quick { text: T; answer: number; lesson: string; /** Shu savolga xos xato, masalan ishorani adashtirish */ slip?: number }
export interface Asked extends Quick { options: number[] }
type Make = (r: Rng) => Quick
const q = (text: T, answer: number, lesson: string, slip?: number): Quick => ({ text, answer, lesson, slip })
const sub: Record<number, string> = { 2: '₂', 3: '₃', 5: '₅' }
const sup: Record<number, string> = { 1: '¹', 2: '²', 3: '³' }

export const levels: { id: string; make: Make[] }[] = [
  { id: '1–2', make: [
    (r) => { const a = int(r, 2, 9), b = int(r, 1, 10 - a); return q(`${a} + ${b}`, a + b, 'g1-add-10') },
    (r) => { const a = int(r, 4, 10), b = int(r, 1, a - 1); return q(`${a} − ${b}`, a - b, 'g1-add-10') },
    (r) => { const a = int(r, 1, 9); return q(`${a} + ? = 10`, 10 - a, 'g1-add-10') },
    (r) => { const a = int(r, 14, 58), b = int(r, 12, 39); return q(`${a} + ${b}`, a + b, 'g2-add-100') },
    (r) => { const a = int(r, 2, 5), b = int(r, 2, 9); return q(`${a} × ${b}`, a * b, 'g2-mult-2-5') },
  ] },
  { id: '3–4', make: [
    (r) => { const a = int(r, 6, 9), b = int(r, 3, 9); return q(`${a} × ${b}`, a * b, 'g3-mult-6-9') },
    (r) => { const a = int(r, 6, 9), b = int(r, 3, 9); return q(`${a * b} : ${a}`, b, 'g3-mult-6-9') },
    (r) => { const a = int(r, 3, 12), b = int(r, 2, 9); return q(`2 · (${a} + ${b})`, 2 * (a + b), 'g3-perimeter') },
    (r) => { const a = int(r, 12, 34), b = int(r, 3, 9); return q(`${a} × ${b}`, a * b, 'g4-multidigit') },
    (r) => { const [n, d] = pick(r, [[1, 2], [1, 4], [3, 4], [2, 3], [1, 3]]), k = int(r, 2, 6); return q(`${k * d} · ${n}/${d}`, k * n, 'g4-fractions') },
  ] },
  { id: '5–6', make: [
    (r) => { const p = pick(r, [10, 20, 25, 50]), n = int(r, 2, 12) * 20; return q(`${p}% · ${n}`, (n * p) / 100, 'g6-proportion') },
    (r) => { const a = int(r, 3, 12), b = int(r, 4, 15); return q(`${a} − ${a + b}`, -b, 'g6-integers', b) },
    (r) => { const a = int(r, 3, 9), b = int(r, 2, 9); return q(`−${a} · (−${b})`, a * b, 'g6-integers', -a * b) },
    (r) => { const g = int(r, 2, 7), [x, y] = pick(r, [[2, 3], [3, 4], [3, 5], [4, 5]]); return q({ uz: `EKUB (${g * x}; ${g * y})`, ru: `НОД (${g * x}; ${g * y})`, en: `GCD (${g * x}, ${g * y})` }, g, 'g6-gcd-lcm') },
    (r) => { const a = pick(r, [2, 3, 4, 5]), b = int(r, 2, 9), k = int(r, 2, 6); return q(`${a} : ${b} = ${a * k} : ?`, b * k, 'g6-proportion') },
  ] },
  { id: '7–9', make: [
    (r) => { const m = int(r, 2, 7), x = int(r, 2, 9), b = int(r, 1, 9); return q(`${m}x + ${b} = ${m * x + b}`, x, 'a7-linear') },
    (r) => { const a = int(r, 6, 15); return q(`√${a * a}`, a, 'a8-sqrt') },
    (r) => { const [a, b, c] = pick(r, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]); return q(`√(${a}² + ${b}²)`, c, 'g8-pythagoras') },
    (r) => { const a = int(r, 3, 8) * 10; return q(`${a + 1} · ${a - 1}`, a * a - 1, 'a7-formulas') },
    (r) => { const a = int(r, 25, 80), b = int(r, 25, 80); return q(`180° − ${a}° − ${b}°`, 180 - a - b, 'g7-triangle-angles') },
  ] },
  { id: '10–11', make: [
    (r) => { const b = pick(r, [2, 3, 5]), k = int(r, 2, 4); return q(`log${sub[b]} ${b ** k}`, k, 'a10-logarithms') },
    (r) => { const a = int(r, 2, 6), x = int(r, 1, 4); return q(`(${a}x²)′, x = ${x}`, 2 * a * x, 'a11-derivative') },
    (r) => { const k = int(r, 1, 3), c = pick(r, [2, 4, 6]); return q(`∫₀${sup[k]} ${c}x dx`, (c / 2) * k * k, 'a11-integral') },
    (r) => { const k = pick(r, [2, 4, 6, 8]); return q(`${k} · sin 30°`, k / 2, 'a10-trig') },
    (r) => { const a = int(r, 2, 6); return q({ uz: `Kub, a = ${a}. V = ?`, ru: `Куб, a = ${a}. V = ?`, en: `Cube, a = ${a}. V = ?` }, a ** 3, 'g10-solids') },
  ] },
]

/** Sinf raqamiga mos savollar to‘plami. */
export const levelOf = (grade: number) => levels.find((l) => grade <= Number(l.id.split('–')[1]))?.id ?? levels[levels.length - 1].id

/** To‘rtta turli variant: to‘g‘ri javob va unga yaqin sonlar. Manfiy javob faqat manfiy savolda uchraydi. */
export function ask(level: string, rng: Rng = Math.random, not?: string): Asked {
  const make = levels.find((l) => l.id === level)!.make
  let it = pick(rng, make)(rng)
  for (let i = 0; i < 5 && not !== undefined && JSON.stringify(it.text) === not; i++) it = pick(rng, make)(rng)
  const a = it.answer, spread = Math.max(4, Math.min(12, Math.round(Math.abs(a) * 0.2)))
  const near = Array.from({ length: spread * 2 + 1 }, (_, i) => a - spread + i).filter((v) => v !== a && (a < 0 ? v < spread : v >= 0))
  // Eng ko‘p uchraydigan xato (o‘nlik yoki ishora) variantlarda bo‘lsin
  const slip = it.slip !== undefined ? [it.slip] : Math.abs(a) > 12 ? [a + pick(rng, [-10, 10])] : []
  const rest = shuffle(rng, near).filter((v) => !slip.includes(v)).slice(0, 3 - slip.length)
  return { ...it, options: shuffle(rng, [a, ...slip, ...rest]) }
}
