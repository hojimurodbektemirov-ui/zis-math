import { randomInt } from 'node:crypto'

/** Foydalanuvchiga ko‘rsatiladigan xato. Matni nima bo‘lgani va nima qilish kerakligini aytadi. */
export class AppError extends Error {
  status: number
  code: string
  extra?: Record<string, unknown>
  constructor(status: number, code: string, message: string, extra?: Record<string, unknown>) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}
export const bad = (message: string, code = 'bad_request') => new AppError(400, code, message)
export const forbidden = (message = 'Bu sahifa uchun ruxsatingiz yo‘q.') => new AppError(403, 'forbidden', message)
export const notFound = (message = 'Topilmadi.') => new AppError(404, 'not_found', message)

/** Kriptografik tasodif bilan aralashtirish: variantni oldindan taxmin qilib bo‘lmaydi. */
export function shuffled<T>(a: readonly T[]): T[] {
  const r = a.slice()
  for (let i = r.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
export const newPerm = (n = 4) => shuffled(Array.from({ length: n }, (_, i) => i)).join('')
/** Asl variant indeksining ekrandagi o‘rni */
export const shownIndex = (perm: string, original: number) => perm.indexOf(String(original))
export const permute = <T>(perm: string, options: T[]) => [...perm].map((i) => options[Number(i)])

/* ---------- so‘rov tanasini tekshirish ---------- */
export type Body = Record<string, unknown>
export const asBody = (b: unknown): Body => {
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw bad('So‘rov noto‘g‘ri tuzilgan.')
  return b as Body
}
export function str(b: Body, key: string, label: string, max = 200, min = 1): string {
  const v = b[key]
  if (typeof v !== 'string' || v.trim().length < min) throw bad(min > 1 ? `${label}: kamida ${min} ta belgi yozing.` : `${label} yozilmagan.`)
  if (v.length > max) throw bad(`${label} ${max} belgidan oshmasin.`)
  return v.trim()
}
export function int(b: Body, key: string, label: string, min: number, max: number): number {
  const v = b[key]
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) throw bad(`${label} ${min} dan ${max} gacha butun son bo‘lsin.`)
  return v
}
export function oneOf<T extends string>(b: Body, key: string, label: string, values: readonly T[]): T {
  if (!values.includes(b[key] as T)) throw bad(`${label} noto‘g‘ri tanlangan.`)
  return b[key] as T
}
export function strings(b: Body, key: string, label: string, max = 100): string[] {
  const v = b[key]
  if (!Array.isArray(v) || !v.length || v.length > max || v.some((x) => typeof x !== 'string')) throw bad(`${label} tanlanmagan.`)
  return [...new Set(v as string[])]
}
export const idParam = (p: unknown, key = 'id'): number => {
  const n = Number((p as Record<string, string>)[key])
  if (!Number.isSafeInteger(n) || n < 1) throw notFound()
  return n
}
export const DAY = 86_400_000
