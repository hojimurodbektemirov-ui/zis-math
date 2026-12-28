import { useSyncExternalStore } from 'react'

export interface LessonProgress {
  best: number // 0..1
  last: number
  sessions: number
  mastery: 0 | 1 | 2 | 3
  perfectStreak: number
  updatedAt: number
}

export interface ProgressState {
  lessons: Record<string, LessonProgress>
  xp: number
  streak: { count: number; day: string }
  /** dars id -> oxirgi xato vaqti */
  mistakes: Record<string, number>
  exams: { trackId: string; score: number; max: number; at: number }[]
  profile: { name: string; emoji: string; color: string }
  /** Kunlik mukofot yo‘li: day — 30 kunlik sikldagi kun, last — oxirgi olingan sana */
  daily: { day: number; last: string }
  /** Shahar: yo‘nalish id -> to‘g‘ri javoblar (koshinlar) soni */
  tiles: Record<string, number>
  /** XP bilan o‘sadigan shahar: qurilgan binolar (id -> vaqt) va birinchi uyning rangi. Hamyon shundan hisoblanadi. */
  city: { built: Record<string, number>; paint: string }
}

const KEY = 'zis-math:progress:v1'
const empty: ProgressState = {
  lessons: {}, xp: 0, streak: { count: 0, day: '' }, mistakes: {}, exams: [],
  profile: { name: '', emoji: '🦉', color: '#ffc928' }, daily: { day: 0, last: '' }, tiles: {}, city: { built: {}, paint: '' },
}

function load(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty, ...JSON.parse(raw) } : empty
  } catch {
    return empty
  }
}

let state = load()
const listeners = new Set<() => void>()
function set(next: ProgressState) {
  state = next
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}

export const today = (d = new Date()) => d.toISOString().slice(0, 10)

function bumpStreak(s: ProgressState['streak']): ProgressState['streak'] {
  const t = today()
  if (s.day === t) return s
  const y = today(new Date(Date.now() - 86400000))
  return { count: s.day === y ? s.count + 1 : 1, day: t }
}

export function masteryFrom(score: number, perfectStreak: number, prev: number): 0 | 1 | 2 | 3 {
  let m: 0 | 1 | 2 | 3 = 1
  if (score >= 0.8) m = 2
  if (perfectStreak >= 2) m = 3
  return Math.max(m, prev === 3 && score >= 0.8 ? 3 : 0) as 0 | 1 | 2 | 3
}

export function recordSession(lessonId: string, correct: number, total: number, missed: boolean, trackId?: string) {
  const score = total ? correct / total : 0
  const prev = state.lessons[lessonId]
  const perfectStreak = score === 1 ? (prev?.perfectStreak ?? 0) + 1 : 0
  const lp: LessonProgress = {
    best: Math.max(prev?.best ?? 0, score),
    last: score,
    sessions: (prev?.sessions ?? 0) + 1,
    perfectStreak,
    mastery: masteryFrom(score, perfectStreak, prev?.mastery ?? 0),
    updatedAt: Date.now(),
  }
  const mistakes = { ...state.mistakes }
  if (missed) mistakes[lessonId] = Date.now()
  else if (score === 1) delete mistakes[lessonId]
  set({
    ...state,
    lessons: { ...state.lessons, [lessonId]: lp },
    xp: state.xp + correct * 10 + (score === 1 ? 20 : 0),
    streak: bumpStreak(state.streak),
    mistakes,
    tiles: trackId ? { ...state.tiles, [trackId]: (state.tiles[trackId] ?? 0) + correct } : state.tiles,
  })
}

/** Shahardagi bitta to‘g‘ri javob: bitta koshin va 10 XP. */
export function recordTile(trackId: string) {
  set({
    ...state,
    xp: state.xp + 10,
    streak: bumpStreak(state.streak),
    tiles: { ...state.tiles, [trackId]: (state.tiles[trackId] ?? 0) + 1 },
  })
}

export function recordExam(trackId: string, score: number, max: number) {
  set({
    ...state,
    xp: state.xp + Math.round(score),
    streak: bumpStreak(state.streak),
    exams: [...state.exams, { trackId, score, max, at: Date.now() }].slice(-50),
  })
}

/** Bugungi kunlik mukofot: qaysi kun va necha XP. ProStudent qoidasi: n-kun → n×10 XP, 30 kunlik sikl. */
export function dailyStatus(st: ProgressState = state) {
  const t = today()
  const y = today(new Date(Date.now() - 86400000))
  const claimed = st.daily.last === t
  const cyc = (n: number) => ((n - 1) % 30) + 1
  const day = claimed ? st.daily.day : st.daily.last === y ? cyc(st.daily.day + 1) : 1
  return { day, claimed, xp: day * 10, nextXp: (claimed ? cyc(day + 1) : day) * 10 }
}

export function claimDaily() {
  const d = dailyStatus()
  if (d.claimed) return
  set({ ...state, xp: state.xp + d.xp, daily: { day: d.day, last: today() }, streak: bumpStreak(state.streak) })
}

export function recordBuild(id: string) {
  if (state.city.built[id]) return
  set({ ...state, city: { ...state.city, built: { ...state.city.built, [id]: Date.now() } } })
}

export function recordPaint(paint: string) {
  set({ ...state, city: { ...state.city, paint } })
}

export function saveProfile(profile: ProgressState['profile']) {
  set({ ...state, profile })
}

export function resetProgress() {
  set(empty)
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}
