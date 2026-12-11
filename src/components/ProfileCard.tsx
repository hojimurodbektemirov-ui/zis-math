import { useId, useState } from 'react'
import { useLang } from '../lib/i18n'
import { saveProfile, useProgress } from '../lib/progress'

const EMOJIS = ['🦉', '🦊', '🐼', '🐯', '🦁', '🐸', '🐧', '🦄', '🐙', '🚀', '⭐', '🧠']
const COLORS = ['#8f1d45', '#4a1027', '#e9b949', '#c2410c', '#2563eb', '#7c3aed']

/** Kahoot uslubidagi emoji-avatar va ism (ProStudent’dan). Ism sertifikatga yoziladi. */
export function Avatar({ emoji, color, size = 56 }: { emoji: string; color: string; size?: number }) {
  return <span className="avatar-emoji" style={{ width: size, height: size, background: color, fontSize: size * 0.52 }} aria-hidden>{emoji}</span>
}

export function ProfileCard() {
  const { t } = useLang()
  const p = useProgress()
  const [name, setName] = useState(p.profile.name)
  const id = useId()
  const save = (patch: Partial<typeof p.profile>) => saveProfile({ ...p.profile, ...patch })
  return (
    <section className="profile" aria-labelledby={`${id}-h`}>
      <Avatar emoji={p.profile.emoji} color={p.profile.color} size={72} />
      <div className="profile-body">
        <h2 id={`${id}-h`}>{t('profile')}</h2>
        <label htmlFor={`${id}-n`} className="input-label">{t('profileName')}</label>
        <input id={`${id}-n`} className="text-input" value={name} maxLength={60} autoComplete="name"
          onChange={(e) => setName(e.target.value)} onBlur={() => save({ name: name.trim() })} aria-describedby={`${id}-nh`} />
        <small id={`${id}-nh`} className="muted">{t('profileNameHint')}</small>
        <fieldset className="avatar-pick">
          <legend className="input-label">{t('profileAvatar')}</legend>
          <div className="avatar-row">
            {EMOJIS.map((e) => (
              <button key={e} type="button" aria-pressed={p.profile.emoji === e} onClick={() => save({ emoji: e })} aria-label={e}>{e}</button>
            ))}
          </div>
          <div className="avatar-row">
            {COLORS.map((c) => (
              <button key={c} type="button" className="swatch" style={{ background: c }} aria-pressed={p.profile.color === c} onClick={() => save({ color: c })} aria-label={c} />
            ))}
          </div>
        </fieldset>
      </div>
    </section>
  )
}
