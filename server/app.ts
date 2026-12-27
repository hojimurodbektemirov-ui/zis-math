import cookie from '@fastify/cookie'
import fastifyStatic from '@fastify/static'
import Fastify, { type FastifyInstance } from 'fastify'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { registerAdmin } from './admin.ts'
import { registerAuth } from './auth.ts'
import { config } from './config.ts'
import { registerContests } from './contests.ts'
import { registerExams } from './exams.ts'
import { registerLectures } from './lectures.ts'
import { registerPractice } from './practice.ts'
import { registerQuestions } from './questions.ts'
import { registerReports } from './reports.ts'
import { AppError } from './util.ts'
import { registerWeek } from './week.ts'

/** KaTeX formulalarni inline style bilan joylaydi, shuning uchun faqat style uchun istisno bor. Skriptlar — faqat o‘zimizniki. */
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
  "connect-src 'self'", "frame-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'",
].join('; ')

export async function buildApp(log = false): Promise<FastifyInstance> {
  const app = Fastify({ logger: log ? { level: 'warn' } : false, trustProxy: config.trustProxy, bodyLimit: 256 * 1024 })
  await app.register(cookie)
  // Fayllar (jadval, rasm) xom baytlar sifatida keladi, hajmini har yo‘l o‘zi cheklaydi
  for (const type of ['application/octet-stream', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']) app.addContentTypeParser(type, { parseAs: 'buffer' }, (_req, body, done) => done(null, body))

  app.addHook('onSend', async (req, reply) => {
    reply.header('x-content-type-options', 'nosniff').header('referrer-policy', 'same-origin').header('x-frame-options', 'SAMEORIGIN').header('content-security-policy', CSP)
    if (config.cookieSecure) reply.header('strict-transport-security', 'max-age=31536000')
    if (req.url.startsWith('/api/') && !reply.hasHeader('cache-control')) reply.header('cache-control', 'no-store')
  })

  app.setErrorHandler((err: Error & { statusCode?: number }, _req, reply) => {
    if (err instanceof AppError) return reply.status(err.status).send({ ...err.extra, error: err.code, message: err.message })
    const status = err.statusCode ?? 500
    if (status === 413) return reply.status(413).send({ error: 'too_big', message: 'Fayl juda katta.' })
    if (status < 500) return reply.status(status).send({ error: 'bad_request', message: 'So‘rov noto‘g‘ri tuzilgan.' })
    console.error(err)
    return reply.status(500).send({ error: 'server', message: 'Serverda xato yuz berdi. Qayta urinib ko‘ring, takrorlansa administratorga ayting.' })
  })

  registerAuth(app)
  registerQuestions(app)
  registerLectures(app)
  registerExams(app)
  registerContests(app)
  registerPractice(app)
  registerWeek(app)
  registerReports(app)
  registerAdmin(app)
  app.get('/api/health', { config: { roles: 'public' } }, async () => ({ ok: true }))

  if (existsSync(join(config.webDir, 'index.html'))) {
    await app.register(fastifyStatic, {
      root: config.webDir, cacheControl: false,
      // Nomida xesh bor fayllar o‘zgarmaydi; index.html va sw.js har safar tekshiriladi
      setHeaders: (reply, path) => { reply.header('cache-control', /[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache') },
    })
  }
  app.setNotFoundHandler((_req, reply) => reply.status(404).send({ error: 'not_found', message: 'Topilmadi.' }))
  return app
}
