import katex from 'katex'
import { useMemo } from 'react'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

const cache = new Map<string, string>()
function tex(src: string, display: boolean) {
  const k = (display ? 'D' : 'I') + src
  let out = cache.get(k)
  if (!out) {
    out = katex.renderToString(src, { displayMode: display, throwOnError: false, strict: false })
    cache.set(k, out)
  }
  return out
}

/** Matn ichidagi $...$ (qatordagi) va $$...$$ (alohida) formulalarni KaTeX bilan chizadi. */
export function renderMath(text: string): string {
  const parts = text.replace(/\\\$/g, '\u0000').split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g)
  return parts
    .map((p) => {
      // Formula ichidagi dollar belgisi KaTeX uchun \$ holida qoladi
      const src = p.replace(/\u0000/g, '\\$')
      if (p.startsWith('$$') && p.endsWith('$$') && p.length > 4) return tex(src.slice(2, -2), true)
      if (p.startsWith('$') && p.endsWith('$') && p.length > 2) return tex(src.slice(1, -1), false)
      return esc(p).replace(/\u0000/g, '$')
    })
    .join('')
}

export function MathText({ text, as: Tag = 'span', className }: { text: string; as?: 'span' | 'p' | 'div' | 'li'; className?: string }) {
  const html = useMemo(() => renderMath(text), [text])
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
