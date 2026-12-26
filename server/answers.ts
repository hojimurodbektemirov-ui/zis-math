/**
 * Yozma javobni tekshirish. Dastur faqat son yoki sonlar ro‘yxatidan iborat javoblarni o‘zi baholaydi:
 * 0,75 bilan 3/4 yoki 2√3 bilan √12 bir xil hisoblanadi. Ifoda, isbot, chizma va oraliqlar baholanmaydi —
 * ular “Masalalar to‘plami”da kitob javobi bilan solishtiriladi.
 */

/** LaTeX yoki o‘quvchi yozuvini bitta oddiy ko‘rinishga keltiradi: 1\tfrac{1}{2} → (1+(1)/(2)) */
function plain(src: string): string {
  let s = src.replace(/\\left|\\right|\\[bB]igg?[lr]?|\\displaystyle|\\[,;! ]/g, '').replace(/\{,\}/g, '.').replace(/\^\{?\\circ\}?/g, '').replace(/\\%/g, '')
  const group = String.raw`\{((?:[^{}]|\{[^{}]*\})*)\}`
  for (let i = 0; i < 6 && /\\[dt]?frac|\\sqrt|\^\{/.test(s); i++) {
    s = s.replace(new RegExp(String.raw`(\d+)\\[dt]?frac${group}${group}`, 'g'), '($1+($2)/($3))')
      .replace(new RegExp(String.raw`\\[dt]?frac${group}${group}`, 'g'), '(($1)/($2))')
      .replace(new RegExp(String.raw`\\sqrt\[(\d+)\]${group}`, 'g'), 'r$1($2)')
      .replace(new RegExp(String.raw`\\sqrt${group}`, 'g'), '√($1)')
      .replace(new RegExp(String.raw`\^${group}`, 'g'), '^($1)')
  }
  return s.replace(/\\cdot|\\times|[×·⋅]/g, '*').replace(/\\?pi/gi, 'π').replace(/\\pm|\+-|\+\/-/g, '±').replace(/sqrt|ildiz/gi, '√')
    .replace(/[−–—]/g, '-').replace(/:/g, '/').replace(/[°%$]/g, '').replace(/(\d),(\d|\()/g, '$1.$2')
    .replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, '($1+$2/$3)').trim()
}

/** Sonli ifodani hisoblaydi. Tushunilmasa null: harf, qavs yoki belgi noto‘g‘ri */
function evaluate(src: string): number | null {
  const s = src.replace(/\s+/g, '')
  let i = 0
  const fail = () => { throw new Error('tushunilmadi') }
  const inner = () => { if (s[i] !== '(') return power(); i++; const v = sum(); if (s[i] !== ')') fail(); i++; return v }
  const root = (v: number, n: number) => (v < 0 && n % 2 ? -((-v) ** (1 / n)) : v < 0 ? fail() as never : v ** (1 / n))
  const atom = (): number => {
    if (s[i] === '(') return inner()
    if (s[i] === 'π') { i++; return Math.PI }
    if (s[i] === '√') { i++; return root(inner(), 2) }
    const r = /^r(\d+)/.exec(s.slice(i))
    if (r) { i += r[0].length; return root(inner(), Number(r[1])) }
    const n = /^\d+(?:\.(\d*)\((\d+)\)|\.\d+)?/.exec(s.slice(i))
    if (!n) return fail() as never
    i += n[0].length
    if (!n[2]) return Number(n[0])
    // davriy kasr: 0,1(6)
    const [whole] = n[0].split('.')
    return Number(whole) + (Number(n[1] + n[2]) - Number(n[1] || 0)) / (10 ** n[1].length * (10 ** n[2].length - 1))
  }
  const power = (): number => {
    const v = atom()
    if (s[i] !== '^') return v
    i++
    const sign = s[i] === '-' ? (i++, -1) : 1
    return v ** (sign * power())
  }
  const product = (): number => {
    let v = power()
    for (;;) {
      if (s[i] === '*') { i++; v *= power() }
      else if (s[i] === '/') { i++; v /= power() }
      else if (i < s.length && /[(π√r]/.test(s[i])) v *= power() // 2√3, 3π
      else return v
    }
  }
  const sum = (): number => {
    let v = 0
    let sign = 1
    if (s[i] === '-') { sign = -1; i++ } else if (s[i] === '+') i++
    for (;;) {
      v += sign * product()
      if (s[i] === '+') sign = 1
      else if (s[i] === '-') sign = -1
      else return v
      i++
    }
  }
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? v : null } catch { return null }
}

/** “x=2; -3”, “±√5”, “2 va 3” → sonlar. Bittasi ham tushunilmasa null */
export function numbers(src: string): number[] | null {
  const parts = plain(src).replace(/[a-z]\d?\s*=/gi, '').split(/;|,\s|\s(?:va|yoki)\s/).map((p) => p.trim()).filter(Boolean)
  const out: number[] = []
  for (const p of parts) {
    for (const v of p.includes('±') ? [p.replace('±', '+'), p.replace('±', '-')] : [p]) {
      const n = evaluate(v)
      if (n === null) return null
      out.push(n)
    }
  }
  return out.length && out.length <= 12 ? out.sort((a, b) => a - b) : null
}

const yesNo = (s: string) => /^(ha|yo['‘’`ʻ]?q)[.!]?$/i.exec(s.trim())?.[1][0].toLowerCase() ?? null

/** Kitobdagi javob: sonlar va birlik (“$12$ cm” → [12], “cm”). Dastur baholay olmaydigan javob uchun null */
export function readKey(key: string): { values: number[] | null; yes: string | null; unit: string } | null {
  const yes = yesNo(key)
  if (yes) return { values: null, yes, unit: '' }
  // “$x=2$ yoki $x=5$” → bitta ro‘yxat; noma’lum bittadan ko‘p bo‘lsa, qaysi son qaysisiniki ekani noaniq
  const flat = key.trim().replace(/\$\s*(?:va|yoki|;|,)\s*\$/g, ';')
  const names = new Set([...flat.matchAll(/([a-z])(?:_\{?\d\}?)?\s*=/gi)].map((x) => x[1]))
  const m = names.size > 1 ? null : /^\$([^$]+)\$\s*((?:[a-z‘’'/ -]|\$\\text\{[a-z]+\}\^\{?\d\}?\$){0,24})\.?$/i.exec(flat.replace(/[a-z](?:_\{?\d\}?)?\s*=/gi, ''))
  if (!m || /\b(va|yoki|da|dan|uchun|ort\w+|kamay\w+|oldin|keyin|ko‘tarilgan)\b/.test(m[2]) || /[()[\]]\s*;|;[^;]*[)\]]\s*$|\\(ne|le|ge|in|infty|text|mathbb)|<|>|\.\.\./.test(m[1])) return null
  if (/[a-zA-Z]/.test(plain(m[1]).replace(/r\d/g, ''))) return null
  const values = numbers(m[1])
  const unit = m[2].trim() || (/\\%/.test(m[1]) ? '%' : /\\circ/.test(m[1]) ? '°' : '')
  return values && { values, yes: null, unit }
}

/** Javob son bo‘lsa ham, savol yozuv shaklini so‘rasa (qisqartiring, yaxlitlang), son tengligi yetarli emas */
const SHAPE = /qisqartiring|ko‘rinishi|ko‘paytuvchilar|yaxlitla|kasrga aylantir|standart|ildiz ostidan|ildiz ostiga|maxraj|irratsionallik|soddalashtir|isbotla|asosla|tushuntir|chizing|yasang|xato/i
export const isAuto = (body: string, key: string) => !SHAPE.test(body) && readKey(key) !== null

/** null — yozuvni o‘qib bo‘lmadi, xato deb hisoblanmaydi */
export function checkTyped(typed: string, key: string): boolean | null {
  const k = readKey(key)
  if (!k) return null
  if (k.yes) { const y = yesNo(typed); return y ? y === k.yes : null }
  const clean = k.unit && k.unit !== '%' && k.unit !== '°' ? typed.replace(/(\d|\))\s*[a-z‘’' /]+[²³]?\s*$/i, '$1') : typed
  const v = numbers(clean)
  return v && (v.length === k.values!.length && v.every((x, i) => Math.abs(x - k.values![i]) <= 1e-9 * Math.max(1, Math.abs(x))))
}
