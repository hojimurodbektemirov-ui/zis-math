import { useState } from 'react'
import { Field, useForm } from './ui'

export function TypedAnswer({ unit, once, onSend }: { unit?: string; once?: boolean; onSend: (typed: string) => Promise<void> }) {
  const [v, setV] = useState('')
  const f = useForm(async () => { if (!v.trim()) throw new Error('Avval javobni yozing.'); await onSend(v.trim()) })
  return (
    <form className="s-answer" onSubmit={f.onSubmit} noValidate>
      <Field label={unit ? `Javob, ${unit}` : 'Javob'} error={f.error} hint={`Masalan: 0,75 yoki 3/4, 1 1/2, 2√3. Bir nechta javob orasiga ; qo‘ying.${once ? ' Bir marta javob berasiz.' : ''}`}>
        <input className="text-input" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={100} value={v} onChange={(e) => { setV(e.target.value); f.setError('') }} />
      </Field>
      <div className="s-actions">
        <button type="button" className="btn btn-quiet" aria-label="Ildiz belgisini qo‘shish" onClick={() => setV(v + '√')}>√</button>
        <button type="button" className="btn btn-quiet" aria-label="Pi sonini qo‘shish" onClick={() => setV(v + 'π')}>π</button>
        <button className="btn btn-primary" disabled={f.busy}>{once ? 'Javobni topshirish' : 'Javobni tekshirish'}</button>
      </div>
    </form>
  )
}
