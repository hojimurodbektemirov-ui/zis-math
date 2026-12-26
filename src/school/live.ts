import { useEffect, useRef, useState } from 'react'
import { get, type Question } from './api'

export interface Live {
  id: number; title: string; kind: 'solo' | 'team' | 'self'; status: 'lobby' | 'running' | 'finished'; phase: 'question' | 'reveal'; hold: boolean
  cur: number; total: number; players: number; now: number; startedAt: number | null; endsAt: number | null; questionSec: number; totalSec: number
  question: (Question & { distribution?: number[] }) | null
}
export interface PlayerLive extends Live {
  joined: boolean; answer: { index: number; correct?: boolean; points?: number } | null
  me: { answered: number; team: number | null; mates: string[]; points?: number; rank?: number; correct?: number; teamRank?: number; teamPoints?: number } | null
}
export interface TeamRow { team: number; points: number; rank: number; members: { id: number; name: string }[] }
export interface HostLive extends Live { code: string | null; answered: number; names: { id: number; name: string; team: number | null }[]; teams: TeamRow[]; top: { name: string; points: number; rank: number }[] }

/** Jonli ulanish: uzilsa brauzer o‘zi qayta ulanadi, orada holat oddiy so‘rov bilan olinadi */
export function useLive<T extends Live>(id: string | undefined) {
  const [data, setData] = useState<T | null>(null)
  const [ok, setOk] = useState(true)
  const [error, setError] = useState('')
  const [gone, setGone] = useState(false)
  const offset = useRef(0)
  useEffect(() => {
    let live = true
    const take = (d: T) => { if (live) { offset.current = d.now - Date.now(); setData(d); setOk(true); setError('') } }
    const es = new EventSource(`/api/contests/${id}/stream`)
    es.onmessage = (e) => take(JSON.parse(e.data) as T)
    es.addEventListener('gone', () => { es.close(); setGone(true) })
    es.onerror = () => { if (live) setOk(false) }
    const poll = setInterval(async () => {
      if (es.readyState === EventSource.OPEN) return
      try { take(await get<T>(`/contests/${id}/state`)) } catch (e) { if (live) setError((e as Error).message) }
    }, 3000)
    return () => { live = false; es.close(); clearInterval(poll) }
  }, [id])
  return { data, ok, error, gone, now: () => Date.now() + offset.current }
}

/** Qolgan vaqt (ms). Vaqt chegarasi bo‘lmasa null */
export function useLeft(endsAt: number | null | undefined, now: () => number) {
  const [left, setLeft] = useState<number | null>(null)
  const clock = useRef(now)
  clock.current = now
  useEffect(() => {
    if (!endsAt) { setLeft(null); return }
    const tick = () => setLeft(Math.max(0, endsAt - clock.current()))
    tick()
    const t = setInterval(tick, 200)
    return () => clearInterval(t)
  }, [endsAt])
  return left
}
