import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../lib/i18n'
import { isCalm, useTheme } from '../lib/theme'
import { createRope } from './rope'
import './arqon.css'

/** Bosh sahifadagi arqon bo‘limi: bellashuv ekranining o‘zi, faqat taklif matni bilan. */
export function RopeBand() {
  const { t } = useLang()
  const theme = useTheme()
  const cv = useRef<HTMLCanvasElement>(null)
  const side = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const r = createRope(cv.current!, { calm: isCalm(theme), right: side.current! })
    return () => r.dispose()
  }, [theme])
  const face = (right: boolean) => (
    <div className="wrap">
      <h2 id={right ? undefined : 'rope-h'}>{t('duelHome')}</h2>
      <p>{t('duelHomeLead')}</p>
    </div>
  )
  return (
    <section className="rope-band" aria-labelledby="rope-h">
      <div className="rg-field">{face(false)}</div>
      <div className="rg-field is-r" ref={side} aria-hidden>{face(true)}</div>
      <canvas ref={cv} aria-hidden />
      <div className="wrap rope-go"><Link to="/bellashuv" className="rg-go">{t('duelStart')}</Link></div>
    </section>
  )
}
