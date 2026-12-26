/**
 * Imtihon javoblarini saqlash mexanizmi. Har o‘zgarish avval shu kompyuterga yoziladi, keyin serverga ketadi.
 * Internet uzilsa, navbat yig‘ilib turadi va aloqa tiklangach yuboriladi. Sahifa yangilansa yoki brauzer yopilsa ham yo‘qolmaydi.
 */
export interface ExamItem { pos: number; body: string; options: string[]; image: boolean; answer: number | null; flagged: boolean; changedAt: number }
export interface Change { pos: number; answer: number | null; flagged: boolean; at: number }
export interface ExamData { exam: { id: number; title: string }; attempt: { id: number; status: string; endsAt: number; now: number }; items: ExamItem[] }
export interface Box { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
export type SyncState = 'saved' | 'saving' | 'offline'

interface Saved { data: ExamData; queue: Change[] }
const key = (user: number, exam: number) => `zis-imtihon:${user}:${exam}`

export function loadSaved(box: Box, user: number, exam: number): Saved | null {
  try { const s = JSON.parse(box.getItem(key(user, exam)) ?? 'null') as Saved | null; return s?.data?.items && Array.isArray(s.queue) ? s : null } catch { return null }
}
export function dropSaved(box: Box, user: number, exam: number) { box.removeItem(key(user, exam)) }

/** Server ma’lumoti ustiga shu kompyuterda qolgan, hali yuborilmagan yangiroq o‘zgarishlar qo‘yiladi */
export function merge(server: ExamData, queue: Change[]): Saved {
  const left = queue.filter((c) => { const i = server.items.find((x) => x.pos === c.pos); return i && c.at > i.changedAt })
  const by = new Map(left.map((c) => [c.pos, c]))
  return { queue: left, data: { ...server, items: server.items.map((i) => { const c = by.get(i.pos); return c ? { ...i, answer: c.answer, flagged: c.flagged, changedAt: c.at } : i }) } }
}

export class ExamSync {
  data: ExamData
  queue: Change[]
  state: SyncState
  private user: number
  private box: Box
  private send: (changes: Change[]) => Promise<{ saved: { pos: number; at: number }[]; endsAt: number; now: number; status: string }>
  private onChange: () => void
  private onFail: (e: unknown) => void
  private offset: number
  private timer: ReturnType<typeof setTimeout> | undefined
  private flying = false
  private stopped = false
  private lastAt = 0

  constructor(o: { user: number; box: Box; saved: Saved; offset: number; send: ExamSync['send']; onChange: () => void; onFail: (e: unknown) => void }) {
    this.data = o.saved.data
    this.queue = o.saved.queue
    this.user = o.user
    this.box = o.box
    this.offset = o.offset
    this.send = o.send
    this.onChange = o.onChange
    this.onFail = o.onFail
    this.state = this.queue.length ? 'saving' : 'saved'
    this.persist()
  }
  /** Vaqt serverniki: kompyuter soati noto‘g‘ri bo‘lsa ham farqi yo‘q */
  now() { return Date.now() + this.offset }
  setClock(serverNow: number, endsAt: number) {
    this.offset = serverNow - Date.now()
    if (endsAt !== this.data.attempt.endsAt) { this.data = { ...this.data, attempt: { ...this.data.attempt, endsAt } }; this.persist(); this.onChange() }
  }
  private persist() {
    try { this.box.setItem(key(this.user, this.data.exam.id), JSON.stringify({ data: this.data, queue: this.queue })) } catch { /* xotira to‘lgan: serverga yuborish davom etadi */ }
  }
  set(pos: number, patch: { answer?: number | null; flagged?: boolean }) {
    const old = this.data.items.find((i) => i.pos === pos)
    if (!old || this.stopped) return
    // Bir millisekundda ikki marta bosilsa ham tartib saqlansin
    const at = (this.lastAt = Math.max(this.now(), this.lastAt + 1, old.changedAt + 1))
    const item = { ...old, ...patch, changedAt: at }
    this.data = { ...this.data, items: this.data.items.map((i) => (i.pos === pos ? item : i)) }
    this.queue = [...this.queue.filter((c) => c.pos !== pos), { pos, answer: item.answer, flagged: item.flagged, at }]
    if (this.state === 'saved') this.state = 'saving'
    this.persist(); this.onChange()
    void this.flush()
  }
  async flush(): Promise<void> {
    if (this.flying || this.stopped || !this.queue.length) return
    clearTimeout(this.timer)
    this.flying = true
    let retry = 0
    try {
      const r = await this.send(this.queue)
      this.queue = this.queue.filter((c) => !r.saved.some((s) => s.pos === c.pos && s.at === c.at))
      this.state = this.queue.length ? 'saving' : 'saved'
      this.setClock(r.now, r.endsAt)
      this.persist(); this.onChange()
      if (this.queue.length) retry = 1
    } catch (e) {
      const status = (e as { status?: number }).status ?? 0
      if (status === 0 || status === 429 || status >= 500) { this.state = 'offline'; retry = 3000; this.onChange() }
      else this.onFail(e)
    } finally { this.flying = false }
    if (retry && !this.stopped) this.timer = setTimeout(() => void this.flush(), retry)
  }
  /** Navbat bo‘shaguncha kutadi; belgilangan vaqtda ulgurmasa false */
  async drain(ms: number): Promise<boolean> {
    const until = Date.now() + ms
    while (this.queue.length && Date.now() < until && !this.stopped) { await this.flush(); if (this.queue.length) await new Promise((r) => setTimeout(r, 200)) }
    return !this.queue.length
  }
  stop() { this.stopped = true; clearTimeout(this.timer) }
  clear() { this.stop(); dropSaved(this.box, this.user, this.data.exam.id) }
}
