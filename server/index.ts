import { join } from 'node:path'
import { buildApp } from './app.ts'
import { dailyBackup } from './backup.ts'
import { config } from './config.ts'
import { resumeContests, stopContests } from './contests.ts'
import { closeDb, get, openDb } from './db.ts'
import { sweepExams } from './exams.ts'

openDb(join(config.dataDir, 'zis.db'))
const app = await buildApp(true)
await app.listen({ port: config.port, host: config.host })
console.log(`ZIS Matematika ishga tushdi: http://localhost:${config.port}/#/maktab`)
if (!get(`SELECT 1 FROM users WHERE role = 'admin'`)) console.log('Administrator yo‘q. Yarating: npm run cli -- create-admin Familiya Ism')
resumeContests()

const guard = (name: string, fn: () => unknown) => async () => { try { await fn() } catch (e) { console.error(`${name}:`, e) } }
const sweep = setInterval(guard('Vaqti tugagan imtihonlar', () => sweepExams()), 2000)
const backup = guard('ZAXIRA NUSXA OLINMADI', () => dailyBackup())
void backup()
const daily = setInterval(backup, 60_000)

let stopping = false
for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => {
  if (stopping) return
  stopping = true
  clearInterval(sweep); clearInterval(daily); stopContests()
  void app.close().then(() => { closeDb(); process.exit(0) })
})
