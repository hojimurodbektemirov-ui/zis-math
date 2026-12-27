import type { CSSProperties } from 'react'
import type { Track } from './types'

/** Har yo‘nalishning o‘z rangi: tajriba, dars, natija — hammasida bir xil. */
export interface Tone { bg: string; fg: string }
const T = {
  yellow: { bg: '#ffc800', fg: '#1b1500' },
  sky: { bg: '#58bdf2', fg: '#06263a' },
  orange: { bg: '#ff6b1a', fg: '#1d0a00' },
  pink: { bg: '#ffb0cd', fg: '#3a0620' },
  blue: { bg: '#1747ff', fg: '#ffffff' },
  green: { bg: '#0a4b3a', fg: '#ff9ccb' },
  red: { bg: '#d3183a', fg: '#ffffff' },
  lapis: { bg: '#12307e', fg: '#ffffff' },
  turq: { bg: '#0b7680', fg: '#ffffff' },
} satisfies Record<string, Tone>
export const tones = T

const grade: Tone[] = [T.yellow, T.sky, T.orange, T.pink, T.blue, T.yellow, T.green, T.red, T.orange, T.pink, T.sky]
const other: Partial<Record<Track['subject'], Tone>> = { olympiad: T.lapis, irn: T.red, ms: T.turq, sat: T.blue, ap: T.green }

export const toneOf = (t: Track): Tone => (t.grade ? grade[t.grade - 1] : other[t.subject]) ?? T.lapis
export const toneVars = (t: Tone) => ({ '--bg': t.bg, '--fg': t.fg }) as CSSProperties
