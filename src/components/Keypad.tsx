import { useLang } from '../lib/i18n'

/** Javob uchun ekrandagi matematik klaviatura (Scrolltide “Noemi Keys” g‘oyasi: bosiladigan 3D tugmalar).
 *  Faqat tekshiruvchi qabul qiladigan belgilar: raqam, vergul, kasr chizig‘i, minus va aralash son uchun bo‘sh joy. */
const KEYS = ['7', '8', '9', '/', '4', '5', '6', ',', '1', '2', '3', '−', '0', '␣', '⌫', 'C'] as const

export function Keypad({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const { t } = useLang()
  const press = (k: (typeof KEYS)[number]) => {
    if (k === '⌫') return onChange(value.slice(0, -1))
    if (k === 'C') return onChange('')
    if (k === '␣') return onChange(value.endsWith(' ') || !value ? value : value + ' ')
    onChange(value + (k === '−' ? '-' : k))
  }
  const label: Partial<Record<(typeof KEYS)[number], string>> = { '⌫': t('keyBack'), C: t('keyClear'), '␣': t('keySpace'), '/': t('keyFrac'), '−': t('keyMinus'), ',': t('keyComma') }
  return (
    <div className="keypad" role="group" aria-label={t('keypad')}>
      {KEYS.map((k) => (
        <button key={k} type="button" className={`key${/\d/.test(k) ? '' : ' key-op'}`} disabled={disabled}
          aria-label={label[k] ?? k} onMouseDown={(e) => e.preventDefault()} onClick={() => press(k)}>
          {k === '␣' ? <span aria-hidden>a b/c</span> : k}
        </button>
      ))}
    </div>
  )
}
