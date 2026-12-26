import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { FastifyInstance } from 'fastify'
import { config } from './config.ts'
import { get } from './db.ts'
import { notFound } from './util.ts'

export interface Lecture { nomi: string; bet: number; oxirgi: number; bolimlar: { daraja: number; nomi: string; bet: number }[] }
let cache: { at: number; data: Record<string, Lecture> } | null = null

/** Ma’ruza kitoblari mavzular bo‘yicha bo‘lingan PDF’lar: LECTURES_DIR/M1-05.pdf va manifest.json */
export function lectures(): Record<string, Lecture> {
  const file = join(config.lecturesDir, 'manifest.json')
  if (!existsSync(file)) return {}
  const at = statSync(file).mtimeMs
  if (cache?.at !== at) cache = { at, data: JSON.parse(readFileSync(file, 'utf8')) }
  return cache.data
}

export function registerLectures(app: FastifyInstance) {
  app.get('/api/lectures/:topic', { config: { roles: 'any' } }, async (req) => {
    const id = (req.params as { topic: string }).topic
    const t = get<{ id: string; name: string; grade: number }>('SELECT id, name, grade FROM topics WHERE id = ?', id)
    if (!t) throw notFound('Mavzu topilmadi.')
    const l = lectures()[id]
    return { topic: t, available: !!l && existsSync(join(config.lecturesDir, `${id}.pdf`)), sections: l?.bolimlar ?? [], pages: l ? l.oxirgi - l.bet + 1 : 0 }
  })

  app.get('/api/lectures/:topic/file', { config: { roles: 'any' } }, async (req, reply) => {
    const id = (req.params as { topic: string }).topic
    // Faqat bazadagi mavzu kodi: yo‘l orqali boshqa faylga chiqib bo‘lmaydi
    const file = join(config.lecturesDir, `${id}.pdf`)
    if (!/^[\w]+-\d{2}$/.test(id) || !existsSync(file)) throw notFound('Bu mavzuning ma’ruzasi hali yuklanmagan.')
    return reply.header('cache-control', 'private, max-age=86400').header('content-disposition', `inline; filename="${id}.pdf"`).type('application/pdf').send(createReadStream(file))
  })
}
