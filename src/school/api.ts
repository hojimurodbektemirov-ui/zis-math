import { useCallback, useEffect, useRef, useState } from 'react'

/** Serverdan kelgan xato. status = 0 — aloqa yo‘q. */
export class ApiError extends Error {
  status: number
  code: string
  data: Record<string, unknown>
  constructor(status: number, code: string, message: string, data: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.data = data
  }
}
export const isOffline = (e: unknown) => e instanceof ApiError && e.status === 0

let onUnauthorized = () => {}
export const setUnauthorized = (fn: () => void) => { onUnauthorized = fn }

export async function api<T = { ok: true }>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown, timeout = 20_000): Promise<T> {
  let r: Response
  const file = body instanceof Blob
  try {
    r = await fetch(`/api${path}`, {
      method, credentials: 'same-origin', signal: AbortSignal.timeout(timeout),
      headers: method === 'GET' ? {} : { 'x-zis': '1', 'content-type': file ? 'application/octet-stream' : 'application/json' },
      body: method === 'GET' ? undefined : file ? body : JSON.stringify(body ?? {}),
    })
  } catch { throw new ApiError(0, 'offline', 'Server bilan aloqa yo‘q. Internet yoki maktab tarmog‘ini tekshirib, qayta urinib ko‘ring.') }
  const json = r.headers.get('content-type')?.includes('application/json') ? await r.json().catch(() => null) : null
  if (!r.ok || json === null) {
    // Orada turgan proksi (502, 504) ham “aloqa yo‘q” hisoblanadi: imtihon javoblari navbatda qoladi
    if (r.status >= 502 && r.status <= 504) throw new ApiError(0, 'offline', 'Server vaqtincha javob bermayapti. Birozdan keyin qayta urinib ko‘ring.')
    if (r.status === 401 && path !== '/login') onUnauthorized()
    throw new ApiError(r.status, json?.error ?? 'server', json?.message ?? 'Server kutilmagan javob qaytardi. Sahifani yangilab ko‘ring.', json ?? {})
  }
  return json as T
}
export const get = <T>(path: string) => api<T>('GET', path)
export const post = <T = { ok: true }>(path: string, body?: unknown) => api<T>('POST', path, body)
export const put = <T = { ok: true }>(path: string, body?: unknown) => api<T>('PUT', path, body)

/** Ma’lumot yuklash; `every` berilsa, o‘zi yangilanib turadi. Yangilash paytida eski ma’lumot ekranda qoladi. */
export function useLoad<T>(path: string | null, every = 0) {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: ApiError | null }>({ path: null, data: null, error: null })
  const run = useRef(0)
  const load = useCallback(async () => {
    if (!path) return
    const n = ++run.current
    try { const d = await get<T>(path); if (n === run.current) setState({ path, data: d, error: null }) }
    catch (e) { if (n === run.current) setState((s) => ({ path, data: s.path === path ? s.data : null, error: e as ApiError })) }
  }, [path])
  useEffect(() => {
    void load()
    if (!every) return
    const t = setInterval(() => { if (!document.hidden) void load() }, every)
    return () => clearInterval(t)
  }, [load, every])
  const fresh = state.path === path
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, reload: load }
}

/* ---------- turlar ---------- */
export type Role = 'student' | 'teacher' | 'head' | 'admin'
export interface User { id: number; login: string; role: Role; firstName: string; lastName: string; className: string | null; mustChange: boolean }
export type Level = 'A' | 'B' | 'C'
export interface Topic { id: string; book: string; num: number; name: string; grade: number }
export interface TopicCount { topic_id: string; kind: 'choice' | 'match' | 'open'; level: Level; usage: string; status: string; n: number }
export interface SchoolClass { id: number; grade: number; letter: string; students: number }
export interface Question { pos: number; body: string; options: string[]; image: boolean; level?: Level; answer?: number | null; correct?: number; solution?: string; topic?: string; topicId?: string; open?: boolean; unit?: string; typed?: string; key?: string }
