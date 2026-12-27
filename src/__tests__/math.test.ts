import { expect, test } from 'vitest'
import { renderMath } from '../components/MathText'

test('dollar belgisi matnda ham, formula ichida ham chiqadi', () => {
  expect(renderMath('narxi 5 \\$')).toBe('narxi 5 $')
  const html = renderMath('narxi $7500\\$$ dan')
  expect(html).toContain('class="katex"')
  expect(html).not.toContain('katex-error')
})
