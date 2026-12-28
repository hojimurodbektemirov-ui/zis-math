import { useSyncExternalStore } from 'react'

/** Uchta ko‘rinish rejimi (ZIS English va ProStudent bilan bir xil): oddiy, ko‘zni asrash, qorong‘i. */
export type Theme = 'light' | 'eye' | 'dark'
export const THEMES: Theme[] = ['light', 'eye', 'dark']
const KEY = 'zis-math:theme'
const BAR: Record<Theme, string> = { light: '#ffffff', eye: '#faf3e4', dark: '#131e48' }

const listeners = new Set<() => void>()
export function getTheme(): Theme {
  try {
    const t = localStorage.getItem(KEY) as Theme | null
    if (t && THEMES.includes(t)) return t
  } catch { /* localStorage yo‘q */ }
  return 'light'
}
export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[t])
}
export function setTheme(t: Theme) {
  try { localStorage.setItem(KEY, t) } catch { /* saqlab bo‘lmasa ham rejim almashadi */ }
  applyTheme(t)
  listeners.forEach((l) => l())
}
export function useTheme(): Theme {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, getTheme)
}
/** Harakatsiz rejim: ko‘zni asrash yoki tizimdagi “harakatni kamaytirish”. */
export const isCalm = (t: Theme = getTheme()) => t === 'eye' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
