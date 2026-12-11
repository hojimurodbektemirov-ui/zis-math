import { useLang } from '../lib/i18n'
import { setTheme, THEMES, useTheme, type Theme } from '../lib/theme'

const icons: Record<Theme, React.ReactNode> = {
  light: <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></svg>,
  eye: <svg viewBox="0 0 24 24" aria-hidden><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></svg>,
  dark: <svg viewBox="0 0 24 24" aria-hidden><path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" /></svg>,
}

export function ThemeSwitch() {
  const { t } = useLang()
  const cur = useTheme()
  const label = { light: t('themeLight'), eye: t('themeEye'), dark: t('themeDark') }
  return (
    <div className="theme-switch" role="radiogroup" aria-label={t('themeLabel')}>
      {THEMES.map((th) => (
        <button key={th} type="button" role="radio" aria-checked={cur === th} title={label[th]} aria-label={label[th]} onClick={() => setTheme(th)}>
          {icons[th]}
        </button>
      ))}
    </div>
  )
}
