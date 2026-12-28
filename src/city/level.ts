import { gradeTracks, lessonsOf } from '../content'
import type { ProgressState } from '../lib/progress'
import type { Track } from '../lib/types'

/** Bir qavat uchun kerak bo‘ladigan koshinlar (to‘g‘ri javoblar). Bino — 3 qavat. */
export const PER_FLOOR = 5
export const FULL = PER_FLOOR * 3

/** Binodagi koshinlar soni, 0…15. O‘zlashtirilgan dars kamida bitta qavatga teng, hamma dars o‘zlashtirilsa bino bitadi. */
export function tilesOf(p: Pick<ProgressState, 'tiles' | 'lessons'>, track: Track): number {
  const ls = lessonsOf(track)
  const done = ls.filter((l) => (p.lessons[l.id]?.mastery ?? 0) >= 2).length
  if (done === ls.length) return FULL
  return Math.min(FULL, Math.max(p.tiles[track.id] ?? 0, done * PER_FLOOR))
}
export const floorOf = (tiles: number) => Math.floor(tiles / PER_FLOOR)

/** Quriladigan bino: oxirgi ishlangan, hali bitmagan sinf. Hech narsa boshlanmagan bo‘lsa −1. */
export function currentGrade(p: Pick<ProgressState, 'tiles' | 'lessons'>): number {
  const tiles = gradeTracks.map((g) => tilesOf(p, g))
  let best = -1
  let at = -1
  gradeTracks.forEach((g, i) => {
    if (!tiles[i] || tiles[i] >= FULL) return
    const last = Math.max(0, ...lessonsOf(g).map((l) => p.lessons[l.id]?.updatedAt ?? 0))
    if (last > at) { at = last; best = i }
  })
  if (best >= 0) return best
  const top = tiles.reduce((m, v, i) => (v >= FULL ? i : m), -1)
  if (top < 0) return -1
  return tiles.findIndex((v, i) => i > top && v < FULL)
}
