import { useLang } from '../lib/i18n'
import { floorOf } from './level'

// scripts/city-shots.mjs 3D sahnadan chizib qo‘ygan rasmlar: 11 bino × 4 holat (0…3 qavat koshin)
const shots = import.meta.glob<string>('./img/b*.webp', { eager: true, query: '?url', import: 'default' })

/** Sinf binosining o‘quvchi natijasiga mos rasmi. */
export function BuildingArt({ grade, tiles }: { grade: number; tiles: number }) {
  const { t } = useLang()
  return <img src={shots[`./img/b${grade}-${floorOf(tiles)}.webp`]} width={720} height={720} alt={t('pictureOf', { n: t('grade', { n: grade }) })} />
}
