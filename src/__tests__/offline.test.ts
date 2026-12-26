import { describe, expect, it, vi } from 'vitest'
import { dropSaved, ExamSync, loadSaved, merge, type Change, type ExamData } from '../school/offline'

const data = (): ExamData => ({ exam: { id: 7, title: 'Imtihon' }, attempt: { id: 1, status: 'active', endsAt: Date.now() + 1e6, now: Date.now() }, items: [1, 2, 3].map((pos) => ({ pos, body: '', options: ['a', 'b', 'c', 'd'], image: false, answer: null, flagged: false, changedAt: 0 })) })
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
const answer = (changes: Change[]) => ({ saved: changes.map(({ pos, at }) => ({ pos, at })), endsAt: Date.now() + 1e6, now: Date.now(), status: 'active' })
const offline = Object.assign(new Error('aloqa yo‘q'), { status: 0 })
const make = (send: (c: Change[]) => Promise<ReturnType<typeof answer>>, b = box(), onFail = vi.fn()) => ({ b, onFail, sync: new ExamSync({ user: 5, box: b, saved: { data: data(), queue: [] }, offset: 0, send, onChange: () => {}, onFail }) })

describe('imtihon javoblarini saqlash', () => {
  it('internet uzilsa navbatda turadi, tiklangach hammasi ketadi', async () => {
    vi.useFakeTimers()
    let online = false
    const got: Change[] = []
    const { sync, b } = make(async (c) => { if (!online) throw offline; got.push(...c); return answer(c) })
    sync.set(1, { answer: 2 }); sync.set(2, { answer: 0 }); sync.set(1, { answer: 3 })
    await vi.advanceTimersByTimeAsync(180_000)
    expect(sync.state).toBe('offline')
    expect(loadSaved(b, 5, 7)!.queue).toHaveLength(2) // brauzer yopilsa ham shu yerda turadi
    online = true
    await vi.advanceTimersByTimeAsync(4000)
    expect(sync.state).toBe('saved')
    expect(got.map((c) => [c.pos, c.answer]).sort()).toEqual([[1, 3], [2, 0]])
    sync.stop(); vi.useRealTimers()
  })
  it('so‘rov ketayotganda o‘zgargan javob ham yo‘qolmaydi', async () => {
    let release = () => {}
    const sent: Change[][] = []
    const { sync } = make((c) => { sent.push(c); return sent.length === 1 ? new Promise((ok) => { release = () => ok(answer(c)) }) : Promise.resolve(answer(c)) })
    sync.set(1, { answer: 0 }); sync.set(1, { answer: 1 })
    release()
    expect(await sync.drain(2000)).toBe(true)
    expect(sent.at(-1)![0].answer).toBe(1)
  })
  it('qayta kirganda eng yangi javob qoladi', () => {
    const server = data()
    server.items[0] = { ...server.items[0], answer: 1, changedAt: 100 }
    server.items[1] = { ...server.items[1], answer: 1, changedAt: 100 }
    const m = merge(server, [{ pos: 1, answer: 3, flagged: false, at: 200 }, { pos: 2, answer: 3, flagged: false, at: 50 }])
    expect(m.data.items.map((i) => i.answer)).toEqual([3, 1, null])
    expect(m.queue).toHaveLength(1)
  })
  it('server rad etsa qayta-qayta yuborilmaydi; topshirilgach kompyuterda iz qolmaydi', async () => {
    const send = vi.fn(async () => { throw Object.assign(new Error('x'), { status: 409, code: 'other_device' }) })
    const { sync, onFail, b } = make(send)
    sync.set(1, { answer: 0 })
    await vi.waitFor(() => expect(onFail).toHaveBeenCalledOnce())
    sync.clear()
    expect(loadSaved(b, 5, 7)).toBeNull()
    dropSaved(b, 5, 7)
  })
})
