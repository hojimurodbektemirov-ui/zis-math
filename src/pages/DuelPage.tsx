import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Duel } from '../arqon/Duel'
import { useLang } from '../lib/i18n'

/** Bellashuv: arqon tortish. Maktab versiyasida ostida ustoz bergan kod bilan musobaqaga kirish bor. */
export function DuelPage() {
  const { t } = useLang()
  const nav = useNavigate()
  const [code, setCode] = useState('')
  return (
    <>
      <Duel />
      {import.meta.env.VITE_SCHOOL && (
        <section className="code-band sec tone" style={{ '--bg': 'var(--rope-ink)', '--fg': 'var(--rope)' } as React.CSSProperties}>
          <div className="wrap">
            <h2>{t('duelCodeTitle')}</h2>
            <form className="code-form" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) nav(`/maktab?kod=${code}`) }}>
              <label htmlFor="kod">{t('duelCode')}</label>
              <div>
                <input id="kod" inputMode="numeric" autoComplete="off" maxLength={6} placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
                <button className="btn btn-fg" disabled={code.length !== 6}>{t('duelJoin')}</button>
              </div>
            </form>
          </div>
        </section>
      )}
    </>
  )
}
